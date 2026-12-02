import type { Metadata } from "next";
import { Suspense } from "react";
import { getProjectOrNotFound } from "@/lib/dal/projects";
import { getUserDirectory } from "@/lib/dal/users";
import { deleteProject, updateProject } from "@/lib/actions/projects";
import { ProjectForm } from "@/components/projects/project-form";
import { MemberManager } from "@/components/projects/member-manager";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Card, SkeletonList } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Project settings" };

export default function ProjectSettingsPage({ params }: PageProps<"/projects/[projectId]/settings">) {
  return (
    <Suspense fallback={<SkeletonList rows={6} label="Loading settings" />}>
      <Settings params={params} />
    </Suspense>
  );
}

async function Settings({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { project, canManage } = await getProjectOrNotFound(projectId);
  // Only managers can add people, so only they need the user directory.
  const directory = canManage ? await getUserDirectory() : [];

  return (
    <div className="grid max-w-3xl gap-6">
      {!canManage && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          Only the project owner or an admin can change these settings.
        </p>
      )}

      <Card className="p-6">
        <h2 className="mb-4 font-semibold">General</h2>
        <ProjectForm
          action={updateProject.bind(null, project.id)}
          project={project}
          submitLabel="Save"
          disabled={!canManage}
        />
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Members</h2>
        <MemberManager project={project} directory={directory} canManage={canManage} />
      </Card>

      {canManage && (
        <Card className="border-rose-200 p-6">
          <h2 className="font-semibold text-rose-700">Danger zone</h2>
          <p className="mt-1 mb-4 text-sm text-zinc-600">
            Deleting a project removes all of its tasks and comments. This can&apos;t be undone.
          </p>
          <ConfirmButton
            action={deleteProject.bind(null, project.id)}
            confirmText={`Delete ${project.name} and all its tasks? This can't be undone.`}
            pendingText="Deleting…"
          >
            Delete project
          </ConfirmButton>
        </Card>
      )}
    </div>
  );
}
