"use client";
import { useState, type ReactNode } from "react";
import { relativeTime } from "../lib/format";
import type { ActivityItem, CommitItem, IssueItem, PullRequestItem } from "../lib/types";
import { SafeLink } from "./SafeLink";

export type { CommitItem, IssueItem, PullRequestItem };

const INITIAL = 5;

function stateTagClass(state: string) {
  if (state === "open") return "tag tag-accent-2";
  if (state === "merged") return "tag tag-accent";
  return "tag tag-neutral";
}

function firstName(message: string) {
  return message.split("\n")[0];
}

type Props =
  | { kind: "commit"; items: CommitItem[] }
  | { kind: "pr"; items: PullRequestItem[] }
  | { kind: "issue"; items: IssueItem[] };

function Row({ borderTop, children }: { borderTop: string; children: ReactNode }) {
  return <div style={{ padding: "14px 22px", borderTop, overflowWrap: "anywhere" }}>{children}</div>;
}

function CommitRow({ item, borderTop, showKind }: { item: CommitItem; borderTop: string; showKind: boolean }) {
  return (
    <Row borderTop={borderTop}>
      {showKind ? <><span className="tag tag-neutral">commit</span>{" "}</> : null}
      <SafeLink href={item.url}>{firstName(item.message)}</SafeLink>{" "}
      {item.source === "manual" ? <span className="tag tag-neutral" title="Saved without Sync or a GitHub webhook, so it has not been checked against GitHub.">unverified</span> : null}
      <div className="card-meta" style={{ marginTop: 2 }} suppressHydrationWarning>
        {(item.author_login ?? "unknown author") + ", " + relativeTime(item.committed_at)}
      </div>
    </Row>
  );
}

function TicketRow({
  item,
  borderTop,
  showKind,
  label
}: {
  item: PullRequestItem | IssueItem;
  borderTop: string;
  showKind: boolean;
  label: string;
}) {
  return (
    <Row borderTop={borderTop}>
      {showKind ? <><span className="tag tag-neutral">{label}</span>{" "}</> : null}
      <SafeLink href={item.url}>{"#" + item.github_number + " " + item.title}</SafeLink>{" "}
      <span className={stateTagClass(item.state)}>{item.state}</span>{" "}
      {item.source === "manual" ? <span className="tag tag-neutral" title="Saved without Sync or a GitHub webhook, so it has not been checked against GitHub.">unverified</span> : null}
      <div className="card-meta" style={{ marginTop: 2 }} suppressHydrationWarning>
        {(item.author_login ?? "unknown author") + ", " + relativeTime(item.updated_at_github)}
      </div>
    </Row>
  );
}

export function ActivityTimeline({ items }: { items: ActivityItem[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, INITIAL);
  const hiddenCount = items.length - INITIAL;
  if (items.length === 0) return null;
  return (
    <>
      <div className="card" style={{ padding: 0 }}>
        {visible.map((item, idx) => {
          const borderTop = idx === 0 ? "none" : "1px solid var(--color-divider)";
          if (item.kind === "commit") return <CommitRow key={"commit-" + item.data.id} item={item.data} borderTop={borderTop} showKind />;
          return (
            <TicketRow
              key={item.kind + "-" + item.data.id}
              item={item.data}
              borderTop={borderTop}
              showKind
              label={item.kind === "pull_request" ? "pull request" : "issue"}
            />
          );
        })}
      </div>
      {hiddenCount > 0 ? (
        <button type="button" className="btn btn-ghost" style={{ justifySelf: "start" }} onClick={() => setExpanded((e) => !e)}>
          {expanded ? "Show less" : "Show more (" + hiddenCount + ")"}
        </button>
      ) : null}
    </>
  );
}

export function ActivityList(props: Props) {
  const [expanded, setExpanded] = useState(false);
  const items = props.items;
  const visible = expanded ? items : items.slice(0, INITIAL);
  const hiddenCount = items.length - INITIAL;
  return (
    <>
      <div className="card" style={{ padding: 0 }}>
        {visible.map((row, idx) => {
          const borderTop = idx === 0 ? "none" : "1px solid var(--color-divider)";
          if (props.kind === "commit") {
            const commit = row as CommitItem;
            return <CommitRow key={commit.id || commit.github_sha} item={commit} borderTop={borderTop} showKind={false} />;
          }
          const ticket = row as PullRequestItem | IssueItem;
          return (
            <TicketRow
              key={ticket.id || String(ticket.github_number)}
              item={ticket}
              borderTop={borderTop}
              showKind={false}
              label=""
            />
          );
        })}
      </div>
      {hiddenCount > 0 ? (
        <button type="button" className="btn btn-ghost" style={{ justifySelf: "start" }} onClick={() => setExpanded((e) => !e)}>
          {expanded ? "Show less" : "Show more (" + hiddenCount + ")"}
        </button>
      ) : null}
    </>
  );
}
