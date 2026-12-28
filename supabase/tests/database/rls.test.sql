begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(106);

-- Fixture: two families, a guardian each, a paired device for child A1 and an outsider account.

insert into auth.users (id, email, aud, role) values
  ('11111111-1111-1111-1111-111111111111', 'guardian-a@test.dev', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'guardian-b@test.dev', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', null, 'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.dev', 'authenticated', 'authenticated');

insert into public.family (id, name, guardian_pin_hash) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'Family A', 'hash-a'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'Family B', 'hash-b');

insert into public.guardian (id, family_id, auth_user_id, display_name) values
  ('aaaaaaaa-1111-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'Ana'),
  ('bbbbbbbb-1111-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'Bia');

insert into public.child (id, family_id, nickname, avatar, school_stage) values
  ('aaaaaaaa-2222-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'Lia', 'fox', 'ELEMENTARY_1'),
  ('aaaaaaaa-2222-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'Theo', 'owl', 'ELEMENTARY_2'),
  ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Davi', 'cat', 'ELEMENTARY_1');

insert into public.child_device (id, family_id, child_id, auth_user_id) values
  ('aaaaaaaa-3333-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333');

insert into public.task (id, family_id, category_id, title, icon, recurrence, period, confirmation_level, points)
select v.id, v.family_id, (select id from public.category where family_id is null limit 1), v.title, 'tooth',
  '{"type":"DAILY"}'::jsonb, 'MORNING', 'GUARDIAN', 10
from (values
  ('aaaaaaaa-4444-0000-0000-000000000001'::uuid, 'aaaaaaaa-0000-0000-0000-000000000000'::uuid, 'Task A1'),
  ('aaaaaaaa-4444-0000-0000-000000000002'::uuid, 'aaaaaaaa-0000-0000-0000-000000000000'::uuid, 'Task A2'),
  ('bbbbbbbb-4444-0000-0000-000000000001'::uuid, 'bbbbbbbb-0000-0000-0000-000000000000'::uuid, 'Task B1')
) as v (id, family_id, title);

insert into public.task_assignment (task_id, child_id, family_id) values
  ('aaaaaaaa-4444-0000-0000-000000000001', 'aaaaaaaa-2222-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000'),
  ('aaaaaaaa-4444-0000-0000-000000000002', 'aaaaaaaa-2222-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-4444-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000');

insert into public.occurrence (id, family_id, task_id, child_id, day, status, points_snapshot, title_snapshot) values
  ('aaaaaaaa-5555-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-4444-0000-0000-000000000001', 'aaaaaaaa-2222-0000-0000-000000000001', current_date, 'SUBMITTED', 10, 'Task A1'),
  ('aaaaaaaa-5555-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-4444-0000-0000-000000000002', 'aaaaaaaa-2222-0000-0000-000000000002', current_date, 'PENDING', 10, 'Task A2'),
  ('bbbbbbbb-5555-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'bbbbbbbb-4444-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001', current_date, 'SUBMITTED', 10, 'Task B1');

insert into public.points_ledger (family_id, child_id, amount, reason, reference_id) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000001', 10, 'CREDIT_APPROVAL', gen_random_uuid()),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000002', 5, 'CREDIT_APPROVAL', gen_random_uuid());

insert into public.approval_log (family_id, occurrence_id, child_id, guardian_id, decision) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-5555-0000-0000-000000000001', 'aaaaaaaa-2222-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000000', 'APPROVE');

insert into public.reward (id, family_id, title, icon, cost, archived) values
  ('aaaaaaaa-6666-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'Movie night', 'film', 50, false),
  ('aaaaaaaa-6666-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'Old reward', 'gift', 20, true),
  ('bbbbbbbb-6666-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Family B reward', 'gift', 10, false);

insert into public.redemption (family_id, reward_id, child_id, title_snapshot, cost_snapshot, status) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-6666-0000-0000-000000000001',
   'aaaaaaaa-2222-0000-0000-000000000001', 'Movie night', 50, 'REQUESTED'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'bbbbbbbb-6666-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001',
   'Other family reward', 10, 'REQUESTED');

insert into public.help_request (family_id, occurrence_id, child_id, status) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-5555-0000-0000-000000000001',
   'aaaaaaaa-2222-0000-0000-000000000001', 'OPEN'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'bbbbbbbb-5555-0000-0000-000000000001',
   'bbbbbbbb-2222-0000-0000-000000000001', 'OPEN');

insert into public.notification (family_id, guardian_id, kind, payload) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-1111-0000-0000-000000000000', 'HELP_REQUESTED', '{}'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'bbbbbbbb-1111-0000-0000-000000000000', 'HELP_REQUESTED', '{}');

insert into storage.objects (bucket_id, name) values
  ('evidence', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-2222-0000-0000-000000000001/occ/photo.jpg'),
  ('evidence', 'bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-2222-0000-0000-000000000001/occ/photo.jpg');

insert into public.school_event (family_id, child_id, type, title, day) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000001', 'EXAM', 'Math exam', current_date),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000002', 'EVENT', 'School party', current_date);

-- Guardian of family A.

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*) from public.family)::int, 1, 'guardian sees only the own family');
select is((select count(*) from public.guardian)::int, 1, 'guardian sees only guardians of the own family');
select is((select count(*) from public.child)::int, 2, 'guardian sees the children of the own family');
select is((select count(*) from public.task)::int, 2, 'guardian sees the tasks of the own family');
select is((select count(*) from public.occurrence)::int, 2, 'guardian sees the occurrences of the own family');
select is((select count(*) from public.preferences)::int, 3, 'guardian sees preferences of every family profile');
select is((select count(*) from public.my_day)::int, 4, 'my_day lists occurrences and school events of the own family');
select is((select count(*) from public.confirmation_queue)::int, 1, 'confirmation queue is scoped to the family');
select is((select count(*) from public.child_balance)::int, 2, 'balances are scoped to the family');
select is((select count(*) from public.weekly_panel)::int, 2, 'weekly panel is scoped to the family');
select is((select count(*) from public.child_progress)::int, 10, 'progress lists each skill of each family child');
select throws_ok(
  $$insert into public.child (family_id, nickname, avatar, school_stage)
    values ('bbbbbbbb-0000-0000-0000-000000000000', 'Intruder', 'fox', 'X')$$,
  '42501', null, 'guardian cannot create a child in another family'
);
select throws_ok($$select guardian_pin_hash from public.family$$, '42501', null, 'PIN hash is never readable');
select throws_ok(
  $$update public.occurrence set status = 'APPROVED'$$, '42501', null, 'occurrence status is API only'
);
select throws_ok(
  $$insert into public.points_ledger (family_id, child_id, amount, reason, reference_id)
    values ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000001', 100, 'CREDIT_APPROVAL', gen_random_uuid())$$,
  '42501', null, 'points ledger is written only by the API'
);
select throws_ok($$select * from public.pairing_code$$, '42501', null, 'pairing codes are API only');
select throws_ok($$select * from public.invite$$, '42501', null, 'invites are API only');
select throws_ok($$select * from public.digest_log$$, '42501', null, 'digest log is API only');
select throws_ok($$select * from public.idempotency_key$$, '42501', null, 'idempotency keys are API only');
select is((select count(*) from public.help_request)::int, 1, 'guardian sees help requests of the own family');
select is((select count(*) from public.redemption)::int, 1, 'guardian sees redemptions of the own family');
select is((select count(*) from public.notification)::int, 1, 'guardian sees only own notifications');
select is(
  (select count(*) from storage.objects where bucket_id = 'evidence')::int, 1,
  'guardian reads evidence files only from the own family folder'
);
select throws_ok(
  $$select public.create_family('Second family', 'Ana')$$, '23505', null,
  'a guardian cannot create a second family'
);

-- Guardian of family B cannot see nor change family A.

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is(
  (select count(*) from public.child where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family children are invisible'
);
select is(
  (select count(*) from public.occurrence where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family occurrences are invisible'
);
select is(
  (select count(*) from public.my_day where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family my_day rows are invisible'
);
select is(
  (select count(*) from public.approval_log)::int, 0, 'other family approval history is invisible'
);
select is(
  (select count(*) from public.reward where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family rewards are invisible'
);
select is_empty(
  $$update public.child set nickname = 'Hacked' where family_id = 'aaaaaaaa-0000-0000-0000-000000000000' returning id$$,
  'other family children cannot be updated'
);
select is(
  (select count(*) from public.help_request where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family help requests are invisible'
);
select is(
  (select count(*) from public.redemption where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family redemptions are invisible'
);
select is(
  (select count(*) from public.notification where family_id = 'aaaaaaaa-0000-0000-0000-000000000000')::int, 0,
  'other family notifications are invisible'
);

-- Paired device of child A1.

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';

select results_eq($$select nickname from public.child$$, $$values ('Lia'::text)$$, 'child sees only the own profile');
select is((select count(*) from public.task)::int, 1, 'child sees only assigned tasks');
select is((select count(*) from public.occurrence)::int, 1, 'child sees only own occurrences');
select is((select count(*) from public.my_day)::int, 2, 'child my_day has own occurrence and school event');
select is((select count(*) from public.family)::int, 0, 'child cannot read the family');
select is((select count(*) from public.guardian)::int, 0, 'child cannot read guardians');
select is((select count(*) from public.child_device)::int, 0, 'child cannot read devices');
select is((select count(*) from public.preferences)::int, 1, 'child reads only own preferences');
select is((select count(*) from public.reward)::int, 1, 'child sees only active rewards');
select is((select count(*) from public.points_ledger)::int, 1, 'child sees only own ledger');
select lives_ok(
  $$update public.occurrence set current_step = 1 where id = 'aaaaaaaa-5555-0000-0000-000000000001'$$,
  'child may update the step progress'
);
select throws_ok(
  $$update public.occurrence set status = 'APPROVED' where id = 'aaaaaaaa-5555-0000-0000-000000000001'$$,
  '42501', null, 'child cannot change the status'
);
select throws_ok(
  $$select public.create_family('Kid family', 'Kid')$$, '42501', null,
  'anonymous sessions cannot create families'
);
select is((select count(*) from public.help_request)::int, 1, 'child sees own help requests');
select is((select count(*) from public.redemption)::int, 1, 'child sees own redemptions');
select is((select count(*) from public.notification)::int, 0, 'child does not see guardian notifications');
select is(
  (select count(*) from storage.objects where bucket_id = 'evidence')::int, 1,
  'child reads evidence files only from the own folder'
);

-- Outsider without family.

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';

select is((select count(*) from public.child)::int, 0, 'outsider sees no children');
select isnt(public.create_family('New family', 'Carla'), null, 'registered users can create a family');

-- Support options, quiet hours, digest time, support level and choice groups.

reset role;

insert into auth.users (id, email, aud, role) values
  ('55555555-5555-5555-5555-555555555555', 'guardian-a2@test.dev', 'authenticated', 'authenticated');
insert into public.guardian (id, family_id, auth_user_id, display_name, digest_time) values
  ('aaaaaaaa-1111-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', '55555555-5555-5555-5555-555555555555', 'Alex', '07:00');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select isnt_empty(
  $$update public.preferences
    set read_aloud = true, hide_clock = true, default_support = 'TASK_ONLY',
        quiet_hours_start = '21:00', quiet_hours_end = '07:00'
    where child_id = 'aaaaaaaa-2222-0000-0000-000000000001' returning id$$,
  'guardian sets the support options and quiet hours of a family profile'
);
select throws_ok(
  $$update public.preferences set quiet_hours_end = null where child_id = 'aaaaaaaa-2222-0000-0000-000000000001'$$,
  '23514', null, 'quiet hours need both ends'
);
select throws_ok(
  $$update public.preferences set default_support = 'NONE' where child_id = 'aaaaaaaa-2222-0000-0000-000000000001'$$,
  '23514', null, 'unknown support options are rejected'
);
select isnt_empty(
  $$update public.task set support_level = 'MILESTONES'
    where id = 'aaaaaaaa-4444-0000-0000-000000000001' returning id$$,
  'guardian sets the support level of a family task'
);
select is(
  (select support_level from public.my_day where id = 'aaaaaaaa-5555-0000-0000-000000000001'),
  'MILESTONES', 'my_day exposes the support level'
);
select lives_ok(
  $$select public.create_choice_group('aaaaaaaa-7777-0000-0000-000000000001', 'Pick one',
    array['aaaaaaaa-4444-0000-0000-000000000001', 'aaaaaaaa-4444-0000-0000-000000000002']::uuid[])$$,
  'guardian creates a choice group with family tasks'
);

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select throws_ok(
  $$select public.create_choice_group(gen_random_uuid(), 'Steal',
    array['aaaaaaaa-4444-0000-0000-000000000001', 'bbbbbbbb-4444-0000-0000-000000000001']::uuid[])$$,
  '22023', null, 'tasks of another family cannot join a choice group'
);
select is(
  (select count(*) from public.choice_group)::int, 0,
  'guardian B sees no choice group: none of family A, none left by the rejected call'
);

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';

select throws_ok(
  $$select public.create_choice_group(gen_random_uuid(), 'Mine',
    array['aaaaaaaa-4444-0000-0000-000000000001', 'aaaaaaaa-4444-0000-0000-000000000002']::uuid[])$$,
  '42501', null, 'child cannot create choice groups'
);

set local role anon;
select throws_ok(
  $$select public.create_choice_group(gen_random_uuid(), 'Anon', array[]::uuid[])$$,
  '42501', null, 'visitors cannot call the choice group function'
);
set local role authenticated;

-- Saving a task with its steps and assignments.

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

create temporary table saved_task as
select to_jsonb(t) || '{"title":"Saved"}'::jsonb as task from public.task t
where t.id = 'aaaaaaaa-4444-0000-0000-000000000001';
grant select on saved_task to authenticated, anon;

select lives_ok(
  $$select public.save_task(
    (select task from saved_task),
    '[{"id":"aaaaaaaa-8888-0000-0000-000000000001","position":1,"text":"First"}]'::jsonb,
    array['aaaaaaaa-2222-0000-0000-000000000001']::uuid[],
    (select updated_at from public.task where id = 'aaaaaaaa-4444-0000-0000-000000000001'))$$,
  'guardian saves a task with steps and assignments'
);
select throws_ok(
  $$select public.save_task(
    (select task || '{"title":"Broken"}'::jsonb from saved_task), '[]'::jsonb,
    array['bbbbbbbb-2222-0000-0000-000000000001']::uuid[],
    (select updated_at from public.task where id = 'aaaaaaaa-4444-0000-0000-000000000001'))$$,
  '42501', null, 'a child of another family cannot be assigned'
);
select is(
  (select title || ':' || (select count(*) from public.task_step s where s.task_id = t.id)
   from public.task t where t.id = 'aaaaaaaa-4444-0000-0000-000000000001'),
  'Saved:1', 'a rejected save keeps the task and its steps'
);
select throws_ok(
  $$select public.save_task((select task from saved_task), '[]'::jsonb,
    array['aaaaaaaa-2222-0000-0000-000000000001']::uuid[])$$,
  'PT409', null, 'saving an existing id without its version is a conflict'
);
select throws_ok(
  $$select public.save_task((select task from saved_task), '[]'::jsonb,
    array['aaaaaaaa-2222-0000-0000-000000000001']::uuid[], '2000-01-01T00:00:00Z')$$,
  'PT409', null, 'saving over an outdated version is a conflict'
);
select lives_ok(
  $$select public.save_task((select task from saved_task), '[{"id":"aaaaaaaa-8888-0000-0000-000000000001","position":1,"text":"First"}]'::jsonb,
    array['aaaaaaaa-2222-0000-0000-000000000001']::uuid[],
    (select updated_at from public.task where id = 'aaaaaaaa-4444-0000-0000-000000000001'))$$,
  'saving over the current version succeeds'
);

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select throws_ok(
  $$select public.save_task((select task from saved_task), '[]'::jsonb, array[]::uuid[])$$,
  '42501', null, 'another family cannot save the task'
);

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';
select throws_ok(
  $$select public.save_task((select task from saved_task), '[]'::jsonb, array[]::uuid[])$$,
  '42501', null, 'child cannot save tasks'
);

set local role anon;
select throws_ok(
  $$select public.save_task('{}'::jsonb, '[]'::jsonb, array[]::uuid[])$$,
  '42501', null, 'visitors cannot call the task function'
);
set local role authenticated;

-- References from a task or an assignment stay inside the family.

reset role;

insert into public.category (id, family_id, skill_id, name, icon)
select 'bbbbbbbb-9999-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', id, 'Family B only', 'star'
from public.skill limit 1;
insert into public.category (id, family_id, skill_id, name, icon)
select 'aaaaaaaa-9999-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', id, 'Family A only', 'star'
from public.skill limit 1;
insert into public.choice_group (id, family_id, title) values
  ('bbbbbbbb-7777-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Family B group');
insert into public.school_event (id, family_id, child_id, type, title, day) values
  ('bbbbbbbb-6666-0000-0000-000000000009', 'bbbbbbbb-0000-0000-0000-000000000000', 'bbbbbbbb-2222-0000-0000-000000000001', 'EXAM', 'B exam', current_date),
  ('aaaaaaaa-6666-0000-0000-000000000009', 'aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000001', 'EXAM', 'A exam', current_date);

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select throws_ok(
  $$update public.task set category_id = 'bbbbbbbb-9999-0000-0000-000000000001'
    where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$,
  '23503', null, 'a task cannot use a category of another family'
);
select throws_ok(
  $$update public.task set choice_group_id = 'bbbbbbbb-7777-0000-0000-000000000001'
    where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$,
  '23503', null, 'a task cannot join a choice group of another family'
);
select throws_ok(
  $$update public.task set school_event_id = 'bbbbbbbb-6666-0000-0000-000000000009'
    where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$,
  '23503', null, 'a task cannot point at a school event of another family'
);
select throws_ok(
  $$insert into public.task (family_id, category_id, title, icon, recurrence, period, confirmation_level, points)
    values ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-9999-0000-0000-000000000001', 'X', 'x',
      '{"type":"DAILY"}', 'MORNING', 'TRUST', 1)$$,
  '23503', null, 'nor be created with a category of another family'
);
select isnt_empty(
  $$update public.task set category_id = 'aaaaaaaa-9999-0000-0000-000000000001',
      school_event_id = 'aaaaaaaa-6666-0000-0000-000000000009'
    where id = 'aaaaaaaa-4444-0000-0000-000000000001' returning id$$,
  'family references are accepted'
);
select isnt_empty(
  $$update public.task set category_id = (select id from public.category where family_id is null limit 1),
      choice_group_id = null, school_event_id = null
    where id = 'aaaaaaaa-4444-0000-0000-000000000001' returning id$$,
  'shared categories and empty references are accepted'
);
select throws_ok(
  $$insert into public.task_assignment (task_id, child_id, family_id)
    values ('aaaaaaaa-4444-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001',
      'aaaaaaaa-0000-0000-0000-000000000000')$$,
  '42501', null, 'a child of another family cannot be assigned by insert'
);
select throws_ok(
  $$update public.task_assignment set child_id = 'bbbbbbbb-2222-0000-0000-000000000001'
    where task_id = 'aaaaaaaa-4444-0000-0000-000000000001'$$,
  '42501', null, 'nor by update'
);

-- Digest hour, invoker reference checks and the child's read marks.

reset role;
insert into public.notification (id, family_id, child_id, kind, payload) values
  ('aaaaaaaa-7777-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000001', 'HELP_ANSWERED', '{}'),
  ('aaaaaaaa-7777-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-2222-0000-0000-000000000002', 'HELP_ANSWERED', '{}');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select throws_ok(
  $$update public.guardian set digest_time = '08:30' where id = 'aaaaaaaa-1111-0000-0000-000000000000'$$,
  '23514', null, 'digest time is a full hour'
);
select is(
  (select prosecdef from pg_catalog.pg_proc where oid = 'public.check_task_family_references()'::regprocedure),
  false, 'the reference check runs with the caller privileges'
);

-- Whether the family has a PIN (RN-07), never its hash.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is(public.current_family_has_pin(), true, 'guardian learns that the family has a PIN');
reset role;
update public.family set guardian_pin_hash = null where id = 'bbbbbbbb-0000-0000-0000-000000000000';
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is(public.current_family_has_pin(), false, 'the answer is about the own family only');
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';
select is(public.current_family_has_pin(), null, 'a child device learns nothing about the PIN');
set local role anon;
select throws_ok(
  $$select public.current_family_has_pin()$$, '42501', null, 'visitors cannot ask about a PIN'
);
set local role authenticated;

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
-- Same answer whether or not family A owns the referenced row.
select throws_ok(
  $$insert into public.task (family_id, category_id, title, icon, recurrence, period, confirmation_level, points)
    values ('aaaaaaaa-0000-0000-0000-000000000000', 'aaaaaaaa-9999-0000-0000-000000000001', 'X', 'x',
      '{"type":"DAILY"}', 'MORNING', 'TRUST', 1)$$,
  '42501', null, 'writing into another family is refused before its references are looked at'
);
select throws_ok(
  $$insert into public.task (family_id, category_id, title, icon, recurrence, period, confirmation_level, points)
    values ('aaaaaaaa-0000-0000-0000-000000000000', gen_random_uuid(), 'X', 'x',
      '{"type":"DAILY"}', 'MORNING', 'TRUST', 1)$$,
  '42501', null, 'whether or not the referenced row exists'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';
select isnt_empty(
  $$update public.notification set read_at = now() where id = 'aaaaaaaa-7777-0000-0000-000000000001' returning id$$,
  'child marks the own notification as read'
);
select is_empty(
  $$update public.notification set read_at = now() where id <> 'aaaaaaaa-7777-0000-0000-000000000001' returning id$$,
  'child cannot mark notifications of others'
);
select throws_ok(
  $$update public.notification set payload = '{}' where id = 'aaaaaaaa-7777-0000-0000-000000000001'$$,
  '42501', null, 'child changes nothing but the read mark'
);

-- Characterisation of rules that already existed before these changes. They record behaviour the
-- new columns and functions rely on; none of them is evidence that a change of this branch works.

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select isnt_empty(
  $$update public.preferences set quiet_hours_start = '22:00', quiet_hours_end = '06:00'
    where guardian_id = 'aaaaaaaa-1111-0000-0000-000000000002' returning id$$,
  'preferences are editable by every guardian of the same family (RN-52)'
);
select isnt_empty(
  $$update public.guardian set digest_time = '18:00'
    where id = 'aaaaaaaa-1111-0000-0000-000000000000' returning id$$,
  'guardian sets the own digest time'
);
select is_empty(
  $$update public.guardian set digest_time = '18:00'
    where id = 'aaaaaaaa-1111-0000-0000-000000000002' returning id$$,
  'guardian cannot change the digest time of another guardian of the family'
);
select is_empty(
  $$update public.guardian set digest_time = '18:00'
    where id = 'bbbbbbbb-1111-0000-0000-000000000000' returning id$$,
  'guardian cannot change the digest time of another family'
);
select throws_ok(
  $$update public.guardian set family_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'guardian cannot move to another family'
);
select throws_ok(
  $$update public.guardian set auth_user_id = '44444444-4444-4444-4444-444444444444'$$,
  '42501', null, 'guardian cannot reassign the account'
);

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is_empty(
  $$update public.preferences set read_aloud = false, quiet_hours_start = null, quiet_hours_end = null
    where family_id = 'aaaaaaaa-0000-0000-0000-000000000000' returning id$$,
  'other family support options cannot be changed'
);
select is_empty(
  $$update public.task set support_level = 'FULL'
    where id = 'aaaaaaaa-4444-0000-0000-000000000001' returning id$$,
  'other family support levels cannot be changed'
);

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';

select is_empty(
  $$update public.preferences set read_aloud = false returning id$$,
  'child cannot change the support options'
);
select is_empty(
  $$update public.task set support_level = 'FULL' returning id$$,
  'child cannot change the support level'
);
select is_empty(
  $$update public.guardian set digest_time = null returning id$$,
  'child cannot change digest times'
);

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
update public.task set school_event_id = 'aaaaaaaa-6666-0000-0000-000000000009'
where id = 'aaaaaaaa-4444-0000-0000-000000000001';
delete from public.school_event where id = 'aaaaaaaa-6666-0000-0000-000000000009';
select is(
  (select school_event_id from public.task where id = 'aaaaaaaa-4444-0000-0000-000000000001'),
  null, 'deleting a referenced school event clears the task reference'
);

set local role service_role;
select lives_ok(
  $$update public.task set category_id = (select id from public.category where family_id is null limit 1)
    where id = 'aaaaaaaa-4444-0000-0000-000000000001'$$,
  'the service role passes the reference check'
);

-- History is append-only and the revoked device loses access.

reset role;

select throws_ok($$update public.points_ledger set amount = 0$$, '42501', null, 'ledger rows cannot be updated');
select throws_ok($$delete from public.approval_log$$, '42501', null, 'approval log rows cannot be deleted');

update public.child_device set revoked_at = now() where id = 'aaaaaaaa-3333-0000-0000-000000000000';
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","is_anonymous":true}';
select is((select count(*) from public.occurrence)::int, 0, 'revoked device loses access');

reset role;

select * from finish();
rollback;
