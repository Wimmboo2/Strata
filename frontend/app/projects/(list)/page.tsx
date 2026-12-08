import type { Metadata } from "next";
import { createServerSupabaseClient, getServerUser } from "../../../lib/supabase-server";
import { DashboardClient } from "../../../components/DashboardClient";
import { ownerLabel } from "../../../lib/owner-label";
import { MissingConfig } from "../../../components/MissingConfig";
import type { Project } from "../../../lib/types";

export const metadata: Metadata = {
  title: "Dashboard"
};

export default async function ProjectsPage() {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const user = await getServerUser();
  const userId = user?.id ?? null;

  if (!userId) {
    return (
      <DashboardClient
        initialProjects={[]}
        initialMyRepos={[]}
        initialRepoActivity={{}}
        initialAuthed={false}
        initialUserId={null}
      />
    );
  }

  const [projectsRes, reposRes, profilesRes, labelsRes] = await Promise.all([
    supabase.from("projects").select("*").order("updated_at", { ascending: false }),
    supabase.from("project_repos").select("id,repo_full_name,project_id,pushed_at,created_at"),
    supabase.from("profiles").select("id, display_name, github_username"),
    supabase.from("labels").select("project_id, name")
  ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const profileById = new Map(
    ((profilesRes.data ?? []) as { id: string; display_name: string | null; github_username: string | null }[]).map((profile) => [profile.id, profile])
  );
  const labelsByProject = new Map<string, string[]>();
  for (const row of (labelsRes.data ?? []) as { project_id: string; name: string }[]) {
    const list = labelsByProject.get(row.project_id) ?? [];
    list.push(row.name);
    labelsByProject.set(row.project_id, list);
  }
  const reposByProject = new Map<string, { name: string; created_at: string }[]>();
  for (const row of (reposRes.data ?? []) as { project_id: string; repo_full_name: string; created_at: string | null }[]) {
    const list = reposByProject.get(row.project_id) ?? [];
    list.push({ name: row.repo_full_name, created_at: row.created_at ?? "" });
    reposByProject.set(row.project_id, list);
  }
  const listed = projects.map((project) => {
    const repos = (reposByProject.get(project.id) ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.name.localeCompare(b.name));
    const repoName = repos.length === 0 ? null : repos.length === 1 ? repos[0].name : repos[0].name + " +" + (repos.length - 1);
    return {
      ...project,
      owner_label: ownerLabel(profileById.get(project.owner_id), project.owner_id === userId),
      labels: (labelsByProject.get(project.id) ?? []).sort((a, b) => a.localeCompare(b)),
      repo_name: repoName
    };
  });
  const ownIds = new Set(projects.filter((p) => p.owner_id === userId).map((p) => p.id));
  const myRepos = (reposRes.data ?? [])
    .filter((r) => ownIds.has(r.project_id))
    .map((r) => ({ id: r.id as string, repo_full_name: r.repo_full_name as string }))
    .filter((r) => r.repo_full_name.split("/").length === 2);

  const repoActivity: Record<string, string> = {};
  for (const r of reposRes.data ?? []) {
    const pushed = r.pushed_at as string | null;
    if (!pushed) continue;
    const pushedMs = Date.parse(pushed);
    if (Number.isNaN(pushedMs)) continue;
    const current = repoActivity[r.project_id];
    const currentMs = current ? Date.parse(current) : Number.NEGATIVE_INFINITY;
    if (!current || pushedMs > currentMs) repoActivity[r.project_id] = pushed;
  }

  return (
    <DashboardClient
      initialProjects={listed}
      initialMyRepos={myRepos}
      initialRepoActivity={repoActivity}
      initialAuthed={!!userId}
      initialUserId={userId}
    />
  );
}
