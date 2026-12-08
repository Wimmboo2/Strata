export const PENDING_PROFILE_KEY = "strata-pending-profile";

const GITHUB_USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export function githubUsernameFromUrl(input: string): string | null {
  try {
    const u = new URL(input.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length !== 1) return null;
    return GITHUB_USERNAME_RE.test(parts[0]) ? parts[0] : null;
  } catch {
    return null;
  }
}

export function readPendingProfile(): { githubUrl: string; displayName: string | null } | null {
  try {
    const raw = localStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { githubUrl?: unknown; displayName?: unknown };
    if (typeof parsed.githubUrl !== "string" || !parsed.githubUrl) return null;
    return {
      githubUrl: parsed.githubUrl,
      displayName: typeof parsed.displayName === "string" ? parsed.displayName : null
    };
  } catch {
    return null;
  }
}

export function clearPendingProfile(): void {
  try {
    localStorage.removeItem(PENDING_PROFILE_KEY);
  } catch {
    // Storage unavailable; the pending entry simply stays unread.
  }
}
