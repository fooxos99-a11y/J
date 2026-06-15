import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "blue" | "green" | "yellow" | "red" | "zinc";

const tones: Record<BadgeTone, string> = {
  blue: "bg-teal-50 text-teal-700 ring-1 ring-teal-100",
  green: "bg-green-50 text-green-700",
  yellow: "bg-yellow-50 text-yellow-700",
  red: "bg-rose-50 text-rose-700",
  zinc: "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200",
};

export function Badge({ className, tone = "zinc", ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone], className)} {...props} />;
}
