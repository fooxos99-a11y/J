"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { TextAction } from "@/components/ui/TextAction";
import { TimeField } from "@/components/ui/TimeField";
import { attendanceService } from "@/services/attendance.service";
import type { WorkPeriod } from "@/types/attendance";

const days = [
  { label: "الأحد", value: 0 },
  { label: "الإثنين", value: 1 },
  { label: "الثلاثاء", value: 2 },
  { label: "الأربعاء", value: 3 },
  { label: "الخميس", value: 4 },
  { label: "الجمعة", value: 5 },
  { label: "السبت", value: 6 },
];

type PeriodForm = Partial<WorkPeriod> & {
  localId: string;
};

function createPeriodForm(period?: WorkPeriod): PeriodForm {
  return {
    id: period?.id,
    localId: period?.id ?? crypto.randomUUID(),
    name: period?.name,
    start_time: period?.start_time?.slice(0, 5) ?? "08:00",
    end_time: period?.end_time?.slice(0, 5) ?? "16:00",
    work_days: period?.work_days ?? [0, 1, 2, 3, 4],
    is_active: period?.is_active ?? true,
  };
}

function timeToMinutes(time?: string) {
  const [hours = "0", minutes = "0"] = (time ?? "00:00").split(":");
  return Number(hours) * 60 + Number(minutes);
}

function validatePeriods(workName: string, periods: PeriodForm[]) {
  if (!workName.trim()) return "اكتب اسم الدوام";

  for (const period of periods) {
    if (!period.work_days?.length) return "اختر يوم عمل واحد على الأقل لكل فترة";
    if (timeToMinutes(period.end_time) <= timeToMinutes(period.start_time)) return "نهاية الدوام يجب أن تكون بعد البداية";
  }

  for (let index = 0; index < periods.length; index += 1) {
    for (let nextIndex = index + 1; nextIndex < periods.length; nextIndex += 1) {
      const current = periods[index];
      const next = periods[nextIndex];
      const hasSharedDay = current.work_days?.some((day) => next.work_days?.includes(day));
      const overlaps =
        timeToMinutes(current.start_time) < timeToMinutes(next.end_time) &&
        timeToMinutes(next.start_time) < timeToMinutes(current.end_time);

      if (hasSharedDay && overlaps) {
        return `يوجد تعارض بين الفترة ${index + 1} والفترة ${nextIndex + 1}`;
      }
    }
  }

  return "";
}

export function AttendanceSettingsCard() {
  const [workName, setWorkName] = useState("");
  const [periods, setPeriods] = useState<PeriodForm[]>([]);
  const [initialPeriodIds, setInitialPeriodIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  async function loadData() {
    try {
      const nextPeriods = await attendanceService.getPeriods();
      setPeriods(nextPeriods.length ? nextPeriods.map(createPeriodForm) : [createPeriodForm()]);
      setWorkName(nextPeriods[0]?.name ?? "");
      setInitialPeriodIds(nextPeriods.map((period) => period.id));
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الإعدادات");
    }
  }

  async function saveSettings() {
    const validationMessage = validatePeriods(workName, periods);
    if (validationMessage) {
      setMessageTone("error");
      setMessage(validationMessage);
      return;
    }

    try {
      const currentIds = periods.map((period) => period.id).filter(Boolean) as string[];
      const removedIds = initialPeriodIds.filter((id) => !currentIds.includes(id));

      await Promise.all(removedIds.map((id) => attendanceService.deletePeriod(id)));
      await Promise.all(
        periods.map((period) =>
          attendanceService.savePeriod({
            id: period.id,
            name: workName.trim(),
            start_time: period.start_time,
            end_time: period.end_time,
            work_days: period.work_days,
            is_active: true,
          }),
        ),
      );

      setMessageTone("success");
      setMessage("تم حفظ الإعدادات");
      await loadData();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ الإعدادات");
    }
  }

  function addPeriod() {
    setPeriods((current) => [...current, createPeriodForm()]);
  }

  function updatePeriod(localId: string, values: Partial<PeriodForm>) {
    setPeriods((current) => current.map((item) => (item.localId === localId ? { ...item, ...values } : item)));
  }

  function removePeriod(localId: string) {
    setPeriods((current) => current.filter((item) => item.localId !== localId));
  }

  function toggleDay(period: PeriodForm, value: number) {
    const current = period.work_days ?? [];
    updatePeriod(period.localId, {
      work_days: current.includes(value) ? current.filter((day) => day !== value) : [...current, value].sort(),
    });
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="grid gap-5">

      {message ? <Alert tone={messageTone}>{message}</Alert> : null}

      <div className="grid gap-3 md:grid-cols-3">
        <Field label="اسم الدوام">
          <Input value={workName} placeholder="صباحي" onChange={(event) => setWorkName(event.target.value)} />
        </Field>
      </div>

      <div className="grid gap-3">
        {periods.map((period, index) => (
          <div key={period.localId} className="grid gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <strong className="text-sm text-zinc-950">الفترة {index + 1}</strong>
              {periods.length > 1 ? (
                <TextAction tone="danger" onClick={() => removePeriod(period.localId)}>
                  حذف
                </TextAction>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {days.map((day) => (
                <label key={day.value} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm shadow-sm">
                  <Checkbox checked={(period.work_days ?? []).includes(day.value)} onChange={() => toggleDay(period, day.value)} />
                  {day.label}
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="بداية الدوام">
                <TimeField value={period.start_time ?? "08:00"} onChange={(value) => updatePeriod(period.localId, { start_time: value })} />
              </Field>
              <Field label="نهاية الدوام">
                <TimeField value={period.end_time ?? "16:00"} onChange={(value) => updatePeriod(period.localId, { end_time: value })} />
              </Field>
            </div>
          </div>
        ))}

        <TextAction onClick={addPeriod}>
          + إضافة فترة
        </TextAction>
      </div>

      <div className="flex justify-end">
        <Button onClick={saveSettings}>حفظ</Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-zinc-700">
      {label}
      {children}
    </label>
  );
}
