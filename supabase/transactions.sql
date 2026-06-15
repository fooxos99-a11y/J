create table if not exists public.employee_transactions (
  id uuid primary key default gen_random_uuid(),
  from_employee_id uuid not null references public.employees(id) on delete cascade,
  to_employee_id uuid not null references public.employees(id) on delete cascade,
  title text not null,
  details text not null,
  status text not null default 'pending' check (status in ('pending', 'done')),
  created_at timestamptz not null default now(),
  completed_at timestamptz null,
  constraint employee_transactions_different_employees check (from_employee_id <> to_employee_id)
);

create index if not exists employee_transactions_from_idx on public.employee_transactions(from_employee_id);
create index if not exists employee_transactions_to_idx on public.employee_transactions(to_employee_id);
create index if not exists employee_transactions_created_at_idx on public.employee_transactions(created_at);

