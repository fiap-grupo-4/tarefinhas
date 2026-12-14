import { cleanup } from '@testing-library/react';
import type { AxeResults, Result } from 'axe-core';
import { afterEach, expect } from 'vitest';

function formatViolations(violations: Result[]): string {
  return violations
    .map(
      (violation) =>
        `${violation.id}: ${violation.help}\n${violation.nodes.map((node) => `  ${node.html}`).join('\n')}`,
    )
    .join('\n\n');
}

expect.extend({
  toHaveNoViolations(this: unknown, received: AxeResults) {
    const pass = received.violations.length === 0;
    const message = () =>
      pass
        ? 'expected accessibility violations but found none'
        : `accessibility violations found:\n\n${formatViolations(received.violations)}`;
    return { pass, message, actual: received, expected: received };
  },
});

afterEach(() => {
  cleanup();
});

interface CustomMatchers<R extends void | Promise<void> = void> {
  toHaveNoViolations(): R;
}

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Assertion<R extends void | Promise<void> = void> extends CustomMatchers<R> {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends CustomMatchers {}
}

export {};
