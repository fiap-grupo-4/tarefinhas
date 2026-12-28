-- Extra per-profile support options and the quiet hours window.

alter table public.preferences
  add column read_aloud boolean not null default false,
  add column hide_clock boolean not null default false,
  add column default_support text not null default 'FULL'
    check (default_support in ('FULL', 'MILESTONES', 'TASK_ONLY')),
  add column quiet_hours_start time,
  add column quiet_hours_end time,
  -- Both ends or none. The window may cross midnight, but cannot be empty.
  add constraint preferences_quiet_hours_check check (
    num_nonnulls(quiet_hours_start, quiet_hours_end) = 0
    or (num_nonnulls(quiet_hours_start, quiet_hours_end) = 2 and quiet_hours_start <> quiet_hours_end)
  );

grant update (read_aloud, hide_clock, default_support, quiet_hours_start, quiet_hours_end)
  on public.preferences to authenticated;
