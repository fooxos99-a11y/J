"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceSettings } from "@/types/attendance";

export function AttendanceBalancesCard() {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  async function loadSettings() {
    try {
      setSettings(await attendanceService.getSettings());
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الأرصدة");
    }
  }

  async function saveBalances() {
    if (!settings) return;

    try {
      setSettings(await attendanceService.updateSettings({
        grace_minutes: settings.grace_minutes,
        monthly_permission_limit: settings.monthly_permission_limit,
        yearly_leave_limit: settings.yearly_leave_limit,
      }));
      setMessageTone("success");
      setMessage("تم الحفظ");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ الأرصدة");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSettings();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="grid gap-4">
      {message ? <Alert tone={messageTone}>{message}</Alert> : null}

      {settings ? (
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="دقائق التأخير المسموحة">
            <Input type="number" value={settings.grace_minutes} onChange={(event) => setSettings({ ...settings, grace_minutes: Number(event.target.value) })} />
          </Field>
          <Field label="دقائق الاستئذان الشهرية">
            <Input type="number" value={settings.monthly_permission_limit} onChange={(event) => setSettings({ ...settings, monthly_permission_limit: Number(event.target.value) })} />
          </Field>
          <Field label="الإجازات السنوية">
            <Input type="number" value={settings.yearly_leave_limit} onChange={(event) => setSettings({ ...settings, yearly_leave_limit: Number(event.target.value) })} />
          </Field>
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button onClick={saveBalances}>حفظ</Button>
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
