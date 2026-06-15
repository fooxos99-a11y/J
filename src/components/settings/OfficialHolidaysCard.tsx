"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextAction } from "@/components/ui/TextAction";
import { attendanceService } from "@/services/attendance.service";
import type { OfficialHoliday } from "@/types/attendance";

type HolidayForm = Partial<OfficialHoliday> & {
  localId: string;
};

function createHolidayForm(holiday?: OfficialHoliday): HolidayForm {
  const year = new Date().getFullYear();

  return {
    id: holiday?.id,
    localId: holiday?.id ?? crypto.randomUUID(),
    name: holiday?.name ?? "",
    start_date: holiday?.start_date ?? `${year}-01-01`,
    end_date: holiday?.end_date ?? `${year}-01-01`,
    year: holiday?.year ?? year,
  };
}

function validateHolidays(holidays: HolidayForm[]) {
  for (const holiday of holidays) {
    if (!holiday.name?.trim()) return "اكتب اسم الإجازة";
    if (!holiday.start_date || !holiday.end_date) return "اختر تاريخ البداية والنهاية";
    if (holiday.end_date < holiday.start_date) return "نهاية الإجازة يجب أن تكون بعد البداية";
  }

  return "";
}

export function OfficialHolidaysCard() {
  const currentYear = new Date().getFullYear();
  const [holidays, setHolidays] = useState<HolidayForm[]>([]);
  const [initialHolidayIds, setInitialHolidayIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  const loadHolidays = useCallback(async () => {
    try {
      const nextHolidays = await attendanceService.getOfficialHolidays(currentYear);
      setHolidays(nextHolidays.length ? nextHolidays.map(createHolidayForm) : [createHolidayForm()]);
      setInitialHolidayIds(nextHolidays.map((holiday) => holiday.id));
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الإجازات الرسمية");
    }
  }, [currentYear]);

  async function saveHolidays() {
    const validationMessage = validateHolidays(holidays);
    if (validationMessage) {
      setMessageTone("error");
      setMessage(validationMessage);
      return;
    }

    try {
      const currentIds = holidays.map((holiday) => holiday.id).filter(Boolean) as string[];
      const removedIds = initialHolidayIds.filter((id) => !currentIds.includes(id));

      await Promise.all(removedIds.map((id) => attendanceService.deleteOfficialHoliday(id)));
      await Promise.all(
        holidays.map((holiday) =>
          attendanceService.saveOfficialHoliday({
            id: holiday.id,
            name: holiday.name?.trim(),
            start_date: holiday.start_date,
            end_date: holiday.end_date,
            year: currentYear,
          }),
        ),
      );

      setMessageTone("success");
      setMessage("تم حفظ الإجازات الرسمية");
      await loadHolidays();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ الإجازات الرسمية");
    }
  }

  function updateHoliday(localId: string, values: Partial<HolidayForm>) {
    setHolidays((current) => current.map((holiday) => (holiday.localId === localId ? { ...holiday, ...values } : holiday)));
  }

  function addHoliday() {
    setHolidays((current) => [...current, createHolidayForm()]);
  }

  function removeHoliday(localId: string) {
    setHolidays((current) => current.filter((holiday) => holiday.localId !== localId));
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadHolidays();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadHolidays]);

  return (
    <div className="grid gap-4">
      {message ? <Alert tone={messageTone}>{message}</Alert> : null}

      <div className="grid gap-3">
        {holidays.map((holiday, index) => (
          <div key={holiday.localId} className="grid gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <strong className="text-sm text-zinc-950">الإجازة {index + 1}</strong>
              {holidays.length > 1 ? (
                <TextAction tone="danger" onClick={() => removeHoliday(holiday.localId)}>
                  حذف
                </TextAction>
              ) : null}
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Field label="اسم الإجازة">
                <Input value={holiday.name ?? ""} placeholder="عيد الفطر" onChange={(event) => updateHoliday(holiday.localId, { name: event.target.value })} />
              </Field>
              <Field label="من تاريخ">
                <Input type="date" value={holiday.start_date ?? ""} onChange={(event) => updateHoliday(holiday.localId, { start_date: event.target.value })} />
              </Field>
              <Field label="إلى تاريخ">
                <Input type="date" value={holiday.end_date ?? ""} onChange={(event) => updateHoliday(holiday.localId, { end_date: event.target.value })} />
              </Field>
            </div>
          </div>
        ))}

        <TextAction onClick={addHoliday}>
          + إضافة إجازة
        </TextAction>
      </div>

      <div className="flex justify-end">
        <Button onClick={saveHolidays}>حفظ</Button>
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
