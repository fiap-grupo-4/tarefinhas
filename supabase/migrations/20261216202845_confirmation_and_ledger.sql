-- Confirmation history, insert-only points ledger and skill experience.

create table public.approval_log (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  occurrence_id uuid not null references public.occurrence (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  guardian_id uuid references public.guardian (id) on delete set null,
  decision text not null check (decision in ('APPROVE', 'RETURN')),
  message text check (message is null or char_length(message) <= 280),
  created_at timestamptz not null default now(),
  check (decision = 'APPROVE' or message is not null)
);

create index approval_log_family_idx on public.approval_log (family_id, created_at desc);
create index approval_log_occurrence_idx on public.approval_log (occurrence_id);

create table public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  amount integer not null,
  reason text not null check (reason in ('CREDIT_APPROVAL', 'DEBIT_REDEMPTION', 'REFUND_REDEMPTION')),
  reference_id uuid not null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (reason, reference_id),
  check (
    (reason = 'DEBIT_REDEMPTION' and amount < 0)
    or (reason <> 'DEBIT_REDEMPTION' and amount >= 0)
  )
);

create index points_ledger_child_idx on public.points_ledger (child_id, created_at desc);

create table public.child_skill (
  child_id uuid not null references public.child (id) on delete cascade,
  skill_id uuid not null references public.skill (id),
  family_id uuid not null references public.family (id) on delete cascade,
  experience integer not null default 0 check (experience >= 0),
  updated_at timestamptz not null default now(),
  primary key (child_id, skill_id)
);

-- History records are append-only (RN-31, RN-32). Rows only disappear with the family.

create function public.prevent_history_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from public.family f where f.id = old.family_id) then
    return old;
  end if;
  raise exception '% rows cannot be changed', tg_table_name using errcode = '42501';
end;
$$;

create trigger approval_log_append_only
before update or delete on public.approval_log
for each row execute function public.prevent_history_change();

create trigger points_ledger_append_only
before update or delete on public.points_ledger
for each row execute function public.prevent_history_change();

alter table public.approval_log enable row level security;
alter table public.points_ledger enable row level security;
alter table public.child_skill enable row level security;

revoke all on public.approval_log, public.points_ledger, public.child_skill from anon, authenticated;
grant select on public.approval_log, public.points_ledger, public.child_skill to authenticated;

create policy approval_log_guardian_select on public.approval_log
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy approval_log_child_select on public.approval_log
  for select to authenticated using (child_id = public.current_child_id());

create policy points_ledger_guardian_select on public.points_ledger
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy points_ledger_child_select on public.points_ledger
  for select to authenticated using (child_id = public.current_child_id());

create policy child_skill_guardian_select on public.child_skill
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy child_skill_child_select on public.child_skill
  for select to authenticated using (child_id = public.current_child_id());
