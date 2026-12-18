import { useCallback, useEffect, useMemo } from 'react';
import { useIssues } from '../../../context/IssuesContext';
import { useTenantRequests } from '../../../context/TenantRequestsContext';
import { useOwnerAccount } from '../../../context/OwnerAccountContext';
import { useSilentLiveSync } from '../../../hooks/useSilentLiveSync';
import { computeOwnerServiceDeskCounts } from '../../../services/api/ownerNotificationUtils';
import { useOwnerVisitCounts } from './useOwnerVisitCounts';

interface UseOwnerLiveBadgesOptions {
  enableLiveSync?: boolean;
  isFocused?: boolean;
}

/**
 * Provides unified live Owner notification counts across issues, tenant requests,
 * and scheduled visits, with optional background polling across all owner tabs.
 */
export function useOwnerLiveBadges(options?: UseOwnerLiveBadgesOptions) {
  const enableLiveSync = options?.enableLiveSync ?? false;
  const isFocused = options?.isFocused ?? true;

  const { issues, refreshIssues } = useIssues();
  const { requests, refreshRequests } = useTenantRequests();
  const { selectedAccount } = useOwnerAccount();
  const { visitCounts, refreshVisitsCount } = useOwnerVisitCounts();

  const refreshAllNotifications = useCallback(async () => {
    await Promise.allSettled([
      refreshIssues(),
      refreshRequests(),
      refreshVisitsCount(),
    ]);
  }, [refreshIssues, refreshRequests, refreshVisitsCount]);

  useEffect(() => {
    if (!enableLiveSync) return;
    refreshAllNotifications().catch(() => {});
  }, [enableLiveSync, selectedAccount?.id, selectedAccount?.phone, refreshAllNotifications]);

  useSilentLiveSync({
    fetcher: refreshAllNotifications,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'OWNER',
    enabled: enableLiveSync,
  });

  const summary = useMemo(
    () =>
      computeOwnerServiceDeskCounts({
        issues,
        requests,
        visitCounts,
      }),
    [issues, requests, visitCounts]
  );

  return {
    ...summary,
    visitCounts,
    refreshAllNotifications,
    refreshVisitsCount,
  };
}
