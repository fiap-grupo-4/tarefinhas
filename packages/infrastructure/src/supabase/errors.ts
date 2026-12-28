import { appError, type AppError, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';

interface RemoteErrorLike {
  code?: string | number | undefined;
  message?: string | undefined;
  details?: unknown;
}

const authErrorCodes: Record<string, string> = {
  // Raised by save_task on a version mismatch.
  PT409: 'CONFLICT',
  invalid_credentials: 'INVALID_CREDENTIALS',
  invalid_login_credentials: 'INVALID_CREDENTIALS',
  email_not_confirmed: 'INVALID_CREDENTIALS',
  user_already_exists: 'EMAIL_ALREADY_REGISTERED',
  email_exists: 'EMAIL_ALREADY_REGISTERED',
  anonymous_provider_disabled: 'ANONYMOUS_SIGN_IN_DISABLED',
};

export function remoteError(error: RemoteErrorLike | null | undefined): AppError {
  if (!error) return appError('REMOTE_ERROR', 'Unexpected remote error');
  const raw = error.code === undefined || error.code === null ? '' : String(error.code);
  const code = authErrorCodes[raw] ?? (raw ? raw.toUpperCase() : 'REMOTE_ERROR');
  return appError(code, error.message ?? 'Unexpected remote error', error.details);
}

export const recordNotFound = () => fail(appError('NOT_FOUND', 'Record not found'));

/** Outcome of a write that selects the rows it touched: RLS hides rows instead of failing. */
export function writtenResult(response: {
  data: unknown[] | null;
  error: RemoteErrorLike | null;
}): AppResult<void> {
  if (response.error) return fail(remoteError(response.error));
  return response.data?.length ? ok(undefined) : recordNotFound();
}

export function supabaseResult<T>(
  response: { data: T | null; error: RemoteErrorLike | null },
  { allowEmpty = false }: { allowEmpty?: boolean } = {},
): AppResult<T> {
  if (response.error) return fail(remoteError(response.error));
  if (response.data === null && !allowEmpty) return fail(appError('NOT_FOUND', 'Record not found'));
  return ok(response.data as T);
}
