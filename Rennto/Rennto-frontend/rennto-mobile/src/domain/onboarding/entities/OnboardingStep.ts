/**
 * Domain entity representing an individual onboarding slide or guided tour step.
 */
export interface OnboardingStepProps {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  badge?: string;
  imageKey: string;
  iconName?: string;
  highlightPoints?: string[];
  ctaLabel?: string;
}

export class OnboardingStep {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly subtitle: string;
  readonly badge?: string;
  readonly imageKey: string;
  readonly iconName?: string;
  readonly highlightPoints: string[];
  readonly ctaLabel?: string;

  constructor(props: OnboardingStepProps) {
    this.id = props.id;
    this.order = props.order;
    this.title = props.title;
    this.subtitle = props.subtitle;
    this.badge = props.badge;
    this.imageKey = props.imageKey;
    this.iconName = props.iconName;
    this.highlightPoints = props.highlightPoints || [];
    this.ctaLabel = props.ctaLabel;
  }

  public isLastStep(totalSteps: number): boolean {
    return this.order >= totalSteps - 1;
  }
}
