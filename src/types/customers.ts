export type CustomerSource = "manual" | "donation" | "supporter";
export type CustomerMessageChannel = "whatsapp" | "sms";
export type CustomerMessageStatus = "queued" | "sent" | "failed";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  donation_amount: number | null;
  source: CustomerSource;
  created_at: string;
  updated_at: string | null;
};

export type CustomerMessageLog = {
  id: string;
  customer_id: string | null;
  phone: string;
  channel: CustomerMessageChannel;
  message_text: string;
  status: CustomerMessageStatus;
  error_message: string | null;
  created_at: string;
};
