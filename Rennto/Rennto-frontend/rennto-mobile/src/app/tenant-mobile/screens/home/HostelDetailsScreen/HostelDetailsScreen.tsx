import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  Alert,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { styles as s } from './HostelDetailsScreen.styles';
import { PropertyItem } from '../types';
import {
  HeaderImagesSection,
  HostelDetailsSection,
  AmenitiesFacilitiesSection,
  LocationSection,
} from '../CommonDetailSection';
import { HostelBottomActionBar } from './HostelBottomActionBar';
import { HostelModalsGroup } from './components/HostelModalsGroup';
import { useHostelDetailsController } from './hooks/useHostelDetailsController';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeDayLabel,
  localizeFacilityName,
  localizePropertyCategory,
  localizeRoomText,
  localizeSlotTitle,
} from '../../../../../utils/translations/domainLabels';

export interface HostelDetailsScreenProps {
  property?: PropertyItem;
  onBack?: () => void;
  navigation?: any;
  route?: any;
  initialShowWithdrawModal?: boolean;
  initialStatus?: string;
  initialMode?: 'booking' | 'selectRoomBed';
}

export function HostelDetailsScreen({
  property: propProperty,
  onBack,
  navigation,
  route,
  initialStatus,
  initialMode = 'booking',
}: HostelDetailsScreenProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);

  const c = useHostelDetailsController({
    propProperty,
    onBack,
    navigation,
    route,
    initialStatus,
    initialMode,
  });

  const { property } = c;

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in white screen theme (#FFFFFF) */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#FFFFFF',
            zIndex: 1000,
            borderBottomWidth: 1,
            borderBottomColor: '#F3F4F6',
          }}
        />
      )}

      {/* 1. Fixed Top Header Bar (Matching Details Header in Screenshot) */}
      <View style={[s.topDetailsHeader, { paddingTop: statusBarHeight + 8 }]}>
        <TouchableOpacity
          style={s.topHeaderBtn}
          activeOpacity={0.8}
          onPress={c.handleBack}
        >
          <Ionicons name="arrow-back" size={20} color="#7C3AED" />
        </TouchableOpacity>

        <Text style={s.topHeaderTitle}>{t('details') || 'Details'}</Text>

        <TouchableOpacity
          style={s.topHeaderBtn}
          activeOpacity={0.8}
          onPress={c.handleShare}
        >
          <Ionicons name="share-outline" size={20} color="#7C3AED" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 10 && !isScrolled) {
            setIsScrolled(true);
          } else if (y <= 10 && isScrolled) {
            setIsScrolled(false);
          }
        }}
      >
        {/* 1. Header Images Section */}
        <HeaderImagesSection
          topInset={0}
          onBack={c.handleBack}
          onShare={c.handleShare}
          images={c.headerImages}
          showFloatingHeader={false}
        />

        {/* 2. Core Hostel Content Sections */}
        <View style={{ paddingHorizontal: 16 }}>
          {/* Hostel Details Section (Summary with Call/WhatsApp, Quick Stats, Room Plans, Plain About) */}
          <HostelDetailsSection
            title={c.title}
            category={property?.type || 'Hostel'}
            ownerName={property?.owner || (property?.ownerName ? `Owned by ${property.ownerName}` : 'Owned by Property Owner')}
            monthlyPrice={c.currentMonthlyPrice}
            startingPrice={c.baseRentNumber}
            selectedSharing={c.selectedSharing}
            isAcSelected={c.isAcSelected}
            onSelectSharing={c.handleManualSelectSharing}
            onToggleAc={c.handleManualToggleAc}
            onScheduleVisit={c.handleScheduleVisit}
            wardenPhone={property?.ownerPhone || property?.ownerMobile || ''}
            baseRent={c.baseRentNumber}
            acExtraCharge={c.acExtraCharge}
            securityDeposit={c.securityDepositAmount}
            plans={c.roomPlans}
            sharingTypesText={c.sharingTypesText}
            hasAcSupport={c.propertyHasAc}
            hasNonAcSupport={c.propertyHasNonAc}
            aboutText={
              property?.address
                ? t('welcome_hostel_about', {
                    title: c.title,
                    address: property.address,
                    type: localizePropertyCategory(property?.type || 'Hostel', t).toLowerCase(),
                    facilities:
                      property.facilities && property.facilities.length > 0
                        ? property.facilities.map((f: string) => localizeFacilityName(f, t)).join(', ')
                        : t('default_hostel_facilities_text'),
                  })
                : undefined
            }
          />

          {/* 3. Amenities & Facilities Section */}
          <AmenitiesFacilitiesSection facilities={property?.facilities} />

          {/* 5. Location Section (Interactive Map View) */}
          <LocationSection address={c.address} title={c.title} />
        </View>
      </ScrollView>

      {/* 4. Sticky Action Bar Above Navigation */}
      <HostelBottomActionBar
        selectedSharing={c.selectedSharing}
        isAcSelected={c.isAcSelected}
        hasAcSupport={c.propertyHasAc}
        monthlyPrice={c.currentMonthlyPrice}
        onScheduleVisit={c.handleScheduleVisit}
        onBookNow={c.handleBookNow}
        onWithdrawRequest={c.handleWithdrawRequest}
        onUploadIdProof={c.handleOpenIdProofModal}
        onPayMoveIn={() => {
          if (
            c.joiningRequest?.category === 'Existing Tenant' ||
            c.joiningRequest?.category === 'Existing Resident' ||
            c.joiningRequest?.category?.toLowerCase().includes('existing')
          ) {
            Alert.alert(
              t('resident_active_alert_title'),
              t('resident_active_already_allotted_msg', {
                room: localizeRoomText(
                  String(c.joiningRequest?.roomNumber || c.joiningRequest?.currentRoom || ''),
                  t
                ),
                bed: localizeBedText(
                  String(c.joiningRequest?.bedNumber || c.joiningRequest?.currentBed || ''),
                  t
                ),
              })
            );
            return;
          }
          c.setIsMoveInPaymentModalOpen(true);
        }}
        onSelectRoomBed={c.handleSelectRoomBed}
        onOpenStay={() => {
          if (navigation?.navigate) {
            try {
              navigation.navigate('Stay');
            } catch {
              navigation.navigate('TenantStay');
            }
          }
        }}
        isRequested={c.isBookingRequested}
        requestStatus={c.requestStatus}
        idProofStatus={c.idProofStatus}
        paymentStatus={c.paymentStatus}
        category={c.joiningRequest?.category}
        roomNumber={
          c.bookedRoomDetails?.roomNumber ||
          c.joiningRequest?.roomNumber ||
          c.joiningRequest?.currentRoom
        }
        bedNumber={
          c.bookedRoomDetails?.bedNumber ||
          c.joiningRequest?.bedNumber ||
          c.joiningRequest?.currentBed
        }
        floor={
          c.bookedRoomDetails?.floor ||
          c.joiningRequest?.floor ||
          c.joiningRequest?.currentFloor
        }
        bookedSharing={c.bookedRoomDetails?.sharing}
        bookedRoomAcType={c.bookedRoomDetails?.roomAcType}
        bookedMonthlyRent={c.bookedRoomDetails?.monthlyRent}
        mode={c.currentMode === 'selectRoomBed' ? 'selectRoomBed' : 'booking'}
        scheduledVisit={c.scheduledVisit}
        isLoadingRequestStatus={c.isResolvingRequest}
        activeOtherStayPropertyName={c.otherActiveStay?.propertyName || c.otherActiveStay?.hostelName}
        onViewVisitDetails={(visit: any) => {
          Alert.alert(
            t('hostel_visit_scheduled_alert_title'),
            t('hostel_visit_details_alert_msg', {
              property: visit.propertyName || property?.title || '',
              date: localizeDayLabel(visit.visitDate || '', t),
              slot: localizeSlotTitle(visit.timeSlot || '', t),
              status:
                visit.status === 'SCHEDULED'
                  ? t('upcoming')
                  : visit.status === 'CANCELLED'
                    ? t('cancelled')
                    : t('completed'),
            }),
            [
              { text: t('close'), style: 'cancel' },
              {
                text: t('reschedule_btn'),
                onPress: () => {
                  if (navigation?.navigate) {
                    navigation.navigate('ScheduleVisit', {
                      property,
                      selectedSharing: c.selectedSharing,
                      isAcSelected: c.isAcSelected,
                      monthlyPrice: c.currentMonthlyPrice,
                    });
                  }
                },
              },
              {
                text: t('visit_history'),
                onPress: () => {
                  if (navigation?.navigate) {
                    navigation.navigate('TenantVisitHistory');
                  }
                },
              },
            ]
          );
        }}
      />

      {/* Modals Group */}
      <HostelModalsGroup
        title={c.title}
        property={property}
        selectedSharing={c.selectedSharing}
        isAcSelected={c.isAcSelected}
        hasAcSupport={c.propertyHasAc}
        hasNonAcSupport={c.propertyHasNonAc}
        currentMonthlyPrice={c.currentMonthlyPrice}
        acExtraCharge={c.acExtraCharge}
        roomPlans={c.roomPlans}
        joiningRequest={c.joiningRequest}
        idProofStatus={c.idProofStatus}
        isVisitModalOpen={c.isVisitModalOpen}
        setIsVisitModalOpen={c.setIsVisitModalOpen}
        selectedDate={c.selectedDate}
        setSelectedDate={c.setSelectedDate}
        selectedSlot={c.selectedSlot}
        setSelectedSlot={c.setSelectedSlot}
        isTenantTypeModalOpen={c.isTenantTypeModalOpen}
        setIsTenantTypeModalOpen={c.setIsTenantTypeModalOpen}
        handleSelectNewTenant={c.handleSelectNewTenant}
        handleSelectExistingTenant={c.handleSelectExistingTenant}
        isNewTenantModalOpen={c.isNewTenantModalOpen}
        setIsNewTenantModalOpen={c.setIsNewTenantModalOpen}
        setIsExistingTenantModalOpen={c.setIsExistingTenantModalOpen}
        handleBookingSuccess={c.handleBookingSuccess}
        isExistingTenantModalOpen={c.isExistingTenantModalOpen}
        isIdProofModalOpen={c.isIdProofModalOpen}
        setIsIdProofModalOpen={c.setIsIdProofModalOpen}
        handleIdProofSubmitted={c.handleIdProofSubmitted}
        isMoveInPaymentModalOpen={c.isMoveInPaymentModalOpen}
        setIsMoveInPaymentModalOpen={c.setIsMoveInPaymentModalOpen}
        handleProceedToMoveInPayment={c.handleProceedToMoveInPayment}
        isFullyOccupied={c.isFullyOccupied}
      />
    </View>
  );
}

export default HostelDetailsScreen;
