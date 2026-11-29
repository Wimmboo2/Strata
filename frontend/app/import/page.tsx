import type { Metadata } from "next";
import { createServerSupabaseClient } from "../../lib/supabase-server";
import { AddRepoForm } from "../../components/AddRepoForm";
import { RepoPicker } from "../../components/RepoPicker";
import { MissingConfig } from "../../components/MissingConfig";

export const metadata: Metadata = {
  title: "Choose repos"
};

export default async function ImportPage() {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id ?? null;

  if (!userId) {
    return (
      <div>
        <h1>Sign in to choose repos</h1>
        <div className="card">
          <div className="card-title">Your repos stay on your account</div>
          <p className="card-body">Create an account or sign in before choosing which GitHub repos to track.</p>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a className="btn btn-primary" href="/register">Register</a>
            <a className="btn btn-secondary" href="/login">Login</a>
          </p>
        </div>
      </div>
    );
  }

  const { data: profile } = await supabase.from("profiles").select("github_username").eq("id", userId).maybeSingle();
  const username = (profile?.github_username as string | null) ?? null;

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
