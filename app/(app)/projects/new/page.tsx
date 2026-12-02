import type { Metadata } from "next";
import { createProject } from "@/lib/actions/projects";
import { ProjectForm } from "@/components/projects/project-form";
import { Card, PageHeader } from "@/components/ui/misc";

export const metadata: Metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="New project" description="You'll be the owner and can add teammates afterwards." />
      <Card className="p-6">
        {/* A Server Action passed straight into a Client Component as a prop. */}
        <ProjectForm action={createProject} submitLabel="Create project" />
      </Card>
    </div>
  );
}
