-- Tasks: skills, categories, choice groups, tasks, steps, assignments, occurrences and daily choices.

create table public.skill (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  position smallint not null
);

insert into public.skill (code, name, position) values
  ('SELF_CARE', 'Autocuidado', 1),
  ('ORGANIZATION', 'Organização', 2),
  ('STUDY', 'Estudo', 3),
  ('HOUSEHOLD', 'Colaboração em casa', 4),
  ('WELLBEING', 'Bem-estar', 5);

create table public.category (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.family (id) on delete cascade,
  skill_id uuid not null references public.skill (id),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  icon text not null,
  created_at timestamptz not null default now()
);

create index category_family_id_idx on public.category (family_id);

insert into public.category (skill_id, name, icon)
select s.id, c.name, c.icon
from (values
  ('SELF_CARE', 'Higiene', 'tooth'),
  ('SELF_CARE', 'Vestir-se', 'shirt'),
  ('ORGANIZATION', 'Arrumação', 'box'),
  ('ORGANIZATION', 'Mochila e materiais', 'backpack'),
  ('STUDY', 'Lição de casa', 'book'),
  ('STUDY', 'Leitura', 'book-open'),
  ('HOUSEHOLD', 'Tarefas da casa', 'home'),
  ('HOUSEHOLD', 'Cuidar de pets e plantas', 'sprout'),
  ('WELLBEING', 'Movimento', 'bike'),
  ('WELLBEING', 'Descanso', 'moon')
) as c (skill_code, name, icon)
join public.skill s on s.code = c.skill_code;

create table public.choice_group (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.task (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  category_id uuid not null references public.category (id),
  choice_group_id uuid references public.choice_group (id) on delete set null,
  school_event_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  icon text not null,
  recurrence jsonb not null check (recurrence ->> 'type' in ('ONCE', 'DAILY', 'WEEKDAYS', 'WEEKLY')),
  period text check (period in ('MORNING', 'AFTERNOON', 'NIGHT')),
  scheduled_time time,
  timer_minutes smallint check (timer_minutes between 1 and 240),
  confirmation_level text not null check (confirmation_level in ('TRUST', 'GUARDIAN', 'EVIDENCE')),
  points smallint not null check (points between 0 and 100),
  free_order boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period is not null or scheduled_time is not null)
);

create index task_family_id_idx on public.task (family_id);
create index task_choice_group_id_idx on public.task (choice_group_id);

create table public.task_step (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.task (id) on delete cascade,
  position smallint not null check (position > 0),
  text text not null check (char_length(btrim(text)) > 0),
  image text,
  unique (task_id, position)
);

create table public.task_assignment (
  task_id uuid not null references public.task (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  family_id uuid not null references public.family (id) on delete cascade,
  primary key (task_id, child_id)
);

create index task_assignment_child_id_idx on public.task_assignment (child_id);

create table public.occurrence (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  task_id uuid not null references public.task (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  day date not null,
  status text not null default 'PENDING'
    check (status in ('PENDING', 'IN_PROGRESS', 'SUBMITTED', 'APPROVED', 'RETURNED', 'NOT_DONE')),
  position integer not null default 0 check (position >= 0),
  current_step integer not null default 0 check (current_step >= 0),
  evidence_path text,
  points_snapshot smallint not null check (points_snapshot between 0 and 100),
  title_snapshot text not null,
  help_requested boolean not null default false,
  submitted_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (task_id, child_id, day)
);

create index occurrence_child_day_idx on public.occurrence (child_id, day);
create index occurrence_family_status_idx on public.occurrence (family_id, status);

create table public.daily_choice (
  choice_group_id uuid not null references public.choice_group (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  day date not null,
  chosen_task_id uuid not null references public.task (id) on delete cascade,
  family_id uuid not null references public.family (id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (choice_group_id, child_id, day)
);

-- Helper for "assigned to the current child" policies.

create function public.is_task_assigned_to_current_child(p_task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.task_assignment a
    where a.task_id = p_task_id and a.child_id = public.current_child_id()
  )
$$;

revoke execute on function public.is_task_assigned_to_current_child(uuid) from public, anon;
grant execute on function public.is_task_assigned_to_current_child(uuid) to authenticated, service_role;

-- Row level security. Occurrence status changes are exclusive to the API (service role).

alter table public.skill enable row level security;
alter table public.category enable row level security;
alter table public.choice_group enable row level security;
alter table public.task enable row level security;
alter table public.task_step enable row level security;
alter table public.task_assignment enable row level security;
alter table public.occurrence enable row level security;
alter table public.daily_choice enable row level security;

revoke all on public.skill, public.category, public.choice_group, public.task, public.task_step,
  public.task_assignment, public.occurrence, public.daily_choice from anon, authenticated;

grant select on public.skill, public.daily_choice to authenticated;
grant select, insert, update, delete on public.category, public.choice_group, public.task_step,
  public.task_assignment to authenticated;
grant select, insert, update (
  category_id, choice_group_id, school_event_id, title, icon, recurrence, period, scheduled_time,
  timer_minutes, confirmation_level, points, free_order, archived, updated_at
) on public.task to authenticated;
grant select, update (current_step, position) on public.occurrence to authenticated;

create policy skill_read on public.skill for select to authenticated using (true);

create policy category_read on public.category
  for select to authenticated using (family_id is null or family_id = public.current_family_id());
create policy category_guardian_write on public.category
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (public.is_guardian() and family_id = public.current_family_id());

create policy choice_group_guardian_all on public.choice_group
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (public.is_guardian() and family_id = public.current_family_id());
create policy choice_group_child_select on public.choice_group
  for select to authenticated using (
    exists (
      select 1 from public.task t
      where t.choice_group_id = choice_group.id and public.is_task_assigned_to_current_child(t.id)
    )
  );

create policy task_guardian_all on public.task
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (public.is_guardian() and family_id = public.current_family_id());
create policy task_child_select on public.task
  for select to authenticated using (public.is_task_assigned_to_current_child(id));

create policy task_step_guardian_all on public.task_step
  for all to authenticated
  using (
    public.is_guardian()
    and exists (select 1 from public.task t where t.id = task_id and t.family_id = public.current_family_id())
  )
  with check (
    public.is_guardian()
    and exists (select 1 from public.task t where t.id = task_id and t.family_id = public.current_family_id())
  );
create policy task_step_child_select on public.task_step
  for select to authenticated using (public.is_task_assigned_to_current_child(task_id));

create policy task_assignment_guardian_all on public.task_assignment
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (
    public.is_guardian()
    and family_id = public.current_family_id()
    and exists (select 1 from public.task t where t.id = task_id and t.family_id = task_assignment.family_id)
    and exists (select 1 from public.child c where c.id = child_id and c.family_id = task_assignment.family_id)
  );
create policy task_assignment_child_select on public.task_assignment
  for select to authenticated using (child_id = public.current_child_id());

create policy occurrence_guardian_select on public.occurrence
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy occurrence_child_select on public.occurrence
  for select to authenticated using (child_id = public.current_child_id());
create policy occurrence_child_update on public.occurrence
  for update to authenticated
  using (child_id = public.current_child_id())
  with check (child_id = public.current_child_id());

create policy daily_choice_guardian_select on public.daily_choice
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy daily_choice_child_select on public.daily_choice
  for select to authenticated using (child_id = public.current_child_id());
