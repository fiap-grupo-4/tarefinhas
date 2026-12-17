export {
  createApprovalsRepository,
  InMemoryApprovalsRepository,
  type ApprovalsRepository,
} from './repositories/approvals-repository';
export { confirmationRoutes } from './routes';
export {
  createConfirmationUseCases,
  type ConfirmationRepositories,
  type ConfirmationUseCases,
} from './use-cases/confirmation-use-cases';
