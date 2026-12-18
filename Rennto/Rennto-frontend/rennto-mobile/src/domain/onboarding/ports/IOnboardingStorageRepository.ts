import { OnboardingSession } from '../entities/OnboardingSession';

/**
 * Storage Port for persisting and retrieving OnboardingSession state.
 */
export interface IOnboardingStorageRepository {
  getSession(): Promise<OnboardingSession>;
  saveSession(session: OnboardingSession): Promise<void>;
  clearSession(): Promise<void>;
}
