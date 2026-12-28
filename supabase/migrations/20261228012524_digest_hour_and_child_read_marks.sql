-- The digest job runs hourly, so digest times are full hours. Existing minutes are dropped first,
-- which keeps the sending hour unchanged. NOT VALID would instead make every later update of such a
-- row fail, even one that only renames the guardian.
update public.guardian
set digest_time = make_time(extract(hour from digest_time)::integer, 0, 0)
where digest_time <> make_time(extract(hour from digest_time)::integer, 0, 0);

alter table public.guardian
  add constraint guardian_digest_time_full_hour
  check (digest_time = make_time(extract(hour from digest_time)::integer, 0, 0));

-- A paired child marks its own notifications as read. The column grant already limits to read_at.
create policy notification_child_mark_read on public.notification
  for update to authenticated
  using (child_id = public.current_child_id())
  with check (child_id = public.current_child_id());
