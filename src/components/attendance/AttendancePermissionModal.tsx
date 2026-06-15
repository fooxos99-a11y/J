"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { attendanceService } from "@/services/attendance.service";
import { getSaudiDate } from "@/utils/attendance";

type AttendancePermissionModalProps = {
  employeeId: string;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  onMessage: (tone: "success" | "error", message: string) => void;
};

function getTimeMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
}

export function AttendancePermissionModal({ employeeId, open, onClose, onSaved, onMessage }: AttendancePermissionModalProps) {
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitPermission() {
    if (!employeeId) return;
    if (!startTime || !endTime || endTime <= startTime) {
      onMessage("error", "وقت بداية ونهاية الاستئذان مطلوبان وبترتيب صحيح");
      return;
    }

    setSaving(true);
    try {
      const minutes = getTimeMinutes(endTime) - getTimeMinutes(startTime);
      const title = reason.trim() || "استئذان";
      await attendanceService.saveEmployeeRequest({
        employee_id: employeeId,
        request_type: "permission",
        title,
        details: title,
        start_date: getSaudiDate(),
        end_date: getSaudiDate(),
        permission_start_time: startTime,
        permission_end_time: endTime,
        permission_minutes: minutes,
        status: "pending",
      });
      setStartTime("");
      setEndTime("");
      setReason("");
      onMessage("success", "تم إرسال طلب الاستئذان");
      onSaved();
      onClose();
    } catch (error) {
      onMessage("error", error instanceof Error ? error.message : "تعذر إرسال طلب الاستئذان");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title="طلب استئذان" size="sm">
      <div className="grid gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold text-zinc-700">
            من الساعة
            <Input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-zinc-700">
            إلى الساعة
            <Input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-semibold text-zinc-700">
          السبب
          <Textarea className="min-h-24 resize-none" value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button type="button" onClick={submitPermission} disabled={saving}>
            إرسال الطلب
          </Button>
        </div>
      </div>
    </Modal>
  );
}
