import { taskStatusColors, taskStatuses } from "@/constants/tasks";
import { cn } from "@/lib/cn";
import type { TaskStatus } from "@/types/tasks";

type TaskStatusBadgeProps = {
  status: TaskStatus;
  onClick?: () => void;
};

export function TaskStatusBadge({ status, onClick }: TaskStatusBadgeProps) {
  if (!onClick) {
    return (
      <span className={cn("inline-flex min-h-8 items-center rounded-full border px-3 text-xs font-semibold", taskStatusColors[status])}>
        {taskStatuses[status]}
      </span>
    );
  }

  return (
    <button
      type="button"
      className={cn("inline-flex min-h-8 cursor-pointer items-center rounded-full border px-3 text-xs font-semibold transition active:scale-95", taskStatusColors[status])}
      onClick={onClick}
    >
      {taskStatuses[status]}
    </button>
  );
}
