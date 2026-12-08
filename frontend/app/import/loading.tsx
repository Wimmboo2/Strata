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
        heading="Sign in to choose repos"
        title="Your repos stay on your account"
        body="Create an account or sign in before choosing which GitHub repos to track."
      />
    );
  }
  return (
    <div>
      <div className="skeleton skeleton-line" style={{ width: 80, height: 13, marginBottom: 14 }} />
      <div className="skeleton skeleton-line" style={{ width: 220, height: 38, marginBottom: 18, borderRadius: 14 }} />
      <div className="skeleton skeleton-card" style={{ height: 240, marginBottom: 18 }} />
    </div>
  );
}
