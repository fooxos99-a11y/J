export type PlanRecurrence = "weekly" | "monthly" | "quarterly" | "half_yearly" | "yearly";
export type PlanTaskStatus = "pending" | "done";
export type PlanHealthStatus = "on_track" | "late" | "blocked" | "completed";

export type PlanTask = {
  id: string;
  title: string;
  monthIndex: number;
  dueAt: string;
  status: PlanTaskStatus;
};

export type PlanAdjustment = {
  id: string;
  monthIndex: number;
  amount: number;
  note: string;
  createdAt: string;
};

export type OperationalPlan = {
  id: string;
  title: string;
  description: string;
  ownerId: string;
  owner: string;
  recurrence: PlanRecurrence;
  monthlyTargets: number[];
  tasks: PlanTask[];
  adjustments: PlanAdjustment[];
};
