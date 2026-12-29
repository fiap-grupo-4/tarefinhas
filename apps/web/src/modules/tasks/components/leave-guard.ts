/**
 * One screen mount: whether the guardian has left it, and a signal that ends when they leave. The
 * signal stops what must not happen after leaving (opening a saved task to sync it); a save that was
 * pressed is still sent. Reopened on each mount, so a strict-mode remount does not keep a left state.
 */
export class LeaveGuard {
  private controller = new AbortController();
  private left = false;

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  hasLeft(): boolean {
    return this.left;
  }

  reopen(): void {
    this.controller = new AbortController();
    this.left = false;
  }

  leave(): void {
    this.left = true;
    this.controller.abort();
  }
}
