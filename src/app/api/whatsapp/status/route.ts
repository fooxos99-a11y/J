import { NextResponse } from "next/server";
import { isProcessAlive, readWhatsAppStatus } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = readWhatsAppStatus();
  return NextResponse.json({
    ...status,
    workerOnline: isProcessAlive(status.pid),
  });
}
