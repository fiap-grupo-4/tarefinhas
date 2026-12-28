import type { KeyValueStorage } from './device-stores';

const KEY = 'tarefinhas.recoveryRequests';
/** The default interval of the hosted server between two emails to the same account. */
const COOLDOWN_MS = 60_000;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * Remembers which addresses this device has just asked a recovery link for. Best effort: a storage
 * that fails never holds a request back.
 */
export class RecentRecoveryRequests {
  constructor(private readonly storage: KeyValueStorage) {}

  async includes(email: string): Promise<boolean> {
    return normalizeEmail(email) in (await this.recent());
  }

  async add(email: string): Promise<void> {
    const requests = { ...(await this.recent()), [normalizeEmail(email)]: Date.now() };
    await this.save(requests);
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
    const entries = Object.entries(stored);
    const held = entries.filter(([, at]) => {
      const age = Date.now() - Number(at);
      // A clock set back must not hold requests for longer than the interval.
      return age >= 0 && age < COOLDOWN_MS;
    });
    const requests = Object.fromEntries(held) as Record<string, number>;
    // An address is not kept on the device longer than it is needed.
    if (held.length < entries.length) await this.save(requests);
    return requests;
  }

  private async save(requests: Record<string, number>): Promise<void> {
    if (Object.keys(requests).length === 0) return this.clear();
    await this.attempt(() => this.storage.setItem(KEY, JSON.stringify(requests)));
  }

  private async attempt<T>(action: () => T | Promise<T>): Promise<T | undefined> {
    try {
      return await action();
    } catch {
      return undefined;
    }
  }
}
