import type { KeyValueStorage } from './device-stores';

const KEY = 'tarefinhas.recoveryRequests';
/** The default interval of the hosted server between two emails to the same account. */
const COOLDOWN_MS = 60_000;

const normalize = (email: string) => email.trim().toLowerCase();

/**
 * Remembers which addresses this device has just asked a recovery link for. Best effort: a storage
 * that fails never holds a request back.
 */
export class RecentRecoveryRequests {
  constructor(private readonly storage: KeyValueStorage) {}

  async includes(email: string): Promise<boolean> {
    return normalize(email) in (await this.recent());
  }

  async add(email: string): Promise<void> {
    const requests = { ...(await this.recent()), [normalize(email)]: Date.now() };
    await this.attempt(() => this.storage.setItem(KEY, JSON.stringify(requests)));
  }

  async clear(): Promise<void> {
    await this.attempt(() => this.storage.removeItem(KEY));
  }

  private async recent(): Promise<Record<string, number>> {
    const stored = await this.attempt(async () => {
      const value: unknown = JSON.parse((await this.storage.getItem(KEY)) ?? '{}');
      return value;
    });
    if (typeof stored !== 'object' || stored === null) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(([, at]) => {
        const age = Date.now() - Number(at);
        // A clock set back must not hold requests for longer than the interval.
        return age >= 0 && age < COOLDOWN_MS;
      }),
    ) as Record<string, number>;
  }

  private async attempt<T>(action: () => T | Promise<T>): Promise<T | undefined> {
    try {
      return await action();
    } catch {
      return undefined;
    }
  }
}
