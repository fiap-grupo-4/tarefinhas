import type { ReactNode } from 'react';
import { FamilyShell } from '@/composition/family-shell';
import { SessionGate } from '@/composition/session-gate';

export default function GuardiansLayout({ children }: { children: ReactNode }) {
  return (
    <div data-area="guardian" style={{ display: 'contents' }}>
      <SessionGate>
        <FamilyShell>{children}</FamilyShell>
      </SessionGate>
    </div>
  );
}
