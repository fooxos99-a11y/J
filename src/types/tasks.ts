export type TaskStatus = "in_progress" | "in_review" | "done" | "late" | "blocked";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type EmployeeTask = {
  id: string;
  employee_id: string;
  title: string;
  description: string;
  due_at: string;
  priority: TaskPriority;
  status: TaskStatus;
  manager_notes: string | null;
  blocked_reason: string | null;
  blocked_at: string | null;
  created_at: string;
  updated_at: string;
  employee_name?: string;
};

export type TaskAttachment = {
  id: string;
  task_id: string;
  employee_id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  file_size: number | null;
  uploaded_by: string | null;
  created_at: string;
  signed_url?: string;
};

export type TaskNotification = {
  id: string;
  task_id: string | null;
  recipient_employee_id: string | null;
  title: string;
  task_title: string | null;
  actor_name: string | null;
  link_path: string | null;
  read_at: string | null;
  created_at: string;
};
