import { useCallback, useEffect, useState } from 'react';
import {
  getCachedOwnerVisitCounts,
  refreshOwnerScheduledVisitsCount,
  subscribeOwnerVisitsCount,
} from '../../../services/api/ownerVisitsCountCache';
import { useOwnerAccount } from '../../../context/OwnerAccountContext';
import type { OwnerVisitCounts } from '../../../services/api/ownerNotificationUtils';

/**
 * Reactively reads cached owner scheduled visit counts and subscribes to live updates.
 */
export function useOwnerVisitCounts() {
  const { selectedAccount } = useOwnerAccount();
  const activePropertyCode =
    selectedAccount?.id && String(selectedAccount.id).startsWith('PRP-')
      ? String(selectedAccount.id)
      : undefined;
  const [visitCounts, setVisitCounts] = useState<OwnerVisitCounts>(() =>
    getCachedOwnerVisitCounts()
  );

  useEffect(() => {
    const unsubscribe = subscribeOwnerVisitsCount(setVisitCounts);
    return unsubscribe;
  }, []);

  const refreshVisitsCount = useCallback(
    () => refreshOwnerScheduledVisitsCount(activePropertyCode),
    [activePropertyCode]
  );

  return {
    visitCounts,
    refreshVisitsCount,
  };
}
