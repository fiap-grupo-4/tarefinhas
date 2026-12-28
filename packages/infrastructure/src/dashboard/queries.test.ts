import { describe, expect, it } from 'vitest';
import type { DbClient } from '../supabase';
import { SupabaseWeeklyPanelQuery } from './queries';

/** A client that records what the panel asks for and answers with the given rows. */
function fakeClient(rows: unknown[]) {
  const tables: string[] = [];
  const filters: unknown[][] = [];
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => (filters.push(['eq', column, value]), query),
    gte: (column: string, value: unknown) => (filters.push(['gte', column, value]), query),
    lte: (column: string, value: unknown) => (filters.push(['lte', column, value]), query),
    then: (resolve: (result: unknown) => void) => resolve({ data: rows, error: null }),
  };
  const client = {
    from: (table: string) => (tables.push(table), query),
  } as unknown as DbClient;
  return { client, tables, filters };
}

describe('SupabaseWeeklyPanelQuery', () => {
  it('reads the occurrences of one child in the range from my_day', async () => {
    const { client, tables, filters } = fakeClient([]);
    await new SupabaseWeeklyPanelQuery(client).occurrences('child-1', '2041-05-12', '2041-05-18');
    expect(tables).toEqual(['my_day']);
    expect(filters).toEqual([
      ['eq', 'item_type', 'OCCURRENCE'],
      ['eq', 'child_id', 'child-1'],
      ['gte', 'day', '2041-05-12'],
      ['lte', 'day', '2041-05-18'],
    ]);
  });

  it('drops rows without a day and counts a row without a status as pending', async () => {
    const { client } = fakeClient([
      { day: '2041-05-12', status: 'APPROVED' },
      { day: null, status: 'PENDING' },
      { day: '2041-05-13', status: null },
    ]);
    const result = await new SupabaseWeeklyPanelQuery(client).occurrences(
      'child-1',
      '2041-05-12',
      '2041-05-18',
    );
    expect(result).toEqual({
      success: true,
      data: [
        { day: '2041-05-12', status: 'APPROVED' },
        { day: '2041-05-13', status: 'PENDING' },
      ],
    });
  });
});
