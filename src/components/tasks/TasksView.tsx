"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { taskStatusOptions } from "@/constants/tasks";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";
import { attendanceService } from "@/services/attendance.service";
import { tasksService } from "@/services/tasks.service";
import type { Employee } from "@/types/attendance";
import type { EmployeeTask, TaskAttachment } from "@/types/tasks";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Tooltip } from "@/components/ui/Tooltip";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { AttachmentPreviewModal } from "@/components/tasks/AttachmentPreviewModal";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { TaskStatusModal } from "@/components/tasks/TaskStatusModal";

type SortMode = "due" | "newest";
type TasksViewMode = "manager" | "employee";
const attachmentInputAccept = "image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" });
}

function EditIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m4 20 4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 3v5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg className="size-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 16V4m0 0 4 4m-4-4-4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SmallLoadingIcon() {
  return (
    <svg className="size-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-90" d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function TasksView({ mode = "manager" }: { mode?: TasksViewMode }) {
  const { employee, loading: loadingEmployee } = useCurrentEmployeeState();
  const searchParams = useSearchParams();
  const isManager = mode === "manager";
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [attachments, setAttachments] = useState<Record<string, TaskAttachment[]>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [formTask, setFormTask] = useState<EmployeeTask | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmployeeTask | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [statusTask, setStatusTask] = useState<EmployeeTask | null>(null);
  const [preview, setPreview] = useState<{ attachment: TaskAttachment; task: EmployeeTask } | null>(null);
  const [uploadingTaskId, setUploadingTaskId] = useState("");
  const [completingTaskId, setCompletingTaskId] = useState("");
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(isManager ? "in_review" : "in_progress");
  const sortMode: SortMode = "due";

  const loadTasks = useCallback(async function loadTasks() {
    if (loadingEmployee) return;
    setLoading(true);
    setTasks([]);
    setAttachments({});
    try {
      const nextTasks = isManager ? await tasksService.getTasks() : employee ? await tasksService.getEmployeeTasks(employee.id) : [];
      setTasks(nextTasks);
      const nextAttachments: Record<string, TaskAttachment[]> = {};
      await Promise.all(nextTasks.map(async (task) => {
        nextAttachments[task.id] = await tasksService.getAttachments(task.id);
      }));
      setAttachments(nextAttachments);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحميل المهام");
    } finally {
      setLoading(false);
    }
  }, [employee, isManager, loadingEmployee]);

  useEffect(() => {
    attendanceService.getEmployees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  useEffect(() => {
    if (!isManager || !employees.length) return;
    if (!employeeFilter || !employees.some((item) => item.id === employeeFilter)) {
      const timer = window.setTimeout(() => setEmployeeFilter(employees[0].id), 0);
      return () => window.clearTimeout(timer);
    }
  }, [employeeFilter, employees, isManager]);

  useEffect(() => {
    const timer = window.setTimeout(loadTasks, 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  useEffect(() => {
    const taskId = searchParams.get("task");
    if (!taskId) return;
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    const timer = window.setTimeout(() => setStatusTask(task), 0);
    return () => window.clearTimeout(timer);
  }, [searchParams, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => !employeeFilter || task.employee_id === employeeFilter)
      .filter((task) => !statusFilter || task.status === statusFilter)
      .sort((a, b) => sortMode === "due"
        ? new Date(a.due_at).getTime() - new Date(b.due_at).getTime()
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [employeeFilter, sortMode, statusFilter, tasks]);

  async function deleteTask() {
    if (!deleteTarget) return;
    try {
      await tasksService.deleteTask(deleteTarget.id);
      setDeleteTarget(null);
      await loadTasks();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حذف المهمة");
    }
  }

  function openCreate() {
    setFormTask(null);
    setFormOpen(true);
  }

  async function uploadTaskFiles(task: EmployeeTask, files: FileList | null) {
    if (!files?.length) return;
    setUploadingTaskId(task.id);
    setMessage("");
    try {
      let nextTask = task;
      await tasksService.uploadAttachments(task, Array.from(files), employee?.name ?? "الموظف", { replaceExisting: !isManager });
      if (!isManager && (task.status === "in_progress" || task.status === "done")) {
        nextTask = await tasksService.updateTaskStatus(task, "in_review", { actorName: employee?.name ?? "الموظف" });
      }
      const nextAttachments = await tasksService.getAttachments(task.id);
      setAttachments((current) => ({ ...current, [task.id]: nextAttachments }));
      setTasks((current) => current.map((item) => (item.id === task.id ? { ...item, ...nextTask } : item)));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع المرفق");
    } finally {
      setUploadingTaskId("");
    }
  }

  async function completePreviewTask() {
    if (!preview) return;
    setCompletingTaskId(preview.task.id);
    setMessage("");
    try {
      await tasksService.updateTaskStatus(preview.task, "done", { actorName: employee?.name ?? "المدير" });
      setPreview(null);
      await loadTasks();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إنجاز المهمة");
    } finally {
      setCompletingTaskId("");
    }
  }

  async function replacePreviewFile(files: FileList | null) {
    if (!preview || !files?.length) return;
    await uploadTaskFiles(preview.task, files);
    setPreview(null);
    if (replaceInputRef.current) {
      replaceInputRef.current.value = "";
    }
  }

  async function openStatus(task: EmployeeTask) {
    if (task.status === "late") return;
    if (!isManager) {
      if (task.status !== "in_progress") return;
      setMessage("");
      setLoading(true);
      try {
        await tasksService.updateTaskStatus(task, "in_review", { actorName: employee?.name ?? "الموظف" });
        await loadTasks();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "تعذر إرسال المهمة للمراجعة");
      } finally {
        setLoading(false);
      }
      return;
    }
    setStatusTask(task);
  }

  const statusHeader = (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      الحالة
      {!isManager ? (
        <Tooltip label="اضغط على الحالة لإتمام المهمة">
          <span className="grid size-3.5 shrink-0 place-items-center rounded-full bg-yellow-100 text-[9px] font-black leading-none text-yellow-700">!</span>
        </Tooltip>
      ) : null}
    </span>
  );

  const columns = [
    { key: "title" as const, header: "المهمة" },
    isManager ? { key: "employee_name" as const, header: "الموظف" } : { key: "description" as const, header: "الوصف" },
    { key: "due_at" as const, header: "موعد التسليم", render: (row: EmployeeTask) => formatDateTime(row.due_at) },
    { key: "status" as const, header: statusHeader, render: (row: EmployeeTask) => <TaskStatusBadge status={row.status} onClick={row.status === "late" ? undefined : () => { void openStatus(row); }} /> },
    {
      key: "attachments" as const,
      header: "المرفقات",
      render: (row: EmployeeTask) => (
        <div className="flex flex-wrap gap-1">
          {isManager ? (attachments[row.id] ?? []).map((attachment) => (
            <IconButton key={attachment.id} className="size-8 text-teal-700" aria-label={attachment.file_name} onClick={() => setPreview({ attachment, task: row })}>
              <FileIcon />
            </IconButton>
          )) : null}
          {!isManager && (attachments[row.id] ?? []).length ? (
            (attachments[row.id] ?? []).map((attachment) => (
              <IconButton key={attachment.id} className="size-8 text-teal-700" aria-label={attachment.file_name} onClick={() => setPreview({ attachment, task: row })}>
                {uploadingTaskId === row.id ? <SmallLoadingIcon /> : <FileIcon />}
              </IconButton>
            ))
          ) : null}
          {!isManager && !(attachments[row.id] ?? []).length ? (
            <label className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-teal-700 transition hover:bg-teal-50 active:scale-95" aria-label="رفع مرفق">
              {uploadingTaskId === row.id ? <SmallLoadingIcon /> : <UploadIcon />}
              <input className="sr-only" type="file" multiple accept={attachmentInputAccept} disabled={uploadingTaskId === row.id} onChange={(event) => uploadTaskFiles(row, event.target.files)} />
            </label>
          ) : null}
          {isManager && !(attachments[row.id] ?? []).length ? "-" : null}
        </div>
      ),
    },
    ...(isManager ? [{
      key: "actions" as const,
      header: "",
      render: (row: EmployeeTask) => (
        <div className="flex gap-1">
          <IconButton className="size-8 text-teal-700" aria-label="تعديل" onClick={() => { setFormTask(row); setFormOpen(true); }}>
            <EditIcon />
          </IconButton>
          <IconButton className="size-8 text-rose-600" aria-label="حذف" onClick={() => setDeleteTarget(row)}>
            <DeleteIcon />
          </IconButton>
        </div>
      ),
    }] : []),
  ];

  return (
    <div className="grid gap-5">
      {message ? <Alert tone="error">{message}</Alert> : null}

      {loading || loadingEmployee ? (
        <Card className="grid min-h-52 place-items-center">
          <Spinner />
        </Card>
      ) : (
      <>
      <Card className="grid gap-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-2 sm:flex sm:items-center">
            {isManager ? (
              <Select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)}>
                {employees.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            ) : null}
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {taskStatusOptions.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </div>
          {isManager ? <Button onClick={openCreate}>إضافة مهمة</Button> : null}
        </div>

        <Table data={filteredTasks} columns={columns} />
      </Card>
      </>
      )}

      <TaskFormModal open={formOpen} task={formTask} actorName={employee?.name ?? "المدير"} onClose={() => setFormOpen(false)} onSaved={loadTasks} />
      <TaskStatusModal task={statusTask} role={isManager ? "manager" : "employee"} actorName={employee?.name ?? "المدير"} onClose={() => setStatusTask(null)} onSaved={loadTasks} />
      <input ref={replaceInputRef} className="sr-only" type="file" multiple accept={attachmentInputAccept} onChange={(event) => void replacePreviewFile(event.target.files)} />
      <AttachmentPreviewModal
        attachment={preview?.attachment ?? null}
        onClose={() => setPreview(null)}
        actionLabel={isManager ? "إنجاز المهمة" : "تغيير الملف"}
        actionDisabled={Boolean(preview && (uploadingTaskId === preview.task.id || completingTaskId === preview.task.id || (isManager && preview.task.status === "done")))}
        onAction={isManager ? () => void completePreviewTask() : () => replaceInputRef.current?.click()}
      />
      <ConfirmModal open={Boolean(deleteTarget)} title="حذف المهمة؟" onConfirm={deleteTask} onClose={() => setDeleteTarget(null)} />
    </div>
  );
}
