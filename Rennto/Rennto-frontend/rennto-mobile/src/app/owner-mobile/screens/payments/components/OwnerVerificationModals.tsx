import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, TextInput, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import styles, { COLORS } from '../OwnerPaymentsScreen.styles';
import { getDynamicDueDate, getDynamicDueDateDisplay } from '../OwnerPayments.constants';

interface OwnerVerificationModalsProps {
  // Verification Queue Modal
  showVerifyModal: boolean;
  setShowVerifyModal: (show: boolean) => void;
  verificationQueue: any[];
  setSelectedProof: (proof: any) => void;
  setPartialPaymentData: (data: any) => void;
  setShowPartialPaymentModal: (show: boolean) => void;
  setSelectedScreenshot: (uri: string | null) => void;
  handleRejectPayment: (proofId: any, txn_ref: string, tenantPhone?: string, tenantName?: string) => void;
  handleVerifyPayment: (proofId: any, tenantId: any, txn_ref: string, tenantPhone?: string, tenantName?: string) => void;

  // Reject Modal
  showRejectModal: boolean;
  setShowRejectModal: (show: boolean) => void;
  rejectionReason: string;
  setRejectionReason: (reason: string) => void;
  submitRejectPayment: () => void;

  // Screenshot Zoom Modal
  selectedScreenshot: string | null;

  t: (key: string) => string;
}

export const OwnerVerificationModals: React.FC<OwnerVerificationModalsProps> = ({
  showVerifyModal,
  setShowVerifyModal,
  verificationQueue,
  setSelectedProof,
  setPartialPaymentData,
  setShowPartialPaymentModal,
  setSelectedScreenshot,
  handleRejectPayment,
  handleVerifyPayment,
  showRejectModal,
  setShowRejectModal,
  rejectionReason,
  setRejectionReason,
  submitRejectPayment,
  selectedScreenshot,
  t,
}) => {
  return (
    <>
      {/* Verification Modal */}
      <Modal visible={showVerifyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.verificationModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('Verify payment') || 'Verify Payment'}</Text>
              <TouchableOpacity onPress={() => setShowVerifyModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.requestsList}>
                {verificationQueue.length > 0 ? (
                  verificationQueue.map((proof) => {
                    const remaining = Math.max(0, (proof.total_rent || 0) - (proof.total_paid_so_far || 0) - proof.amount);
                    return (
                      <View key={proof.id} style={styles.proofCard}>
                        <View style={styles.proofHeader}>
                          <View style={styles.proofTenantInfo}>
                            <View style={styles.proofAvatar}>
                              <Text style={styles.proofAvatarText}>{proof.name.charAt(0)}</Text>
                            </View>
                            <View>
                              <Text style={styles.proofName}>{proof.name}</Text>
                              <Text style={styles.proofRoom}>{proof.room}</Text>
                            </View>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ fontSize: 12, color: '#6B7280' }}>Total Rent: ₹{proof.total_rent?.toLocaleString()}</Text>
                            <Text style={styles.proofAmount}>Paid: ₹{proof.amount.toLocaleString()}</Text>
                            <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: 'bold' }}>
                              Remaining: ₹{remaining.toLocaleString()}
                            </Text>
                          </View>
                        </View>

                        {proof.proofImage ? (
                          <>
                            <Text style={styles.proofLabel}>{t('Payment screenshot') || 'Payment Screenshot'}</Text>
                            {proof.description && (
                              <View style={styles.notifMessageContainer}>
                                <Ionicons name="chatbubble-ellipses-outline" size={16} color="#6366F1" />
                                <Text style={styles.notifMessage}>{proof.description}</Text>
                              </View>
                            )}
                            <TouchableOpacity style={styles.screenshotPlaceholder} onPress={() => setSelectedScreenshot(proof.proofImage)}>
                              <Image source={{ uri: proof.proofImage }} style={styles.screenshotImage} />
                              <View style={styles.zoomBadge}>
                                <Ionicons name="expand" size={16} color="#FFF" />
                                <Text style={styles.zoomText}>{t('Tap to zoom') || 'Tap to Zoom'}</Text>
                              </View>
                            </TouchableOpacity>
                          </>
                        ) : (
                          <View style={styles.cashPaymentNoticeContainer}>
                            <View style={styles.cashNoticeHeader}>
                              <MaterialCommunityIcons name="cash-multiple" size={32} color="#10B981" />
                              <Text style={styles.cashNoticeTitle}>Cash Payment Requested</Text>
                            </View>
                            <Text style={styles.cashNoticeSubtitle}>The tenant has requested to pay in cash.</Text>
                            {proof.description && (
                              <View style={styles.cashNoteContainer}>
                                <Text style={styles.cashNoteLabel}>Tenant's Note:</Text>
                                <Text style={styles.cashNoteText}>"{proof.description}"</Text>
                              </View>
                            )}
                          </View>
                        )}

                        <View style={styles.proofFooter}>
                          <Text style={styles.proofTimestamp}>{proof.timestamp}</Text>
                          <View style={styles.proofActions}>
                            <TouchableOpacity
                              style={styles.partialBtn}
                              onPress={() => {
                                setSelectedProof(proof);
                                setPartialPaymentData({
                                  paidAmount: proof.amount,
                                  remainingBalance: remaining,
                                  remainingDueDate: getDynamicDueDate(10),
                                  remainingDueDateDisplay: getDynamicDueDateDisplay(10),
                                  tenantNote: proof.description || '',
                                });
                                setShowPartialPaymentModal(true);
                              }}
                            >
                              <MaterialCommunityIcons name="percent" size={18} color="#FFF" />
                              <Text style={styles.partialBtnText}>{t('Remaining') || 'Remaining'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.rejectSmallBtn} onPress={() => handleRejectPayment(proof.id, proof.txn_ref, proof.tenant_phone, proof.name)}>
                              <Ionicons name="close" size={10} color="#FFF" />
                              <Text style={styles.rejectSmallText}>{t('Reject') || 'Reject'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.verifySmallBtn} onPress={() => handleVerifyPayment(proof.id, proof.tenantId, proof.txn_ref, proof.tenant_phone, proof.name)}>
                              <Ionicons name="checkmark" size={18} color="#FFF" />
                              <Text style={styles.verifySmallText}>{t('Verify') || 'Verify'}</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })
                ) : (
                  <View style={styles.noProofsContainer}>
                    <MaterialCommunityIcons name="check-circle-outline" size={64} color={COLORS.successGreen} />
                    <Text style={styles.noProofsText}>{t('No payment proofs') || 'No Payment Proofs'}</Text>
                    <Text style={styles.noProofsSubtext}>{t('All payments verified') || 'All payments verified for this date'}</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Reject Payment Modal */}
      <Modal visible={showRejectModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.rejectModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('Reject payment') || 'Reject Payment'}</Text>
              <TouchableOpacity onPress={() => setShowRejectModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={{ paddingVertical: 20 }}>
              <Text style={styles.rejectLabel}>{t('Reason for Rejection') || 'Reason for Rejection'}</Text>
              <TextInput
                style={styles.rejectInput}
                placeholder={t('e.g. Screenshot blurry, Amount incorrect') || 'e.g. Screenshot blurry, Amount incorrect'}
                placeholderTextColor="#6B7280"
                value={rejectionReason}
                onChangeText={setRejectionReason}
                multiline
              />
            </View>
            <TouchableOpacity style={styles.rejectConfirmBtn} onPress={submitRejectPayment}>
              <Text style={styles.rejectConfirmText}>{t('Confirm Rejection') || 'Confirm Rejection'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Full Image Zoom Modal */}
      <Modal visible={Boolean(selectedScreenshot)} transparent animationType="fade" onRequestClose={() => setSelectedScreenshot(null)}>
        <View style={styles.fullImageModalContainer}>
          <TouchableOpacity style={styles.fullImageCloseBtn} onPress={() => setSelectedScreenshot(null)}>
            <Ionicons name="arrow-back" size={28} color="#FFF" />
          </TouchableOpacity>
          {selectedScreenshot && <Image source={{ uri: selectedScreenshot }} style={styles.fullImagePreview} resizeMode="contain" />}
        </View>
      </Modal>
    </>
  );
};

export default OwnerVerificationModals;
