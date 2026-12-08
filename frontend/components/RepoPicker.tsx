"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-client";
import { fetchPublicRepoPage, GithubRequestError, type PublicRepo } from "../lib/github-public";
import { importChosenRepos } from "../lib/github-sync";

function TickBox({
  checked,
  onChange,
  label
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}) {
  return (
    <span className="tick">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span className="tick-face" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="11" height="11">
          <path d="M3.2 8.3 6.3 11.2 12.8 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}

export function RepoPicker({ username, userId }: { username: string | null; userId: string }) {
  const router = useRouter();
  const [repos, setRepos] = useState<PublicRepo[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showExtras, setShowExtras] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  async function load(page: number, append: boolean) {
    if (!username) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPublicRepoPage(username, page);
      setRepos((prev) => {
        const merged = append ? [...prev] : [];
        const seen = new Set(merged.map((repo) => repo.full_name));
        for (const repo of result.repos) {
          if (seen.has(repo.full_name)) continue;
          seen.add(repo.full_name);
          merged.push(repo);
        }
        return merged;
      });
      setNextPage(result.nextPage);
      setLoaded(true);
    } catch (err) {
      setError(err instanceof GithubRequestError ? err.message : err instanceof Error ? err.message : "Could not load repos.");
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchPublicRepoPage(username, 1)
      .then((result) => {
        if (cancelled) return;
        setRepos(result.repos);
        setNextPage(result.nextPage);
        setLoaded(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof GithubRequestError ? err.message : err instanceof Error ? err.message : "Could not load repos.");
        setLoaded(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  const shown = useMemo(
    () => repos.filter((repo) => showExtras || (!repo.fork && !repo.archived)),
    [repos, showExtras]
  );
  const hiddenCount = repos.length - repos.filter((repo) => !repo.fork && !repo.archived).length;
  const chosenShown = useMemo(
    () => shown.filter((repo) => selected.has(repo.full_name)),
    [shown, selected]
  );

  function toggle(fullName: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(fullName)) next.delete(fullName);
      else next.add(fullName);
      return next;
    });
  }

  function selectActive() {
    setSelected(new Set(repos.filter((repo) => !repo.fork && !repo.archived).map((repo) => repo.full_name)));
  }

  async function onImport() {
    if (chosenShown.length === 0 || importing) return;
    setImporting(true);
    setError(null);
    try {
      const supabase = createClient();
      const result = await importChosenRepos(supabase, userId, chosenShown);
      if (result.failed.length > 0) {
        const detail = result.failed.map((item) => item.name + ": " + item.message).join(" ");
        setError((result.added > 0 ? "Imported " + result.added + ". " : "") + detail);
        setImporting(false);
        return;
      }
      if (result.added === 0 && result.skipped > 0) {
        setError("Those repos are already in your projects.");
        setImporting(false);
        return;
      }
      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
      setImporting(false);
    }
  }

  if (!username) {
    return (
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">No GitHub username on this account</div>
        <p className="card-body">Strata cannot list your repos until the account has a GitHub profile link. You can still add one repo by its link below.</p>
      </div>
    );
  }

  return (
    <div className="card" style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <p className="card-body" style={{ margin: 0 }}>Public repos for {username}. Forks and archived repos stay hidden until you ask for them.</p>
        <label className="tick-line">
          <TickBox checked={showExtras} onChange={setShowExtras} />
          Show forks and archived{hiddenCount > 0 ? " (" + hiddenCount + ")" : ""}
        </label>
      </div>
      {error ? (
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
          <p className="form-error" role="alert" style={{ margin: 0 }}>{error}</p>
          {repos.length === 0 ? (
            <button className="btn btn-secondary" type="button" onClick={() => load(1, false)} disabled={loading}>
              {loading ? "Loading" : "Try again"}
            </button>
          ) : null}
        </div>
      ) : null}
      {loading && repos.length === 0 ? <p className="card-meta">Loading public repos…</p> : null}
      {loaded && !error && shown.length === 0 ? <p className="card-body">No public repos to show.</p> : null}
      {shown.length > 0 ? (
        <ul style={{ listStyle: "none", padding: 0, margin: "14px 0", display: "grid", gap: 10 }}>
          {shown.map((repo) => (
            <li key={repo.full_name} className="card-lite">
              <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer" }}>
                <TickBox
                  checked={selected.has(repo.full_name)}
                  onChange={() => toggle(repo.full_name)}
                  label={"Track " + repo.full_name}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="card-title" style={{ margin: 0 }}>{repo.full_name}</div>
                  {repo.description ? <p className="card-body" style={{ margin: "4px 0 0" }}>{repo.description}</p> : null}
                  {repo.fork || repo.archived ? (
                    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                      {repo.fork ? <span className="tag tag-neutral">fork</span> : null}
                      {repo.archived ? <span className="tag tag-neutral">archived</span> : null}
                    </div>
                  ) : null}
                </div>
              </label>
            </li>
          ))}
        </ul>
      ) : null}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: shown.length === 0 ? 14 : 0 }}>
        <button className="btn btn-primary" type="button" onClick={onImport} disabled={importing || chosenShown.length === 0}>
          {importing ? "Importing" : "Import " + chosenShown.length}
        </button>
        <button className="btn btn-secondary" type="button" onClick={selectActive} disabled={repos.length === 0}>Select active</button>
        <button className="btn btn-secondary" type="button" onClick={() => setSelected(new Set())} disabled={chosenShown.length === 0}>Clear</button>
        {nextPage ? (
          <button className="btn btn-secondary" type="button" onClick={() => load(nextPage, true)} disabled={loading}>
            {loading ? "Loading" : "Load more"}
          </button>
        ) : null}
        <Link className="btn btn-ghost" href="/projects">Skip for now</Link>
      </div>
    </div>
  );
}
