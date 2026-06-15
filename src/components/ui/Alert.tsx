import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type AlertTone = "info" | "success" | "warning" | "error";

const tones: Record<AlertTone, string> = {
  info: "text-teal-800",
  success: "text-green-700",
  warning: "text-yellow-700",
  error: "text-rose-700",
};

export function Alert({ tone = "info", children }: { tone?: AlertTone; children: ReactNode }) {
  return <p className={cn("text-sm font-normal", tones[tone])}>{children}</p>;
}
