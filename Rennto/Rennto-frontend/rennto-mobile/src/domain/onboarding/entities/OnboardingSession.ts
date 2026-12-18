import { UserRole, UserRoleType } from '../value-objects/UserRole';

export interface OnboardingSessionState {
  hasCompletedGeneralOnboarding: boolean;
  selectedRole: UserRoleType;
  hasCompletedTenantTour: boolean;
  hasCompletedOwnerTour: boolean;
  lastVisitedTimestamp: number;
}

/**
 * Aggregate Root: OnboardingSession
 * Encapsulates onboarding domain rules, status transitions, and role assignments.
 */
export class OnboardingSession {
  private _hasCompletedGeneralOnboarding: boolean;
  private _selectedRole: UserRole;
  private _hasCompletedTenantTour: boolean;
  private _hasCompletedOwnerTour: boolean;
  private _lastVisitedTimestamp: number;

  constructor(state?: Partial<OnboardingSessionState>) {
    this._hasCompletedGeneralOnboarding = state?.hasCompletedGeneralOnboarding ?? false;
    this._selectedRole = new UserRole(state?.selectedRole ?? 'guest');
    this._hasCompletedTenantTour = state?.hasCompletedTenantTour ?? false;
    this._hasCompletedOwnerTour = state?.hasCompletedOwnerTour ?? false;
    this._lastVisitedTimestamp = state?.lastVisitedTimestamp ?? Date.now();
  }

  public get hasCompletedGeneralOnboarding(): boolean {
    return this._hasCompletedGeneralOnboarding;
  }

  public get selectedRole(): UserRole {
    return this._selectedRole;
  }

  public get hasCompletedTenantTour(): boolean {
    return this._hasCompletedTenantTour;
  }

  public get hasCompletedOwnerTour(): boolean {
    return this._hasCompletedOwnerTour;
  }

  public get lastVisitedTimestamp(): number {
    return this._lastVisitedTimestamp;
  }

  public completeGeneralOnboarding(): void {
    this._hasCompletedGeneralOnboarding = true;
    this._lastVisitedTimestamp = Date.now();
  }

  public chooseRole(role: UserRoleType): void {
    this._selectedRole = new UserRole(role);
    this._lastVisitedTimestamp = Date.now();
  }

  public completeRoleTour(role: UserRoleType): void {
    if (role === 'owner') {
      this._hasCompletedOwnerTour = true;
    } else if (role === 'tenant') {
      this._hasCompletedTenantTour = true;
    }
    this._lastVisitedTimestamp = Date.now();
  }

  public reset(): void {
    this._hasCompletedGeneralOnboarding = false;
    this._selectedRole = UserRole.guest();
    this._hasCompletedTenantTour = false;
    this._hasCompletedOwnerTour = false;
    this._lastVisitedTimestamp = Date.now();
  }

  public toJSON(): OnboardingSessionState {
    return {
      hasCompletedGeneralOnboarding: this._hasCompletedGeneralOnboarding,
      selectedRole: this._selectedRole.value,
      hasCompletedTenantTour: this._hasCompletedTenantTour,
      hasCompletedOwnerTour: this._hasCompletedOwnerTour,
      lastVisitedTimestamp: this._lastVisitedTimestamp,
    };
  }

  public static createDefault(): OnboardingSession {
    return new OnboardingSession();
  }
}
