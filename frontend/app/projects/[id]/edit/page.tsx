import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "../../../../lib/supabase-server";
import { SignInPrompt } from "../../../../components/SignInPrompt";
import { EditProjectForm } from "../../../../components/EditProjectForm";
import { MissingConfig } from "../../../../components/MissingConfig";
import type { ProjectStatus } from "../../../../lib/types";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createServerSupabaseClient();
  if (!supabase) return { title: "Setup" };
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { title: "Sign in" };
  const { data: project } = await supabase.from("projects").select("owner_id").eq("id", params.id).maybeSingle();
  if (!project || project.owner_id !== userData.user.id) return { title: "Project" };
  return { title: "Edit project" };
}

export default async function EditProjectPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient();
  if (!supabase) return <MissingConfig />;
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (!user) {
    return (
      <SignInPrompt
        heading="Sign in to see projects"
        title="Your projects are private"
        body="Create an account or sign in. Strata does not show a public project list."
      />
    );
  }

  const { data: project } = await supabase.from("projects").select("id, owner_id, name, description, status").eq("id", params.id).maybeSingle();
  if (!project) notFound();

  if (project.owner_id !== user.id) {
    return (
      <div>
        <h1>Only the owner can edit</h1>
        <div className="card">
          <div className="card-title">This project is not yours</div>
          <p className="card-body">The edit form stays on the owner's account. You can still open the project.</p>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a className="btn btn-secondary" href={"/projects/" + params.id}>Open the project</a>
          </p>
        </div>
      </div>
    );
  }

  const { data: labelRows } = await supabase.from("labels").select("name").eq("project_id", params.id);
  const labels = (labelRows ?? []).map((row: { name: string }) => row.name).join(", ");

  return (
    <EditProjectForm
      projectId={project.id}
      initialName={project.name}
      initialDescription={project.description ?? ""}
      initialStatus={project.status as ProjectStatus}
      initialLabels={labels}
    />
  );
}
