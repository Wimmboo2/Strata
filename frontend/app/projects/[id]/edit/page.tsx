"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../../lib/supabase-client";
import { Select } from "../../../../components/Select";
import { BackLink } from "../../../../components/BackLink";

function labelNames(value: string) {
  return value.split(",").map((name) => name.trim()).filter(Boolean);
}

const STATUS_OPTIONS = [
  { value: "building", label: "building" },
  { value: "finished", label: "finished" },
  { value: "paused", label: "paused" }
];

export default function EditProjectPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"building" | "finished" | "paused">("building");
  const [labels, setLabels] = useState("");
  const [labelDraft, setLabelDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient();
        const { data: project, error: pError } = await supabase.from("projects").select("*").eq("id", params.id).single();
        if (pError) throw pError;
        setName(project.name);
        setDescription(project.description ?? "");
        setStatus(project.status);
        const { data: labelRows } = await supabase.from("labels").select("*").eq("project_id", params.id);
        setLabels((labelRows ?? []).map((r: { name: string }) => r.name).join(", "));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Load failed");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.id]);

  function addLabel() {
    const clean = labelDraft.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 30);
    if (!clean || labelNames(labels).includes(clean)) {
      setLabelDraft("");
      return;
    }
    setLabels([...labelNames(labels), clean].join(", "));
    setLabelDraft("");
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const supabase = createClient();
      const { error: uError } = await supabase.from("projects").update({ name, description, status, updated_at: new Date().toISOString() }).eq("id", params.id);
      if (uError) throw uError;
      await supabase.from("labels").delete().eq("project_id", params.id);
      const names = labels.split(",").map((s) => s.trim()).filter(Boolean);
      if (names.length > 0) {
        const { error: lError } = await supabase.from("labels").insert(names.map((n) => ({ project_id: params.id, name: n })));
        if (lError) throw lError;
      }
      router.push("/projects/" + params.id);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    setDeleting(true);
    setError(null);
    const supabase = createClient();
    const { data, error: deleteError } = await supabase.from("projects").delete().eq("id", params.id).select("id");
    if (deleteError || !data?.length) {
      setDeleting(false);
      setError(deleteError?.message ? "Could not delete the project. " + deleteError.message : "Could not delete the project.");
      return;
    }
    router.push("/projects");
    router.refresh();
  }

  if (loading) {
    return (
      <div>
        <div className="skeleton skeleton-line" style={{ width: 110, height: 13, marginBottom: 16 }} />
        <div className="skeleton skeleton-line" style={{ width: 200, height: 38, marginBottom: 22, borderRadius: 14 }} />
        <div className="skeleton skeleton-card" style={{ maxWidth: 520 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ marginBottom: 18 }}>
              <div className="skeleton skeleton-line" style={{ width: 90, height: 11, marginBottom: 10 }} />
              <div className="skeleton skeleton-line" style={{ width: "100%", height: 36 }} />
            </div>
          ))}
          <div className="skeleton skeleton-line" style={{ width: 120, height: 38 }} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackLink />
      <p className="kicker">Edit entry</p>
      <h1>Edit project</h1>
      <div className="card">
        <form onSubmit={onSave}>
          <div className="field"><label htmlFor="ename">Project name</label><input id="ename" className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="field"><label htmlFor="edesc">Description</label><textarea id="edesc" className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="field">
            <label id="estatus-label" htmlFor="estatus">Status</label>
            <Select
              id="estatus"
              labelId="estatus-label"
              value={status}
              options={STATUS_OPTIONS}
              onChange={(next) => setStatus(next as typeof status)}
            />
          </div>
          <div className="field">
            <label htmlFor="elabels">Labels</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {labelNames(labels).map((name) => (
                <button
                  key={name}
                  type="button"
                  className="tag tag-neutral chip-btn"
                  onClick={() => setLabels(labelNames(labels).filter((item) => item !== name).join(", "))}
                >
                  {name} {"\u00d7"}
                </button>
              ))}
            </div>
            <span style={{ display: "flex", gap: 6 }}>
              <input
                id="elabels"
                className="input"
                value={labelDraft}
                onChange={(e) => setLabelDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addLabel();
                  }
                }}
                placeholder="Add label"
              />
              <button className="btn btn-secondary" type="button" onClick={addLabel}>Add</button>
            </span>
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button className="btn btn-primary" type="submit" disabled={saving || deleting}>{saving ? "Saving" : "Save"}</button>
            {confirmingDelete ? null : (
              <button className="btn btn-secondary" type="button" onClick={() => { setError(null); setConfirmingDelete(true); }}>Delete project</button>
            )}
          </div>
          {confirmingDelete ? (
            <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
              <p className="card-body" style={{ margin: 0 }}>This deletes the project, its labels, linked repos, and synced activity. You cannot undo it.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn btn-secondary" type="button" onClick={onDelete} disabled={deleting}>{deleting ? "Deleting" : "Delete this project"}</button>
                <button className="btn btn-ghost" type="button" onClick={() => setConfirmingDelete(false)} disabled={deleting}>Cancel</button>
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
