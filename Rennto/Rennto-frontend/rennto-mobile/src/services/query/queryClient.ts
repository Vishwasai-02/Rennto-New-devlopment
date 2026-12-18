import { QueryClient } from '@tanstack/react-query';

/**
 * Shared React Query client configured for instant Stale-While-Revalidate UX.
 * Cached data renders immediately (<16ms) while fresh data syncs silently in background.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const QUERY_KEYS = {
  ownerPayments: (phone: string, propertyScope?: string) =>
    ['owner-payments', phone, propertyScope || 'all'] as const,
  ownerExpenses: (phone: string, propertyScope?: string) =>
    ['owner-expenses', phone, propertyScope || 'all'] as const,
  tenantStay: () => ['tenant-stay'] as const,
  tenantPayments: () => ['tenant-payments'] as const,
  paymentConfig: () => ['payment-config'] as const,
};

const isOwnerQueryKey = (queryKey: readonly unknown[]) => {
  const first = String(queryKey?.[0] || '');
  return first.startsWith('owner-');
};

export function cancelOwnerQueries(): void {
  void queryClient.cancelQueries({ predicate: (q) => isOwnerQueryKey(q.queryKey) });
}

export function clearOwnerQueryCache(): void {
  void queryClient.cancelQueries({ predicate: (q) => isOwnerQueryKey(q.queryKey) });
  queryClient.removeQueries({ predicate: (q) => isOwnerQueryKey(q.queryKey) });
}
