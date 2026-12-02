import { priorityLabel, statusLabel, type TaskPriority, type TaskStatus } from "@/lib/constants";
import { avatarColor, cn, initials } from "@/lib/utils";

const statusStyles: Record<TaskStatus, string> = {
  todo: "bg-zinc-100 text-zinc-700 ring-zinc-200",
  in_progress: "bg-sky-50 text-sky-700 ring-sky-200",
  review: "bg-amber-50 text-amber-700 ring-amber-200",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const priorityStyles: Record<TaskPriority, string> = {
  low: "text-zinc-500",
  medium: "text-sky-600",
  high: "text-amber-600",
  urgent: "text-rose-600 font-semibold",
};

const pill = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={cn(pill, statusStyles[status])}>{statusLabel(status)}</span>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs", priorityStyles[priority])}>
      <span aria-hidden className="text-[10px]">
        {"▮".repeat(["low", "medium", "high", "urgent"].indexOf(priority) + 1)}
      </span>
      {priorityLabel(priority)}
    </span>
  );
}

export function RoleBadge({ role }: { role: "admin" | "member" }) {
  return (
    <span
      className={cn(
        pill,
        role === "admin" ? "bg-brand-50 text-brand-700 ring-brand-100" : "bg-zinc-100 text-zinc-600 ring-zinc-200",
      )}
    >
      {role === "admin" ? "Admin" : "Member"}
    </span>
  );
}

export function Avatar({ user, size = "md" }: { user: { id: string; name: string }; size?: "sm" | "md" }) {
  return (
    <span
      title={user.name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        avatarColor(user.id),
        size === "sm" ? "size-6 text-[10px]" : "size-8 text-xs",
      )}
    >
      {initials(user.name)}
    </span>
  );
}

const projectColors: Record<string, string> = {
  indigo: "bg-indigo-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  sky: "bg-sky-500",
  violet: "bg-violet-500",
};

export function ProjectDot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2.5 rounded-full", projectColors[color] ?? "bg-zinc-400", className)}
    />
  );
}
