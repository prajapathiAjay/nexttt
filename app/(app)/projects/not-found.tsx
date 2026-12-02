import { LinkButton } from "@/components/ui/button";

// Shown when the project itself doesn't exist, or you're not a member of it.
// (Non-members get a 404 instead of a 403 so the app doesn't confirm the project exists.)
export default function ProjectNotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-brand-600 text-sm font-semibold">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Project not found</h1>
      <p className="mt-2 text-sm text-zinc-500">
        It doesn&apos;t exist, or you&apos;re not a member. Ask the project owner to add you.
      </p>
      <LinkButton href="/projects" className="mt-6">
        Your projects
      </LinkButton>
    </div>
  );
}
