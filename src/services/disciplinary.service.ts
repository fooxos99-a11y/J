import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { EmployeeDisciplinaryAction } from "@/types/disciplinary";

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

export const disciplinaryService = {
  async getForEmployee(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_disciplinary_actions")
      .select("*")
      .eq("employee_id", employeeId)
      .order("action_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as EmployeeDisciplinaryAction[];
  },

  async getForEmployees(employeeIds: string[]) {
    if (!employeeIds.length) return [];
    const client = requireClient();
    const { data, error } = await client
      .from("employee_disciplinary_actions")
      .select("*")
      .in("employee_id", employeeIds)
      .order("action_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as EmployeeDisciplinaryAction[];
  },

  async save(action: Partial<EmployeeDisciplinaryAction>) {
    const client = requireClient();
    const payload = { ...action, updated_at: new Date().toISOString() };
    const { data, error } = await client
      .from("employee_disciplinary_actions")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw error;
    return data as EmployeeDisciplinaryAction;
  },
};
