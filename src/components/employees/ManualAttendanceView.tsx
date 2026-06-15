"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { Table, type Column } from "@/components/ui/Table";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceEntry, Employee } from "@/types/attendance";
import { formatSaudiTime, getSaudiDate } from "@/utils/attendance";

type ManualAttendanceRow = {
  id: string;
  employee: Employee;
  entry: AttendanceEntry | null;
  checkIn: string;
  checkOut: string;
};

type ManualAttendanceModalProps = {
  date: string;
  row: ManualAttendanceRow | null;
  onClose: () => void;
  onSaved: () => void;
  onMessage: (tone: "success" | "error", message: string) => void;
};

function getInputTime(value?: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

function getPrimaryEntry(entries: AttendanceEntry[]) {
  return entries.find((entry) => !entry.check_out_at) ?? entries[0] ?? null;
}

function ManualAttendanceModal({ date, row, onClose, onSaved, onMessage }: ManualAttendanceModalProps) {
  const [checkInTime, setCheckInTime] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCheckInTime(getInputTime(row?.entry?.check_in_at));
      setCheckOutTime(getInputTime(row?.entry?.check_out_at));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [row]);

  async function saveAttendance() {
    if (!row) return;
    if (!checkInTime) {
      onMessage("error", "وقت الحضور مطلوب");
      return;
    }
    if (checkOutTime && checkOutTime <= checkInTime) {
      onMessage("error", "وقت الانصراف يجب أن يكون بعد وقت الحضور");
      return;
    }

    setSaving(true);
    try {
      await attendanceService.saveManualAttendance({
        entryId: row.entry?.id,
        employeeId: row.employee.id,
        date,
        checkInTime,
        checkOutTime: checkOutTime || undefined,
      });
      onMessage("success", "تم حفظ التحضير اليدوي");
      onSaved();
      onClose();
    } catch (error) {
      onMessage("error", error instanceof Error ? error.message : "تعذر حفظ التحضير اليدوي");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(row)} title="تعديل التحضير" size="sm">
      <div className="grid gap-4">
        <div className="text-sm font-semibold text-zinc-800">{row?.employee.name}</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold text-zinc-700">
            الحضور من
            <Input type="time" value={checkInTime} onChange={(event) => setCheckInTime(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-zinc-700">
            الانصراف إلى
            <Input type="time" value={checkOutTime} onChange={(event) => setCheckOutTime(event.target.value)} />
          </label>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button type="button" onClick={saveAttendance} disabled={saving}>
            حفظ
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function ManualAttendanceView() {
  const [date, setDate] = useState("");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const [editingRow, setEditingRow] = useState<ManualAttendanceRow | null>(null);

  const rows = useMemo<ManualAttendanceRow[]>(() => {
    const entriesByEmployee = new Map<string, AttendanceEntry[]>();
    entries.forEach((entry) => {
      entriesByEmployee.set(entry.employee_id, [...(entriesByEmployee.get(entry.employee_id) ?? []), entry]);
    });

    return employees.map((employee) => {
      const employeeEntries = entriesByEmployee.get(employee.id) ?? [];
      const entry = getPrimaryEntry(employeeEntries);
      return {
        id: employee.id,
        employee,
        entry,
        checkIn: formatSaudiTime(entry?.check_in_at),
        checkOut: entry && !entry.check_out_at ? "لم ينصرف" : formatSaudiTime(entry?.check_out_at),
      };
    });
  }, [employees, entries]);

  const loadAttendance = useCallback(async () => {
    if (!date) return;
    setLoading(true);
    try {
      const [nextEmployees, nextEntries] = await Promise.all([
        attendanceService.getEmployees(),
        attendanceService.getEntriesForDate(date),
      ]);
      setEmployees(nextEmployees);
      setEntries(nextEntries);
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل التحضير اليدوي");
    } finally {
      setLoading(false);
    }
  }, [date]);

  function showMessage(tone: "success" | "error", nextMessage: string) {
    setMessageTone(tone);
    setMessage(nextMessage);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setDate(getSaudiDate()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAttendance();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAttendance]);

  const columns: Column<ManualAttendanceRow>[] = [
    { key: "employee", header: "الموظف", render: (row) => row.employee.name },
    { key: "checkIn", header: "من" },
    { key: "checkOut", header: "إلى" },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <Button type="button" variant="secondary" onClick={() => setEditingRow(row)}>
          تعديل
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <Card className="grid gap-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_minmax(12rem,18rem)] sm:items-end">
          <CardTitle>التحضير اليدوي</CardTitle>
          <label className="grid gap-1 text-sm font-semibold text-zinc-700">
            التاريخ
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
        </div>

        {message ? <Alert tone={messageTone}>{message}</Alert> : null}

        {loading ? (
          <div className="grid min-h-52 place-items-center">
            <Spinner />
          </div>
        ) : (
          <Table<ManualAttendanceRow> data={rows} columns={columns} />
        )}
      </Card>

      <ManualAttendanceModal date={date} row={editingRow} onClose={() => setEditingRow(null)} onSaved={loadAttendance} onMessage={showMessage} />
    </DashboardLayout>
  );
}
