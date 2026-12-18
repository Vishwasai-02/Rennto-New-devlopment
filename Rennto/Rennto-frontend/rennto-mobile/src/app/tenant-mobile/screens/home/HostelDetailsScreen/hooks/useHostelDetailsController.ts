import React, { useState, useEffect } from 'react';
import { PropertyItem } from '../../types';
import { propertyApi } from '../../../../../../services/api/propertyApi';
import { mapApiPropertyToItem } from '../../TenantHomeScreen/propertyMapper';
import {
  SharingType,
  extractSharingPlansFromProperty,
  resolveHostelHeaderImages,
  checkPropertyHasAc,
  checkPropertyHasNonAc,
  filterRoomPlansByAc,
  extractPropertyFloors,
  getFloorRooms,
  isRoomAc,
  extractRoomSharingCount,
} from '../hostel.data';
import {
  resolveBookedOrAllottedDetails,
  ResolvedAllottedBookingDetails,
} from '../allottedRoomUtils';
import {
  findMatchingJoiningRequestForProperty,
  getCachedMyJoiningRequests,
  normalizeJoiningStatus,
} from '../../../../../../services/api/tenantBookingCache';
import { useHostelDetailsActions } from './useHostelDetailsActions';
import { useHostelJoiningSync } from './useHostelJoiningSync';

export interface UseHostelDetailsControllerParams {
  propProperty?: PropertyItem;
  onBack?: () => void;
  navigation?: any;
  route?: any;
  initialStatus?: string;
  initialMode?: 'booking' | 'selectRoomBed';
}

export function useHostelDetailsController({
  propProperty,
  onBack,
  navigation,
  route,
  initialStatus,
  initialMode = 'booking',
}: UseHostelDetailsControllerParams) {
  const initialProp = propProperty || route?.params?.property;
  const [property, setProperty] = useState<PropertyItem | any>(initialProp);

  useEffect(() => {
    if (propProperty || route?.params?.property) {
      setProperty(propProperty || route?.params?.property);
    }
  }, [propProperty, route?.params?.property]);

  const acExtraCharge =
    Number(property?.acExtraCharge) ||
    Number(property?.raw?.acExtraCharge) ||
    Number(property?.acCharges) ||
    Number(property?.raw?.acCharges) ||
    Number(property?.raw?.ac_extra_charge) ||
    Number(property?.raw?.acCost) ||
    0;

  const baseRentNumber =
    Number(property?.basicRent) ||
    Number(property?.raw?.basicRent) ||
    Number(property?.raw?.basic_rent) ||
    (property?.priceValue ? Number(property.priceValue) : 9999);

  const securityDepositAmount =
    property?.securityDeposit ||
    property?.raw?.security_deposit ||
    property?.raw?.depositAmount ||
    property?.raw?.deposit;

  const roomPlans = React.useMemo(
    () => extractSharingPlansFromProperty(property, baseRentNumber, acExtraCharge),
    [property, baseRentNumber, acExtraCharge]
  );

  const initialCachedMatch = React.useMemo(
    () => findMatchingJoiningRequestForProperty(getCachedMyJoiningRequests(), initialProp),
    // Seed initial state synchronously on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialBookedDetails = React.useMemo(
    () => resolveBookedOrAllottedDetails(initialProp, initialCachedMatch),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const propertyHasAc = React.useMemo(() => checkPropertyHasAc(property), [property]);
  const propertyHasNonAc = React.useMemo(() => checkPropertyHasNonAc(property), [property]);

  const [isAcSelectedState, setIsAcSelected] = useState(() =>
    initialBookedDetails
      ? initialBookedDetails.isAc
      : checkPropertyHasAc(initialProp) && !checkPropertyHasNonAc(initialProp)
  );
  const isAcSelected = propertyHasAc && (!propertyHasNonAc || isAcSelectedState);

  const visibleRoomPlans = React.useMemo(
    () => filterRoomPlansByAc(roomPlans, isAcSelected),
    [roomPlans, isAcSelected]
  );

  const [selectedSharingState, setSelectedSharing] = useState<SharingType>(
    (initialBookedDetails?.sharing as SharingType) ||
      visibleRoomPlans[0]?.id ||
      roomPlans[0]?.id ||
      '2 Sharing'
  );
  const selectedSharing =
    visibleRoomPlans.length > 0 && !visibleRoomPlans.some((p) => p.id === selectedSharingState)
      ? visibleRoomPlans[0].id
      : selectedSharingState;

  const initialResolvedStatus =
    normalizeJoiningStatus(initialCachedMatch?.status) ||
    normalizeJoiningStatus(initialStatus) ||
    property?.status ||
    'VACANT';

  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [isTenantTypeModalOpen, setIsTenantTypeModalOpen] = useState(false);
  const [isNewTenantModalOpen, setIsNewTenantModalOpen] = useState(false);
  const [isExistingTenantModalOpen, setIsExistingTenantModalOpen] = useState(false);
  const [isIdProofModalOpen, setIsIdProofModalOpen] = useState(false);
  const [isMoveInPaymentModalOpen, setIsMoveInPaymentModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('Tomorrow');
  const [selectedSlot, setSelectedSlot] = useState('Evening (5 - 8 PM)');
  const [currentMode] = useState<'booking' | 'selectRoomBed'>(initialMode || 'booking');

  const hasManualPlanInteractionRef = React.useRef(false);

  const handleAutoApplyBooked = React.useCallback((booked: ResolvedAllottedBookingDetails) => {
    if (!hasManualPlanInteractionRef.current) {
      setIsAcSelected(booked.isAc);
      if (booked.sharing) setSelectedSharing(booked.sharing as SharingType);
    }
  }, []);

  const {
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
  } = useHostelJoiningSync({
    property,
    initialProp,
    initialCachedMatch,
    initialResolvedStatus,
    onAutoApplyBooked: handleAutoApplyBooked,
  });

  useEffect(() => {
    const propId =
      property?.id ||
      property?.propertyCode ||
      property?.raw?.id ||
      property?.raw?.property_code ||
      property?.raw?.propertyCode;
    if (!propId) return;

    let isMounted = true;
    async function loadFreshPropertyDetails() {
      try {
        const res = await propertyApi.detail(String(propId));
        const backendData = res?.data?.data || res?.data;
        if (backendData && isMounted) {
          const mapped = mapApiPropertyToItem(backendData);
          setProperty(mapped);
          if (joiningRequestRef.current && !hasManualPlanInteractionRef.current) {
            const booked = resolveBookedOrAllottedDetails(mapped, joiningRequestRef.current);
            if (booked) {
              setIsAcSelected(booked.isAc);
              if (booked.sharing) setSelectedSharing(booked.sharing as SharingType);
            }
          }
        }
      } catch {
        // Fallback gracefully to existing property item
      }
    }

    loadFreshPropertyDetails();
    return () => {
      isMounted = false;
    };
  }, [
    property?.id,
    property?.propertyCode,
    property?.raw?.id,
    property?.raw?.property_code,
    property?.raw?.propertyCode,
    joiningRequestRef,
  ]);

  const handleManualSelectSharing = React.useCallback((sharing: SharingType) => {
    hasManualPlanInteractionRef.current = true;
    setSelectedSharing(sharing);
  }, []);

  const handleManualToggleAc = React.useCallback((ac: boolean) => {
    hasManualPlanInteractionRef.current = true;
    setIsAcSelected(ac);
  }, []);

  const activePlan =
    visibleRoomPlans.find((p) => p.id === selectedSharing) ||
    visibleRoomPlans[0] ||
    roomPlans[0];
  const currentMonthlyPrice = isAcSelected ? activePlan.acPrice : activePlan.basePrice;

  const bookedRoomDetails = React.useMemo(
    () => resolveBookedOrAllottedDetails(property, joiningRequest),
    [property, joiningRequest]
  );

  const sharingTypesText = React.useMemo(() => {
    if (roomPlans && roomPlans.length > 0) {
      const counts = roomPlans
        .map((p) => {
          const m = p.id.match(/\d+/);
          return m ? m[0] : '';
        })
        .filter(Boolean)
        .reverse();
      if (counts.length > 0) {
        return `${counts.join(', ')} Sharing`;
      }
    }
    return '1, 2, 3 Sharing';
  }, [roomPlans]);

  const title = property?.title || 'Executive Luxury PG & Hostel';
  const address = property?.address || 'Madhapur, Hyderabad, Telangana, India';

  const isFullyOccupied = React.useMemo(() => {
    const rawFloors = extractPropertyFloors(property);
    if (rawFloors.length === 0) return false;

    const selectedCountMatch = String(selectedSharing).match(/\d+/);
    const selectedCount = selectedCountMatch ? parseInt(selectedCountMatch[0], 10) : 0;

    let matchingRoomsCount = 0;
    let totalVacantInMatching = 0;

    for (const fl of rawFloors) {
      const rooms = getFloorRooms(fl);
      for (const rm of rooms) {
        if (!rm) continue;
        if (isRoomAc(rm) !== isAcSelected) continue;

        const rmCount = extractRoomSharingCount(rm);
        const sharingStr = String(rm.sharing || rm.sharingType || '');
        const isMatch =
          selectedCount > 0 && rmCount > 0
            ? rmCount === selectedCount
            : sharingStr.trim().toLowerCase() === selectedSharing.trim().toLowerCase();

        if (isMatch) {
          matchingRoomsCount++;
          const tenantsList = Array.isArray(rm.tenants) ? rm.tenants : [];
          const tenantsCount = tenantsList.length || Number(rm.occupiedBeds || 0);
          const totalBedCount = Number(
            rm.bedCount ||
            (Array.isArray(rm.beds) ? rm.beds.length : typeof rm.beds === 'number' ? rm.beds : 0) ||
            rmCount ||
            1
          );
          const vacant = Math.max(0, totalBedCount - tenantsCount);
          totalVacantInMatching += vacant;
        }
      }
    }

    return matchingRoomsCount > 0 && totalVacantInMatching === 0;
  }, [property, selectedSharing, isAcSelected]);

  const headerImages = React.useMemo(() => resolveHostelHeaderImages(property), [property]);

  const actions = useHostelDetailsActions({
    navigation,
    onBack,
    title,
    property,
    joiningRequest,
    currentMonthlyPrice,
    selectedSharing,
    isAcSelected,
    fetchActiveJoiningRequest,
    setIsBookingRequested,
    setRequestStatus,
    setJoiningRequest,
    setIdProofStatus,
    setIsVisitModalOpen,
    setIsTenantTypeModalOpen,
    setIsNewTenantModalOpen,
    setIsExistingTenantModalOpen,
    setIsIdProofModalOpen,
    setIsMoveInPaymentModalOpen,
  });

  return {
    property,
    acExtraCharge,
    baseRentNumber,
    securityDepositAmount,
    roomPlans,
    propertyHasAc,
    propertyHasNonAc,
    isAcSelected,
    selectedSharing,
    handleManualSelectSharing,
    handleManualToggleAc,
    isVisitModalOpen,
    setIsVisitModalOpen,
    isTenantTypeModalOpen,
    setIsTenantTypeModalOpen,
    isNewTenantModalOpen,
    setIsNewTenantModalOpen,
    isExistingTenantModalOpen,
    setIsExistingTenantModalOpen,
    isIdProofModalOpen,
    setIsIdProofModalOpen,
    isMoveInPaymentModalOpen,
    setIsMoveInPaymentModalOpen,
    joiningRequest,
    scheduledVisit,
    requestStatus,
    idProofStatus,
    paymentStatus,
    isBookingRequested,
    otherActiveStay,
    isResolvingRequest,
    selectedDate,
    setSelectedDate,
    selectedSlot,
    setSelectedSlot,
    currentMode,
    currentMonthlyPrice,
    bookedRoomDetails,
    sharingTypesText,
    title,
    address,
    isFullyOccupied,
    headerImages,
    ...actions,
  };
}
