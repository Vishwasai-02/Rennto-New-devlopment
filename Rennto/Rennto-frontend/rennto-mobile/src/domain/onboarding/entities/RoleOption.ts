import { UserRole, UserRoleType } from '../value-objects/UserRole';

/**
 * Domain entity representing a selectable role option on the role selection screen.
 */
export interface RoleOptionProps {
  id: string;
  role: UserRoleType;
  title: string;
  description: string;
  icon: string;
  gradientColors: [string, string, ...string[]];
  targetScreen: string;
  features: string[];
}

export class RoleOption {
  readonly id: string;
  readonly role: UserRole;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
  readonly gradientColors: [string, string, ...string[]];
  readonly targetScreen: string;
  readonly features: string[];

  constructor(props: RoleOptionProps) {
    this.id = props.id;
    this.role = new UserRole(props.role);
    this.title = props.title;
    this.description = props.description;
    this.icon = props.icon;
    this.gradientColors = props.gradientColors;
    this.targetScreen = props.targetScreen;
    this.features = props.features;
  }
}
