-- Saving a task, its steps and its assignments is one atomic step.
-- Runs with the caller privileges, so RLS decides who can do it.

create function public.save_task(p_task jsonb, p_steps jsonb, p_child_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v public.task := jsonb_populate_record(null::public.task, p_task);
begin
  -- The row lock serializes concurrent saves of the same task. family_id never changes.
  update public.task
  set category_id = v.category_id,
    choice_group_id = v.choice_group_id,
    school_event_id = v.school_event_id,
    title = v.title,
    icon = v.icon,
    recurrence = v.recurrence,
    period = v.period,
    scheduled_time = v.scheduled_time,
    timer_minutes = v.timer_minutes,
    confirmation_level = v.confirmation_level,
    points = v.points,
    free_order = v.free_order,
    archived = v.archived,
    support_level = v.support_level,
    updated_at = now()
  where id = v.id;

  if not found then
    insert into public.task (
      id, family_id, category_id, choice_group_id, school_event_id, title, icon, recurrence,
      period, scheduled_time, timer_minutes, confirmation_level, points, free_order, archived,
      support_level
    ) values (
      v.id, v.family_id, v.category_id, v.choice_group_id, v.school_event_id, v.title, v.icon,
      v.recurrence, v.period, v.scheduled_time, v.timer_minutes, v.confirmation_level, v.points,
      v.free_order, v.archived, v.support_level
    );
  end if;

  delete from public.task_step where task_id = v.id;
  insert into public.task_step (id, task_id, "position", "text", image)
  select s.id, v.id, s."position", s."text", s.image
  from jsonb_to_recordset(p_steps) as s (id uuid, "position" smallint, "text" text, image text);

  delete from public.task_assignment where task_id = v.id;
  insert into public.task_assignment (task_id, child_id, family_id)
  select t.id, c.id, t.family_id
  from public.task t, unnest(p_child_ids) as c (id)
  where t.id = v.id;
end;
$$;

revoke execute on function public.save_task(jsonb, jsonb, uuid[]) from public, anon;
grant execute on function public.save_task(jsonb, jsonb, uuid[]) to authenticated;
