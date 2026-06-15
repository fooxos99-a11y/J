"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { createPortal } from "react-dom";

type TooltipProps = {
  label: string;
  children: ReactNode;
};

export function Tooltip({ label, children }: TooltipProps) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  return (
    <span
      className="inline-flex"
      onMouseEnter={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setPosition({ left: rect.left + rect.width / 2, top: rect.top - 7 });
      }}
      onMouseLeave={() => setPosition(null)}
      onFocus={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setPosition({ left: rect.left + rect.width / 2, top: rect.top - 7 });
      }}
      onBlur={() => setPosition(null)}
    >
      {children}
      {position && typeof document !== "undefined" ? createPortal(
        <span
          className="pointer-events-none fixed -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-zinc-950 px-2 py-1 text-xs font-semibold text-white shadow-xl"
          style={{ ...position, zIndex: 9999 }}
          role="tooltip"
        >
          {label}
        </span>,
        document.body,
      ) : null}
    </span>
  );
}
