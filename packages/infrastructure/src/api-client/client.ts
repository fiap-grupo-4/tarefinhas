import { appError, type AppError, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';
import createClient from 'openapi-fetch';
import type { paths } from './schema';

/** Thrown by `getActiveChildId` to hold a request back; `apiCall` returns its error. */
export class ActiveChildUnresolved extends Error {
  constructor(readonly reason: AppError) {
    super(reason.message);
  }
}

// The API refuses any request naming a child that is archived or gone, and the PIN check is how
// child mode ends. The header changes nothing else on this route.
const WITHOUT_ACTIVE_CHILD = '/guardian-pin/verify';

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken: () => string | undefined | Promise<string | undefined>;
  getActiveChildId?: () => string | undefined | Promise<string | undefined>;
  fetch?: ((input: Request) => Promise<Response>) | undefined;
}

export type ApiClient = ReturnType<typeof createApiClient>;

export function createApiClient(options: ApiClientOptions) {
  const client = createClient<paths>({
    baseUrl: options.baseUrl,
    ...(options.fetch ? { fetch: options.fetch } : {}),
  });
  client.use({
    async onRequest({ request }) {
      const token = await options.getAccessToken();
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
      const childId = request.url.endsWith(WITHOUT_ACTIVE_CHILD)
        ? undefined
        : await options.getActiveChildId?.();
      if (childId) request.headers.set('X-Active-Child-Id', childId);
      return request;
    },
  });
  return client;
}

interface ApiErrorBody {
  code?: string | undefined;
  message?: string | undefined;
  details?: unknown;
}

export function apiError(error: unknown, status?: number): AppError {
  const body = error as ApiErrorBody | undefined;
  if (body && typeof body.code === 'string' && body.code) {
    return appError(body.code, body.message ?? 'Request failed', body.details);
  }
  if (status === 401) return appError('UNAUTHORIZED', 'Authentication is required');
  if (status === 403) return appError('FORBIDDEN', 'This action is not allowed');
  if (status === 404) return appError('NOT_FOUND', 'Record not found');
  return appError('REMOTE_ERROR', 'Request failed');
}

type ApiCall<T> = Promise<{ data?: T; error?: unknown; response: Response }>;

async function settle<T>(
  call: ApiCall<T>,
  { allowNoBody }: { allowNoBody: boolean },
): Promise<AppResult<T>> {
  try {
    const { data, error, response } = await call;
    if (!response.ok || error !== undefined || (data === undefined && !allowNoBody)) {
      return fail(apiError(error, response.status));
    }
    return ok(data as T);
  } catch (cause) {
    if (cause instanceof ActiveChildUnresolved) return fail(cause.reason);
    return fail(appError('NETWORK_ERROR', 'Could not reach the server', { cause: String(cause) }));
  }
}

export function apiCall<T>(call: ApiCall<T>): Promise<AppResult<T>> {
  return settle(call, { allowNoBody: false });
}

/** For endpoints that answer without a body (204). */
export async function apiCallVoid(call: ApiCall<unknown>): Promise<AppResult<void>> {
  const result = await settle(call, { allowNoBody: true });
  return result.success ? ok(undefined) : result;
}
