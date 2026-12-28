import { describe, expect, it } from 'vitest';
import { ICS_LIMITS, parseIcs } from './ics';

const calendar = (...lines: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...lines, 'END:VCALENDAR', ''].join('\r\n');
const event = (...lines: string[]) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'];
const zone = 'America/Sao_Paulo';

function parsed(text: string) {
  const result = parseIcs(text, zone);
  if (!result.ok) throw new Error(result.reason);
  return result;
}

describe('parseIcs', () => {
  it.each([
    'DTSTART:00010101T100000Z',
    'DTSTART;VALUE=DATE:00010101',
    'DTSTART:18991231',
    'DTSTART:21010101T100000',
  ])('leaves out only the event with a year out of range: %s', (start) => {
    const { events, skipped } = parsed(
      calendar(
        ...event(start, 'SUMMARY:Ano estranho'),
        ...event('DTSTART:20261223', 'SUMMARY:Boa'),
      ),
    );
    expect(events.map(({ title }) => title)).toEqual(['Boa']);
    expect(skipped).toEqual([{ title: 'Ano estranho', reason: 'DATE' }]);
  });

  it('reads an all-day event as the same calendar day', () => {
    const { events } = parsed(
      calendar(...event('UID:1', 'DTSTART;VALUE=DATE:20261223', 'SUMMARY:Prova de Inglês')),
    );
    expect(events).toEqual([{ title: 'Prova de Inglês', day: '2026-12-23', multiDay: false }]);
  });

  it('unfolds lines and unescapes text, with LF line ends and no UID', () => {
    const text = calendar(
      ...event(
        'DTSTART:20261223',
        'SUMMARY:Feira de ciências\\, artes\\; e ma',
        ' temática\\nsala',
      ),
    ).replaceAll('\r\n', '\n');
    expect(parsed(text).events[0]?.title).toBe('Feira de ciências, artes; e matemática sala');
  });

  it('turns UTC and TZID times into the day and time of the family', () => {
    const { events } = parsed(
      calendar(
        ...event('DTSTART:20261223T013000Z', 'SUMMARY:UTC'),
        ...event('DTSTART;TZID=Europe/Lisbon:20261223T120000', 'SUMMARY:Lisbon'),
        ...event('DTSTART;TZID="America/Sao_Paulo":20261223T080000', 'SUMMARY:Quoted'),
        ...event('DTSTART:20261223T090000', 'SUMMARY:Floating'),
      ),
    );
    expect(events.map(({ title, day, startTime }) => [title, day, startTime])).toEqual([
      ['UTC', '2026-12-22', '22:30'],
      ['Lisbon', '2026-12-23', '09:00'],
      ['Quoted', '2026-12-23', '08:00'],
      ['Floating', '2026-12-23', '09:00'],
    ]);
  });

  it('leaves out what it cannot read faithfully, saying why', () => {
    const { events, skipped } = parsed(
      calendar(
        ...event('DTSTART:20261201', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Toda semana'),
        ...event('DTSTART;TZID=Customized Time Zone:20261201T080000', 'SUMMARY:Fuso'),
        ...event('DTSTART:20260230', 'SUMMARY:Data impossível'),
        ...event('DTSTART:20261201', 'STATUS:CANCELLED', 'SUMMARY:Cancelado'),
        ...event('DTSTART:20261201'),
      ),
    );
    expect(events).toEqual([]);
    expect(skipped).toEqual([
      { title: 'Toda semana', reason: 'RECURRENCE' },
      { title: 'Fuso', reason: 'TIMEZONE' },
      { title: 'Data impossível', reason: 'DATE' },
      { title: 'Cancelado', reason: 'CANCELLED' },
      { title: '', reason: 'TITLE' },
    ]);
  });

  it('keeps one of two identical entries and ignores alarms inside an event', () => {
    const lesson = event(
      'DTSTART;VALUE=DATE:20261223',
      'DTEND;VALUE=DATE:20261224',
      'SUMMARY:Passeio',
      'BEGIN:VALARM',
      'SUMMARY:Lembrete',
      'END:VALARM',
    );
    expect(parsed(calendar(...lesson, ...lesson)).events).toEqual([
      { title: 'Passeio', day: '2026-12-23', multiDay: false },
    ]);
  });

  it('marks an event that spans several days and cuts a long title', () => {
    const [first] = parsed(
      calendar(
        ...event(
          'DTSTART;VALUE=DATE:20261221',
          'DTEND;VALUE=DATE:20261224',
          `SUMMARY:${'a'.repeat(120)}`,
        ),
      ),
    ).events;
    expect(first).toMatchObject({ day: '2026-12-21', multiDay: true });
    expect(first?.title).toHaveLength(80);
  });

  it('keeps markup and links as plain text', () => {
    const title = '<img src=x onerror=alert(1)> javascript:alert(1)';
    expect(
      parsed(calendar(...event('DTSTART:20261223', `SUMMARY:${title}`))).events[0]?.title,
    ).toBe(title);
  });

  it.each([
    ['', 'NOT_CALENDAR'],
    ['<!doctype html><p>BEGIN:VCALENDAR</p>', 'NOT_CALENDAR'],
    [calendar(), 'NO_EVENTS'],
    [`BEGIN:VCALENDAR\n${'X'.repeat(ICS_LIMITS.bytes)}`, 'TOO_LARGE'],
    [
      calendar(
        ...Array.from({ length: ICS_LIMITS.events + 1 }, () =>
          event('DTSTART:20261223', 'SUMMARY:x'),
        ).flat(),
      ),
      'TOO_LARGE',
    ],
  ])('refuses a file that is not a usable calendar (%#)', (text, reason) => {
    expect(parseIcs(text, zone)).toEqual({ ok: false, reason });
  });

  it('stays fast on hostile input', () => {
    const hostile = calendar(
      ...event(`SUMMARY:${'\\'.repeat(200_000)}`, `DTSTART;X="${';'.repeat(200_000)}`),
    );
    const started = performance.now();
    parseIcs(hostile, zone);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('never splits an emoji when cutting a title, nor breaks a joined one', () => {
    const title = (summary: string) =>
      parsed(calendar(...event('DTSTART:20261223', `SUMMARY:${summary}`))).events[0]?.title;
    expect(title(`${'a'.repeat(79)}😀 fim`)).toBe('a'.repeat(79));
    const family = '👨\u200D👩\u200D👧';
    expect(title(`Festa ${family}`)).toBe(`Festa ${family}`);
  });

  it('drops control and direction characters from a title', () => {
    const summary = 'Pro\u0007va\u009F \u200Ede\u200F \u202Eartes\u202C \u2066final\u2069';
    expect(
      parsed(calendar(...event('DTSTART:20261223', `SUMMARY:${summary}`))).events[0]?.title,
    ).toBe('Prova de artes final');
  });

  it('reports an event left open and goes on with the next ones', () => {
    const { events, skipped } = parsed(
      calendar(
        'BEGIN:VEVENT',
        'DTSTART:20261201',
        'SUMMARY:Aberto',
        'BEGIN:VALARM',
        ...event('DTSTART:20261202', 'SUMMARY:Seguinte'),
        'BEGIN:VEVENT',
        'DTSTART:20261203',
        'SUMMARY:Sem fim',
      ),
    );
    expect(events.map(({ title }) => title)).toEqual(['Seguinte']);
    expect(skipped).toEqual([
      { title: 'Aberto', reason: 'INCOMPLETE' },
      { title: 'Sem fim', reason: 'INCOMPLETE' },
    ]);
  });

  it.each([
    ['E. South America Standard Time', '12:00'],
    ['Bahia Standard Time', '12:00'],
    ['Tocantins Standard Time', '12:00'],
    ['SA Eastern Standard Time', '12:00'],
    ['Central Brazilian Standard Time', '13:00'],
    ['SA Western Standard Time', '13:00'],
    ['SA Pacific Standard Time', '14:00'],
    ['UTC-02', '11:00'],
  ])('reads the Windows zone %s', (windowsZone, familyTime) => {
    const { events } = parsed(
      calendar(...event(`DTSTART;TZID="${windowsZone}":20261223T120000`, 'SUMMARY:x')),
    );
    expect(events[0]).toMatchObject({ day: '2026-12-23', startTime: familyTime });
  });
});
