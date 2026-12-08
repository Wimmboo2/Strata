"use client";
import { useEffect, useState } from "react";

export function AuthStatus({ initialLabel }: { initialLabel: string }) {
  const [label, setLabel] = useState(initialLabel);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setLabel(initialLabel);
  }, [initialLabel]);

  useEffect(() => {
    function onProfileUpdated(event: Event) {
      const detail = (event as CustomEvent<{ label?: string }>).detail;
      if (detail?.label) {
        setLabel(detail.label);
      }
    }
    window.addEventListener("strata-profile-updated", onProfileUpdated);
    return () => {
      window.removeEventListener("strata-profile-updated", onProfileUpdated);
    };
  }, []);

  return (
    <span className="nav-account">
      <span className="tag tag-neutral" title={label}>{label}</span>
      <button
        type="button"
        className="btn btn-ghost"
        disabled={signingOut}
        onClick={async () => {
          if (signingOut) return;
          setSigningOut(true);
          try {
            const { createClient } = await import("../lib/supabase-client");
            const supabase = createClient();
            await supabase.auth.signOut();
          } finally {
            window.location.href = "/";
          }
        }}
      >
        {signingOut ? "Logging out" : "Logout"}
      </button>
    </span>
  );
}
