import { isValidRepoFullName } from "./urls";

export type PublicRepo = {
  full_name: string;
  name: string;
  description: string;
  fork: boolean;
  archived: boolean;
  pushed_at: string | null;
};

export class GithubRequestError extends Error {
  rateLimited: boolean;
  constructor(message: string, rateLimited: boolean) {
    super(message);
    this.name = "GithubRequestError";
    this.rateLimited = rateLimited;
  }
}

export function githubErrorMessage(status: number, remaining: string | null, reset: string | null): string {
  const rateLimited = status === 429 || remaining === "0";
  if (!rateLimited) return "GitHub responded " + status + ".";
  if (reset && /^\d+$/.test(reset)) {
    const when = new Date(Number(reset) * 1000);
    const clock = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return "GitHub rate limit reached. Try again after " + clock + ".";
  }
  return "GitHub rate limit reached. Wait a few minutes, then try again.";
}

export function nextPageFromLink(link: string | null): number | null {
  if (!link) return null;
  const match = /<[^>]*[?&]page=(\d+)[^>]*>;\s*rel="next"/.exec(link);
  return match ? Number(match[1]) : null;
}

function asRepo(row: unknown): PublicRepo | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  if (typeof r.full_name !== "string" || typeof r.name !== "string") return null;
  if (!isValidRepoFullName(r.full_name)) return null;
  return {
    full_name: r.full_name.toLowerCase(),
    name: r.name,
    description: typeof r.description === "string" ? r.description : "",
    fork: r.fork === true,
    archived: r.archived === true,
    pushed_at: typeof r.pushed_at === "string" ? r.pushed_at : null
  };
}

async function githubError(res: Response): Promise<GithubRequestError> {
  const remaining = res.headers.get("x-ratelimit-remaining");
  const message = githubErrorMessage(res.status, remaining, res.headers.get("x-ratelimit-reset"));
  return new GithubRequestError(message, res.status === 429 || remaining === "0");
}

const GH_HEADERS = { Accept: "application/vnd.github+json" };
const GH_TIMEOUT_MS = 15_000;

async function fetchGithub(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GH_TIMEOUT_MS);
  try {
    return await fetch(url, { headers: GH_HEADERS, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new GithubRequestError("GitHub took too long to respond. Check your connection and try again.", false);
    }
    throw new GithubRequestError("Could not reach GitHub. Check your connection and try again.", false);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPublicRepoPage(username: string, page: number): Promise<{ repos: PublicRepo[]; nextPage: number | null }> {
  const url = "https://api.github.com/users/" + encodeURIComponent(username) + "/repos?per_page=30&sort=updated&page=" + page;
  const res = await fetchGithub(url);
  if (!res.ok) throw await githubError(res);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) throw new GithubRequestError("GitHub returned an unexpected repo list.", false);
  const repos = data.map(asRepo).filter((repo): repo is PublicRepo => repo !== null);
  return { repos, nextPage: nextPageFromLink(res.headers.get("link")) };
}

export async function fetchPublicRepo(fullName: string): Promise<PublicRepo> {
  if (!isValidRepoFullName(fullName)) {
    throw new GithubRequestError("Use a GitHub repo link, like https://github.com/owner/repo.", false);
  }
  const res = await fetchGithub("https://api.github.com/repos/" + fullName);
  if (res.status === 404) throw new GithubRequestError("GitHub could not find that repo.", false);
  if (!res.ok) throw await githubError(res);
  const repo = asRepo(await res.json());
  if (!repo) throw new GithubRequestError("GitHub returned an unexpected repo.", false);
  return repo;
}
