"use client";

import { useEffect, useState } from "react";
import { attendanceService } from "@/services/attendance.service";
import { tasksService } from "@/services/tasks.service";
import type { Employee } from "@/types/attendance";
import type { EmployeeTask } from "@/types/tasks";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { TimeField } from "@/components/ui/TimeField";

type TaskFormModalProps = {
  open: boolean;
  task: EmployeeTask | null;
  actorName: string;
  onClose: () => void;
  onSaved: () => void;
};

function datePart(value?: string) {
  return value ? value.slice(0, 10) : "";
}

function timePart(value?: string) {
  return value ? value.slice(11, 16) : "16:00";
}

function todayPart() {
  return new Date().toISOString().slice(0, 10);
}

export function TaskFormModal({ open, task, actorName, onClose, onSaved }: TaskFormModalProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("16:00");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    attendanceService.getEmployees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setEmployeeId(task?.employee_id ?? "");
      setTitle(task?.title ?? "");
      setDescription(task?.description ?? "");
      setDueDate(datePart(task?.due_at) || todayPart());
      setDueTime(timePart(task?.due_at));
      setMessage("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, task]);

  async function saveTask() {
    if (!employeeId || !title.trim() || !description.trim() || !dueDate || !dueTime) {
      setMessage("أكمل البيانات الأساسية");
      return;
    }
    if (dueDate < todayPart()) {
      setMessage("لا يمكن اختيار تاريخ سابق");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      await tasksService.saveTask({
        id: task?.id,
        employee_id: employeeId,
        title: title.trim(),
        description: description.trim(),
        due_at: new Date(`${dueDate}T${dueTime}:00`).toISOString(),
        priority: task?.priority ?? "medium",
        manager_notes: task?.manager_notes ?? null,
      }, actorName);
      onSaved();
      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حفظ المهمة");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={task ? "تعديل مهمة" : "إضافة مهمة"}>
      <div className="grid max-h-[76vh] gap-4 overflow-visible pr-1">
        {message ? <Alert tone="error">{message}</Alert> : null}
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm font-medium">
            الموظف
            <Select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
              <option value="" disabled>اختر الموظف</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </Select>
          </label>
        </div>

        <label className="grid gap-1 text-sm font-medium">
          عنوان المهمة
          <Input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>

        <label className="grid gap-1 text-sm font-medium">
          وصف المهمة
          <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">
            تاريخ التسليم
            <Input type="date" min={todayPart()} value={dueDate} placeholder="اختر التاريخ" onChange={(event) => setDueDate(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            وقت التسليم
            <TimeField value={dueTime} onChange={setDueTime} />
          </label>
        </div>

        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-zinc-100 bg-white pt-3">
          <Button variant="secondary" onClick={onClose}>إلغاء</Button>
          <Button onClick={saveTask} disabled={saving}>{saving ? "جار الحفظ" : "حفظ"}</Button>
        </div>
      </div>
    </Modal>
  );
}
