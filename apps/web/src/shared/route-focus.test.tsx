// @vitest-environment jsdom
import { act, screen, waitFor } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/testing/render';

let finishLoading = () => {};

function LateScreen() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    finishLoading = () => setReady(true);
  }, []);
  return ready ? <h1>Late</h1> : <p>loading</p>;
}

const pages: Record<string, ReactNode> = {
  '/list': <h1>List</h1>,
  '/new': (
    <>
      <h1>New</h1>
      <input aria-label="name" />
    </>
  ),
  '/autofocus': (
    <>
      <h1>Autofocus</h1>
      <input aria-label="code" autoFocus />
    </>
  ),
  '/invalid': (
    <>
      <h1>Invalid</h1>
      <div
        role="textbox"
        tabIndex={0}
        aria-label="wrong"
        aria-invalid="true"
        ref={(control) => control?.focus()}
      />
    </>
  ),
  '/dialog': (
    <>
      <h1>Behind</h1>
      <div role="dialog" aria-label="open">
        <button type="button">inside</button>
      </div>
    </>
  ),
  '/late': <LateScreen />,
};

function App() {
  const path = usePathname();
  return (
    <>
      <button type="button">menu</button>
      <div key={path}>{pages[path]}</div>
    </>
  );
}

const open = () => renderApp(<App />, { path: '/list' });
const go = (view: ReturnType<typeof open>, path: string) => act(async () => view.router.push(path));
const heading = (name: string) => screen.getByRole('heading', { name });

describe('focus after a route change', () => {
  it('stays put on the first load', () => {
    open();
    expect(document.activeElement).toBe(document.body);
  });

  it('goes to the heading of the new page, also from a control that stays', async () => {
    const view = open();
    await view.user.click(screen.getByRole('button', { name: 'menu' }));
    await go(view, '/new');
    expect(document.activeElement).toBe(heading('New'));
    expect(heading('New').getAttribute('tabindex')).toBe('-1');
    await go(view, '/list');
    expect(document.activeElement).toBe(heading('List'));
  });

  // Scrolling to the heading would undo the position the browser restores on Back.
  it('does not scroll the page to the heading', async () => {
    const focus = vi.spyOn(HTMLHeadingElement.prototype, 'focus');
    const view = open();
    await go(view, '/new');
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });

  it('waits for a heading that arrives after loading', async () => {
    const view = open();
    await go(view, '/late');
    act(() => finishLoading());
    await waitFor(() => expect(document.activeElement).toBe(heading('Late')));
  });

  it('leaves alone who moved the focus while the page loaded', async () => {
    const view = open();
    await go(view, '/late');
    const menu = screen.getByRole('button', { name: 'menu' });
    act(() => menu.focus());
    await act(async () => finishLoading());
    expect(document.activeElement).toBe(menu);
  });

  it.each(['/list?day=2', '/list#section', '/new#name'])('ignores %s', async (path) => {
    const view = open();
    const menu = screen.getByRole('button', { name: 'menu' });
    await view.user.click(menu);
    await go(view, path);
    expect(document.activeElement).toBe(menu);
  });

  it('does not take the focus from a field that asked for it', async () => {
    const view = open();
    await go(view, '/autofocus');
    expect(document.activeElement).toBe(screen.getByLabelText('code'));
  });

  it('does not take the focus from an invalid control', async () => {
    const view = open();
    await go(view, '/invalid');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'wrong' }));
  });

  it('does not reach behind an open dialog', async () => {
    const view = open();
    await go(view, '/dialog');
    expect(document.activeElement).toBe(document.body);
  });
});
