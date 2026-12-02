import { LinkButton } from "@/components/ui/button";

// Shown when a page under this project calls notFound(): a task number that doesn't exist.
export default function TaskNotFound() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
      <p className="text-brand-600 text-sm font-semibold">404</p>
      <h2 className="mt-2 text-lg font-semibold">We couldn&apos;t find that</h2>
      <p className="mt-1 text-sm text-zinc-500">It may have been deleted, or the link is wrong.</p>
      <LinkButton href="/projects" variant="secondary" className="mt-6">
        Back to projects
      </LinkButton>
    </div>
  );
}
