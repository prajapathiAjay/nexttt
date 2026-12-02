// Every cache tag in one place. Cached reads tag themselves with these; mutations invalidate
// them with updateTag() (Server Actions) or revalidateTag() (Route Handlers).
// Tags are stored as plain text, so they hold ids only, never emails or other personal data.
export const tags = {
  user: (userId: string) => `user-${userId}`,
  users: "users",
  projects: "projects",
  project: (projectId: string) => `project-${projectId}`,
  tasks: (projectId: string) => `tasks-${projectId}`,
  comments: (taskId: string) => `comments-${taskId}`,
  dashboard: "dashboard",
  publicStats: "public-stats",
};
