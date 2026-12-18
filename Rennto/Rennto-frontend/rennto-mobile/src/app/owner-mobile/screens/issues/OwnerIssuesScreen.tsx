import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/navigation.types';
import { issueStyles } from './css/IssuesScreen.styles';
import { IssuesHeader } from './components/IssuesHeader';
import { OwnerMaintenanceIssuesTab } from './components/OwnerMaintenanceIssuesTab';
import { OwnerTenantRequestsTab } from './components/OwnerTenantRequestsTab';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { ActionConfirmationModal } from './components/ActionConfirmationModal';
import { AllotNewTenantModal } from './components/AllotNewTenantModal';
import { useLanguage } from '../../../../utils/LanguageContext';
import { formatNotificationBadge } from '../../../../services/api/ownerNotificationUtils';
import { useOwnerIssuesScreen } from './hooks/useOwnerIssuesScreen';

type Props = Partial<NativeStackScreenProps<RootStackParamList, 'OwnerOperations'>> & {
  onNavigateHome?: () => void;
  navigation?: any;
};

export const OwnerIssuesScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);

  const {
    floors,
    mainTab,
    setMainTab,
    activeIssueFilter,
    setActiveIssueFilter,
    issueSearchQuery,
    setIssueSearchQuery,
    filteredIssues,
    computedIssueCounts,
    activeRequestFilter,
    setActiveRequestFilter,
    activeTypeFilter,
    setActiveTypeFilter,
    typeCounts,
    requestSearchQuery,
    setRequestSearchQuery,
    filteredRequests,
    computedRequestCounts,
    previewDocType,
    setPreviewDocType,
    previewRequest,
    setPreviewRequest,
    confirmAction,
    setConfirmAction,
    confirmRequest,
    setConfirmRequest,
    allotModalVisible,
    setAllotModalVisible,
    allotTargetRequest,
    setAllotTargetRequest,
    handleOpenAllotModal,
    handleConfirmNewTenantAllotment,
    handleOpenActionModal,
    handleConfirmAction,
    handleUpdateStatusWithAllotment,
    handleOpenDocModal,
    updateIssueStatus,
    reviewIdProof,
    requestCounts,
    upcomingVisits,
    totalVisits,
    visitsLoaded,
    isScrolled,
    setIsScrolled,
  } = useOwnerIssuesScreen();

  return (
    <View style={{ flex: 1, backgroundColor: '#7C3AED' }}>
      <FocusAwareStatusBar barStyle="light-content" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in purple theme (#7C3AED) */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#7C3AED',
            zIndex: 1000,
          }}
        />
      )}

      <SafeAreaView style={issueStyles.container} edges={['left', 'right', 'bottom']}>
        <View style={{ flex: 1 }}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={issueStyles.scrollContent}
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
            {/* 1. TOP PURPLE GRADIENT HERO */}
            <IssuesHeader
              title={t('service_desk') || 'Service Desk'}
              subtitle={
                mainTab === 'issues'
                  ? (t('all_maintenance_repair_issues') || 'All Maintenance & Repair Issues')
                  : (t('tenant_shift_vacate_requests') || 'Tenant Shift & Vacate Requests')
              }
            />

            {/* 2. TWO MAIN OPTIONS TOGGLE: ISSUES vs REQUESTS */}
            <View style={issueStyles.mainModeToggleContainer}>
              {/* Option 1: Issues */}
              <TouchableOpacity
                onPress={() => setMainTab('issues')}
                activeOpacity={0.8}
                style={[
                  issueStyles.mainModeToggleBtn,
                  mainTab === 'issues' && issueStyles.mainModeToggleBtnActive,
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={mainTab === 'issues' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    issueStyles.mainModeToggleText,
                    mainTab === 'issues' && issueStyles.mainModeToggleTextActive,
                  ]}
                >
                  {t('issues') || 'Issues'}
                </Text>
                {computedIssueCounts.pending > 0 && (
                  <View
                    style={[
                      issueStyles.mainModeBadge,
                      mainTab === 'issues' && issueStyles.mainModeBadgeActive,
                    ]}
                  >
                    <Text
                      style={[
                        issueStyles.mainModeBadgeText,
                        mainTab === 'issues' && issueStyles.mainModeBadgeTextActive,
                      ]}
                    >
                      {formatNotificationBadge(computedIssueCounts.pending)}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* Option 2: Requests */}
              <TouchableOpacity
                onPress={() => setMainTab('requests')}
                activeOpacity={0.8}
                style={[
                  issueStyles.mainModeToggleBtn,
                  mainTab === 'requests' && issueStyles.mainModeToggleBtnActive,
                ]}
              >
                <Ionicons
                  name="swap-horizontal-outline"
                  size={18}
                  color={mainTab === 'requests' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    issueStyles.mainModeToggleText,
                    mainTab === 'requests' && issueStyles.mainModeToggleTextActive,
                  ]}
                >
                  {t('requests') || 'Requests'}
                </Text>
                {requestCounts.unreadPending > 0 && (
                  <View
                    style={[
                      issueStyles.mainModeBadge,
                      mainTab === 'requests' && issueStyles.mainModeBadgeActive,
                    ]}
                  >
                    <Text
                      style={[
                        issueStyles.mainModeBadgeText,
                        mainTab === 'requests' && issueStyles.mainModeBadgeTextActive,
                      ]}
                    >
                      {formatNotificationBadge(requestCounts.unreadPending)}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Quick Banner: Scheduled Prospect Visits */}
            <TouchableOpacity
              onPress={() => (navigation as any)?.navigate?.('OwnerVisits')}
              activeOpacity={0.88}
              style={{
                backgroundColor: '#EDE9FE',
                borderRadius: 14,
                marginHorizontal: 16,
                marginTop: 8,
                marginBottom: 6,
                paddingVertical: 11,
                paddingHorizontal: 14,
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#DDD6FE',
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#5B21B6' }}>
                  Scheduled Visits
                </Text>
                <Text style={{ fontSize: 11, color: '#6D28D9', marginTop: 2 }}>
                  {visitsLoaded
                    ? upcomingVisits > 0
                      ? `${upcomingVisits} upcoming visit${upcomingVisits === 1 ? '' : 's'} • ${totalVisits} total`
                      : `No upcoming visits • ${totalVisits} total`
                    : 'View prospect property walk-throughs & appointments'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>View</Text>
                {upcomingVisits > 0 && (
                  <View
                    style={{
                      backgroundColor: '#7C3AED',
                      borderRadius: 10,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: '#FFFFFF',
                      }}
                    >
                      {formatNotificationBadge(upcomingVisits)}
                    </Text>
                  </View>
                )}
                <Ionicons name="chevron-forward" size={16} color="#7C3AED" />
              </View>
            </TouchableOpacity>

            {/* 3. CONTENT BASED ON SELECTED TAB */}
            {mainTab === 'issues' ? (
              <OwnerMaintenanceIssuesTab
                activeIssueFilter={activeIssueFilter}
                setActiveIssueFilter={setActiveIssueFilter}
                computedIssueCounts={computedIssueCounts}
                issueSearchQuery={issueSearchQuery}
                setIssueSearchQuery={setIssueSearchQuery}
                filteredIssues={filteredIssues}
                onUpdateStatus={updateIssueStatus}
                t={t}
              />
            ) : (
              <OwnerTenantRequestsTab
                activeTypeFilter={activeTypeFilter}
                setActiveTypeFilter={setActiveTypeFilter}
                typeCounts={typeCounts}
                activeRequestFilter={activeRequestFilter}
                setActiveRequestFilter={setActiveRequestFilter}
                computedRequestCounts={computedRequestCounts}
                requestSearchQuery={requestSearchQuery}
                setRequestSearchQuery={setRequestSearchQuery}
                filteredRequests={filteredRequests}
                onRequestAction={handleOpenActionModal}
                onUpdateStatus={handleUpdateStatusWithAllotment}
                onReviewIdProof={(req) => {
                  setPreviewDocType('aadhaar');
                  setPreviewRequest(req);
                }}
                onOpenDoc={handleOpenDocModal}
                onAllotRoom={handleOpenAllotModal}
                t={t}
              />
            )}
          </ScrollView>
        </View>
      </SafeAreaView>

      {/* DOCUMENT PREVIEW MODAL */}
      <DocumentPreviewModal
        visible={!!previewDocType}
        docType={previewDocType}
        request={previewRequest}
        onClose={() => {
          setPreviewDocType(null);
          setPreviewRequest(null);
        }}
        onApproveIdProof={async (requestId, note) => {
          await reviewIdProof(requestId, 'Approved', note);
          setPreviewDocType(null);
          setPreviewRequest(null);
          Alert.alert(t('id_proof_approved_title'), t('id_proof_verified_approved_msg'));
        }}
        onRejectIdProof={async (requestId, note) => {
          await reviewIdProof(requestId, 'Rejected', note);
          setPreviewDocType(null);
          setPreviewRequest(null);
          Alert.alert(t('id_proof_rejected_title'), t('id_proof_rejected_reupload_msg'));
        }}
      />

      {/* ACTION CONFIRMATION MODAL */}
      <ActionConfirmationModal
        visible={!!confirmAction}
        actionType={confirmAction}
        request={confirmRequest}
        onClose={() => {
          setConfirmAction(null);
          setConfirmRequest(null);
        }}
        onConfirm={handleConfirmAction}
      />

      {/* ALLOT NEW TENANT ROOM & BED MODAL */}
      <AllotNewTenantModal
        visible={allotModalVisible}
        request={allotTargetRequest}
        floors={floors}
        onClose={() => {
          setAllotModalVisible(false);
          setAllotTargetRequest(null);
        }}
        onConfirmAllotment={handleConfirmNewTenantAllotment}
      />
    </View>
  );
};

export default OwnerIssuesScreen;
