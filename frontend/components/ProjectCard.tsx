"use client";
import Link from "next/link";
import type { Project, ProjectStatus } from "../lib/types";
import { relativeTime } from "../lib/format";
import { StatusPicker } from "./StatusPicker";

export function ProjectCard({
  project,
  editable,
  ownerLabel,
  repoName,
  labels,
  lastActivity,
  onStatusChange
}: {
  project: Project;
  editable: boolean;
  ownerLabel: string;
  repoName: string | null;
  labels: string[];
  lastActivity: string | null;
  onStatusChange?: (next: ProjectStatus) => void;
}) {
  return (
    <div className="card card-clickable">
      <Link
        className="card-cover"
        href={"/projects/" + project.id}
        aria-label={"Open " + (repoName || project.name)}
        onKeyDown={(event) => {
          if (event.key !== " ") return;
          event.preventDefault();
          event.currentTarget.click();
        }}
      />
      <div className="card-title">{project.name}</div>
      {repoName ? <div className="card-repo">{repoName}</div> : null}
      {project.description ? <p className="card-body">{project.description}</p> : null}
      {labels.length > 0 ? (
        <div className="card-labels">
          {labels.map((name) => (
            <span key={name} className="tag tag-neutral">{name}</span>
          ))}
        </div>
      ) : null}
      <div className="card-status-row">
        <span className="card-controls">
          <StatusPicker projectId={project.id} status={project.status} editable={editable} onChange={onStatusChange} />
        </span>
        <span className="tag tag-neutral">{ownerLabel}</span>
        {lastActivity ? (
          <span className="card-meta" style={{ marginTop: 0 }} suppressHydrationWarning>
            Pushed {relativeTime(lastActivity)}
          </span>
        ) : null}
      </div>
    </div>
  );
}
