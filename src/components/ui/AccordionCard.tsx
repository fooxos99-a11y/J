"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type AccordionCardProps = {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

export function AccordionCard({ title, children, defaultOpen = false }: AccordionCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white/95 shadow-sm shadow-zinc-950/5">
      <button
        type="button"
        className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 px-5 text-start"
        onClick={() => setOpen((value) => !value)}
      >
        <CardTitle>{title}</CardTitle>
        <svg
          className={cn("size-5 text-teal-700 transition", open && "rotate-180")}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? <div className="grid gap-4 border-t border-zinc-100 p-5">{children}</div> : null}
    </section>
  );
}
