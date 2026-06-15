export type ChatMessage = {
  id: string;
  sender_employee_id: string | null;
  recipient_employee_id: string | null;
  body: string | null;
  attachment_name: string | null;
  attachment_path: string | null;
  attachment_type: string | null;
  attachment_size: number | null;
  created_at: string;
  signed_url?: string;
};

