import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import { NextResponse } from "next/server";
import { isProcessAlive, readWhatsAppStatus, whatsappWorkerDir } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const status = readWhatsAppStatus();
  if (isProcessAlive(status.pid) && status.status !== "error") {
    return NextResponse.json({ success: true, mode: "server", alreadyRunning: true, pid: status.pid });
  }

  if (isProcessAlive(status.pid) && status.status === "error") {
    try {
      process.kill(status.pid as number, "SIGTERM");
    } catch {}
  }

  const entry = path.join(whatsappWorkerDir, "index.js");
  if (!fs.existsSync(entry)) {
    return NextResponse.json({ error: "ملف عامل واتساب غير موجود" }, { status: 404 });
  }

  const child = spawn(process.execPath, [entry], {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    env: { ...process.env },
  });
  child.unref();

  return NextResponse.json({ success: true, mode: "server", started: true, pid: child.pid ?? null });
}
