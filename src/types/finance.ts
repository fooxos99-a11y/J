export type FinanceRequestStatus = "draft" | "pending_approval" | "approved" | "rejected" | "in_disbursement" | "paid" | "cancelled" | "needs_changes";
export type FinanceRequestType = "purchase" | "expense" | "advance" | "reimbursement" | "other";
export type FinancePriority = "low" | "medium" | "high" | "urgent";

export type FinanceAttachment = {
  id: string;
  file_name: string;
  file_url: string;
  file_type: string | null;
  attachment_type: string | null;
  uploaded_by: string | null;
  created_at: string;
};

export type FinanceRequest = {
  id: string;
  employee_id: string;
  manager_id: string | null;
  accountant_id: string | null;
  title: string;
  description: string;
  request_type: FinanceRequestType;
  amount_requested: number;
  amount_paid: number | null;
  vendor_name: string | null;
  priority: FinancePriority;
  request_date: string;
  status: FinanceRequestStatus;
  manager_notes: string | null;
  accountant_notes: string | null;
  created_at: string;
  updated_at: string | null;
  employee_name?: string;
  manager_name?: string;
  accountant_name?: string;
  attachments?: FinanceAttachment[];
};

export type FinanceRequestPayload = {
  employee_id: string;
  manager_id: string | null;
  title: string;
  description: string;
  request_type: FinanceRequestType;
  amount_requested: number;
  vendor_name: string | null;
  priority: FinancePriority;
  request_date: string;
  status: FinanceRequestStatus;
};

export type FinanceCustodyStatus = "open" | "under_review" | "closed";

export type FinanceCustody = {
  id: string;
  employee_id: string;
  accountant_id: string | null;
  amount: number;
  reason: string;
  delivered_at: string;
  status: FinanceCustodyStatus;
  created_at: string;
  employee_name?: string;
};

export type FinanceDashboardStats = {
  totalRequests: number;
  pendingApproval: number;
  approved: number;
  rejected: number;
  inDisbursement: number;
  paid: number;
  totalPaid: number;
  totalPending: number;
};
