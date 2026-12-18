import { OnboardingSession } from '../../../domain/onboarding/entities/OnboardingSession';
import { IOnboardingStorageRepository } from '../../../domain/onboarding/ports/IOnboardingStorageRepository';

export class GetOnboardingStateUseCase {
  constructor(private readonly storageRepo: IOnboardingStorageRepository) {}

  public async execute(): Promise<OnboardingSession> {
    return await this.storageRepo.getSession();
  }
}
