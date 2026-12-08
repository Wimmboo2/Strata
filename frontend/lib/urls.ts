const REPO_FULL_NAME_RE = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/;

/** True only for strings shaped like `owner/repo` with safe characters. */
export function isValidRepoFullName(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase();
  if (!REPO_FULL_NAME_RE.test(normalized)) return false;
  const [owner, repo] = normalized.split("/");
  if (owner === "." || owner === ".." || repo === "." || repo === "..") return false;
  return true;
}

/**
 * Allowlist-based URL validation using real URL parsing. Only
 * https://github.com/... links pass. Returns null for unsafe schemes
 * (javascript:, data:, ...), non-GitHub hosts, and unparseable input.
 */
export function safeGithubUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.hostname.toLowerCase() !== "github.com") return null;
  if (!parsed.pathname || parsed.pathname === "/") return null;
  parsed.hash = "";
  return parsed.toString();
}

/** Repository page link, or null when the identifier is not a valid repo name. */
export function repoPageUrl(repoFullName: string): string | null {
  if (!isValidRepoFullName(repoFullName)) return null;
  return "https://github.com/" + repoFullName.trim().toLowerCase();
}

/** Accepts owner/repo or a github.com repo URL. Extra path segments are ignored except .git. */
export function parseRepoInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const bare = trimmed.replace(/\/+$/, "").replace(/\.git$/i, "");
  if (isValidRepoFullName(bare)) return bare.toLowerCase();
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const name = parts[1].replace(/\.git$/i, "");
  const full = (parts[0] + "/" + name).toLowerCase();
  return isValidRepoFullName(full) ? full : null;
}
