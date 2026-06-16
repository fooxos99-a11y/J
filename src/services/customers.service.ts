import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Customer, CustomerMessageChannel } from "@/types/customers";

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

export function normalizeSaudiPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("9665") && digits.length === 12) return digits;
  if (digits.startsWith("05") && digits.length === 10) return `966${digits.slice(1)}`;
  if (digits.startsWith("5") && digits.length === 9) return `966${digits}`;
  return digits;
}

export function fillCustomerMessage(message: string, customer: Customer) {
  return message
    .replaceAll("{name}", customer.name)
    .replaceAll("{donation_amount}", String(customer.donation_amount ?? 0));
}

export const customersService = {
  async getCustomers() {
    const client = requireClient();
    const { data, error } = await client
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as Customer[];
  },

  async saveCustomer(customer: Partial<Customer>) {
    const client = requireClient();
    const payload = {
      ...customer,
      name: customer.name?.trim(),
      phone: normalizeSaudiPhone(customer.phone ?? ""),
      donation_amount: customer.donation_amount === null || customer.donation_amount === undefined ? null : Number(customer.donation_amount),
      updated_at: new Date().toISOString(),
    };
    const query = customer.id
      ? client.from("customers").update(payload).eq("id", customer.id)
      : client.from("customers").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    return data as Customer;
  },

  async deleteCustomer(id: string) {
    const client = requireClient();
    const { error } = await client.from("customers").delete().eq("id", id);
    if (error) throw error;
  },

  async sendMessages(channel: CustomerMessageChannel, customers: Customer[], message: string) {
    const client = requireClient();
    const rows = customers.map((customer) => {
      const text = fillCustomerMessage(message, customer);
      return {
        customer_id: customer.id,
        phone: normalizeSaudiPhone(customer.phone),
        channel,
        message_text: text,
        status: "queued",
      };
    });

    if (!rows.length) return { queued: 0 };

    if (channel === "whatsapp") {
      const { error: queueError } = await client.from("whatsapp_queue").insert(rows.map((row) => ({
        phone_number: row.phone,
        message: row.message_text,
        message_type: "text",
        status: "pending",
      })));
      if (queueError) throw queueError;
    }

    const { error } = await client.from("customer_message_logs").insert(rows);
    if (error) throw error;
    return { queued: rows.length };
  },
};
