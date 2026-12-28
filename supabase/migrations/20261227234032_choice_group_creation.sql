-- Creating a choice group and attaching its tasks is one atomic step (RN-23).
-- Runs with the caller privileges, so RLS decides who can do it.

create function public.create_choice_group(p_id uuid, p_title text, p_task_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_attached integer;
begin
  if cardinality(p_task_ids) not between 2 and 3
    or cardinality(p_task_ids) <> (select count(distinct t.id) from unnest(p_task_ids) as t (id)) then
    raise exception 'A choice group needs 2 to 3 distinct tasks' using errcode = '22023';
  end if;

  insert into public.choice_group (id, family_id, title)
  values (p_id, public.current_family_id(), p_title);

  -- A concurrent call on the same task waits here and then no longer matches.
  update public.task
  set choice_group_id = p_id, updated_at = clock_timestamp()
  where id = any (p_task_ids)
    and family_id = public.current_family_id()
    and choice_group_id is null
    and not archived;
  get diagnostics v_attached = row_count;

  if v_attached <> cardinality(p_task_ids) then
    raise exception 'Every task must be active and ungrouped' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.create_choice_group(uuid, text, uuid[]) from public, anon;
grant execute on function public.create_choice_group(uuid, text, uuid[]) to authenticated;
