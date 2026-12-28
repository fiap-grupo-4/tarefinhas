type Listener = () => void;

/** Stands in for the Next.js router: tests read where the screen tried to go. */
export class FakeRouter {
  url = new URL('http://localhost:3000/');
  private readonly listeners = new Set<Listener>();

  reset(path: string) {
    this.url = new URL(path, 'http://localhost:3000');
    window.history.replaceState(null, '', this.url.pathname + this.url.search + this.url.hash);
  }

  readonly push = (path: string) => {
    this.reset(path);
    for (const listener of this.listeners) listener();
  };

  readonly replace = this.push;

  readonly subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  get path() {
    return this.url.pathname + this.url.search;
  }
}

export const router = new FakeRouter();
