import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { readWhatsAppStatus } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = readWhatsAppStatus();
  if (!status.qrValue) return new NextResponse("QR غير متاح", { status: 404 });

  const image = await QRCode.toBuffer(status.qrValue, { type: "png", margin: 2, width: 420 });
  return new NextResponse(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    },
  });
}
