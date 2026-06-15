"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chatService } from "@/services/chat.service";
import type { Employee } from "@/types/attendance";
import type { ChatMessage } from "@/types/chat";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";

type ChatWidgetProps = {
  employee: Employee | null;
  employees: Employee[];
};

function ChatIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 11.5c0 4.14-3.58 7.5-8 7.5a8.7 8.7 0 0 1-3.62-.78L4 19.5l1.26-3.38A7.1 7.1 0 0 1 4 11.5C4 7.36 7.58 4 12 4s8 3.36 8 7.5Z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.7 11.5h.01M12 11.5h.01M15.3 11.5h.01" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function AttachmentIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m21 11.5-8.9 8.9a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m5 12 14-7-4 14-3-6-7-1Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" });
}

function canPreviewImage(type?: string | null) {
  return Boolean(type?.startsWith("image/"));
}

function canPreviewPdf(type?: string | null) {
  return type === "application/pdf";
}

function canPreviewVideo(type?: string | null) {
  return Boolean(type?.startsWith("video/"));
}

export function ChatWidget({ employee, employees }: ChatWidgetProps) {
  const isManager = !employee;
  const [open, setOpen] = useState(false);
  const [renderPanel, setRenderPanel] = useState(false);
  const [panelVisible, setPanelVisible] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [previewAttachment, setPreviewAttachment] = useState<ChatMessage | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const loadedThreadIdRef = useRef("");
  const panelFrameRef = useRef<number | null>(null);
  const panelTimerRef = useRef<number | null>(null);

  const activeEmployeeId = isManager ? selectedEmployeeId : employee?.id ?? "";
  const activeEmployee = useMemo(
    () => employees.find((item) => item.id === activeEmployeeId) ?? employee,
    [activeEmployeeId, employee, employees],
  );

  const clearPanelTimers = useCallback(function clearPanelTimers() {
    if (panelFrameRef.current !== null) window.cancelAnimationFrame(panelFrameRef.current);
    if (panelTimerRef.current !== null) window.clearTimeout(panelTimerRef.current);
    panelFrameRef.current = null;
    panelTimerRef.current = null;
  }, []);

  useEffect(() => clearPanelTimers, [clearPanelTimers]);

  useEffect(() => {
    if (!isManager || selectedEmployeeId || !employees.length) return;
    const timer = window.setTimeout(() => setSelectedEmployeeId(employees[0].id), 0);
    return () => window.clearTimeout(timer);
  }, [employees, isManager, selectedEmployeeId]);

  const loadMessages = useCallback(async function loadMessages() {
    if (!activeEmployeeId || !open) return;
    const showInitialLoading = loadedThreadIdRef.current !== activeEmployeeId;
    setLoading(showInitialLoading);
    setError("");
    try {
      setMessages(await chatService.getThread(activeEmployeeId));
      loadedThreadIdRef.current = activeEmployeeId;
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "تعذر تحميل المحادثة");
      if (showInitialLoading) setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [activeEmployeeId, open]);

  useEffect(() => {
    const timer = window.setTimeout(loadMessages, 0);
    return () => window.clearTimeout(timer);
  }, [loadMessages]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(loadMessages, 15000);
    return () => window.clearInterval(timer);
  }, [loadMessages, open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  async function sendMessage() {
    if (!activeEmployeeId || (!body.trim() && !file)) return;
    setSending(true);
    setError("");
    try {
      const next = await chatService.sendMessage({
        employeeId: activeEmployeeId,
        senderEmployeeId: employee?.id ?? null,
        body,
        file,
      });
      setMessages((current) => [...current, next]);
      setBody("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "تعذر إرسال الرسالة");
    } finally {
      setSending(false);
    }
  }

  function toggleChat() {
    clearPanelTimers();

    if (open) {
      setOpen(false);
      setPanelVisible(false);
      panelTimerRef.current = window.setTimeout(() => {
        setRenderPanel(false);
        panelTimerRef.current = null;
      }, 300);
      return;
    }

    setRenderPanel(true);
    setOpen(true);
    setPanelVisible(false);
    panelFrameRef.current = window.requestAnimationFrame(() => {
      setPanelVisible(true);
      panelFrameRef.current = null;
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className={cn(
          "fixed bottom-5 left-5 z-50 grid size-11 min-h-11 place-items-center rounded-full border-0 bg-white p-0 text-zinc-950 shadow-lg shadow-zinc-950/15 ring-0 transition-all duration-300 ease-out active:scale-95",
          "animate-[chat-button-in_280ms_ease-out] hover:-translate-y-0.5 hover:scale-105 hover:bg-white hover:text-zinc-950",
          open && "scale-95 shadow-zinc-950/20",
        )}
        aria-label="الشات"
        onClick={toggleChat}
      >
        <span className="grid place-items-center transition-transform duration-300 ease-out">
          <ChatIcon />
        </span>
      </Button>

      {renderPanel ? (
        <section className={cn(
          "fixed bottom-0 left-0 top-[4.35rem] z-40 flex w-full max-w-[31rem] origin-bottom-left flex-col overflow-hidden border-r border-zinc-100 bg-white shadow-2xl shadow-teal-950/10 transition-all duration-300 ease-in-out",
          panelVisible ? "translate-x-0 scale-100 opacity-100" : "-translate-x-8 scale-[0.98] opacity-0",
        )}>
          {isManager ? (
            <div className="border-b border-zinc-100 p-3">
              <Select value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)}>
                {employees.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            </div>
          ) : null}

          <div ref={listRef} className="flex-1 space-y-3 overflow-auto bg-slate-50/70 p-4">
            {loading ? <p className="py-8 text-center text-sm text-zinc-500">جار تحميل المحادثة...</p> : null}
            {error ? <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
            {!loading && !messages.length && !error ? <p className="py-8 text-center text-sm text-zinc-500">لا توجد رسائل بعد.</p> : null}
            {messages.map((message) => {
              const mine = isManager ? !message.sender_employee_id : message.sender_employee_id === employee?.id;
              const name = mine ? (isManager ? "مدير النظام" : employee?.name) : (isManager ? activeEmployee?.name : "مدير النظام");
              return (
                <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[70%] rounded-xl px-3 py-2 text-xs shadow-sm", mine ? "bg-teal-50 text-zinc-950 ring-1 ring-teal-100" : "bg-white text-zinc-950 ring-1 ring-zinc-100")}>
                    <div className="mb-1 text-[11px] font-bold text-teal-700">{name}</div>
                    {message.body ? <p className="whitespace-pre-wrap leading-5">{message.body}</p> : null}
                    {message.signed_url ? (
                      <Button type="button" variant="ghost" className="mt-1 h-6 min-h-0 gap-1 rounded px-1.5 py-0 text-[10px] font-semibold text-teal-700" onClick={() => setPreviewAttachment(message)}>
                        <span className="[&>svg]:size-3"><AttachmentIcon /></span>
                        مرفق
                      </Button>
                    ) : null}
                    <div className="mt-1.5 text-[10px] text-zinc-400">{formatTime(message.created_at)}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-2 border-t border-zinc-100 bg-white p-4 pb-24">
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="اكتب رسالة..." className="min-h-24 resize-none rounded-2xl" />
            {file ? <div className="truncate text-xs font-semibold text-teal-700">{file.name}</div> : null}
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="secondary" className="gap-2 rounded-full" onClick={() => fileRef.current?.click()}>
                <AttachmentIcon />
                إرفاق
              </Button>
              <input ref={fileRef} className="sr-only" type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
              <Button type="button" className="gap-2 rounded-full" disabled={sending || !activeEmployeeId || (!body.trim() && !file)} onClick={() => void sendMessage()}>
                <SendIcon />
                {sending ? "جار الإرسال" : "إرسال"}
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      <Modal open={Boolean(previewAttachment)} title="معاينة المرفق">
        {previewAttachment ? (
          <div className="grid gap-4">
            {previewAttachment.signed_url && canPreviewVideo(previewAttachment.attachment_type) ? (
              <video src={previewAttachment.signed_url} className="max-h-[60vh] w-full rounded-xl border border-zinc-200" controls />
            ) : null}
            {previewAttachment.signed_url && (canPreviewImage(previewAttachment.attachment_type) || canPreviewPdf(previewAttachment.attachment_type)) ? (
              <object data={previewAttachment.signed_url} className="h-[60vh] w-full rounded-xl border border-zinc-200" aria-label="معاينة المرفق" />
            ) : null}
            {!canPreviewImage(previewAttachment.attachment_type) && !canPreviewPdf(previewAttachment.attachment_type) && !canPreviewVideo(previewAttachment.attachment_type) ? (
              <div className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">هذا النوع غير قابل للمعاينة المباشرة.</div>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setPreviewAttachment(null)}>إغلاق</Button>
              {previewAttachment.signed_url ? (
                <Button type="button" onClick={() => window.open(previewAttachment.signed_url, "_blank", "noopener,noreferrer")}>تحميل</Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
