"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type WhatsAppStatus = {
  status: "offline" | "starting" | "qr" | "ready" | "disconnected" | "error";
  ready: boolean;
  qrAvailable: boolean;
  workerOnline?: boolean;
  message?: string | null;
  lastUpdatedAt?: string | null;
};

function statusText(status: WhatsAppStatus | null) {
  if (!status) return "جاري التحقق";
  if (status.ready) return "متصل وجاهز للإرسال";
  if (status.qrAvailable) return "امسح الباركود من جوالك";
  return status.message || "غير متصل";
}

export function WhatsAppConnectionCard() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [message, setMessage] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const loadStatus = useCallback(async () => {
    const response = await fetch(`/api/whatsapp/status?t=${Date.now()}`, { cache: "no-store" });
    const data = await response.json();
    setStatus(data);
    if (data.qrAvailable) {
      setQrUrl(`/api/whatsapp/qr?t=${Date.now()}`);
    } else {
      setQrUrl("");
    }
    return data as WhatsAppStatus;
  }, []);

  const startWorker = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/whatsapp/ensure-worker", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "تعذر تشغيل عامل واتساب على الخادم");
      setMessage(data.alreadyRunning ? "عامل واتساب على الخادم يعمل بالفعل" : "تم تشغيل عامل واتساب على الخادم");
      await loadStatus();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تشغيل عامل واتساب على الخادم");
    } finally {
      setLoading(false);
    }
  }, [loadStatus]);

  async function openQrModal() {
    setOpen(true);
    const currentStatus = await loadStatus();
    if (!currentStatus.ready && !currentStatus.qrAvailable) {
      await startWorker();
    }
  }

  async function disconnect() {
    setLoading(true);
    try {
      await fetch("/api/whatsapp/disconnect", { method: "POST" });
      setMessage("تم طلب إلغاء ربط واتساب من الخادم");
      await loadStatus();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStatus();
    }, 0);
    const interval = window.setInterval(() => {
      void loadStatus();
    }, open ? 3000 : 8000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [loadStatus, open]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3">
        <div>
          <h3 className="text-sm font-bold text-zinc-900">ربط واتساب على الخادم</h3>
          <p className="text-sm text-zinc-500">{statusText(status)}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={openQrModal}
          disabled={loading}
          className="gap-2 px-3"
          aria-label="عرض باركود ربط واتساب"
          title="عرض باركود ربط واتساب"
        >
          <span className="text-xl leading-none" aria-hidden="true">▦</span>
          <span>{loading ? "جاري التحديث" : "باركود الربط"}</span>
        </Button>
      </div>

      <Modal open={open} title="باركود ربط واتساب" size="sm">
        <div className="grid gap-4">
          {message ? <Alert tone={message.includes("تعذر") ? "error" : "success"}>{message}</Alert> : null}
          <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-center text-sm font-semibold text-zinc-700">
            {statusText(status)}
          </div>
          {qrUrl ? (
            <div className="grid place-items-center rounded-xl bg-zinc-50 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="aspect-square w-64 max-w-full rounded-xl border border-zinc-200 bg-white p-2"
                src={qrUrl}
                alt="باركود ربط واتساب"
              />
            </div>
          ) : (
            <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-4 text-center text-sm font-semibold text-zinc-500">
              {status?.ready ? "واتساب متصل بالفعل" : "جاري تجهيز الباركود"}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={startWorker} disabled={loading}>
              تحديث
            </Button>
            <Button type="button" variant="danger" onClick={disconnect} disabled={loading}>
              إلغاء الربط
            </Button>
          </div>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            إغلاق
          </Button>
        </div>
      </Modal>
    </>
  );
}
