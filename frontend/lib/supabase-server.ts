import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export function hasSupabaseAuthCookie(cookieList: { name: string }[]): boolean {
  return cookieList.some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
}

export function createServerSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const cookieStore = cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component: cookie writes are handled by the client or middleware.
        }
      }
    }
  });
}

export type ServerSupabase = NonNullable<ReturnType<typeof createServerSupabaseClient>>;

/**
 * Request-scoped cached auth lookup.
 *
 * Skips the Supabase Auth round-trip altogether when the request carries no
 * Supabase auth cookie, and shares one lookup across RootLayout, nested
 * layouts, generateMetadata, and the page component.
 */
export const getServerUser = cache(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const cookieStore = cookies();
  if (!hasSupabaseAuthCookie(cookieStore.getAll())) return null;
  const supabase = createServerSupabaseClient();
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
});

/** Request-scoped cached profile lookup for the signed-in user. */
export const getServerProfile = cache(async (userId: string) => {
  const supabase = createServerSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("profiles")
    .select("display_name, github_profile_url, github_username")
    .eq("id", userId)
    .maybeSingle();
  return (data ?? null) as {
    display_name: string | null;
    github_profile_url: string | null;
    github_username: string | null;
  } | null;
});

/**
 * Request-scoped cached project lookup so ProjectLayout, generateMetadata,
 * and ProjectDetailPage share a single database query per request.
 */
export const getServerProject = cache(async (projectId: string) => {
  const supabase = createServerSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase.from("projects").select("*").eq("id", projectId).maybeSingle();
  return data ?? null;
});
