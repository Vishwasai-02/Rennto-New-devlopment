import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, Linking } from 'react-native';
import { translateText } from '../../../../utils/LanguageContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { bookingApi } from '../../../../services/api/bookingApi';
import {
  stayRequestApi,
  doesApprovedVacateMatchStay,
} from '../../../../services/api/stayRequestApi';
import { announcementApi } from '../../../../services/api/announcementApi';
import { useSilentLiveSync } from '../../../../hooks/useSilentLiveSync';
import { getCachedPropertyList } from '../home/TenantHomeScreen/propertyMapper';
import { calculateDueDateFromCheckIn } from './utils/stayDateUtils';
import {
  enrichStayCandidateWithProperty,
  mapActiveStayDetails,
  normalizeLocalStayDetails,
} from './utils/resolveStayDetails';

export interface StayAnnouncementItem {
  id: string;
  tag: string;
  time?: string;
  title: string;
  body: string;
  issuer: string;
}

function mapAnnouncementItem(item: any): StayAnnouncementItem | null {
  if (!item || !item.title || !item.message) return null;
  const annId = String(item.id || `${item.title}-${item.createdAt || ''}`);
  let timeLabel = '';
  if (item.createdAt) {
    const dt = new Date(item.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      timeLabel = dt.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }
  return {
    id: annId,
    tag: item.category || 'Notice',
    time: timeLabel || undefined,
    title: item.title,
    body: item.message,
    issuer: item.ownerName || item.propertyName || 'Property Owner',
  };
}

export interface VacateNoticeBannerData {
  id: string;
  propertyName: string;
  effectiveDate?: string;
  hasPaidRent: boolean;
  paidAmount: number;
  daysStayed?: number;
  adminNote?: string;
}

function computeDaysStayed(startRaw?: string | null, endRaw?: string | null): number | undefined {
  if (!startRaw) return undefined;
  const startMs = Date.parse(String(startRaw));
  if (Number.isNaN(startMs)) return undefined;
  const endMs = endRaw && !Number.isNaN(Date.parse(String(endRaw))) ? Date.parse(String(endRaw)) : Date.now();
  const diffDays = Math.max(1, Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24)));
  return diffDays;
}

function buildVacateNoticeBanner(
  stayRequestsList: any[],
  stayList: any[],
  activeCandidate?: any
): VacateNoticeBannerData | null {
  if (!Array.isArray(stayRequestsList) || stayRequestsList.length === 0) return null;
  const approvedVacate = stayRequestsList.find((v: any) => {
    const st = String(v?.status || '').toLowerCase();
    const rt = String(v?.requestType || v?.type || '').toLowerCase();
    return (st === 'approved' || st === 'accepted') && rt.includes('vacat');
  });
  if (!approvedVacate) return null;

  const refStay =
    activeCandidate || (Array.isArray(stayList) && stayList.length > 0 ? stayList[0] : null);

  if (!refStay || refStay.status === 'Rejected') return null;

  if (
    !doesApprovedVacateMatchStay(
      approvedVacate,
      {
        propertyId: refStay.propertyId,
        propertyName: refStay.propertyName || refStay.hostelName,
        createdAt: refStay.createdAt || refStay.created_at || null,
        createdAtIso: refStay.createdAtIso || null,
        updatedAt: refStay.updatedAt || refStay.updated_at || null,
      },
      { ignoreEffectiveDate: true }
    )
  ) {
    return null;
  }

  const paidAmt = Number(refStay.paidAmount || 0);
  const pStatus = String(refStay.paymentStatus || '').toLowerCase();
  const hasPaidRent =
    paidAmt > 0 ||
    pStatus === 'fully paid' ||
    pStatus === 'advance paid' ||
    pStatus === 'refund initiated' ||
    pStatus === 'refund completed';

  const daysStayed = computeDaysStayed(
    refStay.paidAt || refStay.checkInDate || refStay.createdAtIso || refStay.createdAt,
    approvedVacate.effectiveDate
  );

  return {
    id: String(approvedVacate.id || ''),
    propertyName: String(approvedVacate.propertyName || refStay.propertyName || refStay.hostelName || ''),
    effectiveDate: approvedVacate.effectiveDate ? String(approvedVacate.effectiveDate) : undefined,
    hasPaidRent,
    paidAmount: paidAmt,
    daysStayed,
    adminNote: approvedVacate.adminNote || approvedVacate.ownerNote || undefined,
  };
}

export function useTenantStayScreen(navigation: any) {
  const isFocused = useIsFocused();
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [announcementsExpanded, setAnnouncementsExpanded] = useState(false);

  // Active Stay State (retrieved from real check-in / booking)
  const [stayDetails, setStayDetails] = useState<any | null>(null);
  const [advanceStayRequest, setAdvanceStayRequest] = useState<any | null>(null);
  const [awaitingAllotmentRequest, setAwaitingAllotmentRequest] = useState<any | null>(null);
  const [refundNoticeRequest, setRefundNoticeRequest] = useState<any | null>(null);
  const [vacateNoticeBanner, setVacateNoticeBanner] = useState<VacateNoticeBannerData | null>(null);
  const [announcement, setAnnouncement] = useState<StayAnnouncementItem | null>(null);
  const [announcements, setAnnouncements] = useState<StayAnnouncementItem[]>([]);
  const lastAnnouncementIdRef = useRef<string | null>(null);
  const propertyCacheRef = useRef<Record<string, any>>({});

  const loadStayAnnouncement = useCallback(
    async (propertyId?: string, propertyCode?: string, fallbackLocalAnnouncement?: any) => {
      try {
        let rawList: any[] = [];
        try {
          const res = await announcementApi.getTenantAnnouncements();
          const list = res?.data?.data;
          if (Array.isArray(list) && list.length > 0) {
            rawList = list;
          }
        } catch {
          // Fall back to local property announcement cache below
        }

        if (rawList.length === 0) {
          const candidateKeys = Array.from(
            new Set([propertyId, propertyCode].filter(Boolean).map((v) => String(v).trim()))
          );
          for (const pid of candidateKeys) {
            try {
              const rawLocal = await AsyncStorage.getItem(
                `@rennto_property_announcements_${pid}`
              );
              if (rawLocal) {
                const parsed = JSON.parse(rawLocal);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  rawList = parsed;
                  break;
                }
              }
            } catch {}
          }
        }

        const mappedList = rawList
          .map(mapAnnouncementItem)
          .filter((item): item is StayAnnouncementItem => item !== null);

        if (mappedList.length > 0) {
          const latest = mappedList[0];
          if (lastAnnouncementIdRef.current !== latest.id) {
            lastAnnouncementIdRef.current = latest.id;
            setAnnouncementDismissed(false);
          }
          setAnnouncement(latest);
          setAnnouncements(mappedList);
        } else if (fallbackLocalAnnouncement) {
          setAnnouncement(fallbackLocalAnnouncement);
          setAnnouncements([fallbackLocalAnnouncement]);
        } else {
          setAnnouncement(null);
          setAnnouncements([]);
          setAnnouncementsExpanded(false);
        }
      } catch {
        // Keep existing announcement state on transient errors
      }
    },
    []
  );

  const fetchActiveStay = useCallback(async () => {
    try {
      // 1. Check local manual active stay first (if any)
      let localStay = null;
      try {
        const raw = await AsyncStorage.getItem('@tenant_active_stay');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.hostelName || parsed.propertyName || parsed.title)) {
            localStay = parsed;
          }
        }
      } catch {}

      // 2. Query dedicated /tenants/me/stay API, with fallback to joining requests
      let activeStayData: any = null;
      let backendConfirmedNoStay = false;
      try {
        const stayRes = await bookingApi.getMyStay();
        if (stayRes?.data?.data?.hasActiveStay && stayRes?.data?.data?.stay) {
          activeStayData = stayRes.data.data.stay;
        } else if (stayRes?.data?.hasActiveStay && stayRes?.data?.stay) {
          activeStayData = stayRes.data.stay;
        } else if (
          stayRes?.data?.data?.hasActiveStay === false &&
          !stayRes?.data?.data?.stay
        ) {
          backendConfirmedNoStay = true;
          localStay = null;
          AsyncStorage.removeItem('@tenant_active_stay').catch(() => {});
        }
      } catch {}

      // 3. Fallback or query full joining requests list & stay requests (for approved vacates)
      let serverList: any[] = [];
      let stayRequestsList: any[] = [];
      try {
        const [joiningRes, stayReqRes] = await Promise.allSettled([
          bookingApi.getMyJoiningRequests(),
          stayRequestApi.getTenantStayRequests(),
        ]);
        if (joiningRes.status === 'fulfilled') {
          serverList = joiningRes.value?.data?.data || joiningRes.value?.data || [];
        }
        if (stayReqRes.status === 'fulfilled') {
          const rawStay = stayReqRes.value?.data?.data ?? stayReqRes.value?.data;
          if (Array.isArray(rawStay)) stayRequestsList = rawStay;
        }
      } catch {}

      // 1. Identify Candidate Request:
      // Priority 1: Backend verified active stay data from /tenants/me/stay
      // Priority 2: Most recent Approved request from serverList
      // Priority 3: Most recent Pending request from serverList
      const sortedServerList = Array.isArray(serverList)
        ? [...serverList].sort((a, b) => {
            const timeA = new Date(
              a.updatedAt || a.updated_at || a.createdAt || a.created_at || 0
            ).getTime();
            const timeB = new Date(
              b.updatedAt || b.updated_at || b.createdAt || b.created_at || 0
            ).getTime();
            return timeB - timeA;
          })
        : [];

      const approvedFromList = sortedServerList.find(
        (r: any) =>
          r.status === 'Approved' ||
          (r.status !== 'Withdrawn' &&
            r.status !== 'Rejected' &&
            r.paymentStatus === 'Fully Paid')
      );
      const pendingFromList = sortedServerList.find(
        (r: any) => r.status === 'Pending'
      );

      const candidate = activeStayData || approvedFromList || pendingFromList || null;
      const computedVacateBanner = buildVacateNoticeBanner(
        stayRequestsList,
        sortedServerList,
        candidate
      );

      if (candidate) {
        const isVacatedByNotice = stayRequestsList.some((v) =>
          doesApprovedVacateMatchStay(v, {
            propertyId: candidate.propertyId,
            propertyName: candidate.propertyName || candidate.hostelName,
            createdAt: candidate.createdAt || candidate.created_at || null,
            createdAtIso: candidate.createdAtIso || null,
            updatedAt: candidate.updatedAt || candidate.updated_at || null,
          })
        );
        if (isVacatedByNotice) {
          AsyncStorage.removeItem('@tenant_active_stay').catch(() => {});
          setStayDetails(null);
          setAwaitingAllotmentRequest(null);
          setAdvanceStayRequest(null);
          setRefundNoticeRequest(null);
          setVacateNoticeBanner(computedVacateBanner);
          setIsLoading(false);
          return;
        }

        const enrichedCandidate = await enrichStayCandidateWithProperty(
          candidate,
          propertyCacheRef.current
        );
        const isApproved = enrichedCandidate.status === 'Approved';
        const hasAllottedRoom = Boolean(
          isApproved &&
            (enrichedCandidate.roomNumber ||
              enrichedCandidate.currentRoom ||
              enrichedCandidate.bedNumber ||
              enrichedCandidate.currentBed)
        );

        // If the request is pending approval or room allotment has not been approved by owner:
        if (!isApproved || !hasAllottedRoom) {
          setStayDetails(null);
          setRefundNoticeRequest(null);
          if (
            isApproved &&
            (enrichedCandidate.paymentStatus === 'Advance Paid' ||
              enrichedCandidate.paymentType === 'Advance') &&
            enrichedCandidate.paymentStatus !== 'Fully Paid'
          ) {
            setAdvanceStayRequest(enrichedCandidate);
            setAwaitingAllotmentRequest(null);
          } else {
            setAdvanceStayRequest(null);
            setAwaitingAllotmentRequest(enrichedCandidate);
          }
          setIsLoading(false);
          return;
        }

        // Room is approved and allotted by owner -> Show active My Stay
        setAwaitingAllotmentRequest(null);
        setAdvanceStayRequest(null);
        setRefundNoticeRequest(null);
        setVacateNoticeBanner(computedVacateBanner);
        setStayDetails(mapActiveStayDetails(enrichedCandidate));
        await loadStayAnnouncement(
          enrichedCandidate.propertyId,
          enrichedCandidate.propertyCode
        );
        setIsLoading(false);
        return;
      }

      if (Array.isArray(serverList) && serverList.length > 0) {
        // Check if tenant paid Advance/Token but not full payment yet
        const advancePaid = serverList.find(
          (r: any) =>
            r.status !== 'Withdrawn' &&
            r.status !== 'Rejected' &&
            (r.paymentStatus === 'Advance Paid' ||
              (r.status === 'Approved' && r.paymentType === 'Advance'))
        );

        if (advancePaid) {
          const enrichedAdvance = await enrichStayCandidateWithProperty(
            advancePaid,
            propertyCacheRef.current
          );
          setStayDetails(null);
          setAdvanceStayRequest(enrichedAdvance);
          setAwaitingAllotmentRequest(null);
          setRefundNoticeRequest(null);
          setIsLoading(false);
          return;
        }

        // Show only one notice based on the tenant's most recent stay/request
        const latestRequest = sortedServerList[0];
        if (latestRequest?.status === 'Rejected') {
          AsyncStorage.removeItem('@tenant_active_stay').catch(() => {});
          setStayDetails(null);
          setAdvanceStayRequest(null);
          setAwaitingAllotmentRequest(null);
          setAnnouncement(null);
          setVacateNoticeBanner(null);
          setRefundNoticeRequest(latestRequest);
          setIsLoading(false);
          return;
        } else if (computedVacateBanner) {
          setVacateNoticeBanner(computedVacateBanner);
          setRefundNoticeRequest(null);
        } else {
          setVacateNoticeBanner(null);
          setRefundNoticeRequest(null);
        }
      }

      if (localStay && !backendConfirmedNoStay) {
        setStayDetails(normalizeLocalStayDetails(localStay));
        setAdvanceStayRequest(null);
        setAwaitingAllotmentRequest(null);
        setRefundNoticeRequest(null);
        await loadStayAnnouncement(
          localStay.propertyId,
          localStay.propertyCode,
          localStay.announcement
        );
      } else {
        setStayDetails(null);
        setAdvanceStayRequest(null);
        setAwaitingAllotmentRequest(null);
        setAnnouncement(null);
      }
    } catch {
      setStayDetails(null);
      setAdvanceStayRequest(null);
      setAwaitingAllotmentRequest(null);
      setAnnouncement(null);
      setRefundNoticeRequest(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveStay();
  }, [fetchActiveStay]);

  useFocusEffect(
    useCallback(() => {
      fetchActiveStay();
    }, [fetchActiveStay])
  );

  // Universal WhatsApp-style live background sync for Stay Tab
  useSilentLiveSync({
    fetcher: fetchActiveStay,
    intervalMs: 8000,
    isFocused,
    requiredRole: 'TENANT',
    enabled: true,
  });

  const rawCheckIn = stayDetails?.checkInDate || 'Immediate';
  const fallbackDueDate = calculateDueDateFromCheckIn(rawCheckIn, false);
  const payment = stayDetails?.payment || {
    monthlyRent: stayDetails?.monthlyRent || stayDetails?.rent || 0,
    dueDate: fallbackDueDate.dueDateFormatted,
    dueDays: fallbackDueDate.dueDaysNotice,
    baseRent: stayDetails?.baseRent || stayDetails?.monthlyRent || 0,
    maintenance: 0,
    isFullyPaid: false,
    remainingBalance: stayDetails?.monthlyRent || 0,
    paidAmount: 0,
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchActiveStay();
    setRefreshing(false);
  };

  const handleCallWarden = () => {
    if (!stayDetails?.wardenPhone) return;
    Linking.openURL(`tel:${stayDetails.wardenPhone}`).catch(() => {
      Alert.alert(
        translateText('dial_warden_title'),
        translateText('phone_number_value', { phone: stayDetails.wardenPhone })
      );
    });
  };

  const handleWhatsAppWarden = () => {
    if (!stayDetails?.wardenPhone) return;
    const cleanPhone = stayDetails.wardenPhone.replace(/\D/g, '');
    const msg = translateText('whatsapp_warden_greeting', {
      room: stayDetails.roomNumber || '',
      bed: stayDetails.bedNumber || '',
    });
    const url = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(msg)}`;
    Linking.openURL(url).catch(() => {
      Alert.alert(translateText('whatsapp_label'), translateText('could_not_open_whatsapp'));
    });
  };

  const handlePayRentNow = () => {
    if (navigation?.navigate) {
      const raw = stayDetails?.rawRequest || {};
      const rem =
        payment?.remainingBalance !== undefined && payment?.remainingBalance > 0
          ? payment.remainingBalance
          : payment?.monthlyRent || 0;
      const targetParams = {
        propertyName: stayDetails?.hostelName || stayDetails?.title || 'Hostel Stay',
        rent: payment?.monthlyRent || 0,
        amount: rem,
        paymentType: 'Full',
        requestId: String(raw.id || ''),
        ownerName: stayDetails?.wardenName || 'Property Owner',
        ownerPhone: stayDetails?.wardenPhone || '',
        upiId: raw.upiId || '',
        roomInfo: [stayDetails?.roomNumber, stayDetails?.sharingType]
          .filter(Boolean)
          .join(' • '),
        isMoveIn: true,
      };
      try {
        navigation.navigate('TenantPayment', targetParams);
      } catch {
        navigation.navigate('TenantPayments', targetParams);
      }
    }
  };

  const handlePayRemaining = (req: any, remaining: number, monthlyRent: number) => {
    if (navigation?.navigate) {
      navigation.navigate('TenantPayment', {
        propertyName: req.propertyName || 'Hostel Stay',
        rent: monthlyRent,
        amount: remaining,
        paymentType: 'Full',
        requestId: String(req.id || ''),
        ownerName: req.ownerName || 'Property Owner',
        ownerPhone: req.phone || req.ownerMobile || '',
        upiId: req.upiId || '',
        roomInfo: `${req.sharing || 'Standard'} (${req.roomAcType || 'Non-AC'})`,
        isMoveIn: true,
      });
    }
  };

  const handleExploreHostels = () => {
    if (navigation?.navigate) {
      const cached = getCachedPropertyList();
      try {
        navigation.navigate('Home', {
          screen: 'Hostels',
          params: { properties: cached },
        });
      } catch {
        try {
          navigation.navigate('Hostels', { properties: cached });
        } catch {
          navigation.navigate('Home');
        }
      }
    }
  };

  return {
    refreshing,
    isLoading,
    announcementDismissed,
    setAnnouncementDismissed,
    announcementsExpanded,
    setAnnouncementsExpanded,
    stayDetails,
    advanceStayRequest,
    awaitingAllotmentRequest,
    refundNoticeRequest,
    vacateNoticeBanner,
    announcement,
    announcements,
    payment,
    onRefresh,
    handleCallWarden,
    handleWhatsAppWarden,
    handlePayRentNow,
    handlePayRemaining,
    handleExploreHostels,
  };
}
