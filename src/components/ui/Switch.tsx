"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Switch({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("relative inline-flex h-7 w-12 cursor-pointer items-center rounded-full", className)}>
      <input type="checkbox" className="peer sr-only" {...props} />
      <span className="absolute inset-0 rounded-full border border-zinc-200 bg-zinc-100 shadow-inner transition duration-300 ease-out peer-checked:border-teal-600 peer-checked:bg-teal-600 peer-focus-visible:ring-4 peer-focus-visible:ring-teal-100" />
      <span className="absolute left-1 size-5 rounded-full bg-white shadow-md shadow-zinc-900/10 transition duration-300 ease-out peer-checked:translate-x-5 peer-checked:shadow-teal-900/20" />
    </label>
  );
}
