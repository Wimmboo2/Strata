"use client";
import { useMemo, useState } from "react";
import type { ProjectStatus } from "../lib/types";
import { relativeTime } from "../lib/format";
import { CountUp } from "./CountUp";
import { SortDropdown } from "./SortDropdown";
import { StatusBadge } from "./StatusBadge";

type PreviewProject = {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  labels: string[];
  created_at: string;
  updated_at: string;
};

const PROJECTS: PreviewProject[] = [
  {
    id: "shelf",
    name: "shelf",
    description: "A reading list that stays on one page.",
    status: "building",
    labels: ["reading"],
    created_at: "2026-03-02T10:00:00.000Z",
    updated_at: "2026-11-20T10:00:00.000Z"
  },
  {
    id: "kiln",
    name: "kiln",
    description: "Notes from a ceramics class, finished last spring.",
    status: "finished",
    labels: ["craft"],
    created_at: "2025-11-12T10:00:00.000Z",
    updated_at: "2026-04-18T10:00:00.000Z"
  },
  {
    id: "ferry",
    name: "ferry",
    description: "A timetable scraper, paused while the source site changed.",
    status: "paused",
    labels: ["side-project"],
    created_at: "2026-01-08T10:00:00.000Z",
    updated_at: "2026-08-01T10:00:00.000Z"
  }
];

const TABS: { value: ProjectStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "building", label: "Building" },
  { value: "finished", label: "Finished" },
  { value: "paused", label: "Paused" }
];

const SORTS: { value: string; label: string }[] = [
  { value: "updated", label: "Recently updated" },
  { value: "created", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A-Z" },
  { value: "name_desc", label: "Name Z-A" }
];

export function DashboardPreview() {
  const [status, setStatus] = useState<ProjectStatus | "">("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");

  const counts = useMemo(
    () => ({
      building: PROJECTS.filter((p) => p.status === "building").length,
      finished: PROJECTS.filter((p) => p.status === "finished").length,
      paused: PROJECTS.filter((p) => p.status === "paused").length
    }),
    []
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = PROJECTS.filter((p) => !status || p.status === status).filter((p) => {
      if (!needle) return true;
      return (p.name + " " + p.description + " " + p.labels.join(" ")).toLowerCase().includes(needle);
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sort) {
        case "created":
          return b.created_at.localeCompare(a.created_at);
        case "oldest":
          return a.created_at.localeCompare(b.created_at);
        case "name":
          return a.name.localeCompare(b.name);
        case "name_desc":
          return b.name.localeCompare(a.name);
        default:
          return b.updated_at.localeCompare(a.updated_at);
      }
    });
    return sorted;
  }, [status, query, sort]);

  return (
    <div>
      <div className="preview-stats" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-kicker">Building</div>
          <div className="stat-number">
            <CountUp value={counts.building} />
          </div>
        </div>
        <div className="card">
          <div className="card-kicker">Finished</div>
          <div className="stat-number">
            <CountUp value={counts.finished} />
          </div>
        </div>
        <div className="card">
          <div className="card-kicker">Paused</div>
          <div className="stat-number">
            <CountUp value={counts.paused} />
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "inline-flex", background: "var(--color-surface)", borderRadius: 999, padding: 4, gap: 2 }} role="tablist" aria-label="Filter by status">
          {TABS.map((t) => (
            <button
              key={t.label}
              type="button"
              className="status-tab"
              role="tab"
              aria-selected={status === t.value}
              onClick={() => setStatus(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input className="input" style={{ maxWidth: 220 }} placeholder="Find a repo" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find a repo" />
        <SortDropdown value={sort} options={SORTS} onChange={setSort} ariaLabel="Sort projects" />
      </div>
      <div style={{ marginBottom: 12 }}>
        <span className="card-meta" style={{ marginTop: 0 }}>
          {visible.length + " project" + (visible.length === 1 ? "" : "s")}
        </span>
      </div>
      {visible.length === 0 ? (
        <div className="card">
          <div className="card-title">No matching repos</div>
          <p className="card-body">No name, description, or label matches that search.</p>
        </div>
      ) : (
        <div className="preview-grid">
          {visible.map((p) => (
            <div key={p.id} className="card">
              <div className="card-title" style={{ marginTop: 0 }}>
                {p.name}
              </div>
              <p className="card-body">{p.description}</p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                {p.labels.map((name) => (
                  <span key={name} className="tag tag-neutral">{name}</span>
                ))}
              </div>
              <div className="card-meta" style={{ marginTop: 8 }}>Yours</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
                <StatusBadge status={p.status} />
                <span className="card-meta" style={{ marginTop: 0 }}>Pushed {relativeTime(p.updated_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
