import "server-only";
import { notFound } from "next/navigation";
import { getProjectOrNotFound } from "./projects";
import { getTaskByNumber } from "./tasks";

/** Everything the task page, the task modal and the edit page need. 404s if anything is missing. */
export async function getTaskPageData(projectId: string, taskNumber: string) {
  const { project, user, canManage } = await getProjectOrNotFound(projectId);
  const task = await getTaskByNumber(project, Number(taskNumber));
  if (!task) notFound();
  return { project, user, canManage, task };
}
