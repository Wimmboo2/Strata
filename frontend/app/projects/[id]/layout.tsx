import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "../../../lib/supabase-server";

export default async function ProjectLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const supabase = createServerSupabaseClient();
  if (!supabase) return children;
  const { data: userData } = await supabase.auth.getUser();
  // A loading.js on this segment starts the response at 200, so the missing-project
  // check lives in this layout, which renders before that fallback.
  if (userData.user) {
    const { data: project } = await supabase.from("projects").select("id").eq("id", params.id).maybeSingle();
    if (!project) notFound();
  }
  return children;
}
