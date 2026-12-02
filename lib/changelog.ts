// Public product updates. Stored in code here; in a real product this often comes from a
// CMS or Markdown files. Either way the pages are generated at build time (static).
export type ChangelogEntry = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  summary: string;
  body: string[];
};

export const changelog: ChangelogEntry[] = [
  {
    slug: "task-list-filters",
    title: "Search and filter the task list",
    date: "2026-11-20",
    summary: "Find any task by title or code, filter by status, priority and assignee, and share the link.",
    body: [
      "The list view now has a search box and filters for status, priority and assignee.",
      "Filters live in the URL, so a filtered view can be bookmarked or pasted to a teammate and it opens exactly the same.",
      "Type a task code like WEB-12 to jump straight to it.",
    ],
  },
  {
    slug: "drag-and-drop-board",
    title: "Drag and drop on the board",
    date: "2026-11-05",
    summary: "Move cards between columns and see the change instantly, even on a slow connection.",
    body: [
      "Drag a card to another column to change its status. The card moves right away while the change is saved in the background.",
      "If saving fails, the card moves back and you see why.",
    ],
  },
  {
    slug: "launch",
    title: "TaskFlow is live",
    date: "2026-10-15",
    summary: "Projects, tasks, comments and a dashboard for small teams.",
    body: [
      "Create a project, invite your teammates and start tracking work on a board.",
      "Every task gets a short code like WEB-1 that's easy to mention in chat.",
    ],
  },
];

export function getChangelogEntry(slug: string) {
  return changelog.find((entry) => entry.slug === slug) ?? null;
}
