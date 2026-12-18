import { OnboardingSession } from '../../../domain/onboarding/entities/OnboardingSession';
import { IOnboardingStorageRepository } from '../../../domain/onboarding/ports/IOnboardingStorageRepository';

export class CompleteGeneralOnboardingUseCase {
  constructor(private readonly storageRepo: IOnboardingStorageRepository) {}

  public async execute(): Promise<OnboardingSession> {
    const session = await this.storageRepo.getSession();
    session.completeGeneralOnboarding();
    await this.storageRepo.saveSession(session);
    return session;
  }
}
