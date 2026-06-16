import fs from "fs";
import path from "path";

export type WhatsAppWorkerStatus = {
  status: "offline" | "starting" | "qr" | "ready" | "disconnected" | "error";
  ready: boolean;
  qrAvailable: boolean;
  qrValue?: string | null;
  message?: string | null;
  pid?: number | null;
  lastUpdatedAt?: string | null;
};

export const whatsappWorkerDir = path.join(process.cwd(), "whatsapp-worker");
export const whatsappStatusPath = path.join(whatsappWorkerDir, "status.json");
export const whatsappCommandPath = path.join(whatsappWorkerDir, "command.json");
export const whatsappLockPath = path.join(whatsappWorkerDir, "worker.lock");
const qrTtlMs = 55_000;

function isFreshQr(status: WhatsAppWorkerStatus) {
  if (!status.qrValue || !status.lastUpdatedAt) return false;
  return Date.now() - new Date(status.lastUpdatedAt).getTime() < qrTtlMs;
}

export function readWhatsAppStatus(): WhatsAppWorkerStatus {
  try {
    if (!fs.existsSync(whatsappStatusPath)) {
      return { status: "offline", ready: false, qrAvailable: false };
    }
    const status = JSON.parse(fs.readFileSync(whatsappStatusPath, "utf8")) as WhatsAppWorkerStatus;
    const normalized = {
      status: status.status ?? "offline",
      ready: Boolean(status.ready),
      qrAvailable: Boolean(status.qrAvailable),
      qrValue: status.qrValue ?? null,
      message: status.message ?? null,
      pid: status.pid ?? null,
      lastUpdatedAt: status.lastUpdatedAt ?? null,
    };
    if (normalized.qrAvailable && !isFreshQr(normalized)) {
      return {
        ...normalized,
        status: "starting",
        ready: false,
        qrAvailable: false,
        qrValue: null,
        message: "انتهت مهلة الباركود، جاري انتظار باركود جديد",
      };
    }
    return normalized;
  } catch {
    return { status: "offline", ready: false, qrAvailable: false };
  }
}

export function isProcessAlive(pid: number | null | undefined) {
  if (!pid || !Number.isInteger(pid)) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
