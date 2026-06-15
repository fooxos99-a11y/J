"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { paths } from "@/routes/paths";
import { tasksService } from "@/services/tasks.service";
import type { TaskNotification } from "@/types/tasks";
import { IconButton } from "@/components/ui/IconButton";

function NotificationIcon() {
  return (
    <svg className="size-5 text-teal-700" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18 9.75a6 6 0 0 0-12 0c0 7-2.25 7.5-2.25 7.5h16.5S18 16.75 18 9.75Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14 20.25a2.25 2.25 0 0 1-4 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function formatTime(value: string) {
  return new Date(value).toLocaleString("ar-SA", { dateStyle: "short", timeStyle: "short" });
}

export function NotificationsButton({ employeeId }: { employeeId: string | null }) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<TaskNotification[]>([]);
  const unread = useMemo(() => notifications.filter((item) => !item.read_at).length, [notifications]);

  const loadNotifications = useCallback(async function loadNotifications() {
    try {
      setNotifications(await tasksService.getNotifications(employeeId));
    } catch {
      setNotifications([]);
    }
  }, [employeeId]);

  useEffect(() => {
    const firstLoad = window.setTimeout(loadNotifications, 0);
    const timer = window.setInterval(loadNotifications, 30000);
    return () => {
      window.clearTimeout(firstLoad);
      window.clearInterval(timer);
    };
  }, [loadNotifications]);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  async function toggleNotifications() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && unread) {
      setNotifications((items) => items.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() })));
      await tasksService.markAllNotificationsRead(employeeId);
      await loadNotifications();
    }
  }

  async function openNotification(notification: TaskNotification) {
    setOpen(false);
    router.push(notification.link_path ?? (notification.task_id ? `${paths.tasks}?task=${notification.task_id}` : paths.transactions));
  }

  return (
    <div ref={wrapperRef} className="relative">
      <IconButton aria-label="الإشعارات" onClick={toggleNotifications}>
        <NotificationIcon />
        {unread ? (
          <span className="absolute -left-1 -top-1 grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">
            {unread}
          </span>
        ) : null}
      </IconButton>

      {open ? (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl shadow-zinc-950/10">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 p-3">
            <strong className="text-sm">الإشعارات</strong>
          </div>
          <div className="max-h-96 overflow-auto">
            {notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                className="grid w-full cursor-pointer gap-1 border-b border-zinc-100 p-3 text-start transition hover:bg-teal-50"
                onClick={() => openNotification(notification)}
              >
                <span className="flex items-center justify-between gap-2 text-sm font-semibold text-zinc-900">
                  {notification.title}
                  {!notification.read_at ? <span className="size-2 rounded-full bg-teal-500" /> : null}
                </span>
                <span className="text-xs text-zinc-600">{notification.task_title ?? "-"}</span>
                <span className="text-xs text-zinc-500">{notification.actor_name ?? "-"} · {formatTime(notification.created_at)}</span>
              </button>
            ))}
            {!notifications.length ? <p className="p-4 text-center text-sm text-zinc-500">لا توجد إشعارات</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
