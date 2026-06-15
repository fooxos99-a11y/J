"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceSettings } from "@/types/attendance";

export function AttendanceOvertimeCard() {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  async function loadSettings() {
    try {
      setSettings(await attendanceService.getSettings());
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل إعدادات الساعات الإضافية");
    }
  }

  async function saveOvertime() {
    if (!settings) return;

    try {
      setSettings(await attendanceService.updateSettings({
        overtime_enabled: settings.overtime_enabled,
        overtime_daily_limit_minutes: Math.max(0, Number(settings.overtime_daily_limit_minutes) || 0),
        overtime_compensates_late: settings.overtime_compensates_late,
        overtime_requires_approval: settings.overtime_requires_approval,
      }));
      setMessageTone("success");
      setMessage("تم حفظ إعدادات الساعات الإضافية");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ إعدادات الساعات الإضافية");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSettings();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!settings) return null;

  return (
    <div className="grid gap-4">
      {message ? <Alert tone={messageTone}>{message}</Alert> : null}

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm font-semibold text-zinc-800">
        <Checkbox checked={settings.overtime_enabled} onChange={(event) => setSettings({ ...settings, overtime_enabled: event.target.checked })} />
        تفعيل الساعات الإضافية
      </label>

      <div className="grid gap-3 md:grid-cols-3">
        <Field label="الحد الأقصى للإضافي اليومي بالدقائق">
          <Input
            type="number"
            min={0}
            disabled={!settings.overtime_enabled}
            value={settings.overtime_daily_limit_minutes}
            onChange={(event) => setSettings({ ...settings, overtime_daily_limit_minutes: Number(event.target.value) })}
          />
        </Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-white px-3 text-sm font-semibold text-zinc-700">
          <Checkbox
            checked={settings.overtime_compensates_late}
            disabled={!settings.overtime_enabled}
            onChange={(event) => setSettings({ ...settings, overtime_compensates_late: event.target.checked })}
          />
          السماح بتعويض التأخير في الساعات الإضافية
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-white px-3 text-sm font-semibold text-zinc-700">
          <Checkbox
            checked={settings.overtime_requires_approval}
            disabled={!settings.overtime_enabled}
            onChange={(event) => setSettings({ ...settings, overtime_requires_approval: event.target.checked })}
          />
          اشتراط اعتماد الإدارة
        </label>
      </div>

      <div className="flex justify-end">
        <Button onClick={saveOvertime}>حفظ</Button>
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
