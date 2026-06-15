import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function DropdownItem({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn("block w-full cursor-pointer rounded-lg px-3 py-2 text-start text-sm hover:bg-teal-50 hover:text-teal-800", className)}
      {...props}
    />
  );
}
