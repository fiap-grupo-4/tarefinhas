import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  auth,
  createTestContext,
  createTestServer,
  ids,
  seedOccurrence,
  type TestContext,
} from '../../testing/test-application';

let app: FastifyInstance;
let context: TestContext;

async function setup(evidencePath?: string) {
  context = createTestContext();
  seedOccurrence(context, { status: 'IN_PROGRESS', confirmationLevel: 'EVIDENCE', evidencePath });
  ({ app } = await createTestServer(context));
}

const submit = (payload: { evidencePath?: string }) =>
  app.inject({
    method: 'POST',
    url: `/occurrences/${ids.occurrence}/submit`,
    headers: auth.deviceA,
    payload,
  });

const folder = `${ids.familyA}/${ids.childA}/${ids.occurrence}`;

const refusedPaths = {
  'traversal to another service': `${folder}/${'../'.repeat(8)}auth/v1/logout`,
  'traversal ending in an image name': `${folder}/../../${ids.childB}/x/1766000000000.jpg`,
  'single dot segment': `${folder}/./1766000000000.jpg`,
  'encoded traversal': `${folder}/%2e%2e/1766000000000.jpg`,
  'backslash traversal': `${folder}/..\\..\\1766000000000.jpg`,
  'control character inside dots': `${folder}/.\t./1766000000000.jpg`,
  'query string': `${folder}/1766000000000.jpg?download=1.jpg`,
  fragment: `${folder}/1766000000000.jpg#1.jpg`,
  'nested folder': `${folder}/nested/1766000000000.jpg`,
  'empty segment': `${folder}//1766000000000.jpg`,
  'folder without a file': `${folder}/`,
  'missing extension': `${folder}/1766000000000`,
  'extension that is not an image': `${folder}/1766000000000.svg`,
  'file name the API never generates': `${folder}/photo.jpg`,
  'oversized file name': `${folder}/${'1'.repeat(5000)}.jpg`,
  'trailing line break': `${folder}/1766000000000.jpg\n`,
  'leading slash': `/${folder}/1766000000000.jpg`,
  'another occurrence': `${ids.familyA}/${ids.childA}/${ids.task}/1766000000000.jpg`,
  'another child': `${ids.familyA}/${ids.childB}/${ids.occurrence}/1766000000000.jpg`,
};

afterEach(async () => {
  await app.close();
});

describe('Evidence path accepted on submit (RN-25)', () => {
  it.each(Object.entries(refusedPaths))('refuses %s', async (_name, evidencePath) => {
    await setup();
    const response = await submit({ evidencePath });
    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('EVIDENCE_REQUIRED');
    expect(context.repositories.tasks.occurrences.get(ids.occurrence)).toMatchObject({
      status: 'IN_PROGRESS',
      evidencePath: undefined,
    });
  });

  it('refuses an unsafe path stored before the check existed', async () => {
    await setup(refusedPaths['traversal to another service']);
    const response = await submit({});
    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('EVIDENCE_REQUIRED');
  });

  it.each(['jpg', 'png', 'webp'])('accepts the generated path for %s', async (extension) => {
    await setup();
    const upload = await app.inject({
      method: 'POST',
      url: '/evidence/upload-url',
      headers: auth.deviceA,
      payload: { occurrenceId: ids.occurrence, extension },
    });
    expect(upload.statusCode).toBe(200);
    const response = await submit({ evidencePath: upload.json().path });
    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe('SUBMITTED');
  });
});
