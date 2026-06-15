import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { paths } from "@/routes/paths";
import { attendanceService } from "@/services/attendance.service";
import type { EmployeeTransaction, EmployeeTransactionStatus } from "@/types/attendance";

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

async function withEmployeeNames(transactions: EmployeeTransaction[]) {
  const employees = await attendanceService.getEmployees();

  return transactions.map((transaction) => ({
    ...transaction,
    from_employee_name: employees.find((employee) => employee.id === transaction.from_employee_id)?.name ?? "-",
    to_employee_name: employees.find((employee) => employee.id === transaction.to_employee_id)?.name ?? "-",
  }));
}

async function employeeName(employeeId: string) {
  const employees = await attendanceService.getEmployees();
  return employees.find((employee) => employee.id === employeeId)?.name ?? "موظف";
}

async function createNotification(values: {
  recipient_employee_id: string;
  title: string;
  task_title: string;
  actor_name: string;
}) {
  const client = requireClient();
  const { error } = await client.from("task_notifications").insert({
    task_id: null,
    recipient_employee_id: values.recipient_employee_id,
    title: values.title,
    task_title: values.task_title,
    actor_name: values.actor_name,
    link_path: paths.transactions,
  });
  if (error) throw error;
}

export const transactionsService = {
  async getAllTransactions() {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_transactions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withEmployeeNames(data as EmployeeTransaction[]);
  },

  async getAssignedToMe(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_transactions")
      .select("*")
      .eq("to_employee_id", employeeId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withEmployeeNames(data as EmployeeTransaction[]);
  },

  async getAssignedByMe(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_transactions")
      .select("*")
      .eq("from_employee_id", employeeId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return withEmployeeNames(data as EmployeeTransaction[]);
  },

  async createTransaction(transaction: {
    from_employee_id: string;
    to_employee_id: string;
    title: string;
    details: string;
  }) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_transactions")
      .insert({ ...transaction, status: "pending" })
      .select("*")
      .single();
    if (error) throw error;
    const saved = data as EmployeeTransaction;
    await createNotification({
      recipient_employee_id: saved.to_employee_id,
      title: "تم إسناد معاملة جديدة",
      task_title: saved.title,
      actor_name: await employeeName(saved.from_employee_id),
    });
    return saved;
  },

  async updateStatus(transactionId: string, status: EmployeeTransactionStatus) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_transactions")
      .update({
        status,
        completed_at: status === "done" ? new Date().toISOString() : null,
      })
      .eq("id", transactionId)
      .select("*")
      .single();
    if (error) throw error;
    const updated = data as EmployeeTransaction;
    if (status === "done") {
      await createNotification({
        recipient_employee_id: updated.from_employee_id,
        title: "تم إنجاز المعاملة",
        task_title: updated.title,
        actor_name: await employeeName(updated.to_employee_id),
      });
    }
    return updated;
  },
};
