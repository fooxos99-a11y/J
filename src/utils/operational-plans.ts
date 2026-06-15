import { arabicMonths } from "@/constants/operational-plans";
import type { OperationalPlan, PlanHealthStatus, PlanTask } from "@/types/operational-plans";

export function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function getMonthlyDone(plan: OperationalPlan, monthIndex: number) {
  return plan.tasks.filter((task) => task.monthIndex === monthIndex && task.status === "done").length;
}

export function getPlanProgress(plan: OperationalPlan) {
  const annualTarget = sum(plan.monthlyTargets);
  const done = plan.tasks.filter((task) => task.status === "done").length;
  const remaining = Math.max(annualTarget - done, 0);
  const percentage = annualTarget ? Math.round((done / annualTarget) * 100) : 0;
  return { annualTarget, done, remaining, percentage };
}

export function getExpectedPercentage(plan: OperationalPlan, currentDate = new Date()) {
  const elapsedMonths = currentDate.getMonth();
  const currentMonthTarget = plan.monthlyTargets[currentDate.getMonth()] ?? 0;
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const currentMonthExpected = currentMonthTarget * (currentDate.getDate() / daysInMonth);
  const expectedDone = sum(plan.monthlyTargets.slice(0, elapsedMonths)) + currentMonthExpected;
  const annualTarget = sum(plan.monthlyTargets);
  return annualTarget ? Math.round((expectedDone / annualTarget) * 100) : 0;
}

export function getPlanStatus(plan: OperationalPlan, currentDate = new Date()): PlanHealthStatus {
  const progress = getPlanProgress(plan);
  if (progress.annualTarget > 0 && progress.done >= progress.annualTarget) return "completed";
  const expected = getExpectedPercentage(plan, currentDate);
  if (progress.percentage >= expected) return "on_track";
  if (expected - progress.percentage <= 10) return "late";
  return "blocked";
}

export function getMonthTone(plan: OperationalPlan, monthIndex: number, currentDate = new Date()) {
  const target = plan.monthlyTargets[monthIndex] ?? 0;
  const done = getMonthlyDone(plan, monthIndex);
  if (done >= target) return "bg-green-50 text-green-800 ring-green-100";
  if (monthIndex < currentDate.getMonth()) return "bg-rose-50 text-rose-800 ring-rose-100";
  if (monthIndex === currentDate.getMonth() && currentDate.getDate() >= 20) return "bg-yellow-50 text-yellow-800 ring-yellow-100";
  return "bg-zinc-50 text-zinc-700 ring-zinc-100";
}

export function getNextTask(plan: OperationalPlan) {
  return plan.tasks
    .filter((task) => task.status === "pending")
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())[0]?.title ?? "لا توجد";
}

export function getLastDoneTask(plan: OperationalPlan) {
  return plan.tasks
    .filter((task) => task.status === "done")
    .sort((a, b) => new Date(b.dueAt).getTime() - new Date(a.dueAt).getTime())[0]?.title ?? "لا توجد";
}

export function syncTasksWithTargets(plan: OperationalPlan): PlanTask[] {
  const nextTasks: PlanTask[] = [];

  plan.monthlyTargets.forEach((target, monthIndex) => {
    const existing = plan.tasks.filter((task) => task.monthIndex === monthIndex);
    for (let index = 0; index < target; index += 1) {
      const existingTask = existing[index];
      nextTasks.push(existingTask ?? {
        id: `${plan.id}-${monthIndex + 1}-${index + 1}`,
        title: `${arabicMonths[monthIndex]} - مهمة ${index + 1}`,
        monthIndex,
        dueAt: getRecurringDueDate(plan.recurrence, monthIndex, index),
        status: "pending",
      });
    }
  });

  return nextTasks;
}

function getRecurringDueDate(recurrence: OperationalPlan["recurrence"], monthIndex: number, index: number) {
  const month = String(monthIndex + 1).padStart(2, "0");
  const dayByRecurrence: Record<OperationalPlan["recurrence"], number> = {
    weekly: Math.min(28, 7 + index * 7),
    monthly: 28,
    quarterly: [2, 5, 8, 11].includes(monthIndex) ? 28 : 1,
    half_yearly: [5, 11].includes(monthIndex) ? 28 : 1,
    yearly: monthIndex === 11 ? 28 : 1,
  };

  return `2026-${month}-${String(dayByRecurrence[recurrence]).padStart(2, "0")}`;
}
