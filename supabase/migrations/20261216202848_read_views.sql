-- Read models. Views run with the caller privileges, so table RLS still applies.

create function public.period_for(p_period text, p_time time)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    p_period,
    case
      when p_time < time '12:00' then 'MORNING'
      when p_time < time '18:00' then 'AFTERNOON'
      else 'NIGHT'
    end
  )
$$;

create function public.is_hidden_by_choice(p_task_id uuid, p_child_id uuid, p_day date)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.task t
    join public.daily_choice dc
      on dc.choice_group_id = t.choice_group_id and dc.child_id = p_child_id and dc.day = p_day
    where t.id = p_task_id and dc.chosen_task_id <> p_task_id
  )
$$;

create view public.my_day with (security_invoker = true) as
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
where not public.is_hidden_by_choice(o.task_id, o.child_id, o.day);

create view public.weekly_panel with (security_invoker = true) as
select
  o.family_id,
  o.child_id,
  o.day,
  count(*) filter (where o.status = 'APPROVED')::integer as done,
  count(*) filter (where o.status in ('PENDING', 'IN_PROGRESS', 'RETURNED'))::integer as pending,
  count(*) filter (where o.status = 'SUBMITTED')::integer as awaiting_confirmation,
  count(*) filter (where o.status = 'NOT_DONE')::integer as not_done
from public.occurrence o
where not public.is_hidden_by_choice(o.task_id, o.child_id, o.day)
group by o.family_id, o.child_id, o.day;

create view public.confirmation_queue with (security_invoker = true) as
select
  o.id as occurrence_id,
  o.family_id,
  o.child_id,
  c.nickname as child_nickname,
  c.avatar as child_avatar,
  o.task_id,
  o.title_snapshot as title,
  t.icon,
  t.confirmation_level,
  o.points_snapshot as points,
  o.evidence_path,
  o.day,
  o.submitted_at
from public.occurrence o
join public.task t on t.id = o.task_id
join public.child c on c.id = o.child_id
where o.status = 'SUBMITTED';

create view public.child_balance with (security_invoker = true) as
select
  c.id as child_id,
  c.family_id,
  coalesce(sum(l.amount), 0)::integer as balance
from public.child c
left join public.points_ledger l on l.child_id = c.id
group by c.id, c.family_id;

revoke all on public.my_day, public.weekly_panel, public.confirmation_queue, public.child_balance
  from anon;
grant select on public.my_day, public.weekly_panel, public.confirmation_queue, public.child_balance
  to authenticated;
