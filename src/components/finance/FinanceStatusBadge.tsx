import { Badge } from "@/components/ui/Badge";
import { financeStatusLabels } from "@/constants/finance";
import type { FinanceRequestStatus } from "@/types/finance";

const tones: Record<FinanceRequestStatus, "blue" | "green" | "yellow" | "red" | "zinc"> = {
  draft: "zinc",
  pending_approval: "yellow",
  approved: "blue",
  rejected: "red",
  in_disbursement: "yellow",
  paid: "green",
  cancelled: "zinc",
  needs_changes: "yellow",
};

export function FinanceStatusBadge({ status }: { status: FinanceRequestStatus }) {
  return <Badge tone={tones[status]}>{financeStatusLabels[status]}</Badge>;
}
