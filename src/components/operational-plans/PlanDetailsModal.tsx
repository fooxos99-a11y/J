"use client";

import { arabicMonths } from "@/constants/operational-plans";
import type { OperationalPlan } from "@/types/operational-plans";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

type PlanDetailsModalProps = {
  plan: OperationalPlan | null;
  onClose: () => void;
};

export function PlanDetailsModal({ plan, onClose }: PlanDetailsModalProps) {
  if (!plan) return null;

  return (
    <Modal open={Boolean(plan)} title="تفاصيل الخطة">
      <div className="grid max-h-[75vh] gap-4 overflow-auto pr-1">
        <div className="grid gap-2">
          <h3 className="font-bold text-zinc-950">{plan.title}</h3>
          {plan.description ? <p className="text-sm font-semibold text-zinc-600">{plan.description}</p> : null}
        </div>

        <div className="grid gap-2">
          <strong className="text-sm text-zinc-800">المهام المرتبطة</strong>
          <div className="grid gap-2">
            {plan.tasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 p-3 text-sm">
                <span className="truncate">{task.title}</span>
                <Badge tone={task.status === "done" ? "green" : "zinc"}>{task.status === "done" ? "منجزة" : "قادمة"}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <strong className="text-sm text-zinc-800">سجل التعديلات</strong>
          {plan.adjustments.length ? plan.adjustments.map((item) => (
            <div key={item.id} className="rounded-xl border border-zinc-200 p-3 text-sm">
              <strong>{arabicMonths[item.monthIndex]}: {item.amount > 0 ? "+" : ""}{item.amount}</strong>
              <p className="mt-1 text-zinc-600">{item.note} - {item.createdAt}</p>
            </div>
          )) : <p className="text-sm text-zinc-500">لا توجد تعديلات</p>}
        </div>

        <div className="flex justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>إغلاق</Button>
        </div>
      </div>
    </Modal>
  );
}
