-- Child mode can only be opened once the family has a PIN (RN-07), so a guardian client has to know
-- whether there is one. guardian_pin_hash stays unreadable: this answers yes or no, about the own
-- family, to guardians only (null to anyone else).
create function public.current_family_has_pin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select f.guardian_pin_hash is not null
  from public.guardian g
  join public.family f on f.id = g.family_id
  where g.auth_user_id = auth.uid()
$$;

revoke execute on function public.current_family_has_pin() from public, anon;
grant execute on function public.current_family_has_pin() to authenticated;
