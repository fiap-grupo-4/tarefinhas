export { createAccountRepository, type AccountRepository } from './repositories/account-repository';
export { InMemoryAccountRepository } from './repositories/in-memory-account-repository';
export { accountRoutes } from './routes';
export {
  createAccountUseCases,
  type AccountRepositories,
  type AccountUseCases,
} from './use-cases/account-use-cases';
