"use client";

import { arabicMonths } from "@/constants/operational-plans";
import { cn } from "@/lib/cn";
import type { OperationalPlan } from "@/types/operational-plans";
import { getMonthTone, getMonthlyDone } from "@/utils/operational-plans";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { DeleteIcon } from "@/components/operational-plans/PlanIcons";

type PlanBoardProps = {
  plans: OperationalPlan[];
  mode?: "manager" | "employee";
  onDelete?: (plan: OperationalPlan) => void;
  onDetails?: (plan: OperationalPlan) => void;
};

export function PlanBoard({ plans, mode = "manager", onDelete, onDetails }: PlanBoardProps) {
  return (
    <Card className="p-3 sm:p-4">
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[960px]">
          <div className="grid grid-cols-[260px_repeat(12,minmax(46px,1fr))_38px] gap-1 border-b border-zinc-200 pb-2 text-center text-[11px] font-black text-zinc-600">
            <span className="px-2 text-start">الخطة</span>
            {arabicMonths.map((month) => (
              <span key={month} className="truncate px-1">{month}</span>
            ))}
            <span />
          </div>

          <div className="grid gap-2 pt-2">
            {plans.map((plan) => {
              return (
                <div key={plan.id} className="grid grid-cols-[260px_repeat(12,minmax(46px,1fr))_38px] gap-1 rounded-2xl bg-zinc-50 p-1.5">
                  <div className="grid content-center gap-1 rounded-xl bg-white p-3 text-start ring-1 ring-zinc-100">
                    <strong className="block truncate text-xs font-black text-zinc-950">{plan.title}</strong>
                    {plan.description ? <span className="block truncate text-[11px] font-semibold text-zinc-500">{plan.description}</span> : null}
                  </div>

                  {arabicMonths.map((month, index) => {
                    const done = getMonthlyDone(plan, index);
                    const target = plan.monthlyTargets[index];
                    const percent = target ? Math.min(Math.round((done / target) * 100), 100) : 0;
                    const isEmpty = target === 0 && done === 0;

                    return (
                      <Button
                        key={`${plan.id}-${month}`}
                        type="button"
                        variant="ghost"
                        className={cn(
                          "h-16 min-h-16 flex-col items-stretch justify-center rounded-xl px-1.5 py-1 text-center text-[11px] font-bold ring-1 hover:bg-transparent",
                          getMonthTone(plan, index),
                        )}
                        onClick={() => onDetails?.(plan)}
                      >
                        {isEmpty ? null : (
                          <>
                            <span>{done} / {target}</span>
                            <span className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/70">
                              <span className="block h-full rounded-full bg-teal-600" style={{ width: `${percent}%` }} />
                            </span>
                          </>
                        )}
                      </Button>
                    );
                  })}

                  <div className="grid place-items-center">
                    {mode === "manager" ? (
                      <IconButton className="size-8 text-rose-600" aria-label="حذف الخطة" onClick={() => onDelete?.(plan)}>
                        <DeleteIcon />
                      </IconButton>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
