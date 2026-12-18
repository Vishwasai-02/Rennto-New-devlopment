import contentJson from './onboarding.content.json';
import { OnboardingStep } from '../../domain/onboarding/entities/OnboardingStep';
import { RoleOption } from '../../domain/onboarding/entities/RoleOption';
import { OnboardingFlowType } from '../../domain/onboarding/value-objects/OnboardingFlowType';
import {
  IOnboardingConfigRepository,
  NavigationLabels,
  RoleScreenHeroContent,
} from '../../domain/onboarding/ports/IOnboardingConfigRepository';

/**
 * Concrete implementation of IOnboardingConfigRepository.
 * Parses and validates the static JSON configuration into domain entities.
 */
export class OnboardingConfigLoader implements IOnboardingConfigRepository {
  private readonly _content = contentJson;

  public getStepsByFlow(flow: OnboardingFlowType): OnboardingStep[] {
    let rawSteps: any[] = [];

    switch (flow) {
      case 'general':
        rawSteps = this._content.generalOnboarding;
        break;
      case 'tenant':
        rawSteps = this._content.tenantOnboarding;
        break;
      case 'owner':
        rawSteps = this._content.ownerOnboarding;
        break;
      default:
        rawSteps = this._content.generalOnboarding;
    }

    return rawSteps.map(
      (step) =>
        new OnboardingStep({
          id: step.id,
          order: step.order,
          title: step.title,
          subtitle: step.subtitle,
          badge: step.badge,
          imageKey: step.imageKey,
          iconName: step.iconName,
          highlightPoints: step.highlightPoints ?? [],
          ctaLabel: step.ctaLabel,
        })
    );
  }

  public getRoleOptions(): RoleOption[] {
    return this._content.roleSelection.roles.map(
      (role) =>
        new RoleOption({
          id: role.id,
          role: role.role as 'tenant' | 'owner',
          title: role.title,
          description: role.description,
          icon: role.icon,
          gradientColors: role.gradientColors as [string, string, ...string[]],
          targetScreen: role.targetScreen,
          features: role.features ?? [],
        })
    );
  }

  public getRoleScreenHeroContent(): RoleScreenHeroContent {
    return this._content.roleSelection.hero;
  }

  public getNavigationLabels(): NavigationLabels {
    return this._content.navigationLabels;
  }
}

export const onboardingConfigLoader = new OnboardingConfigLoader();
