import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { modalStyles } from './HostelIdProofModal.styles';
import { useHostelIdProof } from './useHostelIdProof';
import { useLanguage } from '../../../../../../utils/LanguageContext';

export interface HostelIdProofModalProps {
  visible: boolean;
  onClose: () => void;
  propertyTitle: string;
  requestId: string;
  property?: any;
  currentAadhaarNumber?: string;
  currentFrontImage?: string;
  currentBackImage?: string;
  currentIdProofStatus?: string;
  adminNote?: string;
  onSubmitSuccess?: (updatedRequest?: any) => void;
}

export function HostelIdProofModal({
  visible,
  onClose,
  propertyTitle,
  requestId,
  currentAadhaarNumber = '',
  currentFrontImage = '',
  currentBackImage = '',
  currentIdProofStatus = 'Not Submitted',
  adminNote = '',
  onSubmitSuccess,
}: HostelIdProofModalProps) {
  const { t } = useLanguage();
  const localizedIdStatus =
    currentIdProofStatus === 'Approved'
      ? t('approved_status')
      : currentIdProofStatus === 'Rejected'
        ? t('rejected_status')
        : currentIdProofStatus === 'Submitted'
          ? t('submitted_status')
          : t('not_submitted_status');
  const {
    aadhaarNumber,
    formattedDisplay,
    frontImage,
    backImage,
    setFrontImage,
    setBackImage,
    isSubmitting,
    isSubmittedOrApproved,
    formatAadhaarInput,
    handleSelectImageOption,
    handleSubmitIdProof,
  } = useHostelIdProof({
    visible,
    requestId,
    currentAadhaarNumber,
    currentFrontImage,
    currentBackImage,
    currentIdProofStatus,
    onClose,
    onSubmitSuccess,
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={modalStyles.overlay}>
            <View style={modalStyles.contentCard}>
              {/* Header */}
              <View style={modalStyles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.title}>{t('upload_id_proof_to_join')}</Text>
                  <Text style={modalStyles.subtitle} numberOfLines={1}>
                    {propertyTitle}
                  </Text>
                </View>
                <TouchableOpacity
                  style={modalStyles.closeBtn}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Approval Notice Banner */}
              <View style={modalStyles.acceptedBanner}>
                <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.acceptedBannerTitle}>
                    {t('request_accepted_by_owner')}
                  </Text>
                  <Text style={modalStyles.acceptedBannerSubtitle}>
                    {isSubmittedOrApproved
                      ? t('your_aadhaar_status_msg', { status: localizedIdStatus })
                      : 'Upload your Aadhaar front photo to complete joining verification.'}
                  </Text>
                </View>
              </View>

              {adminNote ? (
                <View style={modalStyles.noteBanner}>
                  <Ionicons name="information-circle" size={16} color="#0284C7" />
                  <Text style={modalStyles.noteText}>{t('note_colon')} {adminNote}</Text>
                </View>
              ) : null}

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                {/* 1. Aadhaar Card Number Input */}
                <View style={modalStyles.section}>
                  <Text style={modalStyles.label}>
                    {t('aadhaar_card_12_digits_req')}
                  </Text>
                  <View style={modalStyles.inputWrap}>
                    <Ionicons name="card-outline" size={18} color="#7C3AED" />
                    <TextInput
                      style={modalStyles.textInput}
                      placeholder={t('aadhaar_12_digit_masked_placeholder')}
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      maxLength={14}
                      value={formattedDisplay}
                      onChangeText={formatAadhaarInput}
                    />
                    {aadhaarNumber.length === 12 && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color="#16A34A"
                      />
                    )}
                  </View>
                </View>

                {/* 2. Aadhaar Front Image Upload */}
                <View style={modalStyles.section}>
                  <View style={modalStyles.labelRow}>
                    <Text style={modalStyles.label}>{t('aadhaar_front_side_req')}</Text>
                    {frontImage ? (
                      <View style={modalStyles.readyBadge}>
                        <Ionicons
                          name="checkmark"
                          size={12}
                          color="#16A34A"
                        />
                        <Text style={modalStyles.readyBadgeText}>
                          {t('front_photo_ready')}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {frontImage ? (
                    <View style={modalStyles.previewContainer}>
                      <Image
                        source={{ uri: frontImage }}
                        style={modalStyles.previewImage}
                        resizeMode="cover"
                      />
                      <View style={modalStyles.previewActionBar}>
                        <TouchableOpacity
                          style={modalStyles.changePhotoBtn}
                          onPress={() => handleSelectImageOption('front')}
                          activeOpacity={0.8}
                        >
                          <Ionicons
                            name="camera-reverse"
                            size={14}
                            color="#7C3AED"
                          />
                          <Text style={modalStyles.changePhotoBtnText}>
                            {t('change_front_photo')}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={modalStyles.removeBtn}
                          onPress={() => setFrontImage('')}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="trash-outline" size={14} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={modalStyles.uploadBox}
                      onPress={() => handleSelectImageOption('front')}
                      activeOpacity={0.8}
                    >
                      <View style={modalStyles.uploadIconCircle}>
                        <Ionicons
                          name="cloud-upload-outline"
                          size={24}
                          color="#7C3AED"
                        />
                      </View>
                      <Text style={modalStyles.uploadMainText}>
                        {t('upload_aadhaar_front_short')}
                      </Text>
                      <Text style={modalStyles.uploadSubText}>
                        {t('clear_photo_name_dob_photo')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Trust & Security Tag */}
                <View style={modalStyles.privacyBox}>
                  <Ionicons
                    name="shield-checkmark"
                    size={16}
                    color="#059669"
                  />
                  <Text style={modalStyles.privacyText}>
                    {t('uidai_compliant_encrypted_privacy')}
                  </Text>
                </View>
              </ScrollView>

              {/* Fixed Bottom Action Button */}
              <View style={modalStyles.footer}>
                <TouchableOpacity
                  style={[
                    modalStyles.submitButton,
                    (!frontImage || aadhaarNumber.length !== 12 || isSubmitting) &&
                    modalStyles.submitButtonDisabled,
                  ]}
                  activeOpacity={0.85}
                  disabled={
                    !frontImage || aadhaarNumber.length !== 12 || isSubmitting
                  }
                  onPress={handleSubmitIdProof}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={modalStyles.submitButtonText}>
                        {isSubmittedOrApproved
                          ? t('update_id_proof_docs')
                          : t('submit_docs_to_owner')}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

