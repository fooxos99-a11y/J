"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { appConfig } from "@/config/app";
import { paths } from "@/routes/paths";
import { AccountLoginButton } from "@/components/navigation/AccountLoginButton";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { NotificationsButton } from "@/components/navigation/NotificationsButton";
import { IconButton } from "@/components/ui/IconButton";
import { sidebarGroups as navigationSidebarGroups } from "@/constants/navigation";
import { employeeSessionDataKey, employeeSessionEvent, employeeSessionKey } from "@/constants/session";
import { cn } from "@/lib/cn";
import { attendanceService } from "@/services/attendance.service";
import type { Employee } from "@/types/attendance";

function SidebarDot({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "size-2.5 shrink-0 rounded-full transition",
        active ? "bg-teal-300 shadow-sm" : "bg-teal-200",
      )}
    />
  );
}

function SidebarArrow({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "text-xl leading-none transition group-open:rotate-90",
        active ? "text-teal-700" : "text-zinc-950",
      )}
      aria-hidden="true"
    >
      ›
    </span>
  );
}

function MenuIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

type DashboardLayoutProps = {
  children: ReactNode;
};

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const allowedSections = employee?.allowed_sections?.length ? employee.allowed_sections : ["data"];
  const isManager = Boolean(employee && (employee.employee_type === "manager" || employees.some((item) => item.manager_id === employee.id)));
  const canUseAccounting = allowedSections.includes("accounting");
  const visibleGroups = (hydrated ? navigationSidebarGroups
    .map((group) => {
      if (group.key === "accounting") {
        return {
          ...group,
          items: group.items.filter((item) => {
            if (item.href === paths.financeApprovals) return isManager;
            return canUseAccounting;
          }),
        };
      }

      const groupAllowed = allowedSections.includes(group.key);
      const items = groupAllowed ? group.items : group.items.filter((item) => allowedSections.includes(item.href));
      if (group.key === "data" || group.key === "services") return { ...group, items };
      return allowedSections.includes(group.key) || items.length ? { ...group, items } : { ...group, items: [] };
    })
    .filter((group) => group.items.length) : navigationSidebarGroups);

  useEffect(() => {
    function loadEmployee() {
      const employeeId = window.localStorage.getItem(employeeSessionKey);
      const cached = window.localStorage.getItem(employeeSessionDataKey);
      if (cached) {
        try {
          setEmployee(JSON.parse(cached) as Employee);
        } catch {
          window.localStorage.removeItem(employeeSessionDataKey);
        }
      }
      setHydrated(true);
      attendanceService.getEmployees()
        .then((nextEmployees) => {
          setEmployees(nextEmployees);
          const nextEmployee = employeeId ? nextEmployees.find((item) => item.id === employeeId) ?? null : null;
          setEmployee(nextEmployee);
          if (nextEmployee) {
            window.localStorage.setItem(employeeSessionDataKey, JSON.stringify(nextEmployee));
          } else {
            window.localStorage.removeItem(employeeSessionDataKey);
          }
        })
        .catch(() => setEmployee(null));
    }

    const timer = window.setTimeout(loadEmployee, 0);
    window.addEventListener(employeeSessionEvent, loadEmployee);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(employeeSessionEvent, loadEmployee);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <aside
        suppressHydrationWarning
        className={cn("sidebar-scroll fixed inset-y-0 right-0 hidden w-72 overflow-y-auto border-l border-zinc-200 bg-white p-4 shadow-sm lg:block", !sidebarOpen && "lg:hidden")}
      >
        <Link href={paths.dashboard} className="block cursor-pointer rounded-2xl px-3 py-3 text-lg font-black text-teal-700">
          {appConfig.name}
        </Link>

        <div className="my-4 h-px bg-zinc-100" />

        <nav className="grid gap-1">
          {visibleGroups.map((group) => {
            const isGroupActive = group.items.some((item) => item.href === pathname);

            return (
              <details key={group.title} className="group pb-1" open>
                <summary
                  className={cn(
                    "flex min-h-9 cursor-pointer list-none items-center justify-between rounded-xl px-3 text-sm font-semibold text-zinc-950 transition-all duration-200 ease-out marker:hidden hover:bg-zinc-50 active:scale-[0.98] [&::-webkit-details-marker]:hidden",
                  )}
                >
                  <span>{group.title}</span>
                  <SidebarArrow active={isGroupActive} />
                </summary>

                <div className="mt-1 grid gap-0.5 overflow-hidden transition-all duration-200 ease-out group-open:animate-[sidebar-reveal_180ms_ease-out]">
                  {group.items.map((item) => {
                    const active = item.href === pathname;

                    return (
                      <Link
                        key={`${group.title}-${item.label}`}
                        href={item.href}
                        className={cn(
                          "flex min-h-9 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm font-semibold transition-all duration-200 ease-out active:scale-[0.98]",
                          active ? "bg-teal-50/80 text-teal-800" : "text-zinc-950 hover:bg-teal-50 hover:text-teal-800",
                        )}
                      >
                        <SidebarDot active={active} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </nav>
      </aside>

      <div className={cn(sidebarOpen && "lg:pr-72")}>
        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-[92rem] items-center justify-between gap-3">
            <IconButton aria-label="القائمة" onClick={() => setSidebarOpen((value) => !value)}>
              <MenuIcon />
            </IconButton>
            <div className="flex items-center gap-3">
              <NotificationsButton employeeId={employee?.id ?? null} />
              <AccountLoginButton />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[92rem] p-4 sm:p-6">{children}</main>
      </div>
      <ChatWidget employee={employee} employees={employees} />
    </div>
  );
}
