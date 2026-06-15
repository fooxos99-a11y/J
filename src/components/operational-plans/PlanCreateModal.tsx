"use client";

import { useState } from "react";
import { arabicMonths } from "@/constants/operational-plans";
import type { Employee } from "@/types/attendance";
import type { OperationalPlan, PlanRecurrence } from "@/types/operational-plans";
import { syncTasksWithTargets } from "@/utils/operational-plans";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";

type PlanCreateModalProps = {
  open: boolean;
  employees: Employee[];
  selectedEmployeeId: string;
  onClose: () => void;
  onCreate: (plan: OperationalPlan) => void;
};

type DistributionMode = "auto" | "manual";

export function PlanCreateModal({ open, employees, selectedEmployeeId, onClose, onCreate }: PlanCreateModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [recurrence, setRecurrence] = useState<PlanRecurrence>("monthly");
  const [distributionMode, setDistributionMode] = useState<DistributionMode>("auto");
  const [annualTarget, setAnnualTarget] = useState("");
  const [manualTargets, setManualTargets] = useState<number[]>(Array.from({ length: 12 }, () => 0));
  const annualTargetNumber = Math.max(Number(annualTarget) || 0, 0);
  const manualTotal = manualTargets.reduce((total, value) => total + value, 0);
  const manualRemaining = Math.max(annualTargetNumber - manualTotal, 0);

  function createPlan() {
    const safeTarget = annualTargetNumber;
    const base = Math.floor(safeTarget / 12);
    const extra = safeTarget % 12;
    const monthlyTargets = distributionMode === "auto"
      ? Array.from({ length: 12 }, (_, index) => base + (index < extra ? 1 : 0))
      : manualTargets;
    const employeeId = ownerId || selectedEmployeeId;
    const employee = employees.find((item) => item.id === employeeId);
    const plan: OperationalPlan = {
      id: `plan-${Date.now()}`,
      title: title.trim() || "خطة جديدة",
      description: description.trim(),
      ownerId: employeeId,
      owner: employee?.name ?? "",
      recurrence,
      monthlyTargets,
      adjustments: [],
      tasks: [],
    };

    onCreate({ ...plan, tasks: syncTasksWithTargets(plan) });
    setTitle("");
    setDescription("");
    setOwnerId("");
    setAnnualTarget("");
    setRecurrence("monthly");
    setDistributionMode("auto");
    setManualTargets(Array.from({ length: 12 }, () => 0));
    onClose();
  }

  function updateManualTarget(index: number, value: string) {
    setManualTargets((items) => {
      const nextValue = Math.max(Number(value) || 0, 0);
      const otherTotal = items.reduce((total, item, itemIndex) => itemIndex === index ? total : total + item, 0);
      const maxForMonth = Math.max(annualTargetNumber - otherTotal, 0);
      return items.map((item, itemIndex) => itemIndex === index ? Math.min(nextValue, maxForMonth) : item);
    });
  }

  return (
    <Modal open={open} title="إضافة خطة">
      <div className="grid gap-4">
        <Input value={title} placeholder="اسم الخطة" onChange={(event) => setTitle(event.target.value)} />
        <Textarea value={description} placeholder="الوصف" onChange={(event) => setDescription(event.target.value)} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Select value={recurrence} onChange={(event) => setRecurrence(event.target.value as PlanRecurrence)}>
            <option value="weekly">أسبوعي</option>
            <option value="monthly">شهري</option>
            <option value="quarterly">ربع سنوي</option>
            <option value="half_yearly">نصف سنوي</option>
            <option value="yearly">سنوي</option>
          </Select>
          <Select value={ownerId || selectedEmployeeId} onChange={(event) => setOwnerId(event.target.value)}>
            <option value="">الموظف المسؤول</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>{employee.name}</option>
            ))}
          </Select>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input type="number" min={0} value={annualTarget} placeholder="المستهدف السنوي" onChange={(event) => setAnnualTarget(event.target.value)} />
          <Select value={distributionMode} onChange={(event) => setDistributionMode(event.target.value as DistributionMode)}>
            <option value="auto">توزيع تلقائي</option>
            <option value="manual">توزيع يدوي</option>
          </Select>
        </div>
        {distributionMode === "auto" ? (
          null
        ) : (
          <div className="grid gap-2 rounded-2xl bg-zinc-50 p-3">
            <div className="flex justify-between text-xs font-bold text-zinc-600">
              <span>الموزع: {manualTotal}</span>
              <span>المتبقي: {manualRemaining}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
              {arabicMonths.map((month, index) => {
                const otherTotal = manualTargets.reduce((total, item, itemIndex) => itemIndex === index ? total : total + item, 0);
                const maxForMonth = Math.max(annualTargetNumber - otherTotal, 0);

                return (
                  <label key={month} className="grid gap-1 text-xs font-bold text-zinc-600">
                    {month}
                    <Input type="number" min={0} max={maxForMonth} value={manualTargets[index]} onChange={(event) => updateManualTarget(index, event.target.value)} />
                  </label>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" className="flex-1" onClick={createPlan}>حفظ</Button>
          <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
        </div>
      </div>
    </Modal>
  );
}
