import type { ReactNode } from "react";

export function MainLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-slate-50 text-zinc-950">{children}</div>;
}
