import { createServerSupabaseClient, getServerUser } from "../../lib/supabase-server";
import { SignInPrompt } from "../../components/SignInPrompt";
import { MissingConfig } from "../../components/MissingConfig";

export default async function Loading() {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const user = await getServerUser();
  if (!user) {
    return (
      <SignInPrompt
        heading="Sign in to open settings"
        title="Settings stay on your account"
        body="Create an account or sign in to change your name, GitHub link, or password."
      />
    );
  }
  return (
    <div>
      <div className="skeleton skeleton-line" style={{ width: 90, height: 13, marginBottom: 16 }} />
      <div className="skeleton skeleton-line" style={{ width: 180, height: 38, marginBottom: 22, borderRadius: 14 }} />
      <div className="skeleton skeleton-card" style={{ maxWidth: 520, height: 260, marginBottom: 18 }} />
    </div>
  );
}
