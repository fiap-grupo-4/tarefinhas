-- Account and children: family, guardian, child, paired devices and accessibility preferences.

create table public.family (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  timezone text not null default 'America/Sao_Paulo',
  guardian_pin_hash text,
  pin_failed_attempts integer not null default 0 check (pin_failed_attempts >= 0),
  pin_locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table public.guardian (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  digest_time time,
  created_at timestamptz not null default now()
);

create index guardian_family_id_idx on public.guardian (family_id);

create table public.child (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 40),
  avatar text not null,
  school_stage text not null,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index child_family_id_idx on public.child (family_id);

create table public.child_device (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  label text,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index child_device_child_id_idx on public.child_device (child_id);

create table public.preferences (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  guardian_id uuid unique references public.guardian (id) on delete cascade,
  child_id uuid unique references public.child (id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark')),
  contrast text not null default 'standard' check (contrast in ('standard', 'high')),
  font_family text not null default 'default' check (font_family in ('default', 'readable', 'dyslexia')),
  font_level smallint not null default 1 check (font_level between 1 and 4),
  complexity text not null default 'standard' check (complexity in ('standard', 'simple')),
  reduced_motion boolean not null default false,
  sounds boolean not null default true,
  updated_at timestamptz not null default now(),
  check (num_nonnulls(guardian_id, child_id) = 1)
);

-- Context helpers used by every RLS policy.

create function public.current_guardian_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select g.id from public.guardian g where g.auth_user_id = auth.uid()
$$;

create function public.current_child_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.child_id
  from public.child_device d
  join public.child c on c.id = d.child_id and not c.archived
  where d.auth_user_id = auth.uid() and d.revoked_at is null
$$;

create function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select g.family_id from public.guardian g where g.auth_user_id = auth.uid()),
    (
      select d.family_id
      from public.child_device d
      join public.child c on c.id = d.child_id and not c.archived
      where d.auth_user_id = auth.uid() and d.revoked_at is null
    )
  )
$$;

create function public.is_guardian()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.guardian g where g.auth_user_id = auth.uid())
$$;

revoke execute on function public.current_guardian_id(), public.current_child_id(),
  public.current_family_id(), public.is_guardian() from public, anon;
grant execute on function public.current_guardian_id(), public.current_child_id(),
  public.current_family_id(), public.is_guardian() to authenticated, service_role;

-- Default preferences for every new profile.

create function public.create_default_preferences()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'guardian' then
    insert into public.preferences (family_id, guardian_id) values (new.family_id, new.id)
    on conflict do nothing;
  else
    insert into public.preferences (family_id, child_id) values (new.family_id, new.id)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger guardian_default_preferences
after insert on public.guardian
for each row execute function public.create_default_preferences();

create trigger child_default_preferences
after insert on public.child
for each row execute function public.create_default_preferences();

-- Family creation is atomic: family, first guardian and preferences (RN-02).

create function public.create_family(p_family_name text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_family_id uuid;
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'A registered account is required' using errcode = '42501';
  end if;
  if exists (select 1 from public.guardian where auth_user_id = auth.uid())
    or exists (select 1 from public.child_device where auth_user_id = auth.uid()) then
    raise exception 'This account already belongs to a family' using errcode = '23505';
  end if;

  insert into public.family (name) values (p_family_name) returning id into v_family_id;
  insert into public.guardian (family_id, auth_user_id, display_name)
  values (v_family_id, auth.uid(), p_display_name);
  return v_family_id;
end;
$$;

revoke execute on function public.create_family(text, text) from public, anon;
grant execute on function public.create_family(text, text) to authenticated;

-- Row level security.

alter table public.family enable row level security;
alter table public.guardian enable row level security;
alter table public.child enable row level security;
alter table public.child_device enable row level security;
alter table public.preferences enable row level security;

revoke all on public.family, public.guardian, public.child, public.child_device, public.preferences
  from anon, authenticated;

grant select (id, name, timezone, created_at), update (name, timezone) on public.family to authenticated;
grant select, update (display_name, digest_time) on public.guardian to authenticated;
grant select, insert, update, delete on public.child to authenticated;
grant select on public.child_device to authenticated;
grant select, update (theme, contrast, font_family, font_level, complexity, reduced_motion, sounds, updated_at)
  on public.preferences to authenticated;

create policy family_guardian_select on public.family
  for select to authenticated using (public.is_guardian() and id = public.current_family_id());
create policy family_guardian_update on public.family
  for update to authenticated using (public.is_guardian() and id = public.current_family_id());

create policy guardian_family_select on public.guardian
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy guardian_self_update on public.guardian
  for update to authenticated using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

create policy child_guardian_all on public.child
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (public.is_guardian() and family_id = public.current_family_id());
create policy child_self_select on public.child
  for select to authenticated using (id = public.current_child_id());

create policy child_device_guardian_select on public.child_device
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());

create policy preferences_guardian_select on public.preferences
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy preferences_guardian_update on public.preferences
  for update to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (public.is_guardian() and family_id = public.current_family_id());
create policy preferences_child_select on public.preferences
  for select to authenticated using (child_id = public.current_child_id());
