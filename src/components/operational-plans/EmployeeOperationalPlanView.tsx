"use client";

import { useState } from "react";
import { initialOperationalPlans } from "@/constants/operational-plans";
import type { OperationalPlan } from "@/types/operational-plans";
import { PlanBoard } from "@/components/operational-plans/PlanBoard";
import { PlanDetailsModal } from "@/components/operational-plans/PlanDetailsModal";

export function EmployeeOperationalPlanView() {
  const [detailsPlan, setDetailsPlan] = useState<OperationalPlan | null>(null);

  return (
    <div className="grid gap-4">
      <PlanBoard plans={initialOperationalPlans} mode="employee" onDetails={setDetailsPlan} />
      <PlanDetailsModal plan={detailsPlan} onClose={() => setDetailsPlan(null)} />
    </div>
  );
}
