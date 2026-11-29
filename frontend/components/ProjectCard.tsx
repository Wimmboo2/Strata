"use client";
import type { KeyboardEvent, MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Project, ProjectStatus } from "../lib/types";
import { relativeTime } from "../lib/format";
import { StatusPicker } from "./StatusPicker";

export function ProjectCard({
  project,
  editable,
  ownerLabel,
  labels,
  lastActivity,
  onStatusChange
}: {
  project: Project;
  editable: boolean;
  ownerLabel: string;
  labels: string[];
  lastActivity: string | null;
  onStatusChange?: (next: ProjectStatus) => void;
}) {
  const router = useRouter();

  function onCardClick(e: MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("a, button, input, select, [role='menu']")) return;
    router.push("/projects/" + project.id);
  }

  function onCardKey(e: KeyboardEvent<HTMLDivElement>) {
    if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
      e.preventDefault();
      router.push("/projects/" + project.id);
    }
  }

  return (
    <div
      className="card card-clickable"
      onClick={onCardClick}
      onKeyDown={onCardKey}
      role="link"
      tabIndex={0}
      style={{ cursor: "pointer" }}
    >
      <div className="card-title" style={{ marginTop: 0 }}>
        <Link href={"/projects/" + project.id}>{project.name}</Link>
      </div>
      {project.description ? <p className="card-body">{project.description}</p> : null}
      {labels.length > 0 ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
          {labels.map((name) => (
            <span key={name} className="tag tag-neutral">{name}</span>
          ))}
        </div>
      ) : null}
      <div className="card-meta" style={{ marginTop: 8 }}>{ownerLabel}</div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
        <StatusPicker projectId={project.id} status={project.status} editable={editable} onChange={onStatusChange} />
        {lastActivity ? <span className="card-meta" style={{ marginTop: 0 }}>Pushed {relativeTime(lastActivity)}</span> : null}
      </div>
    </div>
  );
}
