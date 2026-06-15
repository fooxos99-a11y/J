create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  sender_employee_id uuid null references public.employees(id) on delete set null,
  recipient_employee_id uuid null references public.employees(id) on delete set null,
  body text null,
  attachment_name text null,
  attachment_path text null,
  attachment_type text null,
  attachment_size bigint null,
  created_at timestamptz not null default now(),
  constraint chat_messages_has_content check (
    nullif(trim(coalesce(body, '')), '') is not null
    or attachment_path is not null
  )
);

create index if not exists chat_messages_sender_idx on public.chat_messages(sender_employee_id);
create index if not exists chat_messages_recipient_idx on public.chat_messages(recipient_employee_id);
create index if not exists chat_messages_created_at_idx on public.chat_messages(created_at);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-attachments', 'chat-attachments', false, 52428800, null)
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  create policy "chat attachments select"
    on storage.objects for select
    to anon
    using (bucket_id = 'chat-attachments');
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "chat attachments insert"
    on storage.objects for insert
    to anon
    with check (bucket_id = 'chat-attachments');
exception when duplicate_object then null;
end $$;

