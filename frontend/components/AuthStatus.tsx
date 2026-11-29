"use client";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase-client";

export function AuthStatus() {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) {
        setLabel(null);
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
      const name = (profile?.display_name as string | null)?.trim();
      setLabel(name || user.email || "Account");
    }
    load();
  }, []);
  if (!label) return null;
  return (
    <span style={{ marginLeft: "auto", display: "inline-flex", gap: 10, alignItems: "center" }}>
      <span className="tag tag-neutral">{label}</span>
      <button
        className="btn btn-ghost"
        onClick={async () => {
          const supabase = createClient();
          await supabase.auth.signOut();
          window.location.href = "/";
        }}
      >
        Logout
      </button>
    </span>
  );
}
