export type DisciplinaryActionType = "warning" | "questioning" | "notice" | "deduction";
export type DisciplinaryActionStatus = "open" | "responded" | "closed" | "cancelled";

export type EmployeeDisciplinaryAction = {
  id: string;
  employee_id: string;
  issued_by_employee_id: string | null;
  action_type: DisciplinaryActionType;
  title: string;
  details: string;
  action_date: string;
  requires_employee_response: boolean;
  employee_response: string | null;
  status: DisciplinaryActionStatus;
  created_at: string;
  updated_at: string | null;
  employee_name?: string;
  issued_by_employee_name?: string;
};
