import { useCallback, useEffect, useMemo, useState } from 'react';
import { OnboardingSession } from '../../../domain/onboarding/entities/OnboardingSession';
import { UserRoleType } from '../../../domain/onboarding/value-objects/UserRole';
import { TargetInitialScreen, OnboardingRules } from '../../../domain/onboarding/rules/onboardingRules';
import { onboardingStorageRepository } from '../../../infrastructure/storage/AsyncStorageOnboardingRepository';
import { GetOnboardingStateUseCase } from '../use-cases/GetOnboardingStateUseCase';
import { CompleteGeneralOnboardingUseCase } from '../use-cases/CompleteGeneralOnboardingUseCase';
import { SelectRoleUseCase } from '../use-cases/SelectRoleUseCase';
import { ResetOnboardingUseCase } from '../use-cases/ResetOnboardingUseCase';

export interface UseOnboardingSessionResult {
  session: OnboardingSession;
  isLoading: boolean;
  initialRoute: TargetInitialScreen;
  completeGeneralOnboarding: () => Promise<void>;
  selectRole: (role: UserRoleType) => Promise<void>;
  resetOnboarding: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export function useOnboardingSession(): UseOnboardingSessionResult {
  const [session, setSession] = useState<OnboardingSession>(() => OnboardingSession.createDefault());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const getUseCase = useMemo(() => new GetOnboardingStateUseCase(onboardingStorageRepository), []);
  const completeGeneralUseCase = useMemo(
    () => new CompleteGeneralOnboardingUseCase(onboardingStorageRepository),
    []
  );
  const selectRoleUseCase = useMemo(() => new SelectRoleUseCase(onboardingStorageRepository), []);
  const resetUseCase = useMemo(() => new ResetOnboardingUseCase(onboardingStorageRepository), []);

  const refreshSession = useCallback(async () => {
    try {
      const current = await getUseCase.execute();
      setSession(current);
    } finally {
      setIsLoading(false);
    }
  }, [getUseCase]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const completeGeneralOnboarding = useCallback(async () => {
    const updated = await completeGeneralUseCase.execute();
    setSession(updated);
  }, [completeGeneralUseCase]);

  const selectRole = useCallback(
    async (role: UserRoleType) => {
      const updated = await selectRoleUseCase.execute(role);
      setSession(updated);
    },
    [selectRoleUseCase]
  );

  const resetOnboarding = useCallback(async () => {
    const updated = await resetUseCase.execute();
    setSession(updated);
  }, [resetUseCase]);

  const initialRoute = useMemo(() => {
    return OnboardingRules.resolveLaunchDestination(session);
  }, [session]);

  return {
    session,
    isLoading,
    initialRoute,
    completeGeneralOnboarding,
    selectRole,
    resetOnboarding,
    refreshSession,
  };
}
