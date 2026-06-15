"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

type DrawerProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export function Drawer({ open, title, children, onClose }: DrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/45 backdrop-blur-sm">
      <aside className="fixed inset-y-0 right-0 h-full w-full max-w-sm border-l border-zinc-200 bg-white p-5 shadow-2xl shadow-zinc-950/20">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <Button variant="ghost" onClick={onClose} aria-label="إغلاق">
            ×
          </Button>
        </div>
        {children}
      </aside>
    </div>
  );
}
