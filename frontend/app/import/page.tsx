import type { Metadata } from "next";
import { createServerSupabaseClient, getServerProfile, getServerUser } from "../../lib/supabase-server";
import { AddRepoForm } from "../../components/AddRepoForm";
import { RepoPicker } from "../../components/RepoPicker";
import { SignInPrompt } from "../../components/SignInPrompt";
import { MissingConfig } from "../../components/MissingConfig";

export const metadata: Metadata = {
  title: "Choose repos"
};

export default async function ImportPage() {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const user = await getServerUser();
  const userId = user?.id ?? null;

  if (!userId) {
    return (
      <SignInPrompt
        heading="Sign in to choose repos"
        title="Your repos stay on your account"
        body="Create an account or sign in before choosing which GitHub repos to track."
      />
    );
  }

  const profile = await getServerProfile(userId);
  const username = profile?.github_username ?? null;

  return (
    <div>
      <p className="kicker">Import</p>
      <h1>Choose repos</h1>
      <p>Pick the public repos you want on your dashboard. Nothing is imported until you say so.</p>
      <RepoPicker username={username} userId={userId} />
      <h2>Or add one link</h2>
      <div className="card">
        <AddRepoForm userId={userId} />
      </div>
    </div>
  );
}
