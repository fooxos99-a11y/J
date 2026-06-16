"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
};

export function Modal({ open, title, children, size = "md" }: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center bg-zinc-950/45 p-4 backdrop-blur-sm">
      <div className={`${size === "sm" ? "w-[min(24rem,calc(100vw-2rem))]" : size === "lg" ? "max-h-[calc(100vh-2rem)] w-[min(56rem,calc(100vw-2rem))] overflow-y-auto" : "w-[min(32rem,calc(100vw-2rem))]"} rounded-xl border border-zinc-200 bg-white p-4 shadow-xl shadow-zinc-950/15 sm:p-5`}>
        <div className="mb-4 flex min-h-10 items-center justify-between gap-3 border-b border-zinc-100 pb-3">
          <h2 className="text-lg font-bold text-zinc-900">{title}</h2>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
