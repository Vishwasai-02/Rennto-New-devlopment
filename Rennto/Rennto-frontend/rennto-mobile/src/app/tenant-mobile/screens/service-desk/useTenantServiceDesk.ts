import { useState, useEffect, useCallback } from 'react';
import { Alert, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import { useIssues } from '../../../../context/IssuesContext';
import {
  CreateStayRequestInput,
  StayRequestPayload,
  StayRequestType,
  stayRequestApi,
} from '../../../../services/api/stayRequestApi';
import { onAuthExpired, onTenantSessionReset } from '../../../../services/storage/tokenStorage';
import { useSilentLiveSync } from '../../../../hooks/useSilentLiveSync';
import { IssueItem, IssueFilter } from '../issues/domain/issues.types';
import { useLanguage } from '../../../../utils/LanguageContext';

export type ServiceDeskTab = 'Issues' | 'Requests';
export type ServiceDeskRequestFilter = 'All' | StayRequestType;

const STAY_REQ_STORAGE_KEY = '@rennto:tenant_stay_requests_cache_v2';
const SEEN_TENANT_REQ_IDS_KEY = '@rennto:tenant_seen_request_ids_v1';

export function useTenantServiceDesk(initialTab: ServiceDeskTab = 'Issues') {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<ServiceDeskTab>(initialTab);
  const [refreshing, setRefreshing] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);

  const [tabAnim] = useState(() => new Animated.Value(initialTab === 'Issues' ? 0 : 1));
  const [contentFadeAnim] = useState(() => new Animated.Value(1));

  const handleSwitchTab = (newTab: ServiceDeskTab) => {
    if (activeTab === newTab) return;

    Animated.spring(tabAnim, {
      toValue: newTab === 'Issues' ? 0 : 1,
      useNativeDriver: true,
      tension: 68,
      friction: 9,
    }).start();

    contentFadeAnim.setValue(0.3);
    setActiveTab(newTab);
    Animated.timing(contentFadeAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  // --- 1. ISSUES TAB STATE ---
  const isFocused = useIsFocused();
  const { issues: contextIssues, addIssue, reopenIssue, refreshIssues } = useIssues();
  const [selectedIssueFilter, setSelectedIssueFilter] = useState<IssueFilter>('All');
  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);

  const mapContextStatus = (st: string): 'Open' | 'In Progress' | 'Resolved' => {
    if (st === 'In Progress') return 'In Progress';
    if (st === 'Completed' || st === 'Resolved') return 'Resolved';
    return 'Open';
  };

  const allIssues: IssueItem[] = contextIssues.map((ci) => ({
    id: ci.id,
    title: ci.title,
    description: ci.description,
    status: mapContextStatus(ci.status),
    severity: ci.severity || 'Medium',
    category: ci.category || 'Maintenance',
    createdAt: ci.createdAt,
    imageUri: ci.imageUri,
    ownerNote: ci.ownerNote,
    resolvedAt: ci.resolvedAt,
    resolvedAtIso: ci.resolvedAtIso,
    canReopen: ci.canReopen,
  }));

  const filteredIssues = allIssues.filter((issue) => {
    if (selectedIssueFilter === 'All') return true;
    if (selectedIssueFilter === 'Resolved') return issue.status === 'Resolved';
    return issue.severity === selectedIssueFilter;
  });

  const handleAddIssue = async (newIssue: IssueItem) => {
    try {
      const created = await addIssue({
        title: newIssue.title,
        description: newIssue.description || '',
        tenantName: 'Resident Tenant',
        category: newIssue.category || 'Maintenance',
        severity: newIssue.severity || 'Medium',
        imageUri: newIssue.imageUri,
      });
      Alert.alert(
        t('issue_submitted_title'),
        created?.propertyName
          ? t('issue_sent_to_owner_property_msg', { property: created.propertyName })
          : t('issue_sent_to_owner_msg')
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.details?.[0]?.message ||
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t('join_hostel_before_raising_issue');
      Alert.alert(t('unable_raise_issue_title'), msg);
    }
  };

  // --- 2. TENANT STAY REQUESTS TAB STATE ---
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false);
  const [defaultRequestType, setDefaultRequestType] = useState<StayRequestType>('Room Change');
  const [requestFilter, setRequestFilter] = useState<ServiceDeskRequestFilter>('All');
  const [stayRequests, setStayRequests] = useState<StayRequestPayload[]>([]);
  const [seenRequestIds, setSeenRequestIds] = useState<Set<string>>(() => new Set());

  const fetchStayRequests = useCallback(async () => {
    try {
      const res = await stayRequestApi.getTenantStayRequests();
      const serverList = res?.data?.data ?? res?.data;
      if (Array.isArray(serverList)) {
        const sanitized: StayRequestPayload[] = serverList
          .map((item: any) => ({
            ...item,
            type: item.requestType === 'Vacate Notice' || item.type === 'Vacate Notice'
              ? 'Vacate Notice'
              : 'Room Change',
          }))
          .sort((a: any, b: any) => {
            const ta = Date.parse(a.createdAtIso || a.dateSubmitted || a.createdAt || '');
            const tb = Date.parse(b.createdAtIso || b.dateSubmitted || b.createdAt || '');
            return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
          });
        setStayRequests(sanitized);
        await AsyncStorage.setItem(STAY_REQ_STORAGE_KEY, JSON.stringify(sanitized)).catch(() => { });
      }
    } catch {
      // Retain cached list safely when temporarily offline
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(STAY_REQ_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setStayRequests((prev) => (prev.length > 0 ? prev : parsed));
        }
      })
      .catch(() => { });

    AsyncStorage.getItem(SEEN_TENANT_REQ_IDS_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSeenRequestIds(new Set(parsed.map(String)));
        }
      })
      .catch(() => { });

    const unsubReset = onTenantSessionReset(() => {
      setStayRequests([]);
      setSeenRequestIds(new Set());
      AsyncStorage.removeItem(STAY_REQ_STORAGE_KEY).catch(() => { });
      AsyncStorage.removeItem(SEEN_TENANT_REQ_IDS_KEY).catch(() => { });
    });
    const unsubExpired = onAuthExpired((role) => {
      if (!role || role === 'TENANT') {
        setStayRequests([]);
        setSeenRequestIds(new Set());
        AsyncStorage.removeItem(STAY_REQ_STORAGE_KEY).catch(() => { });
        AsyncStorage.removeItem(SEEN_TENANT_REQ_IDS_KEY).catch(() => { });
      }
    });
    return () => {
      unsubReset();
      unsubExpired();
    };
  }, []);

  useSilentLiveSync({
    fetcher: refreshIssues,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'TENANT',
    enabled: activeTab === 'Issues',
  });

  useSilentLiveSync({
    fetcher: fetchStayRequests,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'TENANT',
    enabled: activeTab === 'Requests',
  });

  const unseenRequestsCount = stayRequests.filter(
    (req) => req.id && !seenRequestIds.has(req.id)
  ).length;

  useEffect(() => {
    if (!isFocused || activeTab !== 'Requests' || stayRequests.length === 0) return;
    const hasUnseen = stayRequests.some((req) => req.id && !seenRequestIds.has(req.id));
    if (!hasUnseen) return;

    const next = new Set(seenRequestIds);
    stayRequests.forEach((req) => {
      if (req.id) next.add(req.id);
    });
    setSeenRequestIds(next);
    AsyncStorage.setItem(SEEN_TENANT_REQ_IDS_KEY, JSON.stringify(Array.from(next))).catch(() => { });
  }, [isFocused, activeTab, stayRequests, seenRequestIds]);

  const filteredRequests = stayRequests.filter((req) => {
    if (requestFilter === 'All') return true;
    return req.type === requestFilter;
  });

  const handleAddRequest = async (input: CreateStayRequestInput) => {
    const res = await stayRequestApi.createTenantStayRequest(input);
    const created: StayRequestPayload | undefined = res?.data?.data ?? res?.data;
    if (created && created.id) {
      setStayRequests((prev) => {
        const next = [created, ...prev.filter((r) => r.id !== created.id)];
        AsyncStorage.setItem(STAY_REQ_STORAGE_KEY, JSON.stringify(next)).catch(() => { });
        return next;
      });
    } else {
      await fetchStayRequests();
    }
  };

  const handleWithdrawRequest = (id: string) => {
    Alert.alert(
      'Withdraw Request',
      'Are you sure you want to cancel this request to the owner?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            try {
              await stayRequestApi.deleteTenantStayRequest(id);
              setStayRequests((prev) => {
                const next = prev.filter((r) => r.id !== id);
                AsyncStorage.setItem(STAY_REQ_STORAGE_KEY, JSON.stringify(next)).catch(() => { });
                return next;
              });
              Alert.alert(t('request_withdrawn'), t('your_request_canceled_msg'));
            } catch (err: any) {
              const msg =
                err?.response?.data?.error?.message ||
                err?.response?.data?.message ||
                err?.message ||
                t('could_not_withdraw_request_now');
              Alert.alert(t('error'), msg);
            }
          },
        },
      ]
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshIssues(), fetchStayRequests()]);
    } finally {
      setRefreshing(false);
    }
  };

  const halfWidth = containerWidth > 0 ? (containerWidth - 8) / 2 : 0;

  return {
    activeTab,
    refreshing,
    setContainerWidth,
    tabAnim,
    contentFadeAnim,
    handleSwitchTab,
    contextIssues,
    selectedIssueFilter,
    setSelectedIssueFilter,
    isCreateIssueOpen,
    setIsCreateIssueOpen,
    allIssues,
    filteredIssues,
    handleAddIssue,
    handleReopenIssue: reopenIssue,
    isNewRequestOpen,
    setIsNewRequestOpen,
    defaultRequestType,
    setDefaultRequestType,
    requestFilter,
    setRequestFilter,
    stayRequests,
    unseenRequestsCount,
    filteredRequests,
    handleAddRequest,
    handleWithdrawRequest,
    onRefresh,
    halfWidth,
  };
}
