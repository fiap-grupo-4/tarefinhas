import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildServer } from '../server';
import { createTestContext, testEnv } from '../testing/test-application';

const output = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../packages/infrastructure/src/api-client/openapi.json',
);

const context = createTestContext();
const app = await buildServer({
  env: testEnv({ ENABLE_API_DOCS: 'false' }),
  application: context.application,
});
await app.ready();
await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(app.swagger(), null, 2)}\n`);
await app.close();
console.log(`OpenAPI written to ${output}`);
