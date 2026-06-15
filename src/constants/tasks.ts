import type { TaskPriority, TaskStatus } from "@/types/tasks";

export const taskStatuses: Record<TaskStatus, string> = {
  in_progress: "قيد التنفيذ",
  in_review: "قيد المراجعة",
  done: "منجزة",
  late: "متأخرة",
  blocked: "متعثرة",
};

export const taskPriorities: Record<TaskPriority, string> = {
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
};

export const taskStatusOptions = Object.entries(taskStatuses) as [TaskStatus, string][];
export const taskPriorityOptions = Object.entries(taskPriorities) as [TaskPriority, string][];

export const taskStatusColors: Record<TaskStatus, string> = {
  in_progress: "bg-sky-50 text-sky-700 border-sky-100",
  in_review: "bg-amber-50 text-amber-700 border-amber-100",
  done: "bg-emerald-50 text-emerald-700 border-emerald-100",
  late: "bg-rose-50 text-rose-700 border-rose-100",
  blocked: "bg-zinc-100 text-zinc-700 border-zinc-200",
};
