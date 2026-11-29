"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-client";
import { fetchPublicRepo, GithubRequestError } from "../lib/github-public";
import { importChosenRepos, linkRepoToProject } from "../lib/github-sync";
import { parseRepoInput } from "../lib/urls";

export function AddRepoForm({ userId, projectId }: { userId: string; projectId?: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const fullName = parseRepoInput(value);
    if (!fullName) {
      setError("Use a GitHub repo link, like https://github.com/owner/repo.");
      return;
    }
    setBusy(true);
    try {
      const repo = await fetchPublicRepo(fullName);
      const supabase = createClient();
      if (projectId) {
        const result = await linkRepoToProject(supabase, userId, projectId, repo);
        if (result === "exists") {
          setError("That repo is already linked to one of your projects.");
          return;
        }
        setNotice("Linked " + repo.full_name + ".");
      } else {
        const result = await importChosenRepos(supabase, userId, [repo]);
        if (result.failed.length > 0) {
          setError(result.failed.map((item) => item.name + ": " + item.message).join(" "));
          return;
        }
        if (result.added === 0) {
          setError(result.skipped > 0 ? "That repo is already in your projects." : "Could not add that repo.");
          return;
        }
        setNotice("Added " + repo.full_name + ".");
      }
      setValue("");
      router.refresh();
    } catch (err) {
      setError(err instanceof GithubRequestError ? err.message : err instanceof Error ? err.message : "Could not add that repo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="repo-add" onSubmit={onSubmit}>
      <label className="card-meta" htmlFor={projectId ? "link-repo-url" : "add-repo-url"} style={{ marginTop: 0 }}>
        {projectId ? "Link a repo" : "Add one repo"}
      </label>
      <input
        id={projectId ? "link-repo-url" : "add-repo-url"}
        className="input repo-url"
        placeholder="https://github.com/owner/repo"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={projectId ? "Link a repo by URL" : "Add one repo by URL"}
      />
      <button className="btn btn-secondary" type="submit" disabled={busy}>{busy ? "Adding" : projectId ? "Link repo" : "Add repo"}</button>
      {error ? <p className="form-error" role="alert" style={{ margin: 0, flexBasis: "100%" }}>{error}</p> : null}
      {notice ? <p className="card-meta" style={{ margin: 0, flexBasis: "100%" }}>{notice}</p> : null}
    </form>
  );
}
