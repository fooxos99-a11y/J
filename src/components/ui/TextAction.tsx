import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type TextActionTone = "primary" | "danger";

type TextActionProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: TextActionTone;
};

const tones: Record<TextActionTone, string> = {
  primary: "text-teal-700 hover:text-teal-800",
  danger: "text-rose-600 hover:text-rose-700",
};

export function TextAction({ className, tone = "primary", ...props }: TextActionProps) {
  return (
    <button
      type="button"
      className={cn("w-fit cursor-pointer bg-transparent p-0 text-sm font-bold transition", tones[tone], className)}
      {...props}
    />
  );
}
