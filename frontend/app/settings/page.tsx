import type { Metadata } from "next";
import { createServerSupabaseClient } from "../../lib/supabase-server";
import { SignInPrompt } from "../../components/SignInPrompt";
import { SettingsClient } from "../../components/SettingsClient";

export async function generateMetadata(): Promise<Metadata> {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { title: "Sign in" };
  return { title: "Settings" };
}

export default async function SettingsPage() {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return (
      <SignInPrompt
        heading="Sign in to open settings"
        title="Settings stay on your account"
        body="Create an account or sign in to change your name, GitHub link, or password."
      />
    );
  }
  return <SettingsClient />;
}
