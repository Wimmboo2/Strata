import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy"
};

export default function PrivacyPage() {
  return (
    <div>
      <p className="kicker">Privacy</p>
      <h1>What Strata stores</h1>
      <p>Strata is a personal project tracker. This page says what the app keeps and who can see it.</p>
      <h2>Your account</h2>
      <p>Registration stores your email and password. The password is kept by the sign-in service and is not shown back to you. You can also save a display name and a GitHub profile link, and you can change those on the settings page.</p>
      <h2>Your projects</h2>
      <p>When you add a repo, Strata stores the project name, description, status, and labels you set. Sync copies public commits, pull requests, and issues from GitHub so the project page can load without asking GitHub every time.</p>
      <h2>Who can see it</h2>
      <p>Logged-out visitors cannot read projects. There is no public project list. A signed-in member can open Everyone on the dashboard and see projects other people track, including the owner's display name or GitHub username.</p>
      <h2>Deleting an account</h2>
      <p>Settings can delete the signed-in account. That removes the profile and the projects on it, including labels, linked repos, and synced activity. Sign out from the nav when you are done on a shared computer.</p>
    </div>
  );
}
