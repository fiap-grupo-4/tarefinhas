-- Store: experiences registered by the family and redemptions requested by children.

create table public.reward (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  icon text not null,
  cost integer not null check (cost > 0),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reward_family_id_idx on public.reward (family_id);

create table public.redemption (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  reward_id uuid not null references public.reward (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  status text not null default 'REQUESTED' check (status in ('REQUESTED', 'DELIVERED', 'CANCELLED')),
  cost_snapshot integer not null check (cost_snapshot > 0),
  title_snapshot text not null,
  resolved_by uuid references public.guardian (id) on delete set null,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index redemption_family_status_idx on public.redemption (family_id, status);

alter table public.reward enable row level security;
alter table public.redemption enable row level security;
revoke all on public.reward, public.redemption from anon, authenticated;

grant select, insert, update (title, icon, cost, archived, updated_at) on public.reward to authenticated;
grant select on public.redemption to authenticated;

create policy reward_guardian_all on public.reward
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (public.is_guardian() and family_id = public.current_family_id());
create policy reward_child_select on public.reward
  for select to authenticated
  using (not archived and public.current_child_id() is not null and family_id = public.current_family_id());

create policy redemption_guardian_select on public.redemption
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy redemption_child_select on public.redemption
  for select to authenticated using (child_id = public.current_child_id());
