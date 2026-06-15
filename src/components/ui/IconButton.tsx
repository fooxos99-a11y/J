import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-10 cursor-pointer items-center justify-center rounded-full transition hover:bg-teal-50 active:scale-95",
        className,
      )}
      {...props}
    />
  );
}
