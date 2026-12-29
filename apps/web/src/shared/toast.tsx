'use client';

import type { CurrentSession } from '@app/application';
import { Toast, ToastViewport } from '@app/ui-web';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { queryKeys } from './query-keys';
import { ownerEnded, ownerOf } from './session-owner';

type FeedbackTone = ComponentProps<typeof Toast>['tone'];

interface ToastMessage {
  id: number;
  message: string;
  tone: FeedbackTone;
}

/**
 * What a screen gets from the provider: its toasts, and the signal of the session it belongs to. The
 * signal ends with the session, so a command not sent yet does not go out for a person who left.
 */
interface ToastScope {
  show(message: string, tone?: FeedbackTone): void;
  signal: AbortSignal;
}

const ToastContext = createContext<ToastScope | null>(null);

function TimedToast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: number) => void;
}) {
  const dismiss = useCallback(() => onDismiss(toast.id), [onDismiss, toast.id]);
  return <Toast message={toast.message} tone={toast.tone} durationMs={6000} onDismiss={dismiss} />;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [session, setSession] = useState(() => new AbortController());
  const current = useRef(session);
  const dismiss = useCallback(
    (id: number) => setToasts((list) => list.filter((toast) => toast.id !== id)),
    [],
  );

  useEffect(() => {
    // A session that ended: its toasts leave the screen and its commands stop.
    const endSession = () => {
      current.current.abort();
      current.current = new AbortController();
      setSession(current.current);
      setToasts([]);
    };
    let previous = ownerOf(queryClient.getQueryData<CurrentSession>(queryKeys.session));
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.query.queryKey[0] !== queryKeys.session[0]) return;
      const data = event.query.state.data as CurrentSession | undefined;
      // Only a sign-out empties the session. It ends here, not when the next check answers: that one
      // may be slow or fail. While a check runs or fails, the last answer stays, so nothing ends.
      const next = ownerOf(data);
      const ended = ownerEnded(previous, next);
      previous = next;
      if (ended) endSession();
    });
  }, [queryClient]);

  const value = useMemo<ToastScope>(
    () => ({
      signal: session.signal,
      show: (message: string, tone: FeedbackTone = 'success') => {
        // A screen of a session that ended still holds this function: its answer is not shown.
        if (session.signal.aborted) return;
        setToasts((list) => [...list, { id: (list.at(-1)?.id ?? 0) + 1, message, tone }]);
      },
    }),
    [session],
  );
  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport>
        {toasts.map((toast) => (
          <TimedToast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </ToastViewport>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

/** Ends with the session the screen belongs to: a command started under it is not sent after that. */
export function useSessionSignal(): AbortSignal {
  return useToast().signal;
}
