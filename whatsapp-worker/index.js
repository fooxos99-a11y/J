try {
  require("dotenv").config({ path: ".env.local" });
} catch {}

const fs = require("fs");
const path = require("path");
const { Client, LocalAuth } = require("whatsapp-web.js");
const { createClient } = require("@supabase/supabase-js");

const workerDir = __dirname;
const statusPath = process.env.WHATSAPP_STATUS_FILE_PATH || path.join(workerDir, "status.json");
const commandPath = process.env.WHATSAPP_COMMAND_FILE_PATH || path.join(workerDir, "command.json");
const authDir = process.env.WHATSAPP_AUTH_DIR || path.join(workerDir, ".wwebjs_auth");
const queueTable = process.env.WHATSAPP_QUEUE_TABLE || "whatsapp_queue";
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getCandidateBrowserPaths() {
  const programFiles = process.env.PROGRAMFILES || "C:\\Program Files";
  const programFilesX86 = process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)";
  const localAppData = process.env.LOCALAPPDATA || "";
  return [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    process.env.GOOGLE_CHROME_BIN,
    path.join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
    path.join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
    "/usr/bin/google-chrome-stable",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);
}

function resolveBrowserExecutablePath() {
  return getCandidateBrowserPaths().find((candidate) => fs.existsSync(candidate));
}

if (!supabaseUrl || !supabaseKey) {
  throw new Error("إعدادات Supabase غير مكتملة لعامل واتساب");
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function writeStatus(next) {
  fs.mkdirSync(workerDir, { recursive: true });
  fs.writeFileSync(statusPath, JSON.stringify({
    ...next,
    pid: process.pid,
    lastUpdatedAt: new Date().toISOString(),
  }, null, 2));
}

function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("966")) return digits;
  if (digits.startsWith("05")) return `966${digits.slice(1)}`;
  if (digits.startsWith("5")) return `966${digits}`;
  return digits;
}

writeStatus({ status: "starting", ready: false, qrAvailable: false, message: "جاري تشغيل واتساب" });

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: authDir, clientId: "admin-dashboard" }),
  webVersionCache: {
    type: "remote",
    remotePath: process.env.WHATSAPP_WEB_VERSION_CACHE || "https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html",
  },
  puppeteer: {
    headless: process.env.WHATSAPP_HEADLESS === "true" ? true : false,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--no-first-run"],
  },
});

client.on("qr", (qr) => {
  writeStatus({ status: "qr", ready: false, qrAvailable: true, qrValue: qr, message: "امسح باركود واتساب" });
});

client.on("ready", () => {
  writeStatus({ status: "ready", ready: true, qrAvailable: false, qrValue: null, message: "واتساب متصل" });
});

client.on("authenticated", () => {
  writeStatus({ status: "starting", ready: false, qrAvailable: false, message: "تمت قراءة الباركود" });
});

client.on("disconnected", (reason) => {
  writeStatus({ status: "disconnected", ready: false, qrAvailable: false, message: reason || "تم فصل واتساب" });
});

async function processQueue() {
  const status = JSON.parse(fs.readFileSync(statusPath, "utf8"));
  if (!status.ready) return;

  const { data, error } = await supabase
    .from(queueTable)
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(10);

  if (error || !data?.length) return;

  for (const item of data) {
    try {
      const chatId = `${normalizePhone(item.phone_number)}@c.us`;
      await client.sendMessage(chatId, item.message);
      await supabase
        .from(queueTable)
        .update({ status: "sent", sent_at: new Date().toISOString(), error_message: null })
        .eq("id", item.id);
      await supabase
        .from("customer_message_logs")
        .update({ status: "sent", error_message: null })
        .eq("phone", normalizePhone(item.phone_number))
        .eq("message_text", item.message)
        .eq("status", "queued");
    } catch (error) {
      const message = error instanceof Error ? error.message : "تعذر الإرسال";
      await supabase
        .from(queueTable)
        .update({ status: "failed", error_message: message })
        .eq("id", item.id);
      await supabase
        .from("customer_message_logs")
        .update({ status: "failed", error_message: message })
        .eq("phone", normalizePhone(item.phone_number))
        .eq("message_text", item.message)
        .eq("status", "queued");
    }
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
}

async function checkCommand() {
  if (!fs.existsSync(commandPath)) return;
  try {
    const payload = JSON.parse(fs.readFileSync(commandPath, "utf8"));
    fs.rmSync(commandPath, { force: true });
    if (payload.command === "disconnect") {
      await client.logout();
      writeStatus({ status: "disconnected", ready: false, qrAvailable: false, message: "تم إلغاء الربط" });
      process.exit(0);
    }
  } catch {}
}

setInterval(() => {
  void processQueue();
  void checkCommand();
}, 5000);

client.initialize().catch((error) => {
  writeStatus({ status: "error", ready: false, qrAvailable: false, message: error instanceof Error ? error.message : "تعذر تشغيل واتساب" });
  setTimeout(() => process.exit(1), 2000);
});
