import React, { useState } from 'react';
import { Alert } from 'react-native';
import { SharingType, RoomPlan, ROOM_PLANS, filterRoomPlansByAc } from '../hostel.data';
import { bookingApi } from '../../../../../../services/api/bookingApi';
import {
  formatDateToDDMMYYYY,
  formatLocalDate,
  validateNewTenantDate,
} from './bookingDateUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../../utils/translations/domainLabels';

export interface UseNewTenantModalParams {
  onClose: () => void;
  propertyTitle: string;
  selectedSharing: SharingType;
  isAcSelected: boolean;
  hasAcSupport?: boolean;
  hasNonAcSupport?: boolean;
  monthlyPrice: number;
  availablePlans?: RoomPlan[];
  propertyId?: string;
  property?: any;
  onSubmitSuccess?: (createdRequest?: any) => void;
  isFullyOccupied?: boolean;
}

export function useNewTenantModal({
  onClose,
  propertyTitle,
  selectedSharing,
  isAcSelected,
  hasAcSupport = true,
  hasNonAcSupport = true,
  monthlyPrice,
  availablePlans,
  propertyId,
  property,
  onSubmitSuccess,
  isFullyOccupied = false,
}: UseNewTenantModalParams) {
  const { t } = useLanguage();
  // Use real backend plans if provided, otherwise fallback to ROOM_PLANS
  const rawPlans = availablePlans && availablePlans.length > 0 ? availablePlans : ROOM_PLANS;
  const effectiveAcSupport = hasAcSupport !== false && rawPlans.some((p) => p.hasAc !== false);
  const effectiveNonAcSupport = hasNonAcSupport !== false && rawPlans.some((p) => p.hasNonAc !== false);

  const [acModeOverride, setAcModeOverride] = useState<boolean | null>(null);
  const rawAcMode = acModeOverride !== null ? acModeOverride : isAcSelected;
  const acMode = !effectiveAcSupport
    ? false
    : !effectiveNonAcSupport
      ? true
      : rawAcMode;

  // Filter plans strictly according to AC or Non-AC category selection
  const plans = React.useMemo(
    () => filterRoomPlansByAc(rawPlans, acMode),
    [rawPlans, acMode]
  );

  const todayDate = formatLocalDate(new Date());
  const tomorrowDate = formatLocalDate(new Date(Date.now() + 86400000));
  const in3DaysDate = formatLocalDate(new Date(Date.now() + 3 * 86400000));
  const nextWeekDate = formatLocalDate(new Date(Date.now() + 7 * 86400000));

  const [checkInDate, setCheckInDate] = useState(tomorrowDate);
  const [sharingOverride, setSharingOverride] = useState<SharingType | null>(null);
  const candidateSharing = sharingOverride ?? selectedSharing;
  const sharingPreference =
    plans.length > 0 && !plans.some((p) => p.id === candidateSharing)
      ? plans[0].id
      : candidateSharing;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleModalClose = () => {
    setAcModeOverride(null);
    setSharingOverride(null);
    onClose();
  };

  // Live date validation check
  const dateValidation = React.useMemo(
    () => validateNewTenantDate(checkInDate, t),
    [checkInDate, t]
  );

  const quickDates = [
    { label: t('today'), date: todayDate },
    { label: t('tomorrow'), date: tomorrowDate },
    { label: t('in_3_days'), date: in3DaysDate },
    { label: t('next_week'), date: nextWeekDate },
  ];

  // Retrieve monthly rent directly from backend plan for the chosen sharing preference
  const activePlan = plans.find((p) => p.id === sharingPreference) || plans[0];
  const dynamicMonthlyRent = activePlan
    ? (acMode ? activePlan.acPrice : activePlan.basePrice)
    : monthlyPrice;

  const handleConfirmBooking = async () => {
    if (isFullyOccupied) {
      Alert.alert(
        t('fully_occupied_title'),
        t('all_beds_sharing_occupied_msg')
      );
      return;
    }

    const dateVal = validateNewTenantDate(checkInDate, t);
    if (!dateVal.isValid) {
      Alert.alert(t('invalid_checkin_date_title'), dateVal.error || t('select_valid_checkin_dd_mm_yyyy'));
      return;
    }

    const resolvedPropertyId =
      propertyId ||
      property?.id ||
      property?.propertyCode ||
      property?.raw?.id ||
      property?.raw?.property_code;

    if (!resolvedPropertyId) {
      Alert.alert(t('error'), t('property_identifier_missing'));
      return;
    }

    setIsSubmitting(true);
    try {
      const finalIsAc = effectiveAcSupport ? acMode : false;
      const finalAcType = finalIsAc ? 'AC' : 'Non-AC';
      const numericRent = Number(dynamicMonthlyRent);
      const safeMonthlyRent =
        Number.isFinite(numericRent) && numericRent > 0
          ? Math.round(numericRent * 100) / 100
          : 0;

      const submitRes = await bookingApi.submitJoiningRequest({
        propertyId: String(resolvedPropertyId),
        checkInDate: (dateVal.normalizedDate || checkInDate).trim(),
        roomAcType: finalAcType,
        isAc: finalIsAc,
        sharing: sharingPreference,
        monthlyRent: safeMonthlyRent > 0 ? safeMonthlyRent : undefined,
      });

      const createdRequest = submitRes?.data?.data || submitRes?.data;
      setIsSubmitting(false);
      handleModalClose();
      if (onSubmitSuccess) onSubmitSuccess(createdRequest);
      setTimeout(() => {
        const displayCheckIn = dateVal.displayDate || formatDateToDDMMYYYY(dateVal.normalizedDate || checkInDate);
        Alert.alert(
          t('booking_request_sent_title'),
          t('booking_request_submitted_summary', {
            title: propertyTitle,
            sharing: localizeSharingText(sharingPreference, t),
            acType: finalIsAc ? t('ac_label') : t('non_ac'),
            checkIn: displayCheckIn,
            rent: safeMonthlyRent.toLocaleString('en-IN'),
          })
        );
      }, 350);
    } catch (err: any) {
      setIsSubmitting(false);
      const serverMsg =
        err?.response?.data?.error?.details?.[0]?.message ||
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        t('failed_submit_booking_retry');
      Alert.alert(t('booking_request_title'), serverMsg);
    }
  };

  return {
    effectiveAcSupport,
    effectiveNonAcSupport,
    acMode,
    setAcModeOverride,
    plans,
    checkInDate,
    setCheckInDate,
    sharingPreference,
    setSharingOverride,
    isSubmitting,
    handleModalClose,
    dateValidation,
    quickDates,
    dynamicMonthlyRent,
    handleConfirmBooking,
  };
}
