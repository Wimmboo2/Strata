"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-client";
import type { ProjectStatus } from "../lib/types";
import { DropdownMenu } from "./DropdownMenu";

const OPTIONS: ProjectStatus[] = ["building", "finished", "paused"];
const tone: Record<ProjectStatus, string> = {
  building: "tag-accent",
  finished: "tag-accent-2",
  paused: "tag-neutral"
};

export function StatusPicker({
  projectId,
  status,
  editable,
  onChange
}: {
  projectId: string;
  status: ProjectStatus;
  editable: boolean;
  onChange?: (next: ProjectStatus) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState(status);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setLocal(status);
  }, [status]);

  function toggle() {
    if (busy) return;
    setOpen((o) => !o);
  }

  async function pick(next: ProjectStatus) {
    setOpen(false);
    if (next === local || busy) return;
    const previous = local;
    setBusy(true);
    setError(null);
    setLocal(next);
    onChange?.(next);
    try {
      const supabase = createClient();
      const { data, error: updateError } = await supabase
        .from("projects")
        .update({ status: next, updated_at: new Date().toISOString() })
        .eq("id", projectId)
        .select("id");
      if (updateError || !data?.length) {
        setLocal(previous);
        onChange?.(previous);
        setError(updateError?.message ? "Could not save the status. " + updateError.message : "Could not save the status.");
        return;
      }
      router.refresh();
    } catch (err) {
      setLocal(previous);
      onChange?.(previous);
      setError(err instanceof Error ? "Could not save the status. " + err.message : "Could not save the status.");
    } finally {
      setBusy(false);
    }
  }

  if (!editable) {
    return <span className={"tag " + tone[local]}>{local}</span>;
  }

  return (
    <span className="dropdown-wrap">
      <button
        ref={triggerRef}
        type="button"
        className={"tag chip-btn " + tone[local]}
        onClick={toggle}
        disabled={busy}
        aria-label="Change status"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {local}
      </button>
      <DropdownMenu open={open} anchorRef={triggerRef} onClose={() => setOpen(false)} role="menu" minWidth={200}>
        {OPTIONS.map((s) => (
          <button
            key={s}
            type="button"
            role="menuitemradio"
            aria-checked={s === local}
            className="chip-btn dropdown-item"
            onClick={() => pick(s)}
          >
            <span className={"tag " + tone[s]}>{s}</span>
            {s === local ? <span className="card-meta" style={{ marginTop: 0 }}>current</span> : null}
          </button>
        ))}
      </DropdownMenu>
      {error ? <span className="form-error" role="alert" style={{ flexBasis: "100%" }}>{error}</span> : null}
    </span>
  );
}
