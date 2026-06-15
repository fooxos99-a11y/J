import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

type DotsProps = {
  dots?: number;
  className?: string;
  duration?: string;
};

export function Dots({ dots = 3, className, duration = "1.05s" }: DotsProps) {
  return (
    <span
      className={cn("inline-flex w-10 items-center justify-between gap-[14%] text-teal-500", className)}
      style={{ "--duration": duration } as CSSProperties}
      aria-label="جاري التحميل"
      role="status"
    >
      {Array.from({ length: dots }).map((_, index) => (
        <span
          key={index}
          className="aspect-square flex-1 rounded-full bg-current opacity-30"
          style={{
            animation: "dots-blink var(--duration) ease-in-out infinite",
            animationDelay: `${index * 0.14}s`,
          }}
        />
      ))}
    </span>
  );
}
