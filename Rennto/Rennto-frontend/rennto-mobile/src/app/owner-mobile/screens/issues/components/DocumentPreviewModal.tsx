import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import styles from './DocumentPreviewModal.styles';
import { DocumentPreviewContent, isValidDocUri } from './DocumentPreviewContent';

interface DocumentPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  docType: 'aadhaar' | 'receipt' | null;
  request: TenantRequestItem | null;
  onApproveIdProof?: (requestId: string, adminNote?: string) => void | Promise<void>;
  onRejectIdProof?: (requestId: string, adminNote?: string) => void | Promise<void>;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  visible,
  onClose,
  docType,
  request,
  onApproveIdProof,
  onRejectIdProof,
}) => {
  const { t } = useLanguage();
  const [selectedSide, setSelectedSide] = useState<'front' | 'back'>('front');
  const [processingAction, setProcessingAction] = useState<'approve' | 'reject' | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [receiptLoadFailed, setReceiptLoadFailed] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setSelectedSide('front');
      setProcessingAction(null);
      setImageLoadFailed(false);
      setReceiptLoadFailed(false);
    }
  }, [visible, request]);

  React.useEffect(() => {
    setImageLoadFailed(false);
  }, [selectedSide]);

  if (!request || !docType) return null;

  const isAadhaar = docType === 'aadhaar';
  const activeImage = selectedSide === 'front' ? request.aadhaarFrontImage : request.aadhaarBackImage;
  const hasUploadedImages = Boolean(request.aadhaarFrontImage || request.aadhaarBackImage);
  const canShowActiveImage = isValidDocUri(activeImage) && !imageLoadFailed;
  const canShowReceiptImage = isValidDocUri(request.paymentReceiptUrl) && !receiptLoadFailed;

  const isProcessing = processingAction !== null;

  const handleApprove = async () => {
    if (!onApproveIdProof || isProcessing) return;
    setProcessingAction('approve');
    try {
      await onApproveIdProof(request.id);
    } finally {
      setProcessingAction(null);
    }
  };

  const handleReject = async () => {
    if (!onRejectIdProof || isProcessing) return;
    setProcessingAction('reject');
    try {
      await onRejectIdProof(request.id);
    } finally {
      setProcessingAction(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Modal Header */}
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: isAadhaar ? '#EDE9FE' : '#DCFCE7' },
                ]}
              >
                <Ionicons
                  name={isAadhaar ? 'card-outline' : 'receipt-outline'}
                  size={20}
                  color={isAadhaar ? '#7C3AED' : '#16A34A'}
                />
              </View>
              <View>
                <Text style={styles.title}>
                  {isAadhaar ? t('aadhaar_id_proof_review') : t('payment_proof_receipt')}
                </Text>
                <Text style={styles.subtitle}>{request.tenantName}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Modal Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <DocumentPreviewContent
              docType={docType}
              request={request}
              selectedSide={selectedSide}
              onSelectSide={setSelectedSide}
              activeImage={activeImage}
              hasUploadedImages={hasUploadedImages}
              canShowActiveImage={canShowActiveImage}
              canShowReceiptImage={canShowReceiptImage}
              onImageLoadError={() => setImageLoadFailed(true)}
              onReceiptLoadError={() => setReceiptLoadFailed(true)}
            />
          </ScrollView>

          {/* Action Buttons for Owner (hidden once ID Proof is already Approved) */}
          {isAadhaar &&
          request?.idProofStatus !== 'Approved' &&
          (onApproveIdProof || onRejectIdProof) ? (
            <View style={styles.ownerActionsBar}>
              <TouchableOpacity
                style={[
                  styles.modalActionBtn,
                  styles.approveIdBtn,
                  processingAction === 'reject' && { opacity: 0.6 },
                ]}
                onPress={handleApprove}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {processingAction === 'approve' ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                    <Text style={styles.modalActionBtnText}>{t('approve_id_proof')}</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalActionBtn,
                  styles.rejectIdBtn,
                  processingAction === 'approve' && { opacity: 0.6 },
                ]}
                onPress={handleReject}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {processingAction === 'reject' ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Ionicons name="close-circle" size={16} color="#FFFFFF" />
                    <Text style={styles.modalActionBtnText}>{t('reject_id_proof')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.doneBtnText}>{t('close_preview')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};
