import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-xl bg-gradient-to-r from-zinc-100 via-teal-50 to-zinc-100", className)} {...props} />;
}
