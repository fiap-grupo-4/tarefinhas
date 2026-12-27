-- How much help the child gets while doing a task.

alter table public.task
  add column support_level text not null default 'FULL'
    check (support_level in ('FULL', 'MILESTONES', 'TASK_ONLY'));

-- Updates on task are granted column by column; inserts already cover the whole table.
grant update (support_level) on public.task to authenticated;

-- Same view as before, with support_level appended.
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
  null::text as school_event_type,
  t.support_level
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
  e.type,
  null::text
from public.school_event e;
