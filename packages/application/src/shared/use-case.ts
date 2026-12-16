import type { AppResult } from './app-error';

export interface UseCase<Input, Output> {
  execute(input: Input): Promise<AppResult<Output>>;
}
