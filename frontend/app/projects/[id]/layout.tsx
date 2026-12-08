import { notFound } from "next/navigation";
import { createServerSupabaseClient, getServerProject, getServerUser } from "../../../lib/supabase-server";

export default async function ProjectLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const supabase = createServerSupabaseClient();
  if (!supabase) return children;
  const user = await getServerUser();
  // A loading.js on this segment starts the response at 200, so the missing-project
  // check lives in this layout, which renders before that fallback.
  if (user) {
    const project = await getServerProject(params.id);
    if (!project) notFound();
  }
  return children;
}
