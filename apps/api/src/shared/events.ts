export type DomainEventListener<T> = (event: T) => void | Promise<void>;
