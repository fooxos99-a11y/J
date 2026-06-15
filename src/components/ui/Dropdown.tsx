"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

type DropdownProps = {
  label: string;
  children: ReactNode;
  placement?: "top" | "bottom";
};

export function Dropdown({ label, children, placement = "bottom" }: DropdownProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <Button variant="secondary" onClick={() => setOpen((value) => !value)}>{label}</Button>
      {open ? (
        <div className={`absolute end-0 z-20 min-w-48 rounded-xl border border-zinc-200 bg-white p-2 shadow-xl shadow-zinc-950/10 ${placement === "top" ? "bottom-full mb-2" : "top-full mt-2"}`}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
