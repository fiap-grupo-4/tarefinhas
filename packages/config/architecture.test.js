import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { base } from './eslint/base.js';
import { moduleBoundaries } from './eslint/modules.js';
import { createPackageConfig } from './eslint/package.js';

async function lint(config, filePath, code) {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: config });
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages;
}

describe('package boundaries', () => {
  it('rejects dependencies from domain to another package', async () => {
    const messages = await lint(
      createPackageConfig({ name: 'domain' }),
      'src/index.ts',
      "import { value } from '@app/application'; export { value };",
    );
    expect(messages.some((message) => message.ruleId === 'no-restricted-imports')).toBe(true);
  });

  it('allows application to depend on domain', async () => {
    const messages = await lint(
      createPackageConfig({ name: 'application', allow: ['domain'] }),
      'src/index.ts',
      "import { value } from '@app/domain'; export { value };",
    );
    expect(messages).toEqual([]);
  });

  it('rejects UI packages depending on domain', async () => {
    const messages = await lint(
      createPackageConfig({ name: 'ui-web', allow: ['icons', 'tokens', 'ui-contracts'] }),
      'src/index.ts',
      "import { value } from '@app/domain'; export { value };",
    );
    expect(messages.some((message) => message.ruleId === 'no-restricted-imports')).toBe(true);
  });

  it('rejects packages depending on applications', async () => {
    const messages = await lint(
      createPackageConfig({ name: 'icons' }),
      'src/index.ts',
      "import { value } from '@app/web'; export { value };",
    );
    expect(messages.some((message) => message.ruleId === 'no-restricted-imports')).toBe(true);
  });
});

describe('application module boundaries', () => {
  const config = [...base, ...moduleBoundaries];

  it('rejects routes importing the internals of a module', async () => {
    const messages = await lint(
      config,
      'src/app/page.tsx',
      "import { value } from '@/modules/home/screens/home-screen'; export { value };",
    );
    expect(messages.some((message) => message.ruleId === 'no-restricted-imports')).toBe(true);
  });

  it('rejects Supabase and fetch in presentation modules', async () => {
    const messages = await lint(
      config,
      'src/modules/home/screens/home-screen.tsx',
      "import { createClient } from '@supabase/supabase-js'; export async function load() { return fetch(createClient); }",
    );
    expect(messages.some((message) => message.ruleId === 'no-restricted-imports')).toBe(true);
    expect(messages.some((message) => message.ruleId === 'no-restricted-globals')).toBe(true);
  });

  it('rejects deep imports between modules', async () => {
    const messages = await lint(
      config,
      'src/modules/home/screens/home-screen.tsx',
      "import { value } from '@/modules/tasks/screens/task-screen'; export { value };",
    );
    expect(messages.some((message) => message.ruleId === 'no-restricted-imports')).toBe(true);
  });
});
