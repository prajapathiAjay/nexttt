"use client";

import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { segment: null, label: "Board", path: "" },
  { segment: "list", label: "List", path: "/list" },
  { segment: "settings", label: "Settings", path: "/settings" },
];

/**
 * Client Component so it can read the URL without the server:
 * - useParams() gives the [projectId] from the URL
 * - useSelectedLayoutSegment() tells which child route of this layout is active
 *   (null for the board, "list", "settings", ...)
 */
export function ProjectTabs() {
  const { projectId } = useParams<{ projectId: string }>();
  const segment = useSelectedLayoutSegment();

  return (
    <nav aria-label="Project" className="mb-6 flex gap-1 border-b border-zinc-200">
      {tabs.map((tab) => {
        const active = segment === tab.segment;
        return (
          <Link
            key={tab.label}
            href={`/projects/${projectId}${tab.path}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
              active ? "border-brand-600 text-brand-700" : "border-transparent text-zinc-500 hover:text-zinc-800",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
