"use client";

import { useEffect } from "react";

type ToastProps = {
  message: string;
  open: boolean;
  onClose: () => void;
};

export function Toast({ message, open, onClose }: ToastProps) {
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-medium text-white shadow-2xl shadow-teal-950/20 sm:left-auto sm:right-4 sm:w-80">
      {message}
    </div>
  );
}
