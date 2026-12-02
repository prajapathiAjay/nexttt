import "server-only";
import { Activity } from "./models";

/** Write an entry to the activity feed. The feed is read uncached, so no tag to invalidate. */
export async function logActivity(entry: { projectId: string; actorId: string; message: string; href?: string }) {
  await Activity.create({
    project: entry.projectId,
    actor: entry.actorId,
    message: entry.message,
    href: entry.href ?? null,
  });
}
