"use client";

import { useEffect, useState } from "react";
import { taskStatuses } from "@/constants/tasks";
import { tasksService } from "@/services/tasks.service";
import type { EmployeeTask, TaskStatus } from "@/types/tasks";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";

type TaskStatusModalProps = {
  task: EmployeeTask | null;
  role: "manager" | "employee";
  actorName: string;
  onClose: () => void;
  onSaved: () => void;
};

const blockedReasons = ["انتظار موافقة", "نقص معلومات", "مشكلة تقنية", "انتظار جهة خارجية", "سبب مخصص"];

export function TaskStatusModal({ task, role, actorName, onClose, onSaved }: TaskStatusModalProps) {
  const [nextStatus, setNextStatus] = useState<TaskStatus>("in_progress");
  const [blockedReason, setBlockedReason] = useState("");
  const [customBlockedReason, setCustomBlockedReason] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!task) return;
    const timer = window.setTimeout(() => {
      setNextStatus(role === "employee" ? "in_review" : task.status);
      setBlockedReason("انتظار موافقة");
      setCustomBlockedReason("");
      setFiles([]);
      setMessage("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [role, task]);

  if (!task) return null;

  const managerStatuses: TaskStatus[] = task.status === "in_review" ? ["done", "blocked", "in_progress"] : ["in_progress", "late", "blocked", "done"];
  const reason = blockedReason === "سبب مخصص" ? customBlockedReason.trim() : blockedReason;

  async function saveStatus() {
    if (!task) return;
    if (role === "employee" && task.status !== "in_progress") {
      setMessage("يمكن رفع المهمة للمراجعة فقط وهي قيد التنفيذ");
      return;
    }
    if (nextStatus === "blocked" && !reason) {
      setMessage("اكتب سبب التعثر");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const updated = await tasksService.updateTaskStatus(task, nextStatus, { blocked_reason: reason || null, actorName });
      await tasksService.uploadAttachments(updated, files, actorName, { replaceExisting: role === "employee" });
      onSaved();
      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحديث الحالة");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(task)} title="تحديث حالة المهمة">
      <div className="grid gap-4">
        {message ? <Alert tone="error">{message}</Alert> : null}
        <div className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
          <span className="text-sm font-semibold">{task.title}</span>
          <TaskStatusBadge status={task.status} />
        </div>

        {role === "employee" ? (
          <div className="grid gap-3">
            <TaskStatusBadge status="in_review" />
            <label className="grid gap-1 text-sm font-medium">
              مرفقات المراجعة
              <Input type="file" multiple accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => setFiles(Array.from(event.target.files ?? []))} />
            </label>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {managerStatuses.map((status) => (
                <TaskStatusBadge key={status} status={status} onClick={() => setNextStatus(status)} />
              ))}
            </div>
            <p className="text-sm text-zinc-600">الحالة المختارة: {taskStatuses[nextStatus]}</p>
            {nextStatus === "blocked" ? (
              <div className="grid gap-3">
                <label className="grid gap-1 text-sm font-medium">
                  سبب التعثر
                  <Select value={blockedReason} onChange={(event) => setBlockedReason(event.target.value)}>
                    {blockedReasons.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </label>
                {blockedReason === "سبب مخصص" ? (
                  <Textarea value={customBlockedReason} onChange={(event) => setCustomBlockedReason(event.target.value)} />
                ) : null}
              </div>
            ) : null}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>إلغاء</Button>
          <Button onClick={saveStatus} disabled={saving}>{saving ? "جار الحفظ" : nextStatus === "done" ? "إنجاز المهمة" : "حفظ"}</Button>
        </div>
      </div>
    </Modal>
  );
}
