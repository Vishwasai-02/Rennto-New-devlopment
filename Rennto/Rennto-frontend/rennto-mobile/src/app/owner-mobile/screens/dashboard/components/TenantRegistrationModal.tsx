import React from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText, localizeRoomText } from '../../../../../utils/translations/domainLabels';
import { Floor, Tenant } from '../domain/building.types';
import { BUILDING_COLORS } from '../domain/building.constants';
import { modalStyles } from '../css/BuildingModals.styles';
import { parseBedNumber } from '../../../../../context/building/floorOperations';
import { useTenantRegistrationModal } from './useTenantRegistrationModal';

interface TenantRegistrationModalProps {
  visible: boolean;
  floor: Floor | null;
  roomId: string | null;
  onClose: () => void;
  onSaveTenant: (tenant: Omit<Tenant, 'id'>, targetFloorId?: string, targetRoomId?: string) => void;
  isTenantBlocked?: (name: string) => boolean;
}

export const TenantRegistrationModal: React.FC<TenantRegistrationModalProps> = ({
  visible,
  floor,
  roomId,
  onClose,
  onSaveTenant,
  isTenantBlocked,
}) => {
  const { t: tr } = useLanguage();
  const {
    registrationMode,
    setRegistrationMode,
    name,
    setName,
    phone,
    setPhone,
    otpCode,
    setOtpCode,
    otpSent,
    otpVerified,
    otpSending,
    otpVerifying,
    otpCooldown,
    otpError,
    demoOtpValue,
    handleSendOtp,
    handleVerifyOtp,
    formattedAadhaar,
    handleAadhaarChange,
    aadhaarFrontImage,
    setAadhaarFrontImage,
    handlePickAadhaarImage,
    isAadhaarComplete,
    isSubmitting,
    availableFloors,
    selectedFloor,
    selectedFloorId,
    availableRooms,
    selectedRoomId,
    handleSelectFloor,
    handleSelectRoom,
    bedNumber,
    setBedNumber,
    rent,
    setRent,
    checkIn,
    dateError,
    room,
    bedState,
    isCandidateBlocked,
    isAc,
    baseRent,
    acExtra,
    handleDateChange,
    handleSetTodayDate,
    handleConfirm,
  } = useTenantRegistrationModal({
    visible,
    floor,
    roomId,
    onSaveTenant,
    isTenantBlocked,
  });

  const isKycMode = registrationMode === 'otp_kyc';
  const showAadhaarSection = isKycMode;
  const isAadhaarUnlocked = !isKycMode || otpVerified;
  const isAllotmentUnlocked = !isKycMode || (otpVerified && isAadhaarComplete);
  const canSubmit =
    Boolean(selectedFloor && room && bedNumber !== null) &&
    !bedState.isRoomFull &&
    !isSubmitting &&
    isAllotmentUnlocked;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" statusBarTranslucent>
      <View style={modalStyles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={modalStyles.modalCard}>
            {/* MODAL HEADER BAR */}
            <View style={modalStyles.modalHeaderBar}>
              <View style={{ flex: 1 }}>
                <Text style={modalStyles.modalTitle}>
                  {tr('room_registration_title', {
                    room: room?.label ? localizeRoomText(room.label, tr) : tr('room'),
                  })}
                </Text>
                <View style={modalStyles.modalSubtitleRow}>
                  <Ionicons
                    name="layers-outline"
                    size={14}
                    color="rgba(255,255,255,0.8)"
                  />
                  <Text style={modalStyles.modalSubtitleText}>
                    {selectedFloor?.label ? localizeFloorText(selectedFloor.label, tr) : tr('floor')}
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginLeft: 8,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: isAc ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.15)',
                      borderWidth: 1,
                      borderColor: isAc ? '#FFFFFF' : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    <MaterialCommunityIcons
                      name={isAc ? 'air-conditioner' : 'fan'}
                      size={12}
                      color="#FFFFFF"
                      style={{ marginRight: 4 }}
                    />
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                      {isAc ? tr('ac_room_badge') : tr('non_ac_label')}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={modalStyles.modalCloseBtn}
                onPress={onClose}
              >
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* FORM BODY */}
            <ScrollView
              style={modalStyles.modalContentScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* REGISTRATION MODE TOGGLE */}
              <View style={kycStyles.modeToggleContainer}>
                <TouchableOpacity
                  style={[kycStyles.modeTab, isKycMode && kycStyles.modeTabActive]}
                  onPress={() => setRegistrationMode('otp_kyc')}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={16}
                    color={isKycMode ? '#FFFFFF' : BUILDING_COLORS.primary}
                  />
                  <Text style={[kycStyles.modeTabText, isKycMode && kycStyles.modeTabTextActive]}>
                    OTP + Aadhaar KYC
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[kycStyles.modeTab, !isKycMode && kycStyles.modeTabActive]}
                  onPress={() => setRegistrationMode('direct')}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="flash-outline"
                    size={16}
                    color={!isKycMode ? '#FFFFFF' : BUILDING_COLORS.primary}
                  />
                  <Text style={[kycStyles.modeTabText, !isKycMode && kycStyles.modeTabTextActive]}>
                    Direct Register
                  </Text>
                </TouchableOpacity>
              </View>

              {isKycMode && (
                <View style={kycStyles.stepIndicatorRow}>
                  <View style={kycStyles.stepItem}>
                    <View style={[kycStyles.stepDot, otpVerified ? kycStyles.stepDotDone : kycStyles.stepDotActive]}>
                      {otpVerified ? (
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      ) : (
                        <Text style={kycStyles.stepDotText}>1</Text>
                      )}
                    </View>
                    <Text style={[kycStyles.stepLabel, otpVerified && kycStyles.stepLabelDone]}>OTP</Text>
                  </View>
                  <View style={[kycStyles.stepLine, otpVerified && kycStyles.stepLineDone]} />
                  <View style={kycStyles.stepItem}>
                    <View
                      style={[
                        kycStyles.stepDot,
                        isAadhaarComplete
                          ? kycStyles.stepDotDone
                          : isAadhaarUnlocked
                          ? kycStyles.stepDotActive
                          : kycStyles.stepDotIdle,
                      ]}
                    >
                      {isAadhaarComplete ? (
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      ) : (
                        <Text style={[kycStyles.stepDotText, !isAadhaarUnlocked && { color: '#94A3B8' }]}>2</Text>
                      )}
                    </View>
                    <Text style={[kycStyles.stepLabel, isAadhaarComplete && kycStyles.stepLabelDone]}>Aadhaar</Text>
                  </View>
                  <View style={[kycStyles.stepLine, isAadhaarComplete && kycStyles.stepLineDone]} />
                  <View style={kycStyles.stepItem}>
                    <View
                      style={[
                        kycStyles.stepDot,
                        isAllotmentUnlocked ? kycStyles.stepDotActive : kycStyles.stepDotIdle,
                      ]}
                    >
                      <Text style={[kycStyles.stepDotText, !isAllotmentUnlocked && { color: '#94A3B8' }]}>3</Text>
                    </View>
                    <Text style={kycStyles.stepLabel}>Allot Bed</Text>
                  </View>
                </View>
              )}

              {/* PERSONAL INFO CARD */}
              <View style={modalStyles.formSection}>
                <View style={modalStyles.formSectionTitle}>
                  <Ionicons
                    name="person-circle-outline"
                    size={22}
                    color={BUILDING_COLORS.primary}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={modalStyles.formSectionTitle}>
                    {isKycMode ? `1. ${tr('personal_information')}` : tr('personal_information')}
                  </Text>
                </View>

                <View style={modalStyles.inputGroup}>
                  <Text style={modalStyles.inputLabel}>{tr('name')}</Text>
                  <View style={modalStyles.inputWrapper}>
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={BUILDING_COLORS.primary}
                      style={modalStyles.inputIcon}
                    />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      style={modalStyles.modernInput}
                      placeholder={tr('enter_full_name_placeholder')}
                      placeholderTextColor={BUILDING_COLORS.lightGray}
                    />
                  </View>
                  {isCandidateBlocked && (
                    <View style={{ backgroundColor: '#FEE2E2', borderColor: '#FCA5A5', borderWidth: 1, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10, marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="ban" size={15} color="#DC2626" />
                      <Text style={{ color: '#DC2626', fontWeight: '800', fontSize: 13 }}>
                        {tr('you_blocked_candidate')}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={modalStyles.inputGroup}>
                  <View style={kycStyles.labelRow}>
                    <Text style={modalStyles.inputLabel}>{tr('contact_number_label')}</Text>
                    {isKycMode && otpVerified && (
                      <View style={kycStyles.verifiedBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#059669" />
                        <Text style={kycStyles.verifiedBadgeText}>OTP Verified</Text>
                      </View>
                    )}
                  </View>
                  <View style={kycStyles.phoneOtpRow}>
                    <View style={[modalStyles.inputWrapper, { flex: 1 }]}>
                      <Ionicons name="call-outline" size={18} color={BUILDING_COLORS.primary} style={modalStyles.inputIcon} />
                      <TextInput
                        value={phone}
                        onChangeText={setPhone}
                        style={modalStyles.modernInput}
                        placeholder={tr('enter_10_digit_mobile')}
                        placeholderTextColor={BUILDING_COLORS.lightGray}
                        keyboardType="phone-pad"
                        maxLength={10}
                      />
                    </View>
                    {isKycMode && !otpVerified && (
                      <TouchableOpacity
                        style={[
                          kycStyles.sendOtpBtn,
                          (phone.length < 10 || otpSending || otpCooldown > 0) && { opacity: 0.55 },
                        ]}
                        onPress={handleSendOtp}
                        disabled={phone.length < 10 || otpSending || otpCooldown > 0}
                        activeOpacity={0.8}
                      >
                        {otpSending ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={kycStyles.sendOtpBtnText}>
                            {otpCooldown > 0
                              ? `${otpCooldown}s`
                              : otpSent
                              ? 'Resend'
                              : 'Send OTP'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>

                  {isKycMode && otpSent && !otpVerified && (
                    <View style={kycStyles.otpBox}>
                      <Text style={kycStyles.otpHintText}>
                        Enter the OTP sent to +91 {phone}
                      </Text>
                      {demoOtpValue ? (
                        <View style={kycStyles.demoOtpPill}>
                          <Ionicons name="key-outline" size={14} color="#5B21B6" />
                          <Text style={kycStyles.demoOtpPillText}>
                            Demo OTP: {demoOtpValue}
                          </Text>
                        </View>
                      ) : null}
                      <View style={kycStyles.phoneOtpRow}>
                        <View style={[modalStyles.inputWrapper, { flex: 1 }]}>
                          <Ionicons name="lock-closed-outline" size={18} color={BUILDING_COLORS.primary} style={modalStyles.inputIcon} />
                          <TextInput
                            value={otpCode}
                            onChangeText={(t) => setOtpCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
                            style={[modalStyles.modernInput, { letterSpacing: 4, fontWeight: '700' }]}
                            placeholder="Enter OTP"
                            placeholderTextColor={BUILDING_COLORS.lightGray}
                            keyboardType="number-pad"
                            maxLength={6}
                          />
                        </View>
                        <TouchableOpacity
                          style={[
                            kycStyles.verifyOtpBtn,
                            (otpCode.length < 4 || otpVerifying) && { opacity: 0.55 },
                          ]}
                          onPress={handleVerifyOtp}
                          disabled={otpCode.length < 4 || otpVerifying}
                          activeOpacity={0.8}
                        >
                          {otpVerifying ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <Text style={kycStyles.sendOtpBtnText}>Verify</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {isKycMode && otpError ? (
                    <View style={kycStyles.errorRow}>
                      <Ionicons name="alert-circle" size={14} color="#DC2626" />
                      <Text style={kycStyles.errorText}>{otpError}</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* AADHAAR KYC SECTION */}
              {showAadhaarSection && (
                <View style={[modalStyles.formSection, !isAadhaarUnlocked && kycStyles.lockedSection]}>
                  <View style={kycStyles.labelRow}>
                    <View style={[modalStyles.formSectionTitle, { marginBottom: 0 }]}>
                      <Ionicons
                        name="card-outline"
                        size={22}
                        color={isAadhaarUnlocked ? BUILDING_COLORS.primary : '#94A3B8'}
                        style={{ marginRight: 8 }}
                      />
                      <Text style={[modalStyles.formSectionTitle, !isAadhaarUnlocked && { color: '#64748B' }]}>
                        2. Aadhaar Card Details & Upload
                      </Text>
                    </View>
                    {isAadhaarComplete && (
                      <View style={kycStyles.verifiedBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#059669" />
                        <Text style={kycStyles.verifiedBadgeText}>Added</Text>
                      </View>
                    )}
                  </View>

                  {!isAadhaarUnlocked ? (
                    <Text style={kycStyles.lockedHintText}>
                      Complete OTP verification on the tenant&apos;s mobile number to enter Aadhaar details and upload the card.
                    </Text>
                  ) : (
                    <View style={{ marginTop: 10 }}>
                      <View style={modalStyles.inputGroup}>
                        <Text style={modalStyles.inputLabel}>Aadhaar Number (12 digits)</Text>
                        <View style={modalStyles.inputWrapper}>
                          <Ionicons
                            name="id-card-outline"
                            size={18}
                            color={BUILDING_COLORS.primary}
                            style={modalStyles.inputIcon}
                          />
                          <TextInput
                            value={formattedAadhaar}
                            onChangeText={handleAadhaarChange}
                            style={[modalStyles.modernInput, { letterSpacing: 1.5 }]}
                            placeholder="XXXX XXXX XXXX"
                            placeholderTextColor={BUILDING_COLORS.lightGray}
                            keyboardType="number-pad"
                            maxLength={14}
                          />
                        </View>
                      </View>

                      <View style={kycStyles.uploadSingle}>
                        {/* FRONT SIDE */}
                        <Text style={modalStyles.inputLabel}>Aadhaar Card Image *</Text>
                        {aadhaarFrontImage ? (
                          <View style={kycStyles.previewBox}>
                            <Image source={{ uri: aadhaarFrontImage }} style={kycStyles.previewImage} resizeMode="cover" />
                            <View style={kycStyles.previewActions}>
                              <TouchableOpacity
                                style={kycStyles.previewActionBtn}
                                onPress={() => handlePickAadhaarImage()}
                              >
                                <Ionicons name="camera-outline" size={14} color="#FFFFFF" />
                                <Text style={kycStyles.previewActionText}>Change</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[kycStyles.previewActionBtn, { backgroundColor: '#DC2626' }]}
                                onPress={() => setAadhaarFrontImage('')}
                              >
                                <Ionicons name="trash-outline" size={14} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={kycStyles.uploadDropzone}
                            onPress={() => handlePickAadhaarImage()}
                            activeOpacity={0.8}
                          >
                            <Ionicons name="cloud-upload-outline" size={26} color={BUILDING_COLORS.primary} />
                            <Text style={kycStyles.uploadTitle}>Upload Aadhaar Card</Text>
                            <Text style={kycStyles.uploadSub}>Camera / Gallery</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* BED ASSIGNMENT */}
              <View style={[modalStyles.formSection, !isAllotmentUnlocked && kycStyles.lockedSection]}>
                <View style={modalStyles.formSectionTitle}>
                  <Ionicons
                    name="bed-outline"
                    size={22}
                    color={isAllotmentUnlocked ? BUILDING_COLORS.primary : '#94A3B8'}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[modalStyles.formSectionTitle, !isAllotmentUnlocked && { color: '#64748B' }]}>
                    {isKycMode ? `3. ${tr('bed_selection')}` : tr('bed_selection')}
                  </Text>
                </View>

                {!isAllotmentUnlocked ? (
                  <Text style={kycStyles.lockedHintText}>
                    Enter the 12-digit Aadhaar number and upload the Aadhaar card image to unlock floor, room, and bed selection.
                  </Text>
                ) : (
                  <>
                    {/* STEP A: SELECT FLOOR */}
                    <View style={kycStyles.allotmentBlock}>
                      <Text style={kycStyles.allotmentStepLabel}>Select Floor</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={kycStyles.selectorRow}
                      >
                        {availableFloors.map((fl) => {
                          const isFloorSelected = selectedFloorId === fl.id;
                          return (
                            <TouchableOpacity
                              key={fl.id}
                              style={[
                                kycStyles.selectorChip,
                                isFloorSelected && kycStyles.selectorChipActive,
                              ]}
                              onPress={() => handleSelectFloor(fl.id)}
                              activeOpacity={0.8}
                            >
                              <Ionicons
                                name="layers-outline"
                                size={15}
                                color={isFloorSelected ? '#FFFFFF' : BUILDING_COLORS.primary}
                              />
                              <Text
                                style={[
                                  kycStyles.selectorChipText,
                                  isFloorSelected && kycStyles.selectorChipTextActive,
                                ]}
                              >
                                {fl.label ? localizeFloorText(fl.label, tr) : `Floor ${fl.floorNo}`}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>

                    {/* STEP B: SELECT ROOM */}
                    {selectedFloor ? (
                      <View style={kycStyles.allotmentBlock}>
                        <Text style={kycStyles.allotmentStepLabel}>Select Room</Text>
                        {availableRooms.length === 0 ? (
                          <Text style={kycStyles.lockedHintText}>No rooms available on this floor.</Text>
                        ) : (
                          <View style={kycStyles.roomGrid}>
                            {availableRooms.map((rm) => {
                              const isRoomSelected = selectedRoomId === rm.id;
                              const total = Math.max(1, Number(rm.beds) || 1);
                              const occupied = Array.isArray(rm.tenants) ? rm.tenants.length : 0;
                              const rmFull = occupied >= total;
                              const rmIsAc = Boolean(
                                rm.isAc === true ||
                                String(rm.acType || '').toUpperCase() === 'AC'
                              );
                              return (
                                <TouchableOpacity
                                  key={rm.id}
                                  style={[
                                    kycStyles.roomChip,
                                    isRoomSelected && kycStyles.selectorChipActive,
                                    rmFull && !isRoomSelected && kycStyles.roomChipFull,
                                  ]}
                                  onPress={() => handleSelectRoom(rm.id)}
                                  activeOpacity={0.8}
                                >
                                  <Text
                                    style={[
                                      kycStyles.roomChipTitle,
                                      isRoomSelected && kycStyles.selectorChipTextActive,
                                      rmFull && !isRoomSelected && { color: '#B91C1C' },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {rm.label ? localizeRoomText(rm.label, tr) : `Room ${rm.roomNo}`}
                                  </Text>
                                  <Text
                                    style={[
                                      kycStyles.roomChipSub,
                                      isRoomSelected && { color: 'rgba(255,255,255,0.85)' },
                                      rmFull && !isRoomSelected && { color: '#DC2626' },
                                    ]}
                                  >
                                    {`${occupied}/${total} • ${rmIsAc ? 'AC' : 'Non-AC'}`}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    ) : (
                      <Text style={kycStyles.lockedHintText}>Select a floor above to view its rooms.</Text>
                    )}

                    {/* STEP C: SELECT BED */}
                    {room ? (
                      <View style={kycStyles.allotmentBlock}>
                        <Text style={kycStyles.allotmentStepLabel}>Select Bed</Text>
                        <View style={modalStyles.bedSelectionGrid}>
                          {Array.from({ length: bedState.totalBeds }, (_, i) => i + 1).map((b) => {
                            const occupant =
                              room?.tenants.find((t) => parseBedNumber(t.bed) === b) ||
                              (bedState.totalBeds === 1 && bedState.isRoomFull ? room?.tenants[0] : undefined);
                            const isOccupied = Boolean(occupant) || bedState.occupiedBeds.includes(b);
                            const isSelected = !isOccupied && bedNumber === b;
                            return (
                              <TouchableOpacity
                                key={b}
                                style={[
                                  modalStyles.bedCard,
                                  isSelected && modalStyles.bedCardSelected,
                                  isOccupied && modalStyles.bedCardOccupied,
                                ]}
                                disabled={isOccupied}
                                onPress={() => setBedNumber(b)}
                              >
                                <Ionicons
                                  name={isOccupied ? 'person' : 'bed'}
                                  size={18}
                                  color={isSelected ? '#FFFFFF' : isOccupied ? BUILDING_COLORS.success : BUILDING_COLORS.primary}
                                />
                                <Text
                                  style={[modalStyles.bedCardText, isSelected && modalStyles.bedCardTextSelected]}
                                  numberOfLines={1}
                                >
                                  {`${tr('bed')} ${b}`}
                                </Text>
                                {isOccupied && (
                                  <Text
                                    style={modalStyles.bedOccupantText}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                  >
                                    {occupant?.name || tr('occupied')}
                                  </Text>
                                )}
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        {bedState.isRoomFull && (
                          <View
                            style={{
                              backgroundColor: '#FEF2F2',
                              borderColor: '#FECACA',
                              borderWidth: 1,
                              borderRadius: 10,
                              paddingVertical: 8,
                              paddingHorizontal: 10,
                              marginTop: 10,
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 6,
                            }}
                          >
                            <Ionicons name="alert-circle" size={16} color="#DC2626" />
                            <Text style={{ color: '#B91C1C', fontSize: 12, fontWeight: '700', flex: 1 }}>
                              {bedState.totalBeds === 1
                                ? tr('single_bed_already_occupied_msg')
                                : tr('all_n_beds_occupied_msg', { count: String(bedState.totalBeds) })}
                            </Text>
                          </View>
                        )}
                      </View>
                    ) : selectedFloor ? (
                      <Text style={kycStyles.lockedHintText}>Select a room above to choose an available bed.</Text>
                    ) : null}
                  </>
                )}
              </View>

              {/* RENT & LEASE */}
              {isAllotmentUnlocked && (
                <View style={modalStyles.formSection}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <View style={[modalStyles.formSectionTitle, { marginBottom: 0 }]}>
                      <Ionicons
                        name="cash-outline"
                        size={22}
                        color={BUILDING_COLORS.primary}
                        style={{ marginRight: 8 }}
                      />
                      <Text style={modalStyles.formSectionTitle}>
                        {tr('rent_and_checkin')}
                      </Text>
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 6,
                        backgroundColor: isAc ? '#EDE9FE' : '#F1F5F9',
                        borderWidth: 1,
                        borderColor: isAc ? '#C4B5FD' : '#E2E8F0',
                      }}
                    >
                      <MaterialCommunityIcons
                        name={isAc ? 'air-conditioner' : 'fan'}
                        size={12}
                        color={isAc ? '#6C2BD9' : '#64748B'}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={{ color: isAc ? '#6C2BD9' : '#475569', fontSize: 11, fontWeight: '800' }}>
                        {isAc ? tr('ac_room_badge') : tr('non_ac_label')}
                      </Text>
                    </View>
                  </View>

                  <View style={modalStyles.inputGroup}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <Text style={modalStyles.inputLabel}>{tr('monthly_rent_inr_label')}</Text>
                      {isAc && acExtra > 0 ? (
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#6C2BD9' }}>
                          {tr('base_plus_ac_rent', {
                            base: String(baseRent),
                            ac: String(acExtra),
                          })}
                        </Text>
                      ) : null}
                    </View>
                    <View style={modalStyles.inputWrapper}>
                      <Ionicons
                        name="cash-outline"
                        size={18}
                        color={BUILDING_COLORS.primary}
                        style={modalStyles.inputIcon}
                      />
                      <TextInput
                        value={rent}
                        onChangeText={setRent}
                        style={modalStyles.modernInput}
                        placeholder={tr('eg_7000')}
                        placeholderTextColor={BUILDING_COLORS.lightGray}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <View style={modalStyles.inputGroup}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <Text style={modalStyles.inputLabel}>{tr('checkin_numbers_only')}</Text>
                      <TouchableOpacity
                        onPress={handleSetTodayDate}
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          backgroundColor: 'rgba(108, 43, 217, 0.1)',
                          borderRadius: 6,
                        }}
                      >
                        <Text style={{ color: BUILDING_COLORS.primary, fontSize: 11, fontWeight: '700' }}>
                          {tr('today')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={[modalStyles.inputWrapper, dateError ? { borderColor: '#EF4444', borderWidth: 1.5 } : null]}>
                      <Ionicons
                        name="calendar-outline"
                        size={18}
                        color={dateError ? '#EF4444' : BUILDING_COLORS.primary}
                        style={modalStyles.inputIcon}
                      />
                      <TextInput
                        value={checkIn}
                        onChangeText={handleDateChange}
                        style={modalStyles.modernInput}
                        placeholder={tr('select_checkin_date')}
                        placeholderTextColor={BUILDING_COLORS.lightGray}
                        keyboardType="numeric"
                        maxLength={10}
                      />
                    </View>
                    {dateError ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                        <Ionicons name="alert-circle" size={13} color="#EF4444" />
                        <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '700' }}>
                          {dateError}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              )}

              {/* SUBMIT BUTTON */}
              <TouchableOpacity
                style={[modalStyles.submitBtn, !canSubmit && { opacity: 0.5 }]}
                onPress={handleConfirm}
                activeOpacity={0.8}
                disabled={!canSubmit}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={modalStyles.submitBtnText}>
                      {isKycMode ? 'Complete Registration' : tr('confirm_registration')}
                    </Text>
                    <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const kycStyles = StyleSheet.create({
  modeToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    gap: 6,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  modeTabActive: {
    backgroundColor: BUILDING_COLORS.primary,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: BUILDING_COLORS.primary,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    paddingHorizontal: 12,
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: BUILDING_COLORS.primary,
  },
  stepDotDone: {
    backgroundColor: '#059669',
  },
  stepDotIdle: {
    backgroundColor: '#E2E8F0',
  },
  stepDotText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  stepLabelDone: {
    color: '#059669',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
    marginBottom: 16,
  },
  stepLineDone: {
    backgroundColor: '#059669',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },
  phoneOtpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sendOtpBtn: {
    backgroundColor: BUILDING_COLORS.primary,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 88,
  },
  verifyOtpBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  sendOtpBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  otpBox: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  otpHintText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  demoOtpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#C4B5FD',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  demoOtpPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#5B21B6',
    letterSpacing: 1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
    flex: 1,
  },
  lockedSection: {
    opacity: 0.78,
    backgroundColor: '#F8FAFC',
  },
  lockedHintText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
    lineHeight: 17,
  },
  uploadSingle: {
    marginTop: 4,
  },
  allotmentBlock: {
    marginTop: 10,
  },
  allotmentStepLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  selectorRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 2,
  },
  selectorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  selectorChipActive: {
    backgroundColor: BUILDING_COLORS.primary,
    borderColor: BUILDING_COLORS.primary,
  },
  selectorChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: BUILDING_COLORS.primary,
  },
  selectorChipTextActive: {
    color: '#FFFFFF',
  },
  roomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roomChip: {
    minWidth: '30%',
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  roomChipFull: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  roomChipTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  roomChipSub: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  uploadDropzone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 4,
  },
  uploadTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: BUILDING_COLORS.primary,
  },
  uploadSub: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  previewBox: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    height: 112,
    backgroundColor: '#0F172A',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewActions: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    flexDirection: 'row',
    gap: 6,
  },
  previewActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  previewActionText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});

export default TenantRegistrationModal;
