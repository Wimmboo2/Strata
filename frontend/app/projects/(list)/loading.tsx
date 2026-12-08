import { createServerSupabaseClient, getServerUser } from "../../../lib/supabase-server";
import { SignInPrompt } from "../../../components/SignInPrompt";
import { MissingConfig } from "../../../components/MissingConfig";

export default async function Loading() {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const user = await getServerUser();
  const authed = !!user;
  if (!authed) {
    return (
      <SignInPrompt
        heading="Sign in to see projects"
        title="Your projects are private"
        body="Create an account or sign in. Strata does not show a public project list."
      />
    );
  }
  return (
    <div>
      <div className="skeleton skeleton-line" style={{ width: 120, height: 13, marginBottom: 16 }} />
      <div className="skeleton skeleton-line" style={{ width: 220, height: 38, marginBottom: 22, borderRadius: 14 }} />
      <div className="grid-3" style={{ marginBottom: 18 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton skeleton-card">
            <div className="skeleton skeleton-line" style={{ width: 70, height: 10, marginBottom: 14 }} />
            <div className="skeleton skeleton-line" style={{ width: 48, height: 30, borderRadius: 12 }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div className="skeleton skeleton-line" style={{ width: "min(260px, 100%)", height: 40 }} />
        <div className="skeleton skeleton-line" style={{ width: "min(200px, 100%)", height: 40 }} />
        <div className="skeleton skeleton-line" style={{ width: "min(190px, 100%)", height: 40 }} />
      </div>
      <div className="grid-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton skeleton-card">
            <div className="skeleton skeleton-line" style={{ width: "55%", height: 20, marginBottom: 16, borderRadius: 10 }} />
            <div className="skeleton skeleton-line" style={{ width: "80%", height: 12, marginBottom: 8 }} />
            <div className="skeleton skeleton-line" style={{ width: "60%", height: 12, marginBottom: 18 }} />
            <div className="skeleton skeleton-line" style={{ width: 86, height: 24 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
