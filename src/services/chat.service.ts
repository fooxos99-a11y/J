import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { ChatMessage } from "@/types/chat";

const bucket = "chat-attachments";

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

function safeStorageFileName(fileName: string) {
  const parts = fileName.split(".");
  const extension = parts.length > 1 ? parts.pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const baseName = parts.join(".").trim() || "file";
  const safeBase = baseName
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "file";

  return extension ? `${safeBase}.${extension}` : safeBase;
}

async function withSignedUrls(messages: ChatMessage[]) {
  const client = requireClient();
  return Promise.all(messages.map(async (message) => {
    if (!message.attachment_path) return message;
    const { data } = await client.storage.from(bucket).createSignedUrl(message.attachment_path, 60 * 10);
    return { ...message, signed_url: data?.signedUrl };
  }));
}

export const chatService = {
  async getThread(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("chat_messages")
      .select("*")
      .or(`and(sender_employee_id.is.null,recipient_employee_id.eq.${employeeId}),and(sender_employee_id.eq.${employeeId},recipient_employee_id.is.null)`)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return withSignedUrls(data as ChatMessage[]);
  },

  async sendMessage(values: {
    employeeId: string;
    senderEmployeeId: string | null;
    body: string;
    file?: File | null;
  }) {
    const client = requireClient();
    const filePath = values.file
      ? `${values.employeeId}/${crypto.randomUUID()}-${safeStorageFileName(values.file.name)}`
      : null;

    if (values.file && filePath) {
      const { error } = await client.storage.from(bucket).upload(filePath, values.file);
      if (error) throw error;
    }

    const isEmployeeSender = Boolean(values.senderEmployeeId);
    const { data, error } = await client
      .from("chat_messages")
      .insert({
        sender_employee_id: isEmployeeSender ? values.employeeId : null,
        recipient_employee_id: isEmployeeSender ? null : values.employeeId,
        body: values.body.trim() || null,
        attachment_name: values.file?.name ?? null,
        attachment_path: filePath,
        attachment_type: values.file?.type ?? null,
        attachment_size: values.file?.size ?? null,
      })
      .select("*")
      .single();
    if (error) throw error;
    return (await withSignedUrls([data as ChatMessage]))[0];
  },
};

