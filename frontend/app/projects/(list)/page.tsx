import type { Metadata } from "next";
import { createServerSupabaseClient } from "../../../lib/supabase-server";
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
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id ?? null;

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
    supabase.from("project_repos").select("id,repo_full_name,project_id,pushed_at"),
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
  const listed = projects.map((project) => ({
    ...project,
    owner_label: ownerLabel(profileById.get(project.owner_id), project.owner_id === userId),
    labels: (labelsByProject.get(project.id) ?? []).sort((a, b) => a.localeCompare(b))
  }));
  const ownIds = new Set(projects.filter((p) => p.owner_id === userId).map((p) => p.id));
  const myRepos = (reposRes.data ?? [])
    .filter((r) => ownIds.has(r.project_id))
    .map((r) => ({ id: r.id as string, repo_full_name: r.repo_full_name as string }))
    .filter((r) => r.repo_full_name.split("/").length === 2);

  const repoActivity: Record<string, string> = {};
  for (const r of reposRes.data ?? []) {
    const pushed = r.pushed_at as string | null;
    if (!pushed) continue;
    const current = repoActivity[r.project_id];
    if (!current || pushed > current) repoActivity[r.project_id] = pushed;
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
