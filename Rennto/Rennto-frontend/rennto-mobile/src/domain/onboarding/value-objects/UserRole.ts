/**
 * Value Object representing user role within the Rennto platform.
 */
export type UserRoleType = 'tenant' | 'owner' | 'guest';

export class UserRole {
  private readonly _value: UserRoleType;

  constructor(value: string | null | undefined) {
    if (!value || (value !== 'tenant' && value !== 'owner' && value !== 'guest')) {
      this._value = 'guest';
    } else {
      this._value = value;
    }
  }

  public get value(): UserRoleType {
    return this._value;
  }

  public isTenant(): boolean {
    return this._value === 'tenant';
  }

  public isOwner(): boolean {
    return this._value === 'owner';
  }

  public isGuest(): boolean {
    return this._value === 'guest';
  }

  public static tenant(): UserRole {
    return new UserRole('tenant');
  }

  public static owner(): UserRole {
    return new UserRole('owner');
  }

  public static guest(): UserRole {
    return new UserRole('guest');
  }

  public static from(value: unknown): UserRole {
    if (typeof value === 'string' && (value === 'tenant' || value === 'owner')) {
      return new UserRole(value);
    }
    return new UserRole('guest');
  }

  public toString(): string {
    return this._value;
  }
}
