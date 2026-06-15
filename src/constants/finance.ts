import type { FinancePriority, FinanceRequestStatus, FinanceRequestType } from "@/types/finance";

export const financeRequestTypeOptions: Array<{ label: string; value: FinanceRequestType }> = [
  { label: "مشتريات", value: "purchase" },
  { label: "مصروفات", value: "expense" },
  { label: "عهدة", value: "advance" },
  { label: "تعويض", value: "reimbursement" },
  { label: "أخرى", value: "other" },
];

export const financePriorityOptions: Array<{ label: string; value: FinancePriority }> = [
  { label: "منخفضة", value: "low" },
  { label: "متوسطة", value: "medium" },
  { label: "عالية", value: "high" },
  { label: "عاجلة", value: "urgent" },
];

export const financeStatusLabels: Record<FinanceRequestStatus, string> = {
  draft: "مسودة",
  pending_approval: "بانتظار الاعتماد",
  approved: "معتمد",
  rejected: "مرفوض",
  in_disbursement: "قيد الصرف",
  paid: "تم الصرف",
  cancelled: "ملغي",
  needs_changes: "بحاجة تعديل",
};

export const financeRequestTypeLabels = Object.fromEntries(
  financeRequestTypeOptions.map((item) => [item.value, item.label]),
) as Record<FinanceRequestType, string>;

export const financePriorityLabels = Object.fromEntries(
  financePriorityOptions.map((item) => [item.value, item.label]),
) as Record<FinancePriority, string>;
