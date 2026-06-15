import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { paths } from "@/routes/paths";
import type { Employee } from "@/types/attendance";
import type { FinanceDashboardStats, FinanceRequest, FinanceRequestPayload, FinanceRequestStatus } from "@/types/finance";

const bucket = "finance-attachments";

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

function attachEmployeeNames(requests: FinanceRequest[], employees: Employee[]) {
  return requests.map((request) => ({
    ...request,
    employee_name: employees.find((employee) => employee.id === request.employee_id)?.name ?? "-",
    manager_name: employees.find((employee) => employee.id === request.manager_id)?.name ?? "-",
    accountant_name: employees.find((employee) => employee.id === request.accountant_id)?.name ?? "-",
  }));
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

async function withSignedUrls(requests: FinanceRequest[]) {
  const client = requireClient();
  return Promise.all(requests.map(async (request) => {
    const attachments = await Promise.all((request.attachments ?? []).map(async (attachment) => {
      const { data } = await client.storage.from(bucket).createSignedUrl(attachment.file_url, 60 * 10);
      return { ...attachment, file_url: data?.signedUrl ?? attachment.file_url };
    }));
    return { ...request, attachments };
  }));
}

async function uploadFinanceAttachments(requestId: string, files: File[], uploadedBy: string, attachmentType: string) {
  if (!files.length) return;
  const client = requireClient();

  for (const file of files) {
    const filePath = `${requestId}/${crypto.randomUUID()}-${safeStorageFileName(file.name)}`;
    const { error: uploadError } = await client.storage.from(bucket).upload(filePath, file);
    if (uploadError) throw uploadError;

    const { error } = await client.from("finance_attachments").insert({
      finance_request_id: requestId,
      file_name: file.name,
      file_url: filePath,
      file_type: file.type,
      attachment_type: attachmentType,
      uploaded_by: uploadedBy,
    });
    if (error) throw error;
  }
}

async function createAuditLog(requestId: string, actorId: string | null, action: string, notes?: string | null) {
  const client = requireClient();
  const { error } = await client.from("finance_audit_logs").insert({
    finance_request_id: requestId,
    actor_id: actorId,
    action,
    notes: notes || null,
  });
  if (error) throw error;
}

async function getEmployeeName(employeeId: string) {
  const client = requireClient();
  const { data, error } = await client.from("employees").select("name").eq("id", employeeId).maybeSingle();
  if (error) throw error;
  return data?.name ?? "موظف";
}

async function createFinanceNotification(values: {
  recipient_employee_id: string;
  title: string;
  task_title: string;
  actor_name: string;
  link_path: string;
}) {
  const client = requireClient();
  const { error } = await client.from("task_notifications").insert({
    task_id: null,
    recipient_employee_id: values.recipient_employee_id,
    title: values.title,
    task_title: values.task_title,
    actor_name: values.actor_name,
    link_path: values.link_path,
  });
  if (error) throw error;
}

async function notifyAccountants(title: string, actorName: string) {
  const client = requireClient();
  const { data, error } = await client.from("employees").select("id, allowed_sections");
  if (error) throw error;

  const accountants = (data as Pick<Employee, "id" | "allowed_sections">[]).filter((employee) => employee.allowed_sections?.includes("accounting"));
  await Promise.all(accountants.map((accountant) => createFinanceNotification({
    recipient_employee_id: accountant.id,
    title: "طلب صرف جديد بانتظار إجراء المحاسب",
    task_title: title,
    actor_name: actorName,
    link_path: paths.accountantDashboard,
  })));
}

export const financeService = {
  async getMyRequests(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("finance_requests")
      .select("*, attachments:finance_attachments(*)")
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withSignedUrls(data as FinanceRequest[]);
  },

  async getManagerRequests(managerId: string, employees: Employee[]) {
    const client = requireClient();
    const { data, error } = await client
      .from("finance_requests")
      .select("*, attachments:finance_attachments(*)")
      .eq("manager_id", managerId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withSignedUrls(attachEmployeeNames(data as FinanceRequest[], employees));
  },

  async getAccountantRequests(employees: Employee[]) {
    const client = requireClient();
    const { data, error } = await client
      .from("finance_requests")
      .select("*, attachments:finance_attachments(*)")
      .in("status", ["approved", "in_disbursement", "paid"])
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withSignedUrls(attachEmployeeNames(data as FinanceRequest[], employees));
  },

  async getLedgerRequests(employees: Employee[]) {
    const client = requireClient();
    const { data, error } = await client
      .from("finance_requests")
      .select("*, attachments:finance_attachments(*)")
      .eq("status", "paid")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withSignedUrls(attachEmployeeNames(data as FinanceRequest[], employees));
  },

  async createRequest(payload: FinanceRequestPayload, files: File[]) {
    const client = requireClient();
    const { data, error } = await client
      .from("finance_requests")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw error;

    await uploadFinanceAttachments(data.id, files, payload.employee_id, "request");
    await createAuditLog(data.id, payload.employee_id, payload.status === "approved" ? "manager_direct_approved" : "submitted", payload.title);

    if (payload.status === "pending_approval" && payload.manager_id) {
      await createFinanceNotification({
        recipient_employee_id: payload.manager_id,
        title: "طلب صرف جديد بانتظار اعتمادك",
        task_title: payload.title,
        actor_name: await getEmployeeName(payload.employee_id),
        link_path: paths.financeApprovals,
      });
    }
    if (payload.status === "approved") {
      await notifyAccountants(payload.title, await getEmployeeName(payload.employee_id));
    }

    return data as FinanceRequest;
  },

  async updateStatus(id: string, status: FinanceRequestStatus, actorId: string, notes?: string) {
    const client = requireClient();
    const payload: Partial<FinanceRequest> = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (status === "approved" || status === "rejected" || status === "needs_changes") {
      payload.manager_notes = notes ?? null;
    }
    if (status === "in_disbursement" || status === "paid") {
      payload.accountant_id = actorId;
      payload.accountant_notes = notes ?? null;
    }

    const { data, error } = await client
      .from("finance_requests")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    await createAuditLog(id, actorId, status, notes);
    return data as FinanceRequest;
  },

  async payRequest(id: string, accountantId: string, amountPaid: number, notes: string, files: File[]) {
    const client = requireClient();
    const { data, error } = await client
      .from("finance_requests")
      .update({
        accountant_id: accountantId,
        amount_paid: amountPaid,
        accountant_notes: notes || null,
        status: "paid",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;

    await uploadFinanceAttachments(id, files, accountantId, "payment");
    await createAuditLog(id, accountantId, "paid", notes);

    return data as FinanceRequest;
  },

  getDashboardStats(requests: FinanceRequest[]): FinanceDashboardStats {
    return {
      totalRequests: requests.length,
      pendingApproval: requests.filter((item) => item.status === "pending_approval").length,
      approved: requests.filter((item) => item.status === "approved").length,
      rejected: requests.filter((item) => item.status === "rejected").length,
      inDisbursement: requests.filter((item) => item.status === "in_disbursement").length,
      paid: requests.filter((item) => item.status === "paid").length,
      totalPaid: requests.reduce((total, item) => total + (item.amount_paid ?? 0), 0),
      totalPending: requests
        .filter((item) => item.status !== "paid" && item.status !== "rejected" && item.status !== "cancelled")
        .reduce((total, item) => total + item.amount_requested, 0),
    };
  },
};
