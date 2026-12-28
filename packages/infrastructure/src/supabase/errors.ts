import { appError, type AppError, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';

interface RemoteErrorLike {
  code?: string | number | undefined;
  message?: string | undefined;
  details?: unknown;
}

// Database SQLSTATEs and auth server codes the UI has a text for. Anything else is REMOTE_ERROR.
const errorCodes: Record<string, string> = {
  '42501': 'FORBIDDEN',
  '23503': 'VALIDATION_ERROR',
  '23514': 'VALIDATION_ERROR',
  '22023': 'VALIDATION_ERROR',
  // Raised by save_task on a version mismatch.
  PT409: 'CONFLICT',
  invalid_credentials: 'INVALID_CREDENTIALS',
  invalid_login_credentials: 'INVALID_CREDENTIALS',
  email_not_confirmed: 'INVALID_CREDENTIALS',
  email_address_invalid: 'INVALID_EMAIL',
  user_already_exists: 'EMAIL_ALREADY_REGISTERED',
  email_exists: 'EMAIL_ALREADY_REGISTERED',
  weak_password: 'WEAK_PASSWORD',
  same_password: 'SAME_PASSWORD',
  anonymous_provider_disabled: 'ANONYMOUS_SIGN_IN_DISABLED',
  over_email_send_rate_limit: 'RATE_LIMITED',
  over_request_rate_limit: 'RATE_LIMITED',
  session_expired: 'UNAUTHORIZED',
  session_not_found: 'UNAUTHORIZED',
  bad_jwt: 'UNAUTHORIZED',
  // PostgREST: the JWT could not be verified, or its claims (expiry included) were refused.
  PGRST301: 'UNAUTHORIZED',
  PGRST303: 'UNAUTHORIZED',
};

export function remoteError(error: RemoteErrorLike | null | undefined): AppError {
  if (!error) return appError('REMOTE_ERROR', 'Unexpected remote error');
  const raw = error.code === undefined || error.code === null ? '' : String(error.code);
  const message = error.message ?? 'Unexpected remote error';
  const code = errorCodes[raw];
  if (code) return appError(code, message, error.details);
  return appError(
    'REMOTE_ERROR',
    message,
    raw ? { remoteCode: raw, remoteDetails: error.details } : error.details,
  );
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
