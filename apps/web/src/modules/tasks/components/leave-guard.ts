/**
 * The signal of one screen mount: aborted when the guardian leaves, so a command still waiting for
 * its read does not go on to write. Reopened on each mount, so a strict-mode remount is not left
 * with an aborted signal.
 */
export class LeaveGuard {
  private controller = new AbortController();

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  reopen(): void {
    this.controller = new AbortController();
  }

  leave(): void {
    this.controller.abort();
  }
}
