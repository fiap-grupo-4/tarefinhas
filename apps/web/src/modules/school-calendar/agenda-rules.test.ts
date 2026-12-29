import { describe, expect, it } from 'vitest';
import { eventTypeOf, preparationSteps } from './agenda-rules';

describe('eventTypeOf', () => {
  it.each([
    ['Prova de Inglês', 'EXAM'],
    ['AVALIAÇÃO de Ciências', 'EXAM'],
    ['Entrega do projeto', 'ASSIGNMENT'],
    ['Trabalho de Artes', 'ASSIGNMENT'],
    ['Reunião de pais', 'EVENT'],
    ['Aprovados da feira', 'EVENT'],
  ])('reads %s as %s', (title, type) => {
    expect(eventTypeOf(title)).toBe(type);
  });
});

describe('preparationSteps', () => {
  const days = (type: 'EXAM' | 'EVENT', day: string) =>
    preparationSteps({ type, day }, '2026-12-10').map((step) => step.day);

  it('spreads the steps over the three days before', () => {
    expect(days('EXAM', '2026-12-20')).toEqual(['2026-12-17', '2026-12-18', '2026-12-19']);
  });

  it('never plans for a day that already passed', () => {
    expect(days('EXAM', '2026-12-11')).toEqual(['2026-12-10', '2026-12-10', '2026-12-10']);
    expect(days('EXAM', '2026-12-09')).toEqual([]);
  });

  it('offers nothing for an ordinary event', () => {
    expect(days('EVENT', '2026-12-20')).toEqual([]);
  });
});
