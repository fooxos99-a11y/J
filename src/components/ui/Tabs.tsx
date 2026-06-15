"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { cn } from "@/lib/cn";

type Tab = {
  label: string;
  value: string;
  content: ReactNode;
};

export function Tabs({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.value);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto rounded-xl bg-zinc-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            className={cn(
              "min-h-10 cursor-pointer whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition",
              active === tab.value ? "bg-white text-teal-700 shadow-sm" : "text-zinc-500 hover:text-zinc-900",
            )}
            onClick={() => setActive(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="pt-4">{tabs.find((tab) => tab.value === active)?.content}</div>
    </div>
  );
}
