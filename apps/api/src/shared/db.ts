import { CamelCasePlugin, Kysely, PostgresDialect, type Transaction } from 'kysely';
import pg from 'pg';
import type { DB } from './db-schema';

const DATE_OID = 1082;
pg.types.setTypeParser(DATE_OID, (value) => value);

export type Database = Kysely<DB>;
export type DbExecutor = Kysely<DB> | Transaction<DB>;

export function createDatabase(connectionString: string): Database {
  return new Kysely<DB>({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString, max: 10 }) }),
    plugins: [new CamelCasePlugin()],
  });
}

export interface UnitOfWork<R> {
  readonly read: R;
  transaction<T>(work: (repositories: R) => Promise<T>): Promise<T>;
}

export function kyselyUnitOfWork<R>(
  db: Database,
  factory: (executor: DbExecutor) => R,
): UnitOfWork<R> {
  return {
    read: factory(db),
    transaction: (work) => db.transaction().execute((trx) => work(factory(trx))),
  };
}

export function inMemoryUnitOfWork<R>(repositories: R): UnitOfWork<R> {
  return { read: repositories, transaction: (work) => work(repositories) };
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'
  );
}
