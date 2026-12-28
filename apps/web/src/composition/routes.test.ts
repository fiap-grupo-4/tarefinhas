import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { navigationGroups, otherDestinations, tabDestinations } from './navigation';

const guardianRoutes = [
  '/painel',
  '/painel/[date]',
  '/confirmacoes',
  '/confirmacoes/historico',
  '/tarefas',
  '/tarefas/nova',
  '/tarefas/[id]',
  '/recompensas',
  '/agenda',
  '/avisos',
  '/configuracoes',
  '/criancas',
  '/criancas/parear',
  '/familia',
];
const publicRoutes = [
  '/entrar',
  '/cadastro',
  '/cadastro/pin',
  '/cadastro/crianca',
  '/cadastro/parear',
  '/recuperar-senha',
  '/nova-senha',
  '/convite/[token]',
];

const page = (group: string, route: string) =>
  fileURLToPath(new URL(`../app/(${group})${route}/page.tsx`, import.meta.url));

describe('routes', () => {
  it.each(guardianRoutes)('%s is a guardian page', (route) => {
    expect(existsSync(page('family', route))).toBe(true);
  });

  it.each(publicRoutes)('%s is a public page', (route) => {
    expect(existsSync(page('public', route))).toBe(true);
  });

  it('reaches every destination of the menus, on wide and on narrow screens', () => {
    const wide = navigationGroups.flatMap((group) => group.items);
    expect(wide.every((item) => guardianRoutes.includes(item.key))).toBe(true);
    expect([...tabDestinations, ...otherDestinations].map((item) => item.key).sort()).toEqual(
      wide.map((item) => item.key).sort(),
    );
  });
});

describe('pages whose address may carry a secret', () => {
  it.each([
    [
      'sign-in, which keeps the invite to come back to',
      () => import('../app/(public)/entrar/page'),
    ],
    ['the invite', () => import('../app/(public)/convite/[token]/page')],
  ])('send no referrer from %s', async (_, page) => {
    expect((await page()).metadata.referrer).toBe('no-referrer');
  });
});

describe('the icon of the site', () => {
  it('exists, so the browser asks for no missing favicon', () => {
    expect(existsSync(fileURLToPath(new URL('../app/icon.svg', import.meta.url)))).toBe(true);
  });
});
