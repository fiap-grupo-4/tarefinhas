import type { ReactNode } from 'react';

export default function GuardiansLayout({ children }: { children: ReactNode }) {
  return (
    <div data-area="guardian" style={{ display: 'contents' }}>
      {children}
    </div>
  );
}
