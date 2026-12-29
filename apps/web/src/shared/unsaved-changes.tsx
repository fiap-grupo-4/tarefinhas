'use client';

import { t } from '@app/i18n';
import { Dialog } from '@app/ui-web';
import { sessionIdentity, useSession } from './session';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface LeaveGuard {
  /** Tracks whether one screen has changes nobody saved yet, under its own id. */
  track(id: string, dirty: boolean): () => void;
  /** Runs `leave` at once when nothing is unsaved, otherwise after the guardian agrees to discard. */
  request(leave: () => void): void;
}

const LeaveGuardContext = createContext<LeaveGuard | null>(null);

export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const dirtyIds = useRef(new Set<string>());
  // A discard waiting for one account must not sign another one out after an account change.
  const owner = sessionIdentity(useSession().data);
  const [pending, setPending] = useState<{ leave: () => void }>();
  const [pendingOwner, setPendingOwner] = useState(owner);
  if (owner !== pendingOwner) {
    // Cleared, not hidden: the same account signing in again must not bring it back.
    setPendingOwner(owner);
    setPending(undefined);
  }

  const guard = useMemo<LeaveGuard>(
    () => ({
      track(id, dirty) {
        if (dirty) dirtyIds.current.add(id);
        else dirtyIds.current.delete(id);
        return () => {
          dirtyIds.current.delete(id);
        };
      },
      request(leave) {
        if (dirtyIds.current.size === 0) leave();
        else setPending({ leave });
      },
    }),
    [],
  );

  return (
    <LeaveGuardContext.Provider value={guard}>
      {children}
      <Dialog
        open={pending !== undefined}
        title={t('parents.settings.leaveTitle')}
        description={t('parents.settings.leaveDescription')}
        onClose={() => setPending(undefined)}
        closeLabel={t('common.actions.close')}
        secondaryAction={{
          label: t('parents.settings.keepEditing'),
          variant: 'secondary',
          onPress: () => setPending(undefined),
        }}
        primaryAction={{
          label: t('parents.settings.discard'),
          onPress: () => {
            pending?.leave();
            setPending(undefined);
          },
        }}
      />
    </LeaveGuardContext.Provider>
  );
}

export function useLeaveGuard(): LeaveGuard {
  const guard = useContext(LeaveGuardContext);
  if (!guard) throw new Error('useLeaveGuard must be used inside LeaveGuardProvider');
  return guard;
}

/**
 * Warns before the tab closes while `dirty`, and makes in-app leaves go through `useLeaveGuard`.
 * Limit: the browser's Back and Forward buttons are not guarded. The App Router changes the
 * page without a hook that can cancel it, so a draft is lost on those two buttons.
 */
export function useUnsavedChanges(dirty: boolean) {
  const id = useId();
  const guard = useLeaveGuard();
  useEffect(() => guard.track(id, dirty), [guard, id, dirty]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
}
