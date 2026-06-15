import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Checkbox({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "size-5 cursor-pointer appearance-none rounded-full border border-zinc-300 bg-white shadow-sm transition duration-200 ease-out checked:border-teal-600 checked:bg-teal-600 hover:border-teal-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-100",
        className,
      )}
      {...props}
    />
  );
}
