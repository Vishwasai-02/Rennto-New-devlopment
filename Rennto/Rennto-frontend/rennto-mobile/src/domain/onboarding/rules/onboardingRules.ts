import { OnboardingSession } from '../entities/OnboardingSession';
import { UserRoleType } from '../value-objects/UserRole';

export type TargetInitialScreen = 'Splash' | 'Onboarding' | 'RoleSelection';

/**
 * Domain business rules determining the appropriate initial screen and flow transitions.
 */
export class OnboardingRules {
  /**
   * Evaluates where a user should land upon app launch given their session state.
   */
  public static resolveLaunchDestination(session: OnboardingSession): TargetInitialScreen {
    if (!session.hasCompletedGeneralOnboarding) {
      return 'Onboarding';
    }

    return 'RoleSelection';
  }

  /**
   * Resolves the next screen after selecting a role.
   */
  public static resolveScreenAfterRoleSelect(_role: UserRoleType): 'RoleSelection' {
    return 'RoleSelection';
  }
}
