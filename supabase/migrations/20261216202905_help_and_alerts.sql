-- Help requests, push tokens, in-app notifications and daily digest control.

create table public.help_request (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  occurrence_id uuid not null references public.occurrence (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  status text not null default 'OPEN' check (status in ('OPEN', 'ON_THE_WAY', 'RESOLVED')),
  answered_by uuid references public.guardian (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index help_request_one_active_idx
  on public.help_request (occurrence_id) where status <> 'RESOLVED';
create index help_request_family_idx on public.help_request (family_id, status);

create table public.push_token (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  guardian_id uuid references public.guardian (id) on delete cascade,
  child_device_id uuid references public.child_device (id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(guardian_id, child_device_id) = 1)
);

create table public.notification (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  guardian_id uuid references public.guardian (id) on delete cascade,
  child_id uuid references public.child (id) on delete cascade,
  kind text not null check (kind in ('HELP_REQUESTED', 'HELP_ANSWERED', 'OCCURRENCE_APPROVED', 'OCCURRENCE_RETURNED', 'DAILY_DIGEST')),
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(guardian_id, child_id) = 1)
);

create index notification_guardian_idx on public.notification (guardian_id, created_at desc);
create index notification_child_idx on public.notification (child_id, created_at desc);

create table public.digest_log (
  guardian_id uuid not null references public.guardian (id) on delete cascade,
  family_id uuid not null references public.family (id) on delete cascade,
  day date not null,
  sent_at timestamptz not null default now(),
  primary key (guardian_id, day)
);

alter table public.help_request enable row level security;
alter table public.push_token enable row level security;
alter table public.notification enable row level security;
alter table public.digest_log enable row level security;

revoke all on public.help_request, public.push_token, public.notification, public.digest_log
  from anon, authenticated;
grant select on public.help_request to authenticated;
grant select, update (read_at) on public.notification to authenticated;

create policy help_request_guardian_select on public.help_request
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy help_request_child_select on public.help_request
  for select to authenticated using (child_id = public.current_child_id());

create policy notification_guardian_own on public.notification
  for select to authenticated using (guardian_id = public.current_guardian_id());
create policy notification_guardian_mark_read on public.notification
  for update to authenticated
  using (guardian_id = public.current_guardian_id())
  with check (guardian_id = public.current_guardian_id());
create policy notification_child_own on public.notification
  for select to authenticated using (child_id = public.current_child_id());
