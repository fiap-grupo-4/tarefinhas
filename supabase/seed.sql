-- Demonstration data for local development (B-20).
-- Guardian login: ana@demo.dev / demo1234 (Ana) and bia@demo.dev / demo1234 (Bia).
-- Applied by `pnpm db:reset`.

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token,
  email_change_token_new, email_change, email_change_token_current,
  reauthentication_token, phone_change_token, created_at, updated_at, is_anonymous
) values
  ('00000000-0000-0000-0000-000000000000', '9a000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'ana@demo.dev', crypt('demo1234', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Ana"}', '', '', '', '', '', '', '', now(), now(), false),
  ('00000000-0000-0000-0000-000000000000', '9a000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'bia@demo.dev', crypt('demo1234', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Bia"}', '', '', '', '', '', '', '', now(), now(), false);

insert into auth.identities (user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
values
  ('9a000000-0000-4000-8000-000000000001',
   jsonb_build_object('sub', '9a000000-0000-4000-8000-000000000001', 'email', 'ana@demo.dev'),
   'email', '9a000000-0000-4000-8000-000000000001', now(), now(), now()),
  ('9a000000-0000-4000-8000-000000000002',
   jsonb_build_object('sub', '9a000000-0000-4000-8000-000000000002', 'email', 'bia@demo.dev'),
   'email', '9a000000-0000-4000-8000-000000000002', now(), now(), now());

insert into public.family (id, name, timezone) values
  ('f0000000-0000-4000-8000-000000000001', 'Família Demo', 'America/Sao_Paulo');

insert into public.guardian (id, family_id, auth_user_id, display_name) values
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', '9a000000-0000-4000-8000-000000000001', 'Ana'),
  ('a0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', '9a000000-0000-4000-8000-000000000002', 'Bia');

insert into public.child (id, family_id, nickname, avatar, school_stage) values
  ('c0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'Lia', 'fox', 'ELEMENTARY_1'),
  ('c0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'Theo', 'owl', 'ELEMENTARY_2');

insert into public.choice_group (id, family_id, title) values
  ('d0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'Atividade da noite');

insert into public.task (id, family_id, category_id, title, icon, recurrence, period, scheduled_time, timer_minutes, confirmation_level, points, free_order, choice_group_id)
select v.id, 'f0000000-0000-4000-8000-000000000001', c.id, v.title, v.icon, v.recurrence::jsonb,
  v.period, v.scheduled_time::time, v.timer_minutes, v.confirmation_level, v.points, v.free_order, v.choice_group_id
from (values
  ('e0000000-0000-4000-8000-000000000001'::uuid, 'Escovar os dentes', 'tooth', 'Higiene',
   '{"type":"DAILY"}', 'MORNING', '07:30', null, 'TRUST', 5, false, null::uuid),
  ('e0000000-0000-4000-8000-000000000002'::uuid, 'Lição de casa', 'book', 'Lição de casa',
   '{"type":"WEEKDAYS","days":[1,2,3,4,5]}', 'AFTERNOON', '16:00', 30, 'GUARDIAN', 15, false, null::uuid),
  ('e0000000-0000-4000-8000-000000000003'::uuid, 'Arrumar o quarto', 'box', 'Arrumação',
   '{"type":"DAILY"}', 'NIGHT', '19:00', null, 'EVIDENCE', 10, false, null::uuid),
  ('e0000000-0000-4000-8000-000000000004'::uuid, 'Ler um livro', 'book-open', 'Leitura',
   '{"type":"DAILY"}', 'NIGHT', '20:00', 15, 'TRUST', 5, true, 'd0000000-0000-4000-8000-000000000001'::uuid),
  ('e0000000-0000-4000-8000-000000000005'::uuid, 'Desenhar', 'palette', 'Movimento',
   '{"type":"DAILY"}', 'NIGHT', '20:00', 15, 'TRUST', 5, true, 'd0000000-0000-4000-8000-000000000001'::uuid)
) as v (id, title, icon, category_name, recurrence, period, scheduled_time, timer_minutes, confirmation_level, points, free_order, choice_group_id)
join public.category c on c.name = v.category_name and c.family_id is null;

insert into public.task_step (task_id, position, text) values
  ('e0000000-0000-4000-8000-000000000002', 1, 'Separar o caderno e o lápis'),
  ('e0000000-0000-4000-8000-000000000002', 2, 'Fazer os exercícios'),
  ('e0000000-0000-4000-8000-000000000002', 3, 'Guardar o material na mochila');

insert into public.task_assignment (task_id, child_id, family_id)
select t.id, c.id, t.family_id
from public.task t
cross join (values
  ('c0000000-0000-4000-8000-000000000001'::uuid),
  ('c0000000-0000-4000-8000-000000000002'::uuid)
) as c (id)
where t.family_id = 'f0000000-0000-4000-8000-000000000001';

-- Occurrences for today plus one approved yesterday (Lia) and one awaiting confirmation.
insert into public.occurrence (family_id, task_id, child_id, day, status, position, current_step, points_snapshot, title_snapshot)
select t.family_id, t.id, a.child_id, current_date, 'PENDING',
  row_number() over (partition by a.child_id order by t.scheduled_time nulls last, t.title),
  0, t.points, t.title
from public.task t
join public.task_assignment a on a.task_id = t.id
where t.family_id = 'f0000000-0000-4000-8000-000000000001'
  and (
    t.recurrence ->> 'type' = 'DAILY'
    or (
      t.recurrence ->> 'type' = 'WEEKDAYS'
      and exists (
        select 1
        from jsonb_array_elements_text(t.recurrence -> 'days') as d
        where d::int = extract(isodow from current_date)::int
      )
    )
  );

insert into public.occurrence (family_id, task_id, child_id, day, status, position, current_step, points_snapshot, title_snapshot, submitted_at, decided_at)
values (
  'f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001',
  'c0000000-0000-4000-8000-000000000001', current_date - 1, 'APPROVED', 1, 0, 5,
  'Escovar os dentes', now() - interval '1 day', now() - interval '22 hours'
);

insert into public.approval_log (family_id, occurrence_id, child_id, guardian_id, decision)
select o.family_id, o.id, o.child_id, 'a0000000-0000-4000-8000-000000000001', 'APPROVE'
from public.occurrence o
where o.task_id = 'e0000000-0000-4000-8000-000000000001' and o.status = 'APPROVED';

insert into public.points_ledger (family_id, child_id, amount, reason, reference_id)
select o.family_id, o.child_id, 5, 'CREDIT_APPROVAL', o.id
from public.occurrence o
where o.task_id = 'e0000000-0000-4000-8000-000000000001' and o.status = 'APPROVED';

insert into public.child_skill (family_id, child_id, skill_id, experience)
select 'f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', s.id, 2
from public.skill s where s.code = 'SELF_CARE';

update public.occurrence
set status = 'SUBMITTED', current_step = 3, submitted_at = now()
where task_id = 'e0000000-0000-4000-8000-000000000002'
  and child_id = 'c0000000-0000-4000-8000-000000000001'
  and day = current_date;

insert into public.reward (id, family_id, title, icon, cost) values
  ('b0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'Escolher o filme', 'film', 30),
  ('b0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', '30 min de tablet', 'tablet', 40),
  ('b0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 'Piquenique no parque', 'sun', 80);

insert into public.school_event (id, family_id, child_id, type, title, day, start_time) values
  ('f0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000001', 'EXAM', 'Prova de matemática', current_date + 2, '08:00'),
  ('f0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000002', 'EVENT', 'Feira de ciências', current_date + 4, '09:30');
