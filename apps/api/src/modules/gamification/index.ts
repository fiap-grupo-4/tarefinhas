export {
  createGamificationRepository,
  type GamificationRepository,
} from './repositories/gamification-repository';
export { InMemoryGamificationRepository } from './repositories/in-memory-gamification-repository';
export { gamificationRoutes } from './routes';
export { creditApproval, type CreditApprovalResult } from './use-cases/credit-approval';
export {
  createGamificationUseCases,
  type GamificationUseCases,
} from './use-cases/gamification-use-cases';
