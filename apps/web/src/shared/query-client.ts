import { QueryCache, QueryClient } from '@tanstack/react-query';
import { queryKeys } from './query-keys';
import { failureCode } from './result';

const TRANSIENT = ['NETWORK_ERROR', 'REMOTE_ERROR'];

export function createQueryClient(options: { retry?: false } = {}): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      // A session that ended elsewhere: ask again, and the guard sends the visitor to sign in.
      onError: (error, query) => {
        if (failureCode(error) !== 'UNAUTHORIZED') return;
        if (query.queryKey[0] === queryKeys.session[0]) return;
        void client.invalidateQueries({ queryKey: queryKeys.session });
      },
    }),
    defaultOptions: {
      queries: {
        retry:
          options.retry ??
          ((attempt, error) => attempt < 1 && TRANSIENT.includes(failureCode(error) ?? '')),
        staleTime: 30_000,
      },
      // A command is never repeated on its own, nor held back while offline: see `sendNow`.
      mutations: { retry: false, networkMode: 'always' },
    },
  });
  return client;
}
