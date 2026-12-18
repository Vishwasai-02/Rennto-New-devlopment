import { useState, useMemo, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useIssues } from '../../../../../context/IssuesContext';
import { useOwnerVisitCounts } from '../../../hooks/useOwnerVisitCounts';
import {
  useTenantRequests,
  TenantRequestItem,
  TenantRequestStatus,
  RequestTypeFilterTab,
} from '../../../../../context/TenantRequestsContext';
import { useBuilding } from '../../../../../context/BuildingContext';
import { useSilentLiveSync } from '../../../../../hooks/useSilentLiveSync';
import { IssueFilter } from '../domain/issues.types';
import { TenantRequestFilter } from '../components/RequestStatusCardsRow';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText } from '../../../../../utils/translations/domainLabels';
import {
  isVacateIssue,
  filterOwnerIssues,
  computeOwnerIssueCounts,
  filterRequestsByType,
  computeOwnerRequestCounts,
  filterOwnerRequests,
  allotAndNotifyExistingRequest,
  executeConfirmRequestAction,
  executeUpdateStatusWithAllotment,
  processDueScheduledVacates,
} from './ownerIssuesHandlers';

export {
  isVacateIssue,
  filterOwnerIssues,
  computeOwnerIssueCounts,
  filterRequestsByType,
  computeOwnerRequestCounts,
  filterOwnerRequests,
  allotAndNotifyExistingRequest,
  executeConfirmRequestAction,
  executeUpdateStatusWithAllotment,
};

export function useOwnerIssuesScreen() {
  const isFocused = useIsFocused();
  const { t } = useLanguage();

  // Issues context
  const { issues, updateIssueStatus, refreshIssues } = useIssues();

  // Tenant Requests context
  const {
    requests,
    counts: requestCounts,
    typeCounts,
    updateRequestStatus,
    reviewIdProof,
    refreshRequests,
    markAllAsRead,
  } = useTenantRequests();

  // Building context for live room & bed allotment upon approval
  const { floors, setFloors, allotExistingResident } = useBuilding();
  const { visitCounts, refreshVisitsCount } = useOwnerVisitCounts();

  useEffect(() => {
    if (isFocused && floors.length > 0) {
      processDueScheduledVacates(floors, setFloors, requests);
    }
  }, [isFocused, floors.length, requests, setFloors]);

  // Allot room modal for new tenant joining requests
  const [allotModalVisible, setAllotModalVisible] = useState(false);
  const [allotTargetRequest, setAllotTargetRequest] = useState<TenantRequestItem | null>(null);

  const handleOpenAllotModal = (req: TenantRequestItem) => {
    setAllotTargetRequest(req);
    setAllotModalVisible(true);
  };

  const handleConfirmNewTenantAllotment = async (
    req: TenantRequestItem,
    floor: string,
    roomNumber: string,
    bedNumber: string,
    roomAcType?: 'AC' | 'Non-AC',
    sharing?: string,
    monthlyRent?: number
  ) => {
    const ok = await updateRequestStatus(req.id, 'Approved', 'Room & bed allotted by owner', {
      floor,
      roomNumber,
      bedNumber,
      roomAcType,
      sharing,
      monthlyRent,
    });
    if (!ok) {
      return;
    }

    allotExistingResident({
      tenantName: req.tenantName,
      phone: req.phone,
      floor,
      roomNumber,
      bedNumber,
      monthlyRent: monthlyRent || req.monthlyRent || '6500',
      checkInDate: req.checkInDate || 'Immediate',
      aadhaarNumber: req.aadhaarNumber,
    });

    setAllotModalVisible(false);
    setAllotTargetRequest(null);

    Alert.alert(
      t('bed_allotted_success_title'),
      t('bed_allotted_success_msg', {
        name: req.tenantName,
        floor: localizeFloorText(floor, t),
        room: roomNumber,
        bed: bedNumber,
      })
    );
  };

  // Main toggle: 'issues' | 'requests'
  const [mainTab, setMainTab] = useState<'issues' | 'requests'>('issues');

  // Issues filters
  const [activeIssueFilter, setActiveIssueFilter] = useState<IssueFilter>('All');
  const [issueSearchQuery, setIssueSearchQuery] = useState('');

  // Requests filters
  const [activeRequestFilter, setActiveRequestFilter] = useState<TenantRequestFilter>('All');
  const [activeTypeFilter, setActiveTypeFilter] = useState<RequestTypeFilterTab>('All Requests');
  const [requestSearchQuery, setRequestSearchQuery] = useState('');

  // Modals state for Requests tab
  const [previewDocType, setPreviewDocType] = useState<'aadhaar' | 'receipt' | null>(null);
  const [previewRequest, setPreviewRequest] = useState<TenantRequestItem | null>(null);

  const [confirmAction, setConfirmAction] = useState<'approve' | 'reject' | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<TenantRequestItem | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);

  const refreshAllServiceDesk = useCallback(async () => {
    await Promise.allSettled([
      refreshIssues(),
      refreshRequests ? refreshRequests() : Promise.resolve(),
      refreshVisitsCount(),
    ]);
  }, [refreshIssues, refreshRequests, refreshVisitsCount]);

  useEffect(() => {
    if (!isFocused) return;
    const timer = setTimeout(() => {
      void refreshAllServiceDesk();
    }, 0);
    return () => clearTimeout(timer);
  }, [isFocused, mainTab, refreshAllServiceDesk]);

  useEffect(() => {
    if (isFocused && mainTab === 'requests') {
      markAllAsRead();
    }
  }, [isFocused, mainTab, requests.length, markAllAsRead]);

  useSilentLiveSync({
    fetcher: refreshAllServiceDesk,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'OWNER',
    enabled: isFocused,
  });

  const filteredIssues = useMemo(
    () => filterOwnerIssues(issues, activeIssueFilter, issueSearchQuery),
    [issues, activeIssueFilter, issueSearchQuery]
  );

  const computedIssueCounts = useMemo(
    () => computeOwnerIssueCounts(issues),
    [issues]
  );

  const requestsMatchingType = useMemo(
    () => filterRequestsByType(requests, activeTypeFilter),
    [requests, activeTypeFilter]
  );

  const computedRequestCounts = useMemo(
    () => computeOwnerRequestCounts(requestsMatchingType),
    [requestsMatchingType]
  );

  const filteredRequests = useMemo(
    () => filterOwnerRequests(requestsMatchingType, activeRequestFilter, requestSearchQuery),
    [requestsMatchingType, activeRequestFilter, requestSearchQuery]
  );

  const handleOpenActionModal = (
    action: 'approve' | 'reject',
    req: TenantRequestItem
  ) => {
    setConfirmAction(action);
    setConfirmRequest(req);
  };

  const handleConfirmAction = () => {
    executeConfirmRequestAction({
      confirmRequest,
      confirmAction,
      updateRequestStatus,
      allotExistingResident,
      floors,
      setFloors,
      t,
    });
    setConfirmAction(null);
    setConfirmRequest(null);
  };

  const handleUpdateStatusWithAllotment = (id: string, status: TenantRequestStatus) => {
    executeUpdateStatusWithAllotment({
      id,
      status,
      requests,
      updateRequestStatus,
      allotExistingResident,
      t,
    });
  };

  const handleOpenDocModal = (
    docType: 'aadhaar' | 'receipt',
    req: TenantRequestItem
  ) => {
    setPreviewDocType(docType);
    setPreviewRequest(req);
  };

  return {
    floors,
    mainTab,
    setMainTab,
    activeIssueFilter,
    setActiveIssueFilter,
    issueSearchQuery,
    setIssueSearchQuery,
    filteredIssues,
    computedIssueCounts,
    activeRequestFilter,
    setActiveRequestFilter,
    activeTypeFilter,
    setActiveTypeFilter,
    typeCounts,
    requestSearchQuery,
    setRequestSearchQuery,
    filteredRequests,
    computedRequestCounts,
    previewDocType,
    setPreviewDocType,
    previewRequest,
    setPreviewRequest,
    confirmAction,
    setConfirmAction,
    confirmRequest,
    setConfirmRequest,
    allotModalVisible,
    setAllotModalVisible,
    allotTargetRequest,
    setAllotTargetRequest,
    handleOpenAllotModal,
    handleConfirmNewTenantAllotment,
    handleOpenActionModal,
    handleConfirmAction,
    handleUpdateStatusWithAllotment,
    handleOpenDocModal,
    updateIssueStatus,
    reviewIdProof,
    requestCounts,
    upcomingVisits: visitCounts.upcoming,
    totalVisits: visitCounts.total,
    visitsLoaded: visitCounts.hasLoaded,
    isScrolled,
    setIsScrolled,
  };
}
