import AsyncStorage from '@react-native-async-storage/async-storage';
import { OnboardingSession, OnboardingSessionState } from '../../domain/onboarding/entities/OnboardingSession';
import { IOnboardingStorageRepository } from '../../domain/onboarding/ports/IOnboardingStorageRepository';

const STORAGE_KEYS = {
  SESSION: '@rennto:onboarding_session',
  LEGACY_COMPLETED: 'onboardingCompleted',
};

/**
 * Concrete implementation of IOnboardingStorageRepository using AsyncStorage.
 * Backwards compatible with legacy boolean flags while persisting full aggregate session state.
 */
export class AsyncStorageOnboardingRepository implements IOnboardingStorageRepository {
  public async getSession(): Promise<OnboardingSession> {
    try {
      const rawJson = await AsyncStorage.getItem(STORAGE_KEYS.SESSION);
      if (rawJson) {
        const parsed: OnboardingSessionState = JSON.parse(rawJson);
        return new OnboardingSession(parsed);
      }

      // Check legacy fallback flag if present
      const legacyCompleted = await AsyncStorage.getItem(STORAGE_KEYS.LEGACY_COMPLETED);
      if (legacyCompleted === 'true') {
        const fallbackSession = new OnboardingSession({
          hasCompletedGeneralOnboarding: true,
          selectedRole: 'guest',
        });
        await this.saveSession(fallbackSession);
        return fallbackSession;
      }

      return OnboardingSession.createDefault();
    } catch (error) {
      console.warn('[AsyncStorageOnboardingRepository] Error reading session:', error);
      return OnboardingSession.createDefault();
    }
  }

  public async saveSession(session: OnboardingSession): Promise<void> {
    try {
      const json = JSON.stringify(session.toJSON());
      await AsyncStorage.setItem(STORAGE_KEYS.SESSION, json);
      // Synchronize legacy key for backwards compatibility
      if (session.hasCompletedGeneralOnboarding) {
        await AsyncStorage.setItem(STORAGE_KEYS.LEGACY_COMPLETED, 'true');
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.LEGACY_COMPLETED);
      }
    } catch (error) {
      console.warn('[AsyncStorageOnboardingRepository] Error writing session:', error);
    }
  }

  public async clearSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
      await AsyncStorage.removeItem(STORAGE_KEYS.LEGACY_COMPLETED);
    } catch (error) {
      console.warn('[AsyncStorageOnboardingRepository] Error clearing session:', error);
    }
  }
}

export const onboardingStorageRepository = new AsyncStorageOnboardingRepository();
