"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-client";

export function UnlinkRepoButton({ repoId, name }: { repoId: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unlink() {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("project_repos").delete().eq("id", repoId);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {confirming ? (
        <>
          <button className="btn btn-secondary" type="button" onClick={unlink} disabled={busy}>
            {busy ? "Unlinking" : "Unlink " + name}
          </button>
          <button className="btn btn-ghost" type="button" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
        </>
      ) : (
        <button className="btn btn-ghost" type="button" onClick={() => setConfirming(true)}>Unlink repo</button>
      )}
      {error ? <span className="form-error" role="alert">{error}</span> : null}
    </span>
  );
}
