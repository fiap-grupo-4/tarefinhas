export interface DomainEvents {
  OccurrenceApproved: {
    familyId: string;
    childId: string;
    occurrenceId: string;
    approvedBy?: string | undefined;
  };
  OccurrenceReturned: {
    familyId: string;
    childId: string;
    occurrenceId: string;
    returnedBy: string;
  };
  HelpRequested: {
    familyId: string;
    childId: string;
    occurrenceId: string;
    helpRequestId: string;
  };
  HelpAnswered: {
    familyId: string;
    childId: string;
    helpRequestId: string;
    answer: 'ON_THE_WAY' | 'RESOLVED';
    guardianId: string;
  };
  RedemptionRequested: { familyId: string; childId: string; redemptionId: string };
  RedemptionCancelled: { familyId: string; childId: string; redemptionId: string };
}

export type DomainEventName = keyof DomainEvents;
export type DomainEventListener<T> = (event: T) => void | Promise<void>;

export interface EventPublisher {
  publish<K extends DomainEventName>(name: K, event: DomainEvents[K]): Promise<void>;
}

export class InMemoryEventBus implements EventPublisher {
  private readonly listeners = new Map<DomainEventName, DomainEventListener<never>[]>();

  constructor(
    private readonly onError: (error: unknown, name: DomainEventName) => void = () => {},
  ) {}

  subscribe<K extends DomainEventName>(
    name: K,
    listener: DomainEventListener<DomainEvents[K]>,
  ): void {
    const current = this.listeners.get(name) ?? [];
    this.listeners.set(name, [...current, listener as DomainEventListener<never>]);
  }

  async publish<K extends DomainEventName>(name: K, event: DomainEvents[K]): Promise<void> {
    for (const listener of this.listeners.get(name) ?? []) {
      try {
        await (listener as DomainEventListener<DomainEvents[K]>)(event);
      } catch (error) {
        this.onError(error, name);
      }
    }
  }
}

export class RecordingEventPublisher implements EventPublisher {
  readonly events: { name: DomainEventName; event: unknown }[] = [];

  async publish<K extends DomainEventName>(name: K, event: DomainEvents[K]): Promise<void> {
    this.events.push({ name, event });
  }
}
