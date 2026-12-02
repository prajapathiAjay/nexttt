import Image from "next/image";
import { getPublicStats } from "@/lib/dal/users";
import { LinkButton } from "@/components/ui/button";
import boardPreview from "@/public/board-preview.svg";

// No `metadata` export here: the landing page uses the root layout's default title.

const features = [
  {
    title: "Boards that keep up",
    body: "Drag cards between columns. The board updates instantly and saves in the background.",
  },
  { title: "Find anything", body: "Search and filter by status, priority or person. Every view is a shareable link." },
  {
    title: "Know what's next",
    body: "Your dashboard shows what's assigned to you, what's overdue and what your team just did.",
  },
  {
    title: "Roles that make sense",
    body: "Project owners manage members. Admins manage everyone. Everyone else just gets work done.",
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24">
        <p className="text-brand-600 text-sm font-semibold">For small teams</p>
        <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-6xl">
          Plan, track and ship as a team.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-600">
          Projects, tasks and comments in one quiet place. No setup, no clutter.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton href="/register">Get started</LinkButton>
          <LinkButton href="/login" variant="secondary">
            I have an account
          </LinkButton>
        </div>

        {/* PublicStats is cached ("use cache"), so it's part of the prerendered HTML. */}
        <PublicStats />

        <div className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-2xl shadow-2xl ring-1 ring-zinc-200">
          {/* Static import: width/height come from the file, so there's no layout shift.
              preload: it's the largest thing above the fold, so fetch it early. */}
          <Image
            src={boardPreview}
            alt="A TaskFlow board with tasks in four columns"
            preload
            className="h-auto w-full"
          />
        </div>
      </section>

      <section className="border-t border-zinc-100 bg-zinc-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl bg-white p-5 ring-1 ring-zinc-200">
              <h2 className="font-semibold text-zinc-900">{f.title}</h2>
              <p className="mt-2 text-sm text-zinc-600">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

async function PublicStats() {
  const stats = await getPublicStats();
  const items = [
    { label: "people", value: stats.users },
    { label: "projects", value: stats.projects },
    { label: "tasks shipped", value: stats.tasksDone },
  ];
  return (
    <dl className="mx-auto mt-10 flex max-w-md justify-center gap-8 text-center">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="sr-only">{item.label}</dt>
          <dd className="text-2xl font-bold text-zinc-900">{item.value.toLocaleString("en-US")}</dd>
          <dd className="text-xs text-zinc-500">{item.label}</dd>
        </div>
      ))}
    </dl>
  );
}
