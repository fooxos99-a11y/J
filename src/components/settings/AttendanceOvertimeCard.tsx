"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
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
      setMessage(error instanceof Error ? error.message : "تعذر تحميل إعدادات الوقت الإضافي");
    }
  }

  async function saveOvertime() {
    if (!settings) return;

    const minMinutes = Math.max(0, Number(settings.overtime_min_minutes) || 0);
    const maxMinutes = Math.max(0, Number(settings.overtime_max_minutes) || 0);
    if (settings.overtime_enabled && maxMinutes < minMinutes) {
      setMessageTone("error");
      setMessage("الحد الأعلى يجب أن يكون أكبر من أو يساوي الحد الأدنى");
      return;
    }

    try {
      setSettings(await attendanceService.updateSettings({
        overtime_enabled: settings.overtime_enabled,
        overtime_daily_limit_minutes: maxMinutes,
        overtime_compensates_late: false,
        overtime_requires_approval: true,
        overtime_min_minutes: minMinutes,
        overtime_max_minutes: maxMinutes,
        overtime_salary_enabled: settings.overtime_salary_enabled,
        overtime_salary_rate: settings.overtime_salary_rate,
      }));
      setMessageTone("success");
      setMessage("تم حفظ إعدادات الوقت الإضافي");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ إعدادات الوقت الإضافي");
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
        تفعيل الوقت الإضافي
      </label>

      <div className="grid gap-3 md:grid-cols-2">
        <Field label="الحد الأدنى بالدقائق">
          <Input
            type="number"
            min={0}
            disabled={!settings.overtime_enabled}
            value={settings.overtime_min_minutes}
            onChange={(event) => setSettings({ ...settings, overtime_min_minutes: Number(event.target.value) })}
          />
        </Field>
        <Field label="الحد الأعلى بالدقائق">
          <Input
            type="number"
            min={0}
            disabled={!settings.overtime_enabled}
            value={settings.overtime_max_minutes}
            onChange={(event) => setSettings({ ...settings, overtime_max_minutes: Number(event.target.value), overtime_daily_limit_minutes: Number(event.target.value) })}
          />
        </Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-white px-3 text-sm font-semibold text-zinc-700">
          <Checkbox
            checked={settings.overtime_salary_enabled}
            disabled={!settings.overtime_enabled}
            onChange={(event) => setSettings({ ...settings, overtime_salary_enabled: event.target.checked })}
          />
          تفعيل راتب الوقت الإضافي
        </label>
        <Field label="طريقة احتساب الراتب">
          <Select
            disabled={!settings.overtime_enabled || !settings.overtime_salary_enabled}
            value={settings.overtime_salary_rate}
            onChange={(event) => setSettings({ ...settings, overtime_salary_rate: event.target.value as AttendanceSettings["overtime_salary_rate"] })}
          >
            <option value="full">كامل الراتب</option>
            <option value="half">نصف الراتب</option>
            <option value="quarter">ربع الراتب</option>
          </Select>
        </Field>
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
