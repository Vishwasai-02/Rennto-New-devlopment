import React from 'react';
import { Alert } from 'react-native';
import { bookingApi } from '../../../../../../services/api/bookingApi';
import { HostelScheduleVisitModal } from '../HostelScheduleVisitModal';
import {
  HostelTenantTypeModal,
  HostelNewTenantModal,
  HostelExistingTenantModal,
  HostelIdProofModal,
  HostelMoveInPaymentModal,
} from '../HostelBookNowModals';
import { PropertyItem } from '../../types';
import { SharingType } from '../hostel.data';
import { resolveBookedOrAllottedDetails } from '../allottedRoomUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import { localizeDayLabel, localizeSlotTitle } from '../../../../../../utils/translations/domainLabels';

interface HostelModalsGroupProps {
  title: string;
  property: PropertyItem | any;
  selectedSharing: SharingType;
  isAcSelected: boolean;
  hasAcSupport?: boolean;
  hasNonAcSupport?: boolean;
  currentMonthlyPrice: number;
  acExtraCharge: number;
  roomPlans: any[];
  joiningRequest: any;
  idProofStatus: string;

  // Modal visibilities & setters
  isVisitModalOpen: boolean;
  setIsVisitModalOpen: (open: boolean) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  selectedSlot: string;
  setSelectedSlot: (slot: string) => void;

  isTenantTypeModalOpen: boolean;
  setIsTenantTypeModalOpen: (open: boolean) => void;
  handleSelectNewTenant: () => void;
  handleSelectExistingTenant: () => void;

  isNewTenantModalOpen: boolean;
  setIsNewTenantModalOpen: (open: boolean) => void;
  setIsExistingTenantModalOpen: (open: boolean) => void;
  handleBookingSuccess: (createdRequest?: any) => void;

  isExistingTenantModalOpen: boolean;

  isIdProofModalOpen: boolean;
  setIsIdProofModalOpen: (open: boolean) => void;
  handleIdProofSubmitted: () => void;

  isMoveInPaymentModalOpen: boolean;
  setIsMoveInPaymentModalOpen: (open: boolean) => void;
  handleProceedToMoveInPayment: (options: {
    paymentType: 'Advance' | 'Full';
    amount: number;
    monthlyRent: number;
  }) => void;
  isFullyOccupied?: boolean;
}

export const HostelModalsGroup: React.FC<HostelModalsGroupProps> = ({
  title,
  property,
  selectedSharing,
  isAcSelected,
  hasAcSupport = true,
  hasNonAcSupport = true,
  currentMonthlyPrice,
  acExtraCharge,
  roomPlans,
  joiningRequest,
  idProofStatus,
  isVisitModalOpen,
  setIsVisitModalOpen,
  selectedDate,
  setSelectedDate,
  selectedSlot,
  setSelectedSlot,
  isTenantTypeModalOpen,
  setIsTenantTypeModalOpen,
  handleSelectNewTenant,
  handleSelectExistingTenant,
  isNewTenantModalOpen,
  setIsNewTenantModalOpen,
  setIsExistingTenantModalOpen,
  handleBookingSuccess,
  isExistingTenantModalOpen,
  isIdProofModalOpen,
  setIsIdProofModalOpen,
  handleIdProofSubmitted,
  isMoveInPaymentModalOpen,
  setIsMoveInPaymentModalOpen,
  handleProceedToMoveInPayment,
  isFullyOccupied = false,
}) => {
  const { t } = useLanguage();
  return (
    <>
      <HostelScheduleVisitModal
        visible={isVisitModalOpen}
        selectedDate={selectedDate}
        selectedSlot={selectedSlot}
        onSelectDate={setSelectedDate}
        onSelectSlot={setSelectedSlot}
        onClose={() => setIsVisitModalOpen(false)}
        onConfirm={async () => {
          setIsVisitModalOpen(false);
          const rawOwner =
            property?.wardenName ||
            property?.warden_name ||
            property?.ownerName ||
            property?.owner_name ||
            property?.raw?.ownerName ||
            property?.raw?.owner_name ||
            (property?.owner && typeof property.owner === 'object'
              ? property.owner.full_name || property.owner.fullName || property.owner.name
              : null) ||
            (typeof property?.owner === 'string' && property.owner.trim()
              ? property.owner.replace(/^Owned by\s+/i, '').trim()
              : null);
          const cleanOwnerName =
            rawOwner && rawOwner.trim() && !['Property Owner', 'Owner', 'null', 'undefined'].includes(rawOwner.trim())
              ? rawOwner.trim()
              : null;
          const wardenText = cleanOwnerName ? `${t('warden_prefix')} ${cleanOwnerName}` : t('the_hostel_warden');

          const propId = String(
            property?.id ||
            property?.propertyCode ||
            property?.raw?.id ||
            property?.raw?.property_code ||
            property?.raw?.propertyCode ||
            ''
          );
          try {
            await bookingApi.createScheduledVisit({
              propertyId: propId || undefined,
              propertyName: property?.title || property?.name || '',
              selectedDay: selectedDate,
              timeSlot: selectedSlot,
              sharingPreference: selectedSharing,
              isAcSelected,
            });
            Alert.alert(
              t('visit_scheduled_alert_title'),
              t('visit_scheduled_alert_msg', {
                day: localizeDayLabel(selectedDate, t),
                slot: localizeSlotTitle(selectedSlot, t),
                warden: wardenText,
              })
            );
          } catch (err: any) {
            const errorMsg =
              err?.response?.data?.error?.message ||
              err?.response?.data?.message ||
              err?.message ||
              t('visit_schedule_failed_msg');
            Alert.alert(t('scheduling_error_title'), errorMsg);
          }
        }}
      />

      <HostelTenantTypeModal
        visible={isTenantTypeModalOpen}
        onClose={() => setIsTenantTypeModalOpen(false)}
        onSelectNewTenant={handleSelectNewTenant}
        onSelectExistingTenant={handleSelectExistingTenant}
        isFullyOccupied={isFullyOccupied}
        selectedSharing={selectedSharing}
      />

      <HostelNewTenantModal
        visible={isNewTenantModalOpen}
        onClose={() => setIsNewTenantModalOpen(false)}
        propertyTitle={title}
        selectedSharing={selectedSharing}
        isAcSelected={isAcSelected}
        hasAcSupport={hasAcSupport}
        hasNonAcSupport={hasNonAcSupport}
        monthlyPrice={currentMonthlyPrice}
        acExtraCharge={acExtraCharge}
        availablePlans={roomPlans}
        propertyId={property?.id || property?.propertyCode || property?.raw?.id}
        property={property}
        onSubmitSuccess={handleBookingSuccess}
        onSwitchToExisting={() => setIsExistingTenantModalOpen(true)}
        isFullyOccupied={isFullyOccupied}
      />

      <HostelExistingTenantModal
        visible={isExistingTenantModalOpen}
        onClose={() => setIsExistingTenantModalOpen(false)}
        propertyTitle={title}
        property={property}
        onSubmitSuccess={handleBookingSuccess}
        onSwitchToNew={() => setIsNewTenantModalOpen(true)}
      />

      <HostelIdProofModal
        visible={isIdProofModalOpen}
        onClose={() => setIsIdProofModalOpen(false)}
        propertyTitle={title}
        requestId={joiningRequest?.id || ''}
        property={property}
        currentAadhaarNumber={joiningRequest?.aadhaarNumber || ''}
        currentFrontImage={joiningRequest?.aadhaarFrontImage || ''}
        currentBackImage={joiningRequest?.aadhaarBackImage || ''}
        currentIdProofStatus={idProofStatus}
        adminNote={joiningRequest?.idProofAdminNote || joiningRequest?.adminNote || ''}
        onSubmitSuccess={handleIdProofSubmitted}
      />

      {(() => {
        const bookedMoveIn = resolveBookedOrAllottedDetails(property, joiningRequest);
        return (
          <HostelMoveInPaymentModal
            visible={isMoveInPaymentModalOpen}
            onClose={() => setIsMoveInPaymentModalOpen(false)}
            propertyTitle={title}
            monthlyPrice={bookedMoveIn?.monthlyRent || currentMonthlyPrice}
            selectedSharing={bookedMoveIn?.sharing || selectedSharing}
            isAcSelected={bookedMoveIn ? bookedMoveIn.isAc : isAcSelected}
            requestId={joiningRequest?.id || ''}
            ownerName={(property as any)?.owner?.name || (property as any)?.ownerName || t('property_owner_label')}
            ownerPhone={(property as any)?.owner?.phone || (property as any)?.ownerMobile || (property as any)?.contact || ''}
            onProceedToPayment={handleProceedToMoveInPayment}
          />
        );
      })()}
    </>
  );
};
