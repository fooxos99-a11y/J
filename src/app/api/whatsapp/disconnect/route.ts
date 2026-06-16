import fs from "fs";
import { NextResponse } from "next/server";
import { whatsappCommandPath, whatsappWorkerDir } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  fs.mkdirSync(whatsappWorkerDir, { recursive: true });
  fs.writeFileSync(whatsappCommandPath, JSON.stringify({ command: "disconnect", createdAt: new Date().toISOString() }));
  return NextResponse.json({ success: true });
}
