"use client";

import { useEffect, useMemo, useState } from "react";
import { initialOperationalPlans } from "@/constants/operational-plans";
import { attendanceService } from "@/services/attendance.service";
import type { Employee } from "@/types/attendance";
import type { OperationalPlan } from "@/types/operational-plans";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { PlanBoard } from "@/components/operational-plans/PlanBoard";
import { PlanCreateModal } from "@/components/operational-plans/PlanCreateModal";
import { PlanDetailsModal } from "@/components/operational-plans/PlanDetailsModal";

export function OperationalPlansView() {
  const [plans, setPlans] = useState(initialOperationalPlans);
  const [createOpen, setCreateOpen] = useState(false);
  const [deletePlanTarget, setDeletePlanTarget] = useState<OperationalPlan | null>(null);
  const [detailsPlan, setDetailsPlan] = useState<OperationalPlan | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoadingEmployees(true);
      setEmployees([]);
      attendanceService.getEmployees()
        .then((nextEmployees) => {
          setEmployees(nextEmployees);
          setEmployeeFilter((current) => current || nextEmployees[0]?.id || "");
        })
        .catch(() => setEmployees([]))
        .finally(() => setLoadingEmployees(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => plan.ownerId === employeeFilter);
  }, [employeeFilter, plans]);

  function deletePlan() {
    if (!deletePlanTarget) return;
    setPlans((items) => items.filter((item) => item.id !== deletePlanTarget.id));
    setDeletePlanTarget(null);
    setMessage("تم حذف الخطة");
  }

  function addPlan(plan: OperationalPlan) {
    setPlans((items) => [plan, ...items]);
    setMessage("تمت إضافة خطة جديدة");
  }

  return (
    <div className="grid gap-5">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {loadingEmployees ? (
        <div className="grid min-h-32 place-items-center">
          <Spinner />
        </div>
      ) : (
      <>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)}>
          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>{employee.name}</option>
          ))}
        </Select>
        <Button type="button" onClick={() => setCreateOpen(true)}>إضافة خطة</Button>
      </div>
      <PlanBoard plans={filteredPlans} mode="manager" onDelete={setDeletePlanTarget} onDetails={setDetailsPlan} />
      </>
      )}
      <PlanCreateModal open={createOpen} employees={employees} selectedEmployeeId={employeeFilter} onClose={() => setCreateOpen(false)} onCreate={addPlan} />
      <PlanDetailsModal plan={detailsPlan} onClose={() => setDetailsPlan(null)} />
      <ConfirmModal open={Boolean(deletePlanTarget)} title="حذف الخطة؟" onConfirm={deletePlan} onClose={() => setDeletePlanTarget(null)} />
    </div>
  );
}
