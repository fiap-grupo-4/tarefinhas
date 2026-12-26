import type { ReactNode } from 'react';

export default function ChildLayout({ children }: { children: ReactNode }) {
  return (
    <div data-area="child" style={{ display: 'contents' }}>
      {children}
    </div>
  );
}
