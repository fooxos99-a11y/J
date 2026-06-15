import type { ReactNode } from "react";

export function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600 shadow-sm">إعدادات النظام</aside>
      <section>{children}</section>
    </div>
  );
}
