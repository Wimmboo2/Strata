import { createServerSupabaseClient, getServerUser } from "../../../lib/supabase-server";
import { SignInPrompt } from "../../../components/SignInPrompt";
import { MissingConfig } from "../../../components/MissingConfig";

export default async function Loading() {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const user = await getServerUser();
  if (!user) {
    return (
      <SignInPrompt
        heading="Sign in to see projects"
        title="Your projects are private"
        body="Create an account or sign in. Strata does not show a public project list."
      />
    );
  }
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="skeleton skeleton-line" style={{ width: 120, height: 14 }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "grid", gap: 8 }}>
          <div className="skeleton skeleton-line" style={{ width: 240, height: 38, borderRadius: 14 }} />
          <div className="skeleton skeleton-line" style={{ width: 180, height: 14 }} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <div className="skeleton skeleton-line" style={{ width: 78, height: 24 }} />
          <div className="skeleton skeleton-line" style={{ width: 64, height: 24 }} />
        </div>
      </div>
      <div className="grid-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton skeleton-card">
            <div className="skeleton skeleton-line" style={{ width: 80, height: 11, marginBottom: 12 }} />
            <div className="skeleton skeleton-line" style={{ width: 52, height: 30, marginBottom: 10, borderRadius: 12 }} />
            <div className="skeleton skeleton-line" style={{ width: "75%", height: 12 }} />
          </div>
        ))}
      </div>
      <div className="skeleton skeleton-card" style={{ height: 180 }} />
    </div>
  );
}
