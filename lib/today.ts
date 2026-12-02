import "server-only";
import { cacheLife } from "next/cache";

/**
 * Today's date in UTC (YYYY-MM-DD), used to highlight overdue tasks.
 *
 * Cache Components doesn't allow a bare `new Date()` while rendering, because it would
 * make the output different on every render and so impossible to prerender or prefetch.
 * Caching it for a few minutes gives it a lifetime. A date that's a few minutes stale
 * around midnight is fine for an "overdue" badge.
 */
export async function getToday() {
  "use cache";
  cacheLife("minutes");
  return new Date().toISOString().slice(0, 10);
}
