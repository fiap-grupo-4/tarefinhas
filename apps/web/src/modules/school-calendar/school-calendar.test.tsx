// @vitest-environment jsdom
import { appError } from '@app/application';
import { addDays, defaultFamilyTimezone, fail, localDateIn, startOfWeek } from '@app/domain';
import { t } from '@app/i18n';
import { act, screen, waitFor, within } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { AgendaScreen } from '.';

const button = (name: string) => screen.getByRole('button', { name });
const findButton = (name: string) => screen.findByRole('button', { name });
const titleField = () => screen.getByRole('textbox', { name: t('parents.agenda.nameRequired') });
const dateField = () => screen.getByLabelText(new RegExp(`^${t('parents.agenda.date')}`));
const radio = (name: string) => screen.getByRole('radio', { name });
const today = () => localDateIn(defaultFamilyTimezone, new Date());

type View = ReturnType<typeof renderApp>;

async function fillDate(view: View, day: string) {
  await view.user.clear(dateField());
  await view.user.type(dateField(), day);
}

async function addEvent(view: View, title: string, day: string) {
  await view.user.click(await findButton(t('parents.agenda.new')));
  await view.user.type(titleField(), title);
  await fillDate(view, day);
  await view.user.click(button(t('parents.agenda.save')));
}

/** The sample family, without the exam it comes with. */
function emptyAgenda() {
  const sample = guardianBackend();
  sample.backend.schoolEvents.clear();
  return sample;
}

const renderAgenda = () => renderApp(<AgendaScreen />, { backend: emptyAgenda().backend });

function seedEvent(title = 'Feira de livros') {
  const sample = emptyAgenda();
  const id = sample.backend.uuid();
  sample.backend.schoolEvents.set(id, {
    id,
    familyId: sample.familyId,
    childId: sample.children.lia,
    type: 'EVENT',
    title,
    day: today(),
    startTime: '09:00',
  });
  return { ...sample, eventId: id };
}

const events = (view: View) => [...view.backend.schoolEvents.values()];
const preparationTasks = (view: View) =>
  [...view.backend.tasks.values()].filter(({ task }) => task.schoolEventId);

describe('AgendaScreen, events', () => {
  it('starts empty and saves an event after pointing at the missing fields', async () => {
    const view = renderAgenda();
    expect(await screen.findByText(t('parents.agenda.emptyWeek'))).toBeTruthy();
    await view.user.click(button(t('parents.agenda.new')));
    await view.user.click(button(t('parents.agenda.save')));
    expect(await screen.findByText(t('parents.agenda.titleInvalid'))).toBeTruthy();
    expect(screen.getByText(t('parents.agenda.dateInvalid'))).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(titleField()));

    await view.user.type(titleField(), 'Passeio ao museu');
    await fillDate(view, today());
    await view.user.click(radio('Theo'));
    await view.user.click(button(t('parents.agenda.save')));
    expect(await screen.findByText('Passeio ao museu')).toBeTruthy();
    expect(events(view)).toMatchObject([{ type: 'EVENT', title: 'Passeio ao museu' }]);
    expect(events(view)[0]?.startTime).toBeUndefined();
  });

  it('edits an event, clearing its time, and deletes it after confirmation', async () => {
    const { backend, eventId } = seedEvent();
    const view = renderApp(<AgendaScreen />, { backend });
    const name = 'Feira de livros';
    await view.user.click(await findButton(t('parents.agenda.editNamed', { name })));
    await view.user.clear(screen.getByLabelText(t('parents.agenda.timeOptional')));
    await view.user.click(button(t('parents.agenda.save')));
    await waitFor(() => expect(backend.schoolEvents.get(eventId)?.startTime).toBeUndefined());

    await view.user.click(await findButton(t('parents.agenda.deleteNamed', { name })));
    await view.user.click(button(t('parents.agenda.deleteConfirm')));
    expect(await screen.findByText(t('parents.agenda.emptyWeek'))).toBeTruthy();
    expect(backend.schoolEvents.size).toBe(0);
  });

  it('filters by child and moves between weeks', async () => {
    const { backend } = seedEvent();
    const view = renderApp(<AgendaScreen />, { backend });
    expect(await screen.findByText('Feira de livros')).toBeTruthy();
    await view.user.click(radio('Theo'));
    expect(screen.queryByText('Feira de livros')).toBeNull();
    await view.user.click(radio(t('parents.agenda.filterAll')));
    await view.user.click(button(t('parents.agenda.nextWeek')));
    expect(await screen.findByText(t('parents.agenda.emptyWeek'))).toBeTruthy();
    await view.user.click(button(t('parents.agenda.previousWeek')));
    expect(await screen.findByText('Feira de livros')).toBeTruthy();
  });

  it('offers to try again when the agenda does not load', async () => {
    const { backend } = seedEvent();
    const list = backend.schoolEventRepository.list;
    backend.schoolEventRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<AgendaScreen />, { backend });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.schoolEventRepository.list = list;
    await view.user.click(button(t('common.actions.tryAgain')));
    expect(await screen.findByText('Feira de livros')).toBeTruthy();
  });

  it('asks for a child before anything can be scheduled', async () => {
    const { backend } = guardianBackend();
    backend.children.clear();
    renderApp(<AgendaScreen />, { backend });
    expect(await screen.findByText(t('parents.agenda.noChildren'))).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('parents.agenda.new') })).toBeNull();
  });

  it('asks one question per step and shows one event at a time in simple mode', async () => {
    const { backend } = seedEvent();
    const view = renderApp(<AgendaScreen />, { backend, complexity: 'simple' });
    expect(await screen.findByText('Feira de livros')).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('parents.agenda.import') })).toBeNull();
    await view.user.click(button(t('parents.agenda.new')));
    await view.user.click(button(t('parents.agenda.next')));
    await view.user.click(button(t('parents.agenda.next')));
    expect(await screen.findByText(t('parents.agenda.titleInvalid'))).toBeTruthy();
    await view.user.type(titleField(), 'Festa');
    await view.user.click(button(t('parents.agenda.next')));
    await fillDate(view, today());
    await view.user.click(button(t('parents.agenda.next')));
    await view.user.click(button(t('parents.agenda.save')));
    expect(await screen.findByText(t('parents.agenda.moreThisWeek', { count: 2 }))).toBeTruthy();
  });

  it('has no accessibility violations on the list and on the form', async () => {
    const { backend } = seedEvent();
    const view = renderApp(<AgendaScreen />, { backend });
    await screen.findByText('Feira de livros');
    await expectNoAxeViolations(view.container);
    await view.user.click(button(t('parents.agenda.new')));
    await expectNoAxeViolations(view.container);
  });
});

describe('AgendaScreen, preparation tasks', () => {
  const examDay = () => addDays(today(), 7);

  async function saveExam(view: View) {
    await view.user.click(await findButton(t('parents.agenda.new')));
    await view.user.click(radio(t('parents.agenda.exam')));
    await view.user.type(titleField(), 'Prova de Matemática');
    await fillDate(view, examDay());
    await view.user.click(button(t('parents.agenda.save')));
  }

  const create = (count: number) => t('parents.agenda.createTasks', { count });

  it('creates the chosen tasks in the days before an exam', async () => {
    const view = renderAgenda();
    await saveExam(view);
    await view.user.click(
      await screen.findByRole('checkbox', { name: t('parents.agenda.steps.practice') }),
    );
    await view.user.click(await findButton(create(2)));
    await waitFor(() => expect(preparationTasks(view)).toHaveLength(2));
    const [event] = events(view);
    expect(
      preparationTasks(view).map(({ task, childIds }) => [task.title, task.recurrence, childIds]),
    ).toEqual([
      [
        t('parents.agenda.steps.review'),
        { type: 'ONCE', date: addDays(examDay(), -3) },
        [event?.childId],
      ],
      [
        t('parents.agenda.steps.rest'),
        { type: 'ONCE', date: addDays(examDay(), -1) },
        [event?.childId],
      ],
    ]);
    expect(preparationTasks(view)[0]?.task.schoolEventId).toBe(event?.id);
  });

  it('says what was created when only part succeeds and retries the rest without repeating', async () => {
    const view = renderAgenda();
    const save = view.backend.taskRepository.save;
    let calls = 0;
    view.backend.taskRepository.save = async (...input) => {
      calls += 1;
      return calls === 2 ? fail(appError('NETWORK_ERROR', 'offline')) : save(...input);
    };
    await saveExam(view);
    await view.user.click(await findButton(create(3)));
    const failed = t('parents.agenda.tasksFailed', { titles: t('parents.agenda.steps.practice') });
    expect(await screen.findByText(failed)).toBeTruthy();
    expect(preparationTasks(view)).toHaveLength(2);

    await view.user.click(await findButton(create(1)));
    await waitFor(() => expect(preparationTasks(view)).toHaveLength(3));
    expect(new Set(preparationTasks(view).map(({ task }) => task.title)).size).toBe(3);
  });

  it('can be left for later', async () => {
    const view = renderAgenda();
    await saveExam(view);
    await view.user.click(await findButton(t('parents.agenda.notNow')));
    const name = 'Prova de Matemática';
    expect(await findButton(t('parents.agenda.prepareNamed', { name }))).toBeTruthy();
    expect(preparationTasks(view)).toHaveLength(0);
  });
});

describe('AgendaScreen, .ics import', () => {
  const stamp = () => today().replaceAll('-', '');
  const file = (name: string, lines: string[]) =>
    new File([lines.join('\r\n')], name, { type: 'text/calendar' });
  const schoolFile = () =>
    file('escola.ics', [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      `DTSTART;VALUE=DATE:${stamp()}`,
      'SUMMARY:Prova de Inglês',
      'END:VEVENT',
      'BEGIN:VEVENT',
      `DTSTART;VALUE=DATE:${stamp()}`,
      'SUMMARY:Feira de livros',
      'END:VEVENT',
      'BEGIN:VEVENT',
      `DTSTART;VALUE=DATE:${stamp()}`,
      'RRULE:FREQ=WEEKLY',
      'SUMMARY:Natação',
      'END:VEVENT',
      'END:VCALENDAR',
    ]);

  async function choose(view: View, chosen: File) {
    await view.user.click(await findButton(t('parents.agenda.import')));
    await view.user.upload(screen.getByLabelText(t('parents.agenda.fileLabel')), chosen);
  }

  const importButton = (count: number) => t('parents.agenda.importSelected', { count });
  const checkbox = (name: string) => screen.findByRole('checkbox', { name: new RegExp(name) });

  it('previews the file, leaves out what is already there and imports the rest', async () => {
    const { backend } = seedEvent();
    const view = renderApp(<AgendaScreen />, { backend });
    await choose(view, schoolFile());
    expect(((await checkbox('Feira de livros')) as HTMLInputElement).checked).toBe(false);
    expect(((await checkbox('Prova de Inglês')) as HTMLInputElement).checked).toBe(true);
    expect(
      screen.getByText(new RegExp(`Natação.*${t('parents.agenda.skip.RECURRENCE')}`)),
    ).toBeTruthy();
    await expectNoAxeViolations(view.container);

    await view.user.dblClick(button(importButton(1)));
    const done = t('parents.agenda.imported', { kid: 'Lia', count: 1 });
    expect(await screen.findByText(done)).toBeTruthy();
    expect(events(view).map((event) => [event.title, event.type])).toEqual([
      ['Feira de livros', 'EVENT'],
      ['Prova de Inglês', 'EXAM'],
    ]);

    await choose(view, schoolFile());
    expect(((await checkbox('Prova de Inglês')) as HTMLInputElement).checked).toBe(false);
    expect((button(importButton(0)) as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps what failed to be saved ready for another try', async () => {
    const view = renderAgenda();
    const save = view.backend.schoolEventRepository.save;
    view.backend.schoolEventRepository.save = async (event) =>
      event.title === 'Feira de livros' ? fail(appError('NETWORK_ERROR', 'offline')) : save(event);
    await choose(view, schoolFile());
    await view.user.click(await findButton(importButton(2)));
    const partial = t('parents.agenda.importPartial', { count: 1, titles: 'Feira de livros' });
    expect(await screen.findByText(partial)).toBeTruthy();

    view.backend.schoolEventRepository.save = save;
    await view.user.click(await findButton(importButton(1)));
    await waitFor(() => expect(events(view)).toHaveLength(2));
  });

  it('refuses a file that is not a calendar and imports nothing', async () => {
    const view = renderAgenda();
    await choose(view, file('foto.ics', ['not a calendar']));
    const message = t('parents.agenda.importError', { file: 'foto.ics' });
    expect((await screen.findByRole('alert')).textContent).toContain(message);
    expect(button(t('parents.agenda.chooseFile'))).toBeTruthy();
    expect(events(view)).toHaveLength(0);
  });

  it('refuses a file that is too large without reading it', async () => {
    const view = renderAgenda();
    await choose(view, file('grande.ics', ['X'.repeat(1_000_001)]));
    const message = t('parents.agenda.tooLarge', { file: 'grande.ics' });
    expect(await screen.findByText(message)).toBeTruthy();
  });
});

/** A promise the test resolves when it wants the pending call to go on. */
function gate() {
  let open = () => {};
  const closed = new Promise<void>((resolve) => (open = resolve));
  return { closed, open: () => open() };
}

const calendarOf = (...events: string[][]) =>
  new File(
    [
      [
        'BEGIN:VCALENDAR',
        ...events.flatMap((lines) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT']),
        'END:VCALENDAR',
      ].join('\r\n'),
    ],
    'turma.ics',
    { type: 'text/calendar' },
  );

const dated = (title: string, day = today()) => [
  `DTSTART;VALUE=DATE:${day.replaceAll('-', '')}`,
  `SUMMARY:${title}`,
];

async function chooseFile(view: View, chosen: File) {
  await view.user.click(await findButton(t('parents.agenda.import')));
  await view.user.upload(screen.getByLabelText(t('parents.agenda.fileLabel')), chosen);
}

const importCount = (count: number) => t('parents.agenda.importSelected', { count });
const box = (name: string) => screen.findByRole('checkbox', { name });
const isChecked = async (name: string) => ((await box(name)) as HTMLInputElement).checked;
const isDisabled = (element: HTMLElement) => (element as HTMLInputElement).disabled;

describe('AgendaScreen, import while things go wrong or take long', () => {
  it('keeps what the guardian left out after a partial failure', async () => {
    const view = renderAgenda();
    const save = view.backend.schoolEventRepository.save;
    view.backend.schoolEventRepository.save = async (event) =>
      event.title === 'Falha' ? fail(appError('NETWORK_ERROR', 'offline')) : save(event);
    await chooseFile(view, calendarOf(dated('Entra'), dated('Falha'), dated('Fica de fora')));
    await view.user.click(await box('Fica de fora'));
    await view.user.click(button(importCount(2)));
    const partial = t('parents.agenda.importPartial', { count: 1, titles: 'Falha' });
    expect(await screen.findByText(partial)).toBeTruthy();
    expect(await isChecked('Fica de fora')).toBe(false);
    expect(await isChecked('Entra')).toBe(false);
    expect(await isChecked('Falha')).toBe(true);
    expect(button(importCount(1))).toBeTruthy();
  });

  it('locks the choices and the way out while saving', async () => {
    const view = renderAgenda();
    const saving = gate();
    const save = view.backend.schoolEventRepository.save;
    view.backend.schoolEventRepository.save = async (event) => {
      await saving.closed;
      return save(event);
    };
    await chooseFile(view, calendarOf(dated('Entra')));
    await view.user.click(await findButton(importCount(1)));
    await waitFor(async () => expect(isDisabled(await box('Entra'))).toBe(true));
    // The way out stays within reach of the keyboard, and does nothing until the saving ends.
    const cancel = button(t('common.actions.cancel'));
    expect(cancel.getAttribute('aria-disabled')).toBe('true');
    await view.user.click(cancel);
    expect(screen.getByRole('checkbox', { name: 'Entra' })).toBeTruthy();
    expect(isDisabled(radio('Theo'))).toBe(true);
    saving.open();
    await waitFor(() => expect(events(view)).toHaveLength(1));
  });

  it('asks the agenda nothing when the file has no usable date', async () => {
    const view = renderAgenda();
    const list = vi.spyOn(view.backend.schoolEventRepository, 'list');
    await chooseFile(view, calendarOf(['SUMMARY:Sem data']));
    expect(await screen.findByText(t('parents.agenda.skippedTitle'))).toBeTruthy();
    expect(list.mock.calls.filter(([options]) => !options.from || !options.to)).toEqual([]);
  });
});

describe('AgendaScreen, preparation while things take long', () => {
  function withExam(day = today()) {
    const sample = emptyAgenda();
    const id = sample.backend.uuid();
    sample.backend.schoolEvents.set(id, {
      id,
      familyId: sample.familyId,
      childId: sample.children.lia,
      type: 'EXAM',
      title: 'Prova de artes',
      day,
    });
    return { ...sample, eventId: id };
  }

  const prepare = () => t('parents.agenda.prepareNamed', { name: 'Prova de artes' });
  const createAll = () => t('parents.agenda.createTasks', { count: 3 });

  function slowTasks(backend: ReturnType<typeof withExam>['backend']) {
    const saving = gate();
    const save = backend.taskRepository.save;
    backend.taskRepository.save = async (...input) => {
      await saving.closed;
      return save(...input);
    };
    return saving;
  }

  it('locks the choices while creating', async () => {
    const { backend } = withExam();
    const saving = slowTasks(backend);
    const view = renderApp(<AgendaScreen />, { backend });
    await view.user.click(await findButton(prepare()));
    await view.user.click(await findButton(createAll()));
    const step = t('parents.agenda.steps.review');
    await waitFor(async () => expect(isDisabled(await box(step))).toBe(true));
    saving.open();
    await waitFor(() => expect(preparationTasks(view)).toHaveLength(3));
  });

  it('repeats nothing when the panel is opened again while still creating', async () => {
    const { backend } = withExam();
    const saving = slowTasks(backend);
    const first = renderApp(<AgendaScreen />, { backend });
    await first.user.click(await findButton(prepare()));
    await first.user.click(await findButton(createAll()));
    first.unmount();

    const again = renderApp(<AgendaScreen />, { backend });
    await again.user.click(await findButton(prepare()));
    await again.user.click(await findButton(createAll()));
    saving.open();
    await waitFor(() => expect(preparationTasks(again).length).toBeGreaterThanOrEqual(3));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(preparationTasks(again)).toHaveLength(3);
  });

  it('leaves a creation that never answers, and nothing pulls the guardian back', async () => {
    const { backend } = withExam();
    const saving = slowTasks(backend);
    const view = renderApp(<AgendaScreen />, { backend });
    await view.user.click(await findButton(prepare()));
    await view.user.click(await findButton(createAll()));
    await view.user.click(button(t('parents.agenda.notNow')));
    await view.user.click(await findButton(t('parents.agenda.new')));
    await view.user.type(titleField(), 'Festa');
    saving.open();
    await waitFor(() => expect(preparationTasks(view)).toHaveLength(3));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect((titleField() as HTMLInputElement).value).toBe('Festa');
  });

  it('returns the focus to the button that opened it', async () => {
    const view = renderApp(<AgendaScreen />, { backend: withExam().backend });
    await view.user.click(await findButton(prepare()));
    await view.user.click(await findButton(t('parents.agenda.notNow')));
    await waitFor(() => expect(document.activeElement).toBe(button(prepare())));
  });

  async function withPreparedExam() {
    const sample = withExam();
    const view = renderApp(<AgendaScreen />, { backend: sample.backend });
    await view.user.click(await findButton(prepare()));
    await view.user.click(await findButton(createAll()));
    await findButton(prepare());
    return view;
  }

  it('says the tasks stay when the exam changes date', async () => {
    const view = await withPreparedExam();
    const name = 'Prova de artes';
    await view.user.click(button(t('parents.agenda.editNamed', { name })));
    expect(screen.queryByText(t('parents.agenda.keptTasksMoved'))).toBeNull();
    await fillDate(view, addDays(today(), 3));
    expect(await screen.findByText(t('parents.agenda.keptTasksMoved'))).toBeTruthy();
  });

  it('says the tasks stay when the exam is deleted, and only then', async () => {
    const view = await withPreparedExam();
    const name = 'Prova de artes';
    await view.user.click(button(t('parents.agenda.deleteNamed', { name })));
    expect(await screen.findByText(t('parents.agenda.keptTasksDeleted'))).toBeTruthy();
  });

  it('announces why an event was not deleted, with no note about tasks it lacks', async () => {
    const { backend } = withExam();
    backend.schoolEventRepository.delete = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<AgendaScreen />, { backend });
    const name = 'Prova de artes';
    await view.user.click(await findButton(t('parents.agenda.deleteNamed', { name })));
    await view.user.click(button(t('parents.agenda.deleteConfirm')));
    const alert = await within(screen.getByRole('dialog')).findByRole('alert');
    expect(alert.textContent).toContain(t('errors.NETWORK_ERROR'));
    expect(screen.queryByText(t('parents.agenda.keptTasksDeleted'))).toBeNull();
  });
});

describe('AgendaScreen, simple mode away from the current week', () => {
  it('names the week shown and offers the way back', async () => {
    const later = addDays(today(), 14);
    const view = renderApp(<AgendaScreen />, {
      backend: emptyAgenda().backend,
      complexity: 'simple',
    });
    await view.user.click(await findButton(t('parents.agenda.new')));
    await view.user.click(button(t('parents.agenda.next')));
    await view.user.type(titleField(), 'Festa');
    await view.user.click(button(t('parents.agenda.next')));
    await fillDate(view, later);
    await view.user.click(button(t('parents.agenda.next')));
    await view.user.click(button(t('parents.agenda.save')));
    expect(await screen.findByText(/^Semana de /)).toBeTruthy();

    await view.user.click(button(t('parents.agenda.backToThisWeek')));
    expect(await screen.findByText(t('parents.agenda.emptyWeek'))).toBeTruthy();
    expect(screen.queryByText(/^Semana de /)).toBeNull();
    // The button left with the other week: the focus lands on what says where we are now.
    const shown = screen.getByText(t('parents.agenda.shownThisWeek'));
    expect(shown.getAttribute('role')).toBe('status');
    await waitFor(() => expect(document.activeElement).toBe(shown));
  });
});

describe('AgendaScreen, keyboard and screen readers', () => {
  const exam = () => {
    const sample = seedEvent('Prova de artes');
    const event = sample.backend.schoolEvents.get(sample.eventId)!;
    sample.backend.schoolEvents.set(sample.eventId, { ...event, type: 'EXAM' });
    return sample;
  };
  const prepare = () => t('parents.agenda.prepareNamed', { name: 'Prova de artes' });
  const question = () => t('parents.agenda.prepareTitle', { type: 'prova' });

  it('names the preparation button after its text and moves the focus into the panel', async () => {
    const view = renderApp(<AgendaScreen />, { backend: exam().backend });
    const open = await findButton(prepare());
    await expectNoAxeViolations(view.container);
    open.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expect(document.activeElement?.textContent).toBe(question()));
    await expectNoAxeViolations(view.container);
  });
});

describe('AgendaScreen, focus when a view closes', () => {
  const name = 'Feira de livros';
  const openers = () => [
    t('parents.agenda.new'),
    t('parents.agenda.import'),
    t('parents.agenda.editNamed', { name }),
  ];

  it('goes back to the control that opened it', async () => {
    const view = renderApp(<AgendaScreen />, { backend: seedEvent().backend });
    await screen.findByText(name);
    for (const opener of openers()) {
      await view.user.click(button(opener));
      await view.user.click(button(t('common.actions.cancel')));
      await waitFor(() => expect(document.activeElement).toBe(button(opener)));
    }
  });

  it('goes to the new event button after saving one or deleting one', async () => {
    const view = renderApp(<AgendaScreen />, { backend: seedEvent().backend });
    await screen.findByText(name);
    const newEvent = () => button(t('parents.agenda.new'));
    await addEvent(view, 'Passeio', today());
    await waitFor(() => expect(document.activeElement).toBe(newEvent()));
    await view.user.click(button(t('parents.agenda.deleteNamed', { name })));
    await view.user.click(button(t('parents.agenda.deleteConfirm')));
    await waitFor(() => expect(screen.queryByText(name)).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(newEvent()));
  });
});

describe('AgendaScreen, offline', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('refuses a new event at once and keeps what was typed', async () => {
    const view = renderAgenda();
    await view.user.click(await findButton(t('parents.agenda.new')));
    await view.user.type(titleField(), 'Festa');
    await fillDate(view, today());
    onlineManager.setOnline(false);
    await view.user.click(button(t('parents.agenda.save')));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect((titleField() as HTMLInputElement).value).toBe('Festa');
    expect(events(view)).toHaveLength(0);
  });

  it('says why an import did not go and keeps the choices', async () => {
    const view = renderAgenda();
    await chooseFile(view, calendarOf(dated('Entra'), dated('Fica de fora')));
    await view.user.click(await box('Fica de fora'));
    onlineManager.setOnline(false);
    await view.user.click(button(importCount(1)));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(await isChecked('Fica de fora')).toBe(false);
    expect(await isChecked('Entra')).toBe(true);
    expect(events(view)).toHaveLength(0);
  });
});

describe('AgendaScreen, when the screen changes underneath', () => {
  it('keeps the form and what was typed while the children cannot be read again', async () => {
    const view = renderAgenda();
    await view.user.click(await findButton(t('parents.agenda.new')));
    await view.user.type(titleField(), 'Festa');
    const list = view.backend.childRepository.list;
    view.backend.childRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    await view.queryClient.refetchQueries();
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    view.backend.childRepository.list = list;
    await view.user.click(button(t('common.actions.tryAgain')));
    await waitFor(() => expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull());
    expect((titleField() as HTMLInputElement).value).toBe('Festa');
  });

  it('keeps the focus on an event that moved to another day of the week', async () => {
    const { backend, eventId } = seedEvent();
    const tuesday = addDays(startOfWeek(today()), 2);
    const seeded = backend.schoolEvents.get(eventId)!;
    backend.schoolEvents.set(eventId, { ...seeded, day: tuesday });
    const view = renderApp(<AgendaScreen />, { backend });
    const edit = () => button(t('parents.agenda.editNamed', { name: 'Feira de livros' }));
    await screen.findByText('Feira de livros');
    await view.user.click(edit());
    await fillDate(view, addDays(tuesday, 2));
    await view.user.click(button(t('parents.agenda.save')));
    await screen.findByText(t('parents.agenda.saved', { name: 'Feira de livros' }));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(document.activeElement).toBe(edit());
  });
});

describe('AgendaScreen, field errors', () => {
  it('drops each message as its field is corrected', async () => {
    const view = renderAgenda();
    await view.user.click(await findButton(t('parents.agenda.new')));
    await view.user.click(button(t('parents.agenda.save')));
    expect(screen.getByText(t('parents.agenda.titleInvalid'))).toBeTruthy();
    expect(screen.getByText(t('parents.agenda.dateInvalid'))).toBeTruthy();
    await view.user.type(titleField(), 'F');
    expect(screen.queryByText(t('parents.agenda.titleInvalid'))).toBeNull();
    expect(screen.getByText(t('parents.agenda.dateInvalid'))).toBeTruthy();
    await fillDate(view, today());
    expect(screen.queryByText(t('parents.agenda.dateInvalid'))).toBeNull();
  });
});

describe('AgendaScreen, import pressed twice', () => {
  it('creates each event once when pressed again before the screen redraws', async () => {
    const view = renderAgenda();
    await chooseFile(view, calendarOf(dated('Feira'), dated('Passeio')));
    const pressed = await findButton(importCount(2));
    act(() => {
      pressed.click();
      pressed.click();
    });
    await waitFor(() => expect(screen.queryByRole('checkbox')).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(
      events(view)
        .map(({ title }) => title)
        .sort(),
    ).toEqual(['Feira', 'Passeio']);
  });
});

describe('AgendaScreen, preparation when the tasks do not load', () => {
  it('still offers to leave it for later', async () => {
    const { backend } = seedEvent('Prova de artes');
    const [event] = [...backend.schoolEvents.values()];
    backend.schoolEvents.set(event!.id, { ...event!, type: 'EXAM' });
    backend.taskRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<AgendaScreen />, { backend });
    await view.user.click(
      await findButton(t('parents.agenda.prepareNamed', { name: 'Prova de artes' })),
    );
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    await view.user.click(button(t('parents.agenda.notNow')));
    expect(await screen.findByText('Prova de artes')).toBeTruthy();
    expect(screen.queryByText(t('errors.NETWORK_ERROR'))).toBeNull();
  });
});
