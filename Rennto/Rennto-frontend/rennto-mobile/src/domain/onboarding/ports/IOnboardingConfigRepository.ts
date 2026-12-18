import { OnboardingStep } from '../entities/OnboardingStep';
import { RoleOption } from '../entities/RoleOption';
import { OnboardingFlowType } from '../value-objects/OnboardingFlowType';

export interface RoleScreenHeroContent {
  eyebrow: string;
  headlineLine1: string;
  headlineLine2: string;
  description: string;
  bottomCardBadge: string;
  bottomCardSubtitle: string;
  trustFooter: string;
}

export interface NavigationLabels {
  skip: string;
  next: string;
  getStarted: string;
  continue: string;
  back: string;
}

/**
 * Configuration Port for reading onboarding content, steps, and copy.
 */
export interface IOnboardingConfigRepository {
  getStepsByFlow(flow: OnboardingFlowType): OnboardingStep[];
  getRoleOptions(): RoleOption[];
  getRoleScreenHeroContent(): RoleScreenHeroContent;
  getNavigationLabels(): NavigationLabels;
}
