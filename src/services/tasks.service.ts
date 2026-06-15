import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Employee } from "@/types/attendance";
import type { EmployeeTask, TaskAttachment, TaskNotification, TaskStatus } from "@/types/tasks";

const bucket = "task-attachments";
const allowedAttachmentMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

function notificationTitle(status: TaskStatus) {
  if (status === "done") return "تم اعتماد المهمة كمنجزة";
  if (status === "blocked") return "تم تحويل المهمة إلى متعثرة";
  if (status === "in_progress") return "تمت إعادة المهمة إلى قيد التنفيذ";
  if (status === "in_review") return "تم إرسال المهمة للمراجعة";
  if (status === "late") return "تم تحويل المهمة إلى متأخرة";
  return "تحديث على المهمة";
}

async function getEmployeesMap() {
  const client = requireClient();
  const { data, error } = await client.from("employees").select("id,name");
  if (error) throw error;
  return new Map((data as Pick<Employee, "id" | "name">[]).map((employee) => [employee.id, employee.name]));
}

function safeStorageFileName(fileName: string) {
  const parts = fileName.split(".");
  const extension = parts.length > 1 ? parts.pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const baseName = parts.join(".").trim() || "file";
  const safeBase = baseName
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "file";

  return extension ? `${safeBase}.${extension}` : safeBase;
}

function uploadErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const lowerMessage = message.toLowerCase();
  if (lowerMessage.includes("invalid key")) return "اسم الملف غير مقبول، حاول مرة أخرى.";
  if (lowerMessage.includes("mime") || lowerMessage.includes("not allowed")) return "نوع الملف غير مسموح في مخزن المرفقات. فعّل PDF وWord وExcel والفيديو من إعدادات Supabase Storage.";
  return "تعذر رفع المرفق";
}

function isAllowedAttachment(file: File) {
  return file.type.startsWith("image/")
    || file.type.startsWith("video/")
    || allowedAttachmentMimeTypes.has(file.type)
    || /\.(pdf|doc|docx|xls|xlsx)$/i.test(file.name);
}

export const tasksService = {
  async syncLateTasks() {
    const client = requireClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from("employee_tasks")
      .select("*")
      .lt("due_at", now)
      .in("status", ["in_progress", "in_review"]);
    if (error) throw error;

    const lateTasks = data as EmployeeTask[];
    if (!lateTasks.length) return;

    const { error: updateError } = await client
      .from("employee_tasks")
      .update({ status: "late", updated_at: now })
      .in("id", lateTasks.map((task) => task.id));
    if (updateError) throw updateError;

  },

  async getTasks() {
    const client = requireClient();
    await this.syncLateTasks();
    const [{ data, error }, employees] = await Promise.all([
      client.from("employee_tasks").select("*").order("created_at", { ascending: false }),
      getEmployeesMap(),
    ]);
    if (error) throw error;
    return (data as EmployeeTask[]).map((task) => ({ ...task, employee_name: employees.get(task.employee_id) ?? "-" }));
  },

  async getEmployeeTasks(employeeId: string) {
    const client = requireClient();
    await this.syncLateTasks();
    const { data, error } = await client
      .from("employee_tasks")
      .select("*")
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const employees = await getEmployeesMap();
    return (data as EmployeeTask[]).map((task) => ({ ...task, employee_name: employees.get(task.employee_id) ?? "-" }));
  },

  async saveTask(task: Partial<EmployeeTask>, actorName = "المدير") {
    const client = requireClient();
    const payload = { ...task, updated_at: new Date().toISOString() };
    const query = task.id
      ? client.from("employee_tasks").update(payload).eq("id", task.id)
      : client.from("employee_tasks").insert({ ...payload, status: task.status ?? "in_progress" });
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    const saved = data as EmployeeTask;

    await this.createNotification({
      task_id: saved.id,
      recipient_employee_id: saved.employee_id,
      title: task.id ? "تم تعديل بيانات المهمة" : "تم إسناد مهمة جديدة",
      task_title: saved.title,
      actor_name: actorName,
    });

    return saved;
  },

  async deleteTask(id: string) {
    const client = requireClient();
    const { error } = await client.from("employee_tasks").delete().eq("id", id);
    if (error) throw error;
  },

  async updateTaskStatus(task: EmployeeTask, status: TaskStatus, values?: { blocked_reason?: string | null; actorName?: string | null }) {
    const client = requireClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from("employee_tasks")
      .update({
        status,
        blocked_reason: status === "blocked" ? values?.blocked_reason : null,
        blocked_at: status === "blocked" ? now : null,
        updated_at: now,
      })
      .eq("id", task.id)
      .select("*")
      .single();
    if (error) throw error;

    await this.createNotification({
      task_id: task.id,
      recipient_employee_id: status === "in_review" ? null : task.employee_id,
      title: notificationTitle(status),
      task_title: task.title,
      actor_name: values?.actorName ?? null,
    });

    return data as EmployeeTask;
  },

  async getAttachments(taskId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("task_attachments")
      .select("*")
      .eq("task_id", taskId)
      .order("created_at", { ascending: false });
    if (error) throw error;

    const attachments = data as TaskAttachment[];
    return Promise.all(
      attachments.map(async (attachment) => {
        const { data: signed } = await client.storage.from(bucket).createSignedUrl(attachment.file_path, 60 * 10);
        return { ...attachment, signed_url: signed?.signedUrl };
      }),
    );
  },

  async deleteTaskAttachments(taskId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("task_attachments")
      .select("id,file_path")
      .eq("task_id", taskId);
    if (error) throw error;

    const attachments = data as Pick<TaskAttachment, "id" | "file_path">[];
    const filePaths = attachments.map((attachment) => attachment.file_path).filter(Boolean);
    if (filePaths.length) {
      const { error: storageError } = await client.storage.from(bucket).remove(filePaths);
      if (storageError) throw storageError;
    }

    if (attachments.length) {
      const { error: deleteError } = await client.from("task_attachments").delete().eq("task_id", taskId);
      if (deleteError) throw deleteError;
    }
  },

  async uploadAttachments(task: EmployeeTask, files: File[], uploadedBy: string | null, options?: { replaceExisting?: boolean }) {
    if (!files.length) return [];
    const client = requireClient();
    const uploaded: TaskAttachment[] = [];
    const invalidFile = files.find((file) => !isAllowedAttachment(file));
    if (invalidFile) {
      throw new Error("صيغة الملف غير مدعومة. المسموح: الصور، PDF، Word، Excel، والفيديو.");
    }

    if (options?.replaceExisting) {
      await this.deleteTaskAttachments(task.id);
    }

    for (const file of files) {
      const filePath = `${task.id}/${crypto.randomUUID()}-${safeStorageFileName(file.name)}`;
      const { error: uploadError } = await client.storage.from(bucket).upload(filePath, file);
      if (uploadError) throw new Error(uploadErrorMessage(uploadError));

      const { data, error } = await client
        .from("task_attachments")
        .insert({
          task_id: task.id,
          employee_id: task.employee_id,
          file_name: file.name,
          file_path: filePath,
          file_type: file.type,
          file_size: file.size,
          uploaded_by: uploadedBy,
        })
        .select("*")
        .single();
      if (error) throw error;
      uploaded.push(data as TaskAttachment);
    }

    return uploaded;
  },

  async createNotification(notification: Partial<TaskNotification>) {
    const client = requireClient();
    const { error } = await client.from("task_notifications").insert(notification);
    if (error) throw error;
  },

  async getNotifications(employeeId: string | null) {
    const client = requireClient();
    const query = client.from("task_notifications").select("*").order("created_at", { ascending: false }).limit(20);
    const { data, error } = employeeId
      ? await query.or(`recipient_employee_id.eq.${employeeId},recipient_employee_id.is.null`)
      : await query.is("recipient_employee_id", null);
    if (error) throw error;
    return data as TaskNotification[];
  },

  async markAllNotificationsRead(employeeId: string | null) {
    const client = requireClient();
    const query = client.from("task_notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    const { error } = employeeId
      ? await query.or(`recipient_employee_id.eq.${employeeId},recipient_employee_id.is.null`)
      : await query.is("recipient_employee_id", null);
    if (error) throw error;
  },
};
