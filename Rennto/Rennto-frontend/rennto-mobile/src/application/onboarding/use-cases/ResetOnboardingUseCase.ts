import { OnboardingSession } from '../../../domain/onboarding/entities/OnboardingSession';
import { IOnboardingStorageRepository } from '../../../domain/onboarding/ports/IOnboardingStorageRepository';

export class ResetOnboardingUseCase {
  constructor(private readonly storageRepo: IOnboardingStorageRepository) {}

  public async execute(): Promise<OnboardingSession> {
    await this.storageRepo.clearSession();
    return OnboardingSession.createDefault();
  }
}
