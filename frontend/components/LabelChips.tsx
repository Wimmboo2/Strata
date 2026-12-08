"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-client";
import { DropdownMenu } from "./DropdownMenu";

export function LabelChips({
  projectId,
  labels,
  editable,
  suggestions,
  onChange
}: {
  projectId: string;
  labels: string[];
  editable: boolean;
  suggestions?: string[];
  onChange?: (next: string[]) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState(labels);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocal(labels);
  }, [labels]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  const available = (suggestions ?? []).filter((s) => !local.includes(s));

  function toggle() {
    setOpen((o) => !o);
  }

  async function add(name: string) {
    const clean = name.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 30);
    if (!clean || local.includes(clean) || busy) return;
    const previous = local;
    const next = [...local, clean];
    setBusy(true);
    setError(null);
    setLocal(next);
    setInput("");
    onChange?.(next);
    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase.from("labels").insert({ project_id: projectId, name: clean }).select("name");
      if (insertError || !data?.length) {
        setLocal(previous);
        setInput(clean);
        onChange?.(previous);
        setError(insertError?.message ? "Could not add that label. " + insertError.message : "Could not add that label.");
        return;
      }
      router.refresh();
    } catch (err) {
      setLocal(previous);
      setInput(clean);
      onChange?.(previous);
      setError(err instanceof Error ? "Could not add that label. " + err.message : "Could not add that label.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(name: string) {
    if (busy) return;
    const previous = local;
    const next = local.filter((l) => l !== name);
    setBusy(true);
    setError(null);
    setLocal(next);
    onChange?.(next);
    try {
      const supabase = createClient();
      const { data, error: deleteError } = await supabase.from("labels").delete().eq("project_id", projectId).eq("name", name).select("name");
      if (deleteError || !data?.length) {
        setLocal(previous);
        onChange?.(previous);
        setError(deleteError?.message ? "Could not remove that label. " + deleteError.message : "Could not remove that label.");
        return;
      }
      router.refresh();
    } catch (err) {
      setLocal(previous);
      onChange?.(previous);
      setError(err instanceof Error ? "Could not remove that label. " + err.message : "Could not remove that label.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="dropdown-wrap">
      {local.map((l) => (
        <span key={l} className="tag tag-neutral">{l}</span>
      ))}
      {editable ? (
        <button
          ref={triggerRef}
          type="button"
          className="tag tag-outline chip-btn"
          onClick={toggle}
          aria-label="Edit labels"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          {open ? "close" : "+ labels"}
        </button>
      ) : null}
      <DropdownMenu open={open} anchorRef={triggerRef} onClose={() => setOpen(false)} role="menu" minWidth={260}>
        <div style={{ display: "grid", gap: 8, padding: 4 }}>
          {local.length > 0 ? (
            <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {local.map((l) => (
                <button key={l} type="button" className="tag tag-neutral chip-btn" onClick={() => remove(l)} disabled={busy} title="Remove label">
                  {l} {"\u00d7"}
                </button>
              ))}
            </span>
          ) : (
            <span className="card-meta" style={{ marginTop: 0 }}>No labels yet</span>
          )}
          <span style={{ display: "flex", gap: 6 }}>
            <input
              ref={inputRef}
              className="input"
              style={{ minHeight: 34, padding: "4px 12px", fontSize: 13 }}
              placeholder="Add label"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(input);
                }
              }}
            />
            <button type="button" className="btn btn-secondary" style={{ padding: "6px 14px", minHeight: 34 }} onClick={() => add(input)} disabled={busy}>
              Add
            </button>
          </span>
          {available.length > 0 ? (
            <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {available.slice(0, 8).map((s) => (
                <button key={s} type="button" className="tag tag-outline chip-btn" onClick={() => add(s)} disabled={busy}>
                  {s}
                </button>
              ))}
            </span>
          ) : null}
        </div>
      </DropdownMenu>
      {error ? <span className="form-error" role="alert" style={{ flexBasis: "100%" }}>{error}</span> : null}
    </span>
  );
}
