export interface OwnerVisitCounts {
  upcoming: number;
  total: number;
  hasLoaded: boolean;
}

export interface OwnerServiceDeskSummary {
  pendingIssues: number;
  unreadPendingIssues: number;
  pendingRequests: number;
  unreadPendingRequests: number;
  upcomingVisits: number;
  totalVisits: number;
  totalServiceDeskCount: number;
  totalBellCount: number;
}

/**
 * Identifies vacate-category notices synced separately from maintenance issues.
 */
export function isVacateIssueItem(issue: {
  category?: string | null;
  title?: string | null;
  description?: string | null;
}): boolean {
  return (
    String(issue?.category || '').toLowerCase().includes('vacat') ||
    String(issue?.title || '').toLowerCase().includes('vacat') ||
    String(issue?.description || '').toLowerCase().includes('vacat')
  );
}

/**
 * Extracts visit arrays consistently across backend response envelope formats.
 */
export function extractOwnerVisitsList<T = { status?: string | null }>(payload: any): T[] {
  const inner = payload?.data ?? payload;
  if (Array.isArray(inner)) return inner;
  if (Array.isArray(inner?.results)) return inner.results;
  if (Array.isArray(inner?.visits)) return inner.visits;
  if (Array.isArray(inner?.data)) return inner.data;
  return [];
}

/**
 * Computes upcoming (SCHEDULED) and total scheduled visits for an owner.
 */
export function computeOwnerVisitCounts(
  visits: Array<{ status?: string | null }>,
  hasLoaded = true
): OwnerVisitCounts {
  const safeList = Array.isArray(visits) ? visits : [];
  const total = safeList.length;
  const upcoming = safeList.filter(
    (visit) => String(visit?.status || '').trim().toUpperCase() === 'SCHEDULED'
  ).length;
  return { upcoming, total, hasLoaded };
}

/**
 * Computes consistent Owner Service Desk & Dashboard notification counts across
 * maintenance issues, tenant requests, and upcoming scheduled visits.
 */
export function computeOwnerServiceDeskCounts(params: {
  issues: Array<{
    status?: string | null;
    isRead?: boolean;
    category?: string | null;
    title?: string | null;
    description?: string | null;
  }>;
  requests: Array<{ status?: string | null; isRead?: boolean }>;
  visitCounts: Pick<OwnerVisitCounts, 'upcoming' | 'total'>;
}): OwnerServiceDeskSummary {
  const nonVacatePending = (Array.isArray(params.issues) ? params.issues : []).filter(
    (issue) => !isVacateIssueItem(issue) && issue?.status === 'Pending'
  );
  const pendingIssues = nonVacatePending.length;
  const unreadPendingIssues = nonVacatePending.filter((issue) => !issue?.isRead).length;
  const pendingRequestsList = (Array.isArray(params.requests) ? params.requests : []).filter(
    (req) => req?.status === 'Pending'
  );
  const pendingRequests = pendingRequestsList.length;
  const unreadPendingRequests = pendingRequestsList.filter((req) => !req?.isRead).length;
  const upcomingVisits = Math.max(0, Number(params.visitCounts?.upcoming || 0));
  const totalVisits = Math.max(upcomingVisits, Number(params.visitCounts?.total || 0));

  return {
    pendingIssues,
    unreadPendingIssues,
    pendingRequests,
    unreadPendingRequests,
    upcomingVisits,
    totalVisits,
    totalServiceDeskCount: pendingIssues + unreadPendingRequests + upcomingVisits,
    totalBellCount: unreadPendingIssues + unreadPendingRequests + upcomingVisits,
  };
}

/**
 * Caps large notification badge counters at "99+".
 */
export function formatNotificationBadge(count: number): string {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  return safeCount > 99 ? '99+' : String(safeCount);
}
