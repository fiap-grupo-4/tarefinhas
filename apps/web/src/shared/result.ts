import type { AppError, AppResult } from '@app/application';

/** A use case failure, thrown so that TanStack Query treats it as one. */
export class AppFailure extends Error {
  readonly code: string;

  constructor(error: AppError) {
    super(error.message);
    this.name = 'AppFailure';
    this.code = error.code;
  }
}

export async function unwrap<T>(result: Promise<AppResult<T>>): Promise<T> {
  const settled = await result;
  if (!settled.success) throw new AppFailure(settled.error);
  return settled.data;
}

export const failureCode = (cause: unknown) =>
  cause instanceof AppFailure ? cause.code : undefined;
