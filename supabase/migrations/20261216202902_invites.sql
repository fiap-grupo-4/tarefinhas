-- Guardian invites: single-use links valid for seven days (RN-04). Managed only by the API.

create table public.invite (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  created_by uuid not null references public.guardian (id) on delete cascade,
  email text,
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);

create index invite_family_id_idx on public.invite (family_id);

alter table public.invite enable row level security;
revoke all on public.invite from anon, authenticated;
