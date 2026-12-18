import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import {
  resolveBookedOrAllottedDetails,
  ResolvedAllottedBookingDetails,
} from '../allottedRoomUtils';
import { bookingApi } from '../../../../../../services/api/bookingApi';
import {
  stayRequestApi,
  doesApprovedVacateMatchStay,
} from '../../../../../../services/api/stayRequestApi';
import {
  findMatchingJoiningRequestForProperty,
  findMatchingVisitForProperty,
  getCachedMyJoiningRequests,
  getCachedMyScheduledVisits,
  hasLoadedMyJoiningRequests,
  hydrateTenantBookingCache,
  normalizeJoiningStatus,
  setCachedMyJoiningRequests,
  subscribeTenantBookingCache,
} from '../../../../../../services/api/tenantBookingCache';
import { tokenStorage } from '../../../../../../services/storage/tokenStorage';
import { useSilentLiveSync } from '../../../../../../hooks/useSilentLiveSync';

export interface UseHostelJoiningSyncParams {
  property: any;
  initialProp: any;
  initialCachedMatch: any;
  initialResolvedStatus: string;
  onAutoApplyBooked: (booked: ResolvedAllottedBookingDetails) => void;
}

export function useHostelJoiningSync({
  property,
  initialProp,
  initialCachedMatch,
  initialResolvedStatus,
  onAutoApplyBooked,
}: UseHostelJoiningSyncParams) {
  const [joiningRequest, setJoiningRequest] = useState<any>(initialCachedMatch);
  const [scheduledVisit, setScheduledVisit] = useState<any>(() =>
    findMatchingVisitForProperty(getCachedMyScheduledVisits(), initialProp)
  );
  const [requestStatus, setRequestStatus] = useState<string>(initialResolvedStatus);
  const [idProofStatus, setIdProofStatus] = useState<string>(
    initialCachedMatch?.idProofStatus || 'Not Submitted'
  );
  const [paymentStatus, setPaymentStatus] = useState<string>(
    initialCachedMatch?.paymentStatus || initialCachedMatch?.payment_status || 'Pending'
  );
  const [isBookingRequested, setIsBookingRequested] = useState<boolean>(
    initialResolvedStatus === 'Pending' || initialResolvedStatus === 'Approved'
  );
  const [otherActiveStay, setOtherActiveStay] = useState<any | null>(null);
  const [isResolvingRequest, setIsResolvingRequest] = useState<boolean>(
    () =>
      !initialCachedMatch &&
      initialResolvedStatus !== 'Pending' &&
      initialResolvedStatus !== 'Approved' &&
      !hasLoadedMyJoiningRequests()
  );

  const isFetchingRequestRef = React.useRef(false);
  const backendNoStayRef = React.useRef(false);
  const propertyRef = React.useRef(property);
  const joiningRequestRef = React.useRef(joiningRequest);
  const stayRequestsRef = React.useRef<any[]>([]);
  const onAutoApplyBookedRef = React.useRef(onAutoApplyBooked);

  useEffect(() => {
    propertyRef.current = property;
  }, [property]);

  useEffect(() => {
    joiningRequestRef.current = joiningRequest;
  }, [joiningRequest]);

  useEffect(() => {
    onAutoApplyBookedRef.current = onAutoApplyBooked;
  }, [onAutoApplyBooked]);

  const applyMatchedJoiningRequest = React.useCallback((matching: any, targetProperty?: any) => {
    const resolvedProp = targetProperty || propertyRef.current;
    const isVacatedStay =
      matching &&
      normalizeJoiningStatus(matching.status) === 'Approved' &&
      stayRequestsRef.current.some((v) =>
        doesApprovedVacateMatchStay(v, {
          propertyId: matching.propertyId || resolvedProp?.id || resolvedProp?.raw?.id,
          propertyName:
            matching.propertyName || resolvedProp?.title || resolvedProp?.name,
          createdAt: matching.createdAt || matching.created_at || null,
          createdAtIso: matching.createdAtIso || null,
          updatedAt: matching.updatedAt || matching.updated_at || null,
        })
      );

    if (matching && !isVacatedStay) {
      const normalizedStatus = normalizeJoiningStatus(matching.status) || matching.status;
      setJoiningRequest(matching);
      setRequestStatus(normalizedStatus);
      setIdProofStatus(matching.idProofStatus || 'Not Submitted');
      setPaymentStatus(matching.paymentStatus || matching.payment_status || 'Pending');
      const activeReq = normalizedStatus === 'Pending' || normalizedStatus === 'Approved';
      setIsBookingRequested(activeReq);
      if (activeReq) {
        const booked = resolveBookedOrAllottedDetails(
          targetProperty || propertyRef.current,
          matching
        );
        if (booked) {
          onAutoApplyBookedRef.current(booked);
        }
      }
    } else {
      setJoiningRequest(null);
      setRequestStatus('VACANT');
      setIdProofStatus('Not Submitted');
      setPaymentStatus('Pending');
      setIsBookingRequested(false);
    }
  }, []);

  const resolveOtherActiveStay = React.useCallback(
    (list: any[], matchedCurrent: any) => {
      if (!Array.isArray(list)) {
        setOtherActiveStay(null);
        return;
      }
      const other = list.find((r) => {
        if (normalizeJoiningStatus(r?.status) !== 'Approved') return false;
        if (matchedCurrent && String(r?.id || '') === String(matchedCurrent?.id || '')) {
          return false;
        }
        const vacated = stayRequestsRef.current.some((v) =>
          doesApprovedVacateMatchStay(
            v,
            {
              propertyId: r?.propertyId,
              propertyName: r?.propertyName || r?.hostelName,
              createdAt: r?.createdAt || r?.created_at || null,
              createdAtIso: r?.createdAtIso || null,
              updatedAt: r?.updatedAt || r?.updated_at || null,
            },
            { ignoreEffectiveDate: true }
          )
        );
        return !vacated;
      });
      setOtherActiveStay(other || null);
    },
    []
  );

  // Sync synchronously with cached joining requests / visits and hydrate persisted cache on mount
  useEffect(() => {
    let active = true;
    const syncFromCache = () => {
      if (!active) return;
      const currentProp = propertyRef.current;
      const cachedList = getCachedMyJoiningRequests();
      const effectiveList = backendNoStayRef.current
        ? cachedList.filter((r) => normalizeJoiningStatus(r?.status) !== 'Approved')
        : cachedList;
      const cachedMatch = findMatchingJoiningRequestForProperty(
        effectiveList,
        currentProp
      );
      const cachedVisit = findMatchingVisitForProperty(
        getCachedMyScheduledVisits(),
        currentProp
      );
      if (cachedMatch || hasLoadedMyJoiningRequests()) {
        applyMatchedJoiningRequest(cachedMatch, currentProp);
        if (backendNoStayRef.current) {
          setOtherActiveStay(null);
        } else {
          resolveOtherActiveStay(effectiveList, cachedMatch);
        }
        setIsResolvingRequest(false);
      }
      if (cachedVisit) {
        setScheduledVisit(cachedVisit);
      }
    };

    syncFromCache();

    (async () => {
      try {
        const rawStayCache = await AsyncStorage.getItem('@rennto:tenant_stay_requests_cache_v2');
        if (rawStayCache) {
          const parsedStay = JSON.parse(rawStayCache);
          if (Array.isArray(parsedStay)) {
            stayRequestsRef.current = parsedStay;
            syncFromCache();
          }
        }
      } catch {
        // ignore malformed stay cache
      }
    })();

    if (!hasLoadedMyJoiningRequests()) {
      (async () => {
        try {
          const [token, role] = await Promise.all([
            tokenStorage.getAccessToken('TENANT'),
            tokenStorage.getActiveRole(),
          ]);
          if (!token || (role && role !== 'TENANT')) {
            if (active) setIsResolvingRequest(false);
            return;
          }
          await hydrateTenantBookingCache();
          syncFromCache();
        } catch {
          if (active) setIsResolvingRequest(false);
        }
      })();
    }

    const unsubscribe = subscribeTenantBookingCache(syncFromCache);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [property?.id, applyMatchedJoiningRequest]);

  // Load active tenant joining request and visits for this property from backend in parallel
  const fetchActiveJoiningRequest = React.useCallback(async () => {
    const currentProp = propertyRef.current;
    if (isFetchingRequestRef.current) return;
    if (
      !currentProp?.id &&
      !currentProp?.propertyCode &&
      !currentProp?.raw?.id &&
      !currentProp?.title &&
      !currentProp?.name
    ) {
      return;
    }
    isFetchingRequestRef.current = true;

    try {
      const [joiningRes, visitRes, stayReqRes, activeStayRes] = await Promise.allSettled([
        bookingApi.getMyJoiningRequests(),
        bookingApi.getMyScheduledVisits(),
        stayRequestApi.getTenantStayRequests(),
        bookingApi.getMyStay(),
      ]);

      const backendHasNoActiveStay =
        activeStayRes.status === 'fulfilled' &&
        activeStayRes.value?.data?.data?.hasActiveStay === false &&
        !activeStayRes.value?.data?.data?.stay;

      backendNoStayRef.current = backendHasNoActiveStay;
      if (backendHasNoActiveStay) {
        AsyncStorage.removeItem('@tenant_active_stay').catch(() => {});
      }

      if (stayReqRes.status === 'fulfilled') {
        const rawStay = stayReqRes.value?.data?.data ?? stayReqRes.value?.data;
        if (Array.isArray(rawStay)) {
          stayRequestsRef.current = rawStay;
          AsyncStorage.setItem('@rennto:tenant_stay_requests_cache_v2', JSON.stringify(rawStay)).catch(
            () => {}
          );
        }
      }

      if (joiningRes.status === 'fulfilled') {
        const list = joiningRes.value?.data?.data || joiningRes.value?.data;
        if (Array.isArray(list)) {
          setCachedMyJoiningRequests(list);
          const matching = findMatchingJoiningRequestForProperty(list, propertyRef.current);
          applyMatchedJoiningRequest(matching);
          resolveOtherActiveStay(list, matching);
        }
      } else if (backendHasNoActiveStay) {
        setOtherActiveStay(null);
      }

      if (visitRes.status === 'fulfilled') {
        const visitList = visitRes.value?.data?.data || visitRes.value?.data;
        if (Array.isArray(visitList)) {
          setScheduledVisit(findMatchingVisitForProperty(visitList, propertyRef.current));
        }
      }
    } catch {
      // Fallback gracefully
    } finally {
      isFetchingRequestRef.current = false;
      setIsResolvingRequest(false);
    }
  }, [applyMatchedJoiningRequest]);

  const isFocused = useIsFocused();

  // WhatsApp-style silent live sync: checks gently every 8 seconds while actively viewing this hostel
  // Live-updates button state (Pending -> Upload ID Proof -> Move-in Ready) with 0 disturbance
  useSilentLiveSync({
    fetcher: fetchActiveJoiningRequest,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'TENANT',
    enabled: true,
  });

  return {
    joiningRequest,
    setJoiningRequest,
    joiningRequestRef,
    scheduledVisit,
    requestStatus,
    setRequestStatus,
    idProofStatus,
    setIdProofStatus,
    paymentStatus,
    isBookingRequested,
    setIsBookingRequested,
    otherActiveStay,
    isResolvingRequest,
    fetchActiveJoiningRequest,
  };
}
