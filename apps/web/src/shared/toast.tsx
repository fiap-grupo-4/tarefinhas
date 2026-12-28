'use client';

import { Toast, ToastViewport } from '@app/ui-web';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

type FeedbackTone = ComponentProps<typeof Toast>['tone'];

interface ToastMessage {
  id: number;
  message: string;
  tone: FeedbackTone;
}

const ToastContext = createContext<{
  show(message: string, tone?: FeedbackTone): void;
} | null>(null);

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
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const dismiss = useCallback(
    (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)),
    [],
  );
  const value = useMemo(
    () => ({
      show: (message: string, tone: FeedbackTone = 'success') =>
        setToasts((current) => [...current, { id: (current.at(-1)?.id ?? 0) + 1, message, tone }]),
    }),
    [],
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
