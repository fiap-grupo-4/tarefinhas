-- API support: idempotent command replay and device pairing codes. No client access.

create table public.idempotency_key (
  actor_id uuid not null,
  key text not null check (char_length(key) between 8 and 128),
  method text not null,
  route text not null,
  request_hash text not null,
  status_code smallint,
  response_body jsonb,
  created_at timestamptz not null default now(),
  primary key (actor_id, key)
);

create index idempotency_key_created_at_idx on public.idempotency_key (created_at);

create table public.pairing_code (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  code_hash text not null,
  created_by uuid not null references public.guardian (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index pairing_code_hash_idx on public.pairing_code (code_hash) where used_at is null;

alter table public.idempotency_key enable row level security;
alter table public.pairing_code enable row level security;
revoke all on public.idempotency_key, public.pairing_code from anon, authenticated;
