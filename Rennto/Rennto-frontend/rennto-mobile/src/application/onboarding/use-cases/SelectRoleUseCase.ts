import { OnboardingSession } from '../../../domain/onboarding/entities/OnboardingSession';
import { UserRoleType } from '../../../domain/onboarding/value-objects/UserRole';
import { IOnboardingStorageRepository } from '../../../domain/onboarding/ports/IOnboardingStorageRepository';

export class SelectRoleUseCase {
  constructor(private readonly storageRepo: IOnboardingStorageRepository) {}

  public async execute(role: UserRoleType): Promise<OnboardingSession> {
    const session = await this.storageRepo.getSession();
    session.chooseRole(role);
    await this.storageRepo.saveSession(session);
    return session;
  }
}
