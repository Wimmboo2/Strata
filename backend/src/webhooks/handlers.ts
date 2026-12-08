import { getAdminClient } from "../lib/supabase-admin";
import { clearInstallStatusCache } from "../lib/install-status";
import { isValidGithubSha, isValidRepoFullName, normalizeRepoFullName, safeGithubUrl } from "../lib/urls";

interface RepoRef {
  id: string;
  project_id: string;
  repo_full_name: string;
  pushed_at?: string | null;
}

async function findReposByFullName(fullName: string): Promise<RepoRef[]> {
  const supabase = getAdminClient();
  const { data, error } = await supabase.from("project_repos").select("*").eq("repo_full_name", fullName.toLowerCase());
  if (error) throw error;
  return (data ?? []) as RepoRef[];
}

async function touchSync(repoId: string) {
  const supabase = getAdminClient();
  const resources = ["commits", "pulls", "issues"];
  for (const resource of resources) {
    await supabase.from("sync_state").upsert(
      { project_repo_id: repoId, resource, last_synced_at: new Date().toISOString() },
      { onConflict: "project_repo_id,resource" }
    );
  }
}

function parseTimestamp(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value < 1e12 ? value * 1000 : value;
  }
  if (typeof value === "string" && value.trim()) {
    const ms = Date.parse(value);
    if (!Number.isNaN(ms)) return ms;
  }
  return null;
}

export async function handlePush(payload: {
  repository?: { full_name?: string; pushed_at?: number | string | null };
  head_commit?: { timestamp?: string } | null;
  commits?: { id: string; message: string; author?: { username?: string }; url?: string; timestamp?: string }[];
}) {
  const rawName = payload.repository?.full_name;
  if (!isValidRepoFullName(rawName)) return;
  const fullName = normalizeRepoFullName(rawName);
  const repos = await findReposByFullName(fullName);
  const supabase = getAdminClient();

  let pushedMs = parseTimestamp(payload.repository?.pushed_at) ?? parseTimestamp(payload.head_commit?.timestamp) ?? 0;
  for (const c of payload.commits ?? []) {
    const ms = parseTimestamp(c.timestamp);
    if (ms && ms > pushedMs) pushedMs = ms;
  }
  const pushedAtIso = new Date(pushedMs || Date.now()).toISOString();

  for (const repo of repos) {
    for (const c of payload.commits ?? []) {
      if (!isValidGithubSha(c.id)) continue;
      const url = safeGithubUrl(c.url) ?? `https://github.com/${fullName}/commit/${c.id}`;
      await supabase.from("commits").upsert(
        {
          project_repo_id: repo.id,
          github_sha: c.id,
          message: typeof c.message === "string" ? c.message : "",
          author_login: c.author?.username ?? null,
          url,
          committed_at: c.timestamp ?? pushedAtIso,
          source: "webhook"
        },
        { onConflict: "project_repo_id,github_sha" }
      );
    }
    const existingMs = parseTimestamp(repo.pushed_at);
    if (!existingMs || Date.parse(pushedAtIso) >= existingMs) {
      await supabase.from("project_repos").update({ pushed_at: pushedAtIso }).eq("id", repo.id);
    }
    await touchSync(repo.id);
  }
}

export async function handlePullRequest(payload: {
  action?: string;
  repository?: { full_name?: string };
  pull_request?: { number: number; title: string; state: string; merged?: boolean; user?: { login?: string }; html_url: string; updated_at: string };
}) {
  const rawName = payload.repository?.full_name;
  const pr = payload.pull_request;
  if (!isValidRepoFullName(rawName) || !pr) return;
  const fullName = normalizeRepoFullName(rawName);
  const repos = await findReposByFullName(fullName);
  const supabase = getAdminClient();
  const state = pr.merged ? "merged" : pr.state;
  const url = safeGithubUrl(pr.html_url);
  if (url === null || !Number.isInteger(pr.number)) return;
  for (const repo of repos) {
    await supabase.from("pull_requests").upsert(
      {
        project_repo_id: repo.id,
        github_number: pr.number,
        title: typeof pr.title === "string" ? pr.title : "",
        state,
        author_login: pr.user?.login ?? null,
        url,
        updated_at_github: pr.updated_at,
        source: "webhook"
      },
      { onConflict: "project_repo_id,github_number" }
    );
    await touchSync(repo.id);
  }
}

export async function handleIssues(payload: {
  repository?: { full_name?: string };
  issue?: { number: number; title: string; state: string; user?: { login?: string }; html_url: string; updated_at: string; pull_request?: unknown };
}) {
  const rawName = payload.repository?.full_name;
  const issue = payload.issue;
  if (!isValidRepoFullName(rawName) || !issue) return;
  if (issue.pull_request) return;
  const repos = await findReposByFullName(normalizeRepoFullName(rawName));
  const supabase = getAdminClient();
  const url = safeGithubUrl(issue.html_url);
  if (url === null || !Number.isInteger(issue.number)) return;
  for (const repo of repos) {
    await supabase.from("issues").upsert(
      {
        project_repo_id: repo.id,
        github_number: issue.number,
        title: typeof issue.title === "string" ? issue.title : "",
        state: issue.state,
        author_login: issue.user?.login ?? null,
        url,
        updated_at_github: issue.updated_at,
        source: "webhook"
      },
      { onConflict: "project_repo_id,github_number" }
    );
    await touchSync(repo.id);
  }
}

export async function handleInstallation(payload: { action?: string; installation?: { id: number; account?: { login?: string } } }) {
  const installation = payload.installation;
  if (!installation) return;
  // Any installation or installation_repositories change can alter which repos
  // are covered by webhooks, so invalidate the install status cache right away.
  clearInstallStatusCache();
  if (payload.action === "deleted") {
    const supabase = getAdminClient();
    await supabase.from("github_installations").delete().eq("installation_id", installation.id);
    return;
  }
  if (payload.action !== "created" && payload.action !== "new_permissions_accepted") return;
  // Owner linkage is completed via the install callback's single-use setup
  // token (see webhooks/install.ts). A bare webhook cannot map an
  // installation to a Strata user, so only refresh rows already linked.
  const supabase = getAdminClient();
  const { data: known } = await supabase.from("github_installations").select("*").eq("installation_id", installation.id).single();
  if (known) {
    await supabase
      .from("github_installations")
      .update({ github_account_login: installation.account?.login ?? known.github_account_login })
      .eq("installation_id", installation.id);
  }
}
