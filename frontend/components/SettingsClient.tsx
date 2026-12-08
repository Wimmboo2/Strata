"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase-client";
import { githubUsernameFromUrl } from "../lib/pending-profile";
import { passwordRuleError } from "../lib/password";

export function SettingsClient({
  initialEmail,
  initialDisplayName,
  initialGithubUrl
}: {
  initialEmail?: string;
  initialDisplayName?: string;
  initialGithubUrl?: string;
} = {}) {
  const router = useRouter();
  const hasInitial = initialEmail !== undefined;
  const [ready, setReady] = useState(hasInitial);
  const [authed, setAuthed] = useState(hasInitial);
  const [email, setEmail] = useState(initialEmail ?? "");
  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [githubUrl, setGithubUrl] = useState(initialGithubUrl ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (hasInitial) return;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) {
        setAuthed(false);
        setReady(true);
        return;
      }
      setAuthed(true);
      setEmail(user.email ?? "");
      const { data: profile } = await supabase.from("profiles").select("display_name, github_profile_url").eq("id", user.id).maybeSingle();
      setDisplayName((profile?.display_name as string | null) ?? "");
      setGithubUrl((profile?.github_profile_url as string | null) ?? "");
      setReady(true);
    }
    load();
  }, [hasInitial]);

  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileNotice(null);
    const username = githubUsernameFromUrl(githubUrl);
    if (!username) {
      setProfileError("GitHub profile link must look like https://github.com/username");
      return;
    }
    setSavingProfile(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) throw new Error("You are no longer signed in");
      const trimmedName = displayName.trim();
      const trimmedUrl = githubUrl.trim();
      const row = {
        display_name: trimmedName || null,
        github_profile_url: trimmedUrl,
        github_username: username
      };
      const { data: existing } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
      const { error } = existing
        ? await supabase.from("profiles").update(row).eq("id", user.id)
        : await supabase.from("profiles").insert({ id: user.id, ...row });
      if (error) throw error;
      setDisplayName(trimmedName);
      setGithubUrl(trimmedUrl);
      setProfileNotice("Profile saved.");
      const nextLabel = trimmedName || user.email || "Account";
      window.dispatchEvent(new CustomEvent("strata-profile-updated", { detail: { label: nextLabel } }));
      router.refresh();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingProfile(false);
    }
  }

  async function onSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordNotice(null);
    const rule = passwordRuleError(nextPassword, confirmPassword);
    if (rule) {
      setPasswordError(rule);
      return;
    }
    if (!email) {
      setPasswordError("This account has no email, so the password cannot be checked.");
      return;
    }
    setSavingPassword(true);
    try {
      const supabase = createClient();
      const { error: signError } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
      if (signError) {
        setPasswordError("Current password is wrong.");
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: nextPassword });
      if (error) throw error;
      setCurrentPassword("");
      setNextPassword("");
      setConfirmPassword("");
      setPasswordNotice("Password updated.");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Password update failed");
    } finally {
      setSavingPassword(false);
    }
  }

  async function onDeleteAccount() {
    setDeleteError(null);
    setDeleting(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("You are no longer signed in");
      const { error } = await supabase.rpc("delete_own_account");
      if (error) {
        if (error.code === "28000" || error.code === "42501" || error.code === "PGRST301") {
          throw new Error("You are no longer signed in");
        }
        throw new Error("Could not delete the account");
      }
      await supabase.auth.signOut();
      window.location.assign("/");
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete the account");
      setDeleting(false);
    }
  }

  if (!ready) {
    return (
      <div>
        <div className="skeleton skeleton-line" style={{ width: 90, height: 13, marginBottom: 16 }} />
        <div className="skeleton skeleton-line" style={{ width: 180, height: 38, marginBottom: 22, borderRadius: 14 }} />
        <div className="skeleton skeleton-card" style={{ maxWidth: 520 }} />
      </div>
    );
  }

  if (!authed) {
    return (
      <div>
        <h1>Sign in to open settings</h1>
        <div className="card">
          <div className="card-title">Settings stay on your account</div>
          <p className="card-body">Create an account or sign in to change your name, GitHub link, or password.</p>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn btn-primary" href="/register">Register</Link>
            <Link className="btn btn-secondary" href="/login">Login</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="kicker">Account</p>
      <h1>Settings</h1>
      <div className="card" style={{ maxWidth: 520, marginBottom: 18 }}>
        <form onSubmit={onSaveProfile}>
          <div className="field">
            <div className="card-kicker">Email</div>
            <p className="card-body" style={{ margin: 0 }}>{email}</p>
          </div>
          <div className="field">
            <label htmlFor="s-name">Display name</label>
            <input id="s-name" className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="s-gh">GitHub profile link</label>
            <input id="s-gh" className="input" placeholder="https://github.com/username" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} required />
          </div>
          {profileError ? <p className="form-error" role="alert">{profileError}</p> : null}
          {profileNotice ? <p className="card-meta">{profileNotice}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={savingProfile}>{savingProfile ? "Saving" : "Save profile"}</button>
        </form>
      </div>
      <div className="card" style={{ maxWidth: 520, marginBottom: 18 }}>
        <h2 style={{ fontSize: 25 }}>Password</h2>
        <form onSubmit={onSavePassword}>
          <div className="field">
            <label htmlFor="s-current">Current password</label>
            <input id="s-current" className="input" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="s-next">New password</label>
            <input id="s-next" className="input" type="password" autoComplete="new-password" value={nextPassword} onChange={(e) => setNextPassword(e.target.value)} required minLength={8} aria-describedby="s-next-note" />
            <span id="s-next-note" className="card-meta" style={{ marginTop: 0 }}>At least 8 characters.</span>
          </div>
          <div className="field">
            <label htmlFor="s-confirm">Confirm new password</label>
            <input id="s-confirm" className="input" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
          </div>
          {passwordError ? <p className="form-error" role="alert">{passwordError}</p> : null}
          {passwordNotice ? <p className="card-meta">{passwordNotice}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={savingPassword}>{savingPassword ? "Updating" : "Update password"}</button>
        </form>
      </div>
      <div className="card" style={{ maxWidth: 520 }}>
        <h2 style={{ fontSize: 25 }}>Delete account</h2>
        {confirmingDelete ? (
          <div style={{ display: "grid", gap: 10 }}>
            <p className="card-body" style={{ margin: 0 }}>This deletes your account, profile, and every project on it, including labels, repos, and activity. You cannot undo it.</p>
            {deleteError ? <p className="form-error" role="alert">{deleteError}</p> : null}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn-secondary" type="button" onClick={onDeleteAccount} disabled={deleting}>{deleting ? "Deleting" : "Delete this account"}</button>
              <button className="btn btn-ghost" type="button" onClick={() => { setConfirmingDelete(false); setDeleteError(null); }} disabled={deleting}>Cancel</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-secondary" type="button" onClick={() => { setDeleteError(null); setConfirmingDelete(true); }}>Delete account</button>
        )}
      </div>
    </div>
  );
}
