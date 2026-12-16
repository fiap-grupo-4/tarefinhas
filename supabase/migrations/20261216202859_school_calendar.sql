-- School calendar: exams, assignments and events shown in the child's timeline.

create table public.school_event (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family (id) on delete cascade,
  child_id uuid not null references public.child (id) on delete cascade,
  type text not null check (type in ('EXAM', 'ASSIGNMENT', 'EVENT')),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  day date not null,
  start_time time,
  created_at timestamptz not null default now()
);

create index school_event_child_day_idx on public.school_event (child_id, day);

alter table public.task
  add constraint task_school_event_id_fkey
  foreign key (school_event_id) references public.school_event (id) on delete set null;

alter table public.school_event enable row level security;
revoke all on public.school_event from anon, authenticated;
grant select, insert, update, delete on public.school_event to authenticated;

create policy school_event_guardian_all on public.school_event
  for all to authenticated
  using (public.is_guardian() and family_id = public.current_family_id())
  with check (
    public.is_guardian()
    and family_id = public.current_family_id()
    and exists (select 1 from public.child c where c.id = child_id and c.family_id = school_event.family_id)
  );
create policy school_event_child_select on public.school_event
  for select to authenticated using (child_id = public.current_child_id());

create or replace view public.my_day with (security_invoker = true) as
select
  'OCCURRENCE'::text as item_type,
  o.id,
  o.family_id,
  o.child_id,
  o.day,
  o.title_snapshot as title,
  t.icon,
  public.period_for(t.period, t.scheduled_time) as period,
  t.scheduled_time,
  o.status,
  o.position,
  o.current_step,
  (select count(*)::integer from public.task_step s where s.task_id = t.id) as step_count,
  t.timer_minutes,
  t.confirmation_level,
  t.free_order,
  t.choice_group_id,
  o.points_snapshot as points,
  o.task_id,
  null::text as school_event_type
from public.occurrence o
join public.task t on t.id = o.task_id
where not public.is_hidden_by_choice(o.task_id, o.child_id, o.day)
union all
select
  'SCHOOL_EVENT'::text,
  e.id,
  e.family_id,
  e.child_id,
  e.day,
  e.title,
  case e.type when 'EXAM' then 'clipboard-check' when 'ASSIGNMENT' then 'notebook-pen' else 'school' end,
  public.period_for(null, coalesce(e.start_time, time '08:00')),
  e.start_time,
  null::text,
  0,
  0,
  0,
  null::smallint,
  null::text,
  false,
  null::uuid,
  0::smallint,
  null::uuid,
  e.type
from public.school_event e;
