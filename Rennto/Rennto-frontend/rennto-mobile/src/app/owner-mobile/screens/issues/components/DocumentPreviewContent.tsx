import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import styles from './DocumentPreviewModal.styles';

export const isValidDocUri = (uri?: string): boolean => {
  if (!uri || typeof uri !== 'string') return false;
  const trimmed = uri.trim();
  if (trimmed.length < 15 || trimmed.startsWith('dummy_')) return false;
  return (
    trimmed.startsWith('data:image') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('file://')
  );
};

interface DocumentPreviewContentProps {
  docType: 'aadhaar' | 'receipt';
  request: TenantRequestItem;
  selectedSide: 'front' | 'back';
  onSelectSide: (side: 'front' | 'back') => void;
  activeImage?: string;
  hasUploadedImages: boolean;
  canShowActiveImage: boolean;
  canShowReceiptImage: boolean;
  onImageLoadError: () => void;
  onReceiptLoadError: () => void;
}

export const DocumentPreviewContent: React.FC<DocumentPreviewContentProps> = ({
  docType,
  request,
  selectedSide,
  onSelectSide,
  activeImage,
  hasUploadedImages,
  canShowActiveImage,
  canShowReceiptImage,
  onImageLoadError,
  onReceiptLoadError,
}) => {
  const { t } = useLanguage();
  const localizedIdStatus =
    request.idProofStatus === 'Approved'
      ? t('approved_status')
      : request.idProofStatus === 'Submitted'
      ? t('submitted_status')
      : request.idProofStatus === 'Rejected'
      ? t('rejected_status')
      : t('not_submitted_status');

  if (docType === 'aadhaar') {
    return (
      /* AADHAAR CARD PREVIEW & REVIEW */
      <View>
        {/* Status Bar */}
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>{t('id_verification_status_label')}</Text>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor:
                  request.idProofStatus === 'Approved'
                    ? '#DCFCE7'
                    : request.idProofStatus === 'Submitted'
                    ? '#EDE9FE'
                    : request.idProofStatus === 'Rejected'
                    ? '#FEE2E2'
                    : '#FEF3C7',
              },
            ]}
          >
            <Ionicons
              name={
                request.idProofStatus === 'Approved'
                  ? 'checkmark-circle'
                  : request.idProofStatus === 'Submitted'
                  ? 'time'
                  : 'alert-circle'
              }
              size={12}
              color={
                request.idProofStatus === 'Approved'
                  ? '#15803D'
                  : request.idProofStatus === 'Submitted'
                  ? '#6D28D9'
                  : request.idProofStatus === 'Rejected'
                  ? '#B91C1C'
                  : '#B45309'
              }
            />
            <Text
              style={[
                styles.statusPillText,
                {
                  color:
                    request.idProofStatus === 'Approved'
                      ? '#15803D'
                      : request.idProofStatus === 'Submitted'
                      ? '#6D28D9'
                      : request.idProofStatus === 'Rejected'
                      ? '#B91C1C'
                      : '#B45309',
                },
              ]}
            >
              {localizedIdStatus}
            </Text>
          </View>
        </View>

        {/* Front / Back Toggle Tabs */}
        {hasUploadedImages && (
          <View style={styles.sideTabContainer}>
            <TouchableOpacity
              style={[
                styles.sideTab,
                selectedSide === 'front' && styles.sideTabActive,
              ]}
              onPress={() => onSelectSide('front')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="image-outline"
                size={14}
                color={selectedSide === 'front' ? '#7C3AED' : '#64748B'}
              />
              <Text
                style={[
                  styles.sideTabText,
                  selectedSide === 'front' && styles.sideTabTextActive,
                ]}
              >
                {t('front_side_label')}
              </Text>
            </TouchableOpacity>

            {Boolean(request?.aadhaarBackImage) && (
            <TouchableOpacity
              style={[
                styles.sideTab,
                selectedSide === 'back' && styles.sideTabActive,
              ]}
              onPress={() => onSelectSide('back')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="images-outline"
                size={14}
                color={selectedSide === 'back' ? '#7C3AED' : '#64748B'}
              />
              <Text
                style={[
                  styles.sideTabText,
                  selectedSide === 'back' && styles.sideTabTextActive,
                ]}
              >
                {t('back_side_label')}
              </Text>
            </TouchableOpacity>
            )}
          </View>
        )}

        {/* Uploaded Document Image Preview */}
        {canShowActiveImage && activeImage ? (
          <View style={styles.imageCard}>
            <Image
              source={{ uri: activeImage }}
              style={styles.docImage}
              resizeMode="contain"
              onError={onImageLoadError}
            />
            <View style={styles.imageBadge}>
              <Text style={styles.imageBadgeText}>
                {selectedSide === 'front' ? t('aadhaar_front_side_photo') : t('aadhaar_back_side_photo')}
              </Text>
            </View>
          </View>
        ) : (
          /* Fallback UIDAI Mock Card when images not yet uploaded */
          <View style={styles.aadhaarCard}>
            <View style={styles.aadhaarGovBanner}>
              <Text style={styles.aadhaarGovText}>
                {t('gov_india_uidai')}
              </Text>
              <View style={styles.verifiedPill}>
                <Ionicons name="shield-checkmark" size={12} color="#7C3AED" />
                <Text style={styles.verifiedPillText}>{t('digital_id_label')}</Text>
              </View>
            </View>

            <View style={styles.aadhaarBody}>
              <View style={styles.aadhaarPhotoWrap}>
                <Ionicons name="person" size={44} color="#94A3B8" />
                <Text style={styles.aadhaarPhotoLabel}>{t('photo_upper')}</Text>
              </View>

              <View style={styles.aadhaarInfoWrap}>
                <Text style={styles.aadhaarNameLabel}>{t('name_short')}</Text>
                <Text style={styles.aadhaarNameValue}>{request.tenantName}</Text>

                <Text style={styles.aadhaarNameLabel}>{t('phone_short')}</Text>
                <Text style={styles.aadhaarDetailValue}>{request.phone}</Text>

                <Text style={styles.aadhaarNameLabel}>{t('property')}</Text>
                <Text style={styles.aadhaarDetailValue}>
                  {request.propertyName}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Aadhaar Number Strip */}
        <View style={styles.aadhaarNumberStrip}>
          <Ionicons name="lock-closed" size={14} color="#475569" />
          <Text style={styles.aadhaarNumberLabel}>{t('aadhaar_number_colon')}</Text>
          <Text style={styles.aadhaarNumberText}>
            {request.aadhaarNumber
              ? request.aadhaarNumber.replace(/(\d{4})(?=\d)/g, '$1 ')
              : 'XXXX XXXX 4589'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    /* PAYMENT PROOF RECEIPT PREVIEW */
    <View>
      {canShowReceiptImage && request.paymentReceiptUrl ? (
        <View style={[styles.imageCard, { marginBottom: 14 }]}>
          <Image
            source={{ uri: request.paymentReceiptUrl }}
            style={styles.docImage}
            resizeMode="contain"
            onError={onReceiptLoadError}
          />
          <View style={[styles.imageBadge, { backgroundColor: 'rgba(22, 163, 74, 0.9)' }]}>
            <Text style={styles.imageBadgeText}>{t('uploaded_payment_proof')}</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.receiptCard}>
        <View style={styles.receiptHeader}>
          <View style={styles.receiptSuccessIcon}>
            <Ionicons name="checkmark" size={24} color="#16A34A" />
          </View>
          <Text style={styles.receiptAmount}>
            {request.paymentReceiptAmount || (request.paidAmount ? `₹${request.paidAmount}` : request.monthlyRent ? String(request.monthlyRent) : '₹6,500')}
          </Text>
          <Text style={styles.receiptStatusText}>{t('payment_confirmed_label')}</Text>
        </View>

        <View style={styles.receiptDivider} />

        <View style={styles.receiptRow}>
          <Text style={styles.receiptLabel}>{t('tenant_name_label')}</Text>
          <Text style={styles.receiptValue}>{request.tenantName}</Text>
        </View>
        <View style={styles.receiptRow}>
          <Text style={styles.receiptLabel}>{t('property')}</Text>
          <Text style={styles.receiptValue}>{request.propertyName}</Text>
        </View>
        <View style={styles.receiptRow}>
          <Text style={styles.receiptLabel}>{t('payment_date_label')}</Text>
          <Text style={styles.receiptValue}>
            {request.paymentDate || request.paidAt || request.createdAt || t('recent_label')}
          </Text>
        </View>
        <View style={styles.receiptRow}>
          <Text style={styles.receiptLabel}>{t('payment_mode_label')}</Text>
          <Text style={styles.receiptValue}>
            {request.paymentMode || request.paymentType || t('upi_online_transfer')}
          </Text>
        </View>
        <View style={styles.receiptRow}>
          <Text style={styles.receiptLabel}>{t('receipt_id_label')}</Text>
          <Text style={[styles.receiptValue, { color: '#7C3AED' }]}>
            REC-{request.id.slice(-6).toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );
};
