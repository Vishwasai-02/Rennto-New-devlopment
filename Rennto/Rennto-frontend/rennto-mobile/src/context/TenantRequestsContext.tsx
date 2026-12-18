import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { bookingApi } from '../services/api/bookingApi';
import { stayRequestApi } from '../services/api/stayRequestApi';
import { hydrateTenantBookingCache } from '../services/api/tenantBookingCache';
import { tokenStorage } from '../services/storage/tokenStorage';
import { OwnerAccountContext } from './OwnerAccountContext';
import {
  TenantRequestCategory,
  TenantRequestType,
  TenantRequestStatus,
  TenantRequestItem,
  RequestTypeFilterTab,
  TenantRequestsContextType,
} from './tenantRequests/tenantRequestTypes';
import {
  mapBackendJoiningRequest,
  mapBackendStayRequest,
} from './tenantRequests/tenantRequestMapper';

export type {
  TenantRequestCategory,
  TenantRequestType,
  TenantRequestStatus,
  TenantRequestItem,
  RequestTypeFilterTab,
  TenantRequestsContextType,
};

const STORAGE_KEY = '@rennto:tenant_service_desk_requests_v6';
const SEEN_REQUEST_IDS_KEY = '@rennto:owner_seen_request_ids_v1';

// Zero mock data: initial state is empty array, populated strictly from real backend database
const DEFAULT_REQUESTS: TenantRequestItem[] = [];

const extractRequestsArray = (payload: any): any[] => {
  const inner = payload?.data ?? payload;
  if (Array.isArray(inner)) return inner;
  if (Array.isArray(inner?.results)) return inner.results;
  if (Array.isArray(inner?.requests)) return inner.requests;
  if (Array.isArray(inner?.data)) return inner.data;
  return [];
};

const getRequestTimestampMs = (item: Pick<TenantRequestItem, 'id' | 'createdAt' | 'createdAtIso'>): number => {
  if (item.createdAtIso) {
    const ms = Date.parse(item.createdAtIso);
    if (!Number.isNaN(ms)) return ms;
  }
  if (item.id.startsWith('REQ-')) {
    const rawTs = Number(item.id.replace('REQ-', ''));
    if (!Number.isNaN(rawTs) && rawTs > 0) return rawTs;
  }
  const parsed = Date.parse(item.createdAt);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const sortRequestsNewestFirst = (list: TenantRequestItem[]): TenantRequestItem[] =>
  [...list].sort((a, b) => getRequestTimestampMs(b) - getRequestTimestampMs(a));

const TenantRequestsContext = createContext<TenantRequestsContextType | undefined>(undefined);

export const TenantRequestsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { selectedAccount } = useContext(OwnerAccountContext);
  const [requests, setRequests] = useState<TenantRequestItem[]>(DEFAULT_REQUESTS);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const fetchSeqRef = useRef<number>(0);
  const lastAccountScopeRef = useRef<string>('');

  const accountScopeKey = useMemo(() => {
    const id = String(selectedAccount?.id || '').trim();
    const phone = String(selectedAccount?.phone || '').replace(/\D/g, '').slice(-10);
    return id || phone ? `${id}_${phone}` : '';
  }, [selectedAccount?.id, selectedAccount?.phone]);

  const scopedStorageKey = accountScopeKey ? `${STORAGE_KEY}_${accountScopeKey}` : STORAGE_KEY;

  const persistSeenIds = useCallback((ids: Set<string>) => {
    AsyncStorage.setItem(SEEN_REQUEST_IDS_KEY, JSON.stringify(Array.from(ids))).catch(() => {});
  }, []);

  const persist = useCallback(
    async (updated: TenantRequestItem[]) => {
      try {
        await AsyncStorage.setItem(scopedStorageKey, JSON.stringify(updated));
      } catch {
        // silent
      }
    },
    [scopedStorageKey]
  );

  // Fetch real Joining & Existing Tenant requests from backend API
  const fetchJoiningRequests = useCallback(async () => {
    const reqSeq = ++fetchSeqRef.current;
    try {
      const token = await tokenStorage.getAccessToken();
      const activeRole = await tokenStorage.getActiveRole();
      if (!token || !activeRole) {
        if (reqSeq === fetchSeqRef.current) setRequests(DEFAULT_REQUESTS);
        return; // 0 API calls on RoleSelection or if not logged in
      }

      const rawAccId = String(selectedAccount?.id || selectedAccount?.propertyId || '').trim();
      const isUuidAccId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawAccId);
      const activePropertyCode = rawAccId.startsWith('PRP-') ? rawAccId : undefined;
      const activePropertyId = !activePropertyCode && isUuidAccId ? rawAccId : undefined;

      let mappedRequests: TenantRequestItem[] = [];
      if (activeRole === 'OWNER') {
        const [joiningRes, stayRes] = await Promise.allSettled([
          bookingApi.getOwnerJoiningRequests(undefined, activePropertyCode, activePropertyId),
          stayRequestApi.getOwnerStayRequests(
            activePropertyCode
              ? { property_code: activePropertyCode }
              : activePropertyId
                ? { property_id: activePropertyId }
                : undefined
          ),
        ]);
        if (reqSeq !== fetchSeqRef.current) return;
        if (joiningRes.status !== 'fulfilled' && stayRes.status !== 'fulfilled') {
          return;
        }
        const joiningRaw =
          joiningRes.status === 'fulfilled'
            ? extractRequestsArray(joiningRes.value.data)
            : [];
        const stayRaw =
          stayRes.status === 'fulfilled'
            ? extractRequestsArray(stayRes.value.data)
            : [];
        const mappedJoining = joiningRaw.map(mapBackendJoiningRequest);
        const mappedStay = stayRaw.map(mapBackendStayRequest);
        mappedRequests = sortRequestsNewestFirst([...mappedStay, ...mappedJoining]);
      } else if (activeRole === 'TENANT') {
        const tenantRes = await bookingApi.getMyJoiningRequests();
        if (reqSeq !== fetchSeqRef.current) return;
        const serverList = extractRequestsArray(tenantRes.data);
        mappedRequests = sortRequestsNewestFirst(serverList.map(mapBackendJoiningRequest));
      }

      if (reqSeq !== fetchSeqRef.current) return;
      setRequests((prev) => {
        const prevReadMap = new Map(prev.map((r) => [r.id, Boolean(r.isRead)]));
        const withReadState = mappedRequests.map((m) => ({
          ...m,
          isRead: seenIdsRef.current.has(m.id) || Boolean(prevReadMap.get(m.id)),
        }));
        const combined = sortRequestsNewestFirst(withReadState);
        void persist(combined);
        return combined;
      });
    } catch {
      // If unauthenticated or offline, state retains preserved items for current scope only
    }
  }, [selectedAccount?.id, selectedAccount?.propertyId, persist]);

  // Load persisted requests for the active account scope on mount and fetch fresh backend data
  useEffect(() => {
    const scopeChanged = Boolean(
      lastAccountScopeRef.current && lastAccountScopeRef.current !== accountScopeKey
    );
    if (scopeChanged) {
      fetchSeqRef.current += 1;
      setRequests(DEFAULT_REQUESTS);
    }
    lastAccountScopeRef.current = accountScopeKey;

    (async () => {
      try {
        await hydrateTenantBookingCache();
        const [stored, seenRaw] = await Promise.all([
          AsyncStorage.getItem(scopedStorageKey),
          AsyncStorage.getItem(SEEN_REQUEST_IDS_KEY),
        ]);
        if (seenRaw) {
          try {
            const parsedSeen = JSON.parse(seenRaw);
            if (Array.isArray(parsedSeen)) {
              seenIdsRef.current = new Set(parsedSeen.map(String));
            }
          } catch {
            // ignore malformed seen ids
          }
        }
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const cleaned = parsed
              .filter(
                (p: TenantRequestItem) =>
                  !p.id.startsWith('REQ-NJ-') &&
                  (p.type !== 'New Tenant Joining' || (p.id.includes('-') && p.id.length > 20))
              )
              .map((p: TenantRequestItem) => ({
                ...p,
                isRead: seenIdsRef.current.has(p.id) || Boolean(p.isRead),
              }));
            setRequests(cleaned.length > 0 ? cleaned : DEFAULT_REQUESTS);
          } else {
            setRequests(DEFAULT_REQUESTS);
          }
        } else {
          setRequests(DEFAULT_REQUESTS);
        }
      } catch {
        setRequests(DEFAULT_REQUESTS);
      } finally {
        void fetchJoiningRequests();
      }
    })();
  }, [accountScopeKey, scopedStorageKey, fetchJoiningRequests]);

  const addRequest: TenantRequestsContextType['addRequest'] = (reqData) => {
    const isNewTenant = reqData.type === 'New Tenant Joining';
    const newItem: TenantRequestItem = {
      id: `REQ-${Date.now()}`,
      category: isNewTenant ? 'New Tenant Joining' : 'Existing Tenant',
      type: reqData.type,
      status: reqData.status || 'Pending',
      createdAt: reqData.createdAt || 'Just now',
      tenantName: reqData.tenantName,
      phone: reqData.phone,
      propertyName: reqData.propertyName || 'Sunshine Luxury Stay',
      ownerName: reqData.ownerName || 'Rajesh Kumar (Owner)',
      checkInDate: reqData.checkInDate,
      roomAcType: reqData.roomAcType,
      sharing: reqData.sharing,
      monthlyRent: reqData.monthlyRent,
      currentFloor: reqData.currentFloor,
      currentRoom: reqData.currentRoom,
      currentSharing: reqData.currentSharing,
      currentBed: reqData.currentBed,
      destinationProperty: reqData.destinationProperty,
      requestedFloor: reqData.requestedFloor,
      requestedRoom: reqData.requestedRoom,
      requestedSharing: reqData.requestedSharing,
      requestedBed: reqData.requestedBed,
      reason: reqData.reason,
      aadhaarNumber: reqData.aadhaarNumber,
      aadhaarDocUrl: reqData.aadhaarDocUrl,
      paymentReceiptUrl: reqData.paymentReceiptUrl,
      paymentReceiptAmount: reqData.paymentReceiptAmount,
      paymentDate: reqData.paymentDate,
      paymentMode: reqData.paymentMode,
      adminNote: reqData.adminNote,
    };

    setRequests((prev) => {
      const updated = [newItem, ...prev];
      persist(updated);
      return updated;
    });
  };

  const updateRequestStatus: TenantRequestsContextType['updateRequestStatus'] = async (
    id,
    status,
    adminNote,
    allotment
  ) => {
    // 1. Optimistically update local state immediately
    setRequests((prev) => {
      const updated = prev.map((req) => {
        if (req.id !== id) return req;
        const isPaid =
          req.paymentStatus === 'Fully Paid' ||
          req.paymentStatus === 'Advance Paid' ||
          Number(req.paidAmount || 0) > 0;
        const isRejected = status === 'Rejected';

        return {
          ...req,
          status,
          adminNote:
            adminNote ??
            (isRejected && isPaid
              ? 'Booking cancelled by owner. Full refund initiated.'
              : req.adminNote),
          ...(isRejected && isPaid ? { paymentStatus: 'Refund Initiated' } : {}),
          ...(isRejected
            ? { currentFloor: undefined, currentRoom: undefined, currentBed: undefined }
            : {
                ...(allotment?.floor ? { currentFloor: allotment.floor } : {}),
                ...(allotment?.roomNumber ? { currentRoom: allotment.roomNumber } : {}),
                ...(allotment?.bedNumber ? { currentBed: allotment.bedNumber } : {}),
                ...(allotment?.roomAcType ? { roomAcType: allotment.roomAcType } : {}),
                ...(allotment?.sharing ? { sharing: allotment.sharing } : {}),
                ...(allotment?.monthlyRent && allotment.monthlyRent > 0
                  ? { monthlyRent: allotment.monthlyRent }
                  : {}),
              }),
        };
      });
      persist(updated);
      return updated;
    });

    // 2. If it is a real backend request (UUID id), route to the appropriate backend API
    const targetItem = requests.find((r) => r.id === id);
    const isBackendRequest = id.includes('-') && id.length > 20 && !id.startsWith('REQ-');
    if (isBackendRequest) {
      try {
        if (targetItem?.requestSource === 'stay_request') {
          await stayRequestApi.updateOwnerStayRequestStatus(id, status, adminNote);
        } else {
          await bookingApi.updateJoiningRequestStatus(id, status, adminNote, allotment);
        }
        return true;
      } catch (err: any) {
        console.warn('Failed to update request status:', err);
        await fetchJoiningRequests();
        const errStatus = err?.response?.status;
        const errMsg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          '';
        if (errStatus === 409 || /already.*(in|hostel|stay)/i.test(String(errMsg))) {
          Alert.alert(
            'Tenant Already in a Hostel',
            errMsg ||
              'Tenant is already in a hostel. Please vacate that hostel before booking or allocating another hostel.'
          );
        }
        return false;
      }
    }
    return true;
  };

  const reviewIdProof: TenantRequestsContextType['reviewIdProof'] = async (
    id,
    status,
    adminNote
  ) => {
    // 1. Optimistically update local state immediately
    setRequests((prev) => {
      const updated = prev.map((req) =>
        req.id === id
          ? {
              ...req,
              idProofStatus: status,
              idProofAdminNote: adminNote ?? req.idProofAdminNote,
              idProofReviewedAt: 'Just now',
            }
          : req
      );
      persist(updated);
      return updated;
    });

    // 2. If it is a real backend joining request, call backend review API
    const isBackendJoiningRequest = id.includes('-') && id.length > 20 && !id.startsWith('REQ-');
    if (isBackendJoiningRequest) {
      try {
        await bookingApi.reviewIdProof(id, { status, adminNote });
      } catch (err) {
        console.warn('Failed to review ID proof:', err);
        await fetchJoiningRequests();
      }
    }
  };

  const deleteRequest: TenantRequestsContextType['deleteRequest'] = (id) => {
    setRequests((prev) => {
      const updated = prev.filter((req) => req.id !== id);
      persist(updated);
      return updated;
    });
  };

  // Status counts (All, Pending, Approved, Rejected, Unread Pending)
  const counts = useMemo(() => {
    const all = requests.length;
    const pending = requests.filter((r) => r.status === 'Pending').length;
    const approved = requests.filter((r) => r.status === 'Approved').length;
    const rejected = requests.filter((r) => r.status === 'Rejected').length;
    const unreadPending = requests.filter((r) => r.status === 'Pending' && !r.isRead).length;
    return { all, pending, approved, rejected, unreadPending };
  }, [requests]);

  const markAllAsRead = useCallback(() => {
    let changed = false;
    setRequests((prev) => {
      const hasUnread = prev.some((r) => !r.isRead);
      if (!hasUnread) return prev;
      changed = true;
      const updated = prev.map((r) => {
        seenIdsRef.current.add(r.id);
        return r.isRead ? r : { ...r, isRead: true };
      });
      persist(updated);
      persistSeenIds(seenIdsRef.current);
      return updated;
    });
    if (!changed && requests.length > 0) {
      let added = false;
      requests.forEach((r) => {
        if (!seenIdsRef.current.has(r.id)) {
          seenIdsRef.current.add(r.id);
          added = true;
        }
      });
      if (added) persistSeenIds(seenIdsRef.current);
    }
  }, [requests, persistSeenIds]);

  // Request Type counts (All, New Tenant, Existing Tenant, Room Change, Tenant Shifting, Vacate Hostel)
  const typeCounts = useMemo(() => {
    const allRequests = requests.length;
    const newTenantJoining = requests.filter(
      (r) => r.type === 'New Tenant Joining' || r.category === 'New Tenant Joining'
    ).length;
    const existingTenant = requests.filter(
      (r) =>
        r.category === 'Existing Tenant' ||
        ['Room Change', 'Tenant Shifting', 'Vacate Hostel', 'Floor Change', 'Bed Change'].includes(r.type)
    ).length;
    const roomChange = requests.filter(
      (r) => r.type === 'Room Change' || r.type === 'Floor Change' || r.type === 'Bed Change'
    ).length;
    const tenantShifting = requests.filter((r) => r.type === 'Tenant Shifting').length;
    const vacateHostel = requests.filter((r) => r.type === 'Vacate Hostel' || (r.type as string) === 'Vacate').length;

    return {
      allRequests,
      newTenantJoining,
      existingTenant,
      roomChange,
      tenantShifting,
      vacateHostel,
    };
  }, [requests]);

  const value = {
    requests,
    counts,
    typeCounts,
    addRequest,
    updateRequestStatus,
    reviewIdProof,
    deleteRequest,
    refreshRequests: fetchJoiningRequests,
    markAllAsRead,
  };

  return (
    <TenantRequestsContext.Provider value={value}>
      {children}
    </TenantRequestsContext.Provider>
  );
};

export const useTenantRequests = () => {
  const context = useContext(TenantRequestsContext);
  if (!context) {
    throw new Error('useTenantRequests must be used within a TenantRequestsProvider');
  }
  return context;
};
