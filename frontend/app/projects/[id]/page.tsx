import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabaseClient, getServerProject, getServerUser } from "../../../lib/supabase-server";
import { StatusPicker } from "../../../components/StatusPicker";
import { LabelChips } from "../../../components/LabelChips";
import { SyncButton } from "../../../components/SyncButton";
import { BackLink } from "../../../components/BackLink";
import { repoPageUrl } from "../../../lib/urls";
import { ActivityList, ActivityTimeline } from "../../../components/ActivityList";
import { toActivityItems, type CommitItem, type IssueItem, type PullRequestItem } from "../../../lib/types";
import { CountUp } from "../../../components/CountUp";
import { AddRepoForm } from "../../../components/AddRepoForm";
import { UnlinkRepoButton } from "../../../components/UnlinkRepoButton";
import { relativeTime } from "../../../lib/format";
import type { ProjectStatus } from "../../../lib/types";
import { ownerLabel } from "../../../lib/owner-label";
import { SignInPrompt } from "../../../components/SignInPrompt";
import { MissingConfig } from "../../../components/MissingConfig";
import type { ServerSupabase } from "../../../lib/supabase-server";
import Link from "next/link";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createServerSupabaseClient();
  if (!supabase) return { title: "Setup" };
  const user = await getServerUser();
  if (!user) return { title: "Sign in" };
  const project = await getServerProject(params.id);
  if (!project) notFound();
  return { title: project.name };
}

function firstName(message: string) {
  return message.split("\n")[0];
}

async function exactCount(
  supabase: ServerSupabase,
  table: "commits" | "pull_requests" | "issues",
  repoIds: string[],
  column?: "state",
  value?: string
) {
  let query = supabase.from(table).select("id", { count: "exact", head: true }).in("project_repo_id", repoIds);
  if (column && value) query = query.eq(column, value);
  const { count } = await query;
  return count ?? 0;
}

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;

  const sessionUser = await getServerUser();

  if (!sessionUser) {
    return (
      <SignInPrompt
        heading="Sign in to see projects"
        title="Your projects are private"
        body="Create an account or sign in. Strata does not show a public project list."
      />
    );
  }

  const [project, labelsRes, reposRes] = await Promise.all([
    getServerProject(params.id),
    supabase.from("labels").select("*").eq("project_id", params.id),
    supabase.from("project_repos").select("*").eq("project_id", params.id).order("created_at", { ascending: true })
  ]);

  if (!project) notFound();

  const isOwner = sessionUser.id === project.owner_id;
  const labels = (labelsRes.data ?? []) as { id: string; name: string }[];
  const repos = (reposRes.data ?? []) as { id: string; repo_full_name: string }[];
  const primary = repos[0] ?? null;
  const primaryHref = primary ? repoPageUrl(primary.repo_full_name) : null;
  const repoIds = repos.map((r) => r.id);

  let commits: CommitItem[] = [];
  let pulls: PullRequestItem[] = [];
  let issues: IssueItem[] = [];
  let suggestions: string[] = [];
  let commitCount = 0;
  let pullCount = 0;
  let issueCount = 0;
  let openPulls = 0;
  let mergedPulls = 0;
  let openIssues = 0;
  let closedIssues = 0;

  const ownerProfilePromise = supabase
    .from("profiles")
    .select("display_name, github_username")
    .eq("id", project.owner_id)
    .maybeSingle();

  const suggestionsPromise = isOwner
    ? supabase
        .from("projects")
        .select("id")
        .eq("owner_id", sessionUser.id)
        .then(async ({ data: ownProjects }) => {
          const ownIds = (ownProjects ?? []).map((p) => p.id);
          if (ownIds.length === 0) return [] as string[];
          const { data: ownLabels } = await supabase.from("labels").select("name").in("project_id", ownIds);
          return Array.from(new Set((ownLabels ?? []).map((l) => l.name as string))).sort();
        })
    : Promise.resolve([] as string[]);

  const activityPromise =
    repoIds.length > 0
      ? Promise.all([
          supabase.from("commits").select("*").in("project_repo_id", repoIds).order("committed_at", { ascending: false }).limit(100),
          supabase.from("pull_requests").select("*").in("project_repo_id", repoIds).order("updated_at_github", { ascending: false }).limit(100),
          supabase.from("issues").select("*").in("project_repo_id", repoIds).order("updated_at_github", { ascending: false }).limit(100),
          exactCount(supabase, "commits", repoIds),
          exactCount(supabase, "pull_requests", repoIds),
          exactCount(supabase, "issues", repoIds),
          exactCount(supabase, "pull_requests", repoIds, "state", "open"),
          exactCount(supabase, "pull_requests", repoIds, "state", "merged"),
          exactCount(supabase, "issues", repoIds, "state", "open"),
          exactCount(supabase, "issues", repoIds, "state", "closed")
        ])
      : Promise.resolve(null);

  const [ownerProfileRes, fetchedSuggestions, activityRes] = await Promise.all([
    ownerProfilePromise,
    suggestionsPromise,
    activityPromise
  ]);

  const ownerName = ownerLabel(ownerProfileRes.data, isOwner);
  suggestions = fetchedSuggestions;

  if (activityRes) {
    const [cRes, pRes, iRes, cCount, pCount, iCount, openP, mergedP, openI, closedI] = activityRes;
    commits = (cRes.data ?? []) as CommitItem[];
    pulls = (pRes.data ?? []) as PullRequestItem[];
    issues = (iRes.data ?? []) as IssueItem[];
    commitCount = cCount;
    pullCount = pCount;
    issueCount = iCount;
    openPulls = openP;
    mergedPulls = mergedP;
    openIssues = openI;
    closedIssues = closedI;
  }

  const latestCommit = commits[0] ?? null;
  const latestPull = pulls[0] ?? null;
  const latestIssue = issues[0] ?? null;
  const activity = toActivityItems(commits, pulls, issues);
  const hasUnverified = [...commits, ...pulls, ...issues].some((row) => row.source === "manual");

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div>
        <BackLink />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>{project.name}</h1>
          {primary ? (
            <p className="card-meta" style={{ margin: "4px 0 0" }}>
              Primary repo{" "}
              {primaryHref ? (
                <a href={primaryHref} rel="noopener noreferrer">
                  {primary.repo_full_name}
                </a>
              ) : (
                primary.repo_full_name
              )}
              {repos.length > 1 ? " · " + (repos.length - 1) + " more" : ""}
            </p>
          ) : null}
        </div>
        <span className="card-status-row" style={{ marginTop: 0 }}>
          <StatusPicker projectId={project.id} status={project.status as ProjectStatus} editable={isOwner} />
          <span className="tag tag-neutral">{ownerName}</span>
        </span>
      </div>
      {project.description ? <p style={{ margin: 0 }}>{project.description}</p> : null}
      <div>
        <LabelChips projectId={project.id} labels={labels.map((l) => l.name)} editable={isOwner} suggestions={suggestions} />
      </div>
      {isOwner ? (
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Link className="btn btn-secondary" href={"/projects/" + params.id + "/edit"}>Edit details</Link>
          {repos.length > 0 ? <SyncButton repos={repos} /> : null}
        </div>
      ) : null}
      {isOwner ? (
        <section style={{ display: "grid", gap: 12 }}>
          <h2 style={{ margin: 0 }}>Repositories</h2>
          {repos.length === 0 ? <p className="card-body" style={{ margin: 0 }}>No repo linked. This project stays until you delete it.</p> : null}
          {repos.map((repo) => (
            <div key={repo.id} className="card-lite" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <span>{repo.repo_full_name}</span>
              <UnlinkRepoButton repoId={repo.id} name={repo.repo_full_name} />
            </div>
          ))}
          <AddRepoForm userId={sessionUser.id} projectId={project.id} />
        </section>
      ) : null}

      <div className="grid-3">
        <div className="card" style={{ background: "var(--panel-1)" }}>
          <div className="card-kicker">Commits</div>
          <div className="stat-number" style={{ margin: "4px 0 8px" }}><CountUp value={commitCount} /></div>
          {latestCommit ? (
            <>
              <p className="card-body" style={{ margin: 0 }}>{firstName(latestCommit.message)}</p>
              <div className="card-meta" suppressHydrationWarning>{(latestCommit.author_login ?? "unknown author") + ", " + relativeTime(latestCommit.committed_at)}</div>
            </>
          ) : (
            <p className="card-body" style={{ margin: 0 }}>{repos.length === 0 ? "No repo linked yet." : "Nothing synced yet. Press Sync."}</p>
          )}
        </div>
        <div className="card" style={{ background: "var(--panel-2)" }}>
          <div className="card-kicker">Pull requests</div>
          <div className="stat-number" style={{ margin: "4px 0 8px" }}><CountUp value={pullCount} /></div>
          <p className="card-body" style={{ margin: 0 }}>{openPulls + " open, " + mergedPulls + " merged"}</p>
          {latestPull ? <div className="card-meta">{latestPull.title}</div> : null}
        </div>
        <div className="card" style={{ background: "var(--panel-3)" }}>
          <div className="card-kicker">Issues</div>
          <div className="stat-number" style={{ margin: "4px 0 8px" }}><CountUp value={issueCount} /></div>
          <p className="card-body" style={{ margin: 0 }}>{openIssues + " open, " + closedIssues + " closed"}</p>
          {latestIssue ? <div className="card-meta">{latestIssue.title}</div> : null}
        </div>
      </div>

      {hasUnverified ? (
        <p className="card-meta" style={{ margin: 0 }}>Unverified means that row was saved without Sync or a GitHub webhook, so it has not been checked against GitHub.</p>
      ) : null}

      {activity.length > 0 ? (
        <section style={{ display: "grid", gap: 12 }}>
          <h2 style={{ margin: 0 }}>Recent</h2>
          {commitCount + pullCount + issueCount > activity.length ? (
            <p className="card-meta" style={{ margin: 0 }}>Showing the latest synced rows.</p>
          ) : null}
          <ActivityTimeline items={activity} />
        </section>
      ) : null}

      <section style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0 }}>Commits</h2>
        {commitCount > commits.length ? <p className="card-meta" style={{ margin: 0 }}>Showing the latest {commits.length}.</p> : null}
        {commits.length === 0 ? (
          <p className="card-body" style={{ margin: 0 }}>No commits synced yet.</p>
        ) : (
          <ActivityList kind="commit" items={commits} />
        )}
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0 }}>Pull requests</h2>
        {pullCount > pulls.length ? <p className="card-meta" style={{ margin: 0 }}>Showing the latest {pulls.length}.</p> : null}
        {pulls.length === 0 ? (
          <p className="card-body" style={{ margin: 0 }}>No pull requests synced yet.</p>
        ) : (
          <ActivityList kind="pr" items={pulls} />
        )}
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0 }}>Issues</h2>
        {issueCount > issues.length ? <p className="card-meta" style={{ margin: 0 }}>Showing the latest {issues.length}.</p> : null}
        {issues.length === 0 ? (
          <p className="card-body" style={{ margin: 0 }}>No issues synced yet.</p>
        ) : (
          <ActivityList kind="issue" items={issues} />
        )}
      </section>
    </div>
  );
}
