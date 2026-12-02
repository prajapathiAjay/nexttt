import type { Metadata } from "next";
import Link from "next/link";
import { changelog } from "@/lib/changelog";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Changelog",
  description: "What's new in TaskFlow.",
};

// Fully static: no request data, no database. Built once into HTML.
export default function ChangelogPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Changelog</h1>
      <p className="mt-2 text-zinc-600">New features and improvements.</p>
      <ol className="mt-10 space-y-8 border-l border-zinc-200 pl-6">
        {changelog.map((entry) => (
          <li key={entry.slug} className="relative">
            <span className="bg-brand-500 absolute top-1.5 -left-[29px] size-2.5 rounded-full ring-4 ring-white" />
            <time dateTime={entry.date} className="text-xs text-zinc-500">
              {formatDate(entry.date)}
            </time>
            <h2 className="mt-1 text-lg font-semibold">
              <Link href={`/changelog/${entry.slug}`} className="hover:text-brand-600">
                {entry.title}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-zinc-600">{entry.summary}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
