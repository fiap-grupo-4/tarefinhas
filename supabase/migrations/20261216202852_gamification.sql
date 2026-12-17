-- Gamification: achievements earned by each child and the progress read model.

create table public.child_achievement (
  child_id uuid not null references public.child (id) on delete cascade,
  family_id uuid not null references public.family (id) on delete cascade,
  code text not null,
  earned_at timestamptz not null default now(),
  primary key (child_id, code)
);

create trigger child_achievement_append_only
before update or delete on public.child_achievement
for each row execute function public.prevent_history_change();

alter table public.child_achievement enable row level security;
revoke all on public.child_achievement from anon, authenticated;
grant select on public.child_achievement to authenticated;

create policy child_achievement_guardian_select on public.child_achievement
  for select to authenticated using (public.is_guardian() and family_id = public.current_family_id());
create policy child_achievement_child_select on public.child_achievement
  for select to authenticated using (child_id = public.current_child_id());

create view public.child_progress with (security_invoker = true) as
select
  c.id as child_id,
  c.family_id,
  s.id as skill_id,
  s.code as skill_code,
  s.name as skill_name,
  s.position as skill_position,
  coalesce(cs.experience, 0) as experience
from public.child c
cross join public.skill s
left join public.child_skill cs on cs.child_id = c.id and cs.skill_id = s.id;

revoke all on public.child_progress from anon;
grant select on public.child_progress to authenticated;
