-- A task can only reference rows of its own family. Foreign keys ignore RLS, so
-- without this a guardian could point a task at another family's row by id.
-- Runs with the caller privileges: a row the caller cannot see is rejected with the same SQLSTATE as
-- a missing one, though the message differs (this check, or the foreign key). It runs after the
-- write, so row level security has already refused anyone who may not write the row at all.
-- Rows already stored are checked only when one of these columns is written again.

create function public.check_task_family_references()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.category c
    where c.id = new.category_id and (c.family_id is null or c.family_id = new.family_id)
  ) then
    raise exception 'The category does not belong to the family' using errcode = '23503';
  end if;
  if new.choice_group_id is not null and not exists (
    select 1 from public.choice_group g
    where g.id = new.choice_group_id and g.family_id = new.family_id
  ) then
    raise exception 'The choice group does not belong to the family' using errcode = '23503';
  end if;
  if new.school_event_id is not null and not exists (
    select 1 from public.school_event e
    where e.id = new.school_event_id and e.family_id = new.family_id
  ) then
    raise exception 'The school event does not belong to the family' using errcode = '23503';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_task_family_references() from public, anon, authenticated;

create trigger task_family_references
after insert or update of family_id, category_id, choice_group_id, school_event_id on public.task
for each row execute function public.check_task_family_references();
