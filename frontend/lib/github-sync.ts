"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PublicRepo } from "./github-public";

export interface SyncRepo {
  id: string;
  repo_full_name: string;
}

export async function importChosenRepos(
  supabase: SupabaseClient,
  userId: string,
  repos: PublicRepo[]
): Promise<{ added: number; skipped: number; failed: { name: string; message: string }[] }> {
  const { data: myProjects, error: listError } = await supabase.from("projects").select("id").eq("owner_id", userId);
  if (listError) throw new Error(listError.message);
  const projectIds = (myProjects ?? []).map((p) => p.id as string);
  const existing = new Map<string, { id: string; pushed_at: string | null }>();
  if (projectIds.length > 0) {
    const { data: repoRows, error: repoError } = await supabase.from("project_repos").select("id,repo_full_name,pushed_at").in("project_id", projectIds);
    if (repoError) throw new Error(repoError.message);
    for (const row of repoRows ?? []) {
      existing.set(String(row.repo_full_name).toLowerCase(), { id: row.id as string, pushed_at: (row.pushed_at as string | null) ?? null });
    }
  }

  let added = 0;
  let skipped = 0;
  const failed: { name: string; message: string }[] = [];
  for (const repo of repos) {
    const fullName = repo.full_name.toLowerCase();
    const known = existing.get(fullName);
    if (known) {
      if (repo.pushed_at && repo.pushed_at !== known.pushed_at) {
        await supabase.from("project_repos").update({ pushed_at: repo.pushed_at }).eq("id", known.id);
      }
      skipped++;
      continue;
    }
    const { data: created, error } = await supabase
      .from("projects")
      .insert({
        owner_id: userId,
        name: repo.name || fullName,
        description: repo.description,
        status: "building"
      })
      .select()
      .single();
    if (error || !created) {
      failed.push({ name: repo.full_name, message: error?.message || "Could not create the project." });
      continue;
    }
    const { error: linkError } = await supabase.from("project_repos").insert({
      project_id: created.id,
      repo_full_name: fullName,
      pushed_at: repo.pushed_at
    });
    if (linkError) {
      await supabase.from("projects").delete().eq("id", created.id);
      failed.push({ name: repo.full_name, message: linkError.message });
      continue;
    }
    existing.set(fullName, { id: "", pushed_at: repo.pushed_at });
    added++;
  }
  return { added, skipped, failed };
}

export async function linkRepoToProject(supabase: SupabaseClient, userId: string, projectId: string, repo: PublicRepo): Promise<"added" | "exists"> {
  const fullName = repo.full_name.toLowerCase();
  const { data: owned, error: ownedError } = await supabase.from("projects").select("id").eq("id", projectId).eq("owner_id", userId).maybeSingle();
  if (ownedError) throw new Error(ownedError.message);
  if (!owned) throw new Error("That project is not on your account.");
  const { data: myProjects, error: projectsError } = await supabase.from("projects").select("id").eq("owner_id", userId);
  if (projectsError) throw new Error(projectsError.message);
  const projectIds = (myProjects ?? []).map((p) => p.id as string);
  if (projectIds.length > 0) {
    const { data: rows, error: rowsError } = await supabase.from("project_repos").select("id,repo_full_name").in("project_id", projectIds);
    if (rowsError) throw new Error(rowsError.message);
    if ((rows ?? []).some((row) => String(row.repo_full_name).toLowerCase() === fullName)) return "exists";
  }
  const { error } = await supabase.from("project_repos").insert({
    project_id: projectId,
    repo_full_name: fullName,
    pushed_at: repo.pushed_at
  });
  if (error) throw new Error(error.message);
  return "added";
}
