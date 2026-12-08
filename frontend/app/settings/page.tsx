import type { Metadata } from "next";
import { createServerSupabaseClient, getServerProfile, getServerUser } from "../../lib/supabase-server";
import { SignInPrompt } from "../../components/SignInPrompt";
import { SettingsClient } from "../../components/SettingsClient";
import { MissingConfig } from "../../components/MissingConfig";

export async function generateMetadata(): Promise<Metadata> {
  const supabase = createServerSupabaseClient();
  if (!supabase) return { title: "Setup" };
  const user = await getServerUser();
  if (!user) return { title: "Sign in" };
  return { title: "Settings" };
}

export default async function SettingsPage() {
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
  const profile = await getServerProfile(user.id);
  return (
    <SettingsClient
      initialEmail={user.email ?? ""}
      initialDisplayName={profile?.display_name ?? ""}
      initialGithubUrl={profile?.github_profile_url ?? ""}
    />
  );
}
