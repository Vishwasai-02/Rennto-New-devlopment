import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { TenantCreateIssueModal } from '../issues/components/TenantCreateIssueModal';
import { NewStayRequestModal } from './components/NewStayRequestModal';
import { ServiceDeskRequestsTab } from './components/ServiceDeskRequestsTab';
import { ServiceDeskIssuesTab } from './components/ServiceDeskIssuesTab';
import { useLanguage } from '../../../../utils/LanguageContext';
import { styles as s } from './TenantServiceDeskScreen.styles';
import { useTenantServiceDesk, ServiceDeskTab } from './useTenantServiceDesk';

export type { ServiceDeskTab };

export interface TenantServiceDeskScreenProps {
  navigation?: any;
  initialTab?: ServiceDeskTab;
}

export function TenantServiceDeskScreen({
  navigation,
  initialTab = 'Issues',
}: TenantServiceDeskScreenProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const {
    activeTab,
    refreshing,
    setContainerWidth,
    tabAnim,
    contentFadeAnim,
    handleSwitchTab,
    contextIssues,
    selectedIssueFilter,
    setSelectedIssueFilter,
    isCreateIssueOpen,
    setIsCreateIssueOpen,
    allIssues,
    filteredIssues,
    handleAddIssue,
    handleReopenIssue,
    isNewRequestOpen,
    setIsNewRequestOpen,
    defaultRequestType,
    setDefaultRequestType,
    requestFilter,
    setRequestFilter,
    stayRequests,
    unseenRequestsCount,
    filteredRequests,
    handleAddRequest,
    handleWithdrawRequest,
    onRefresh,
    halfWidth,
  } = useTenantServiceDesk(initialTab);

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#6D28D9" />

      {/* Header with Title and Top Right Service Desk Option */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <View style={s.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {navigation?.canGoBack?.() && (
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={s.backButton}
                activeOpacity={0.75}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <View>
              <Text style={s.headerTitle}>
                {t('tab_service_desk') || t('service_desk') || 'Service Desk'}
              </Text>
              <Text style={s.headerSubtitle}>
                {activeTab === 'Issues'
                  ? t('maintenance_repair_issues') || 'Maintenance & Repair Issues'
                  : t('room_shift_requests') || 'Room & Shift Requests'}
              </Text>
            </View>
          </View>
        </View>

        {/* Smooth 2-Button Toggle: Issues vs Requests with Native Sliding Pill */}
        <View
          style={s.segmentContainer}
          onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
        >
          {halfWidth > 0 && (
            <Animated.View
              style={[
                s.slidingPill,
                {
                  width: halfWidth,
                  transform: [
                    {
                      translateX: tabAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, halfWidth],
                      }),
                    },
                  ],
                },
              ]}
            />
          )}

          {/* Tab 1: Issues Button */}
          <TouchableOpacity
            style={s.segmentButton}
            onPress={() => handleSwitchTab('Issues')}
            activeOpacity={0.75}
          >
            <Ionicons
              name={activeTab === 'Issues' ? 'alert-circle' : 'alert-circle-outline'}
              size={17}
              color={activeTab === 'Issues' ? '#6D28D9' : '#E9D5FF'}
            />
            <Text style={[s.segmentText, activeTab === 'Issues' && s.segmentTextActive]}>
              {t('tab_issues') || 'Issues'}
            </Text>
            {allIssues.length > 0 && (
              <View style={[s.segmentBadge, activeTab === 'Issues' && s.segmentBadgeActive]}>
                <Text
                  style={[
                    s.segmentBadgeText,
                    activeTab === 'Issues' && s.segmentBadgeTextActive,
                  ]}
                >
                  {allIssues.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Tab 2: Requests Button */}
          <TouchableOpacity
            style={s.segmentButton}
            onPress={() => handleSwitchTab('Requests')}
            activeOpacity={0.75}
          >
            <Ionicons
              name={activeTab === 'Requests' ? 'swap-horizontal' : 'swap-horizontal-outline'}
              size={17}
              color={activeTab === 'Requests' ? '#6D28D9' : '#E9D5FF'}
            />
            <Text style={[s.segmentText, activeTab === 'Requests' && s.segmentTextActive]}>
              {t('all_requests') || 'Requests'}
            </Text>
            {unseenRequestsCount > 0 && (
              <View style={[s.segmentBadge, activeTab === 'Requests' && s.segmentBadgeActive]}>
                <Text
                  style={[
                    s.segmentBadgeText,
                    activeTab === 'Requests' && s.segmentBadgeTextActive,
                  ]}
                >
                  {unseenRequestsCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6D28D9']}
            tintColor="#6D28D9"
          />
        }
      >
        {/* Animated Container for Smooth Tab Switching Content Below */}
        <Animated.View
          style={{
            opacity: contentFadeAnim,
            transform: [
              {
                translateY: contentFadeAnim.interpolate({
                  inputRange: [0.3, 1],
                  outputRange: [6, 0],
                }),
              },
            ],
          }}
        >
          {activeTab === 'Issues' ? (
            <ServiceDeskIssuesTab
              allIssues={allIssues}
              filteredIssues={filteredIssues}
              roomNo={contextIssues[0]?.roomNo}
              selectedIssueFilter={selectedIssueFilter}
              setSelectedIssueFilter={setSelectedIssueFilter}
              onOpenCreateIssue={() => setIsCreateIssueOpen(true)}
              onReopenIssue={handleReopenIssue}
            />
          ) : (
            <ServiceDeskRequestsTab
              stayRequests={stayRequests}
              requestFilter={requestFilter}
              setRequestFilter={setRequestFilter}
              filteredRequests={filteredRequests}
              onOpenNewRequest={(type) => {
                setDefaultRequestType(type);
                setIsNewRequestOpen(true);
              }}
              onWithdrawRequest={handleWithdrawRequest}
            />
          )}
        </Animated.View>
      </ScrollView>

      {/* Modal: Maintenance Issue with Camera & Gallery Photo Attachment */}
      <TenantCreateIssueModal
        visible={isCreateIssueOpen}
        onClose={() => setIsCreateIssueOpen(false)}
        onSubmit={handleAddIssue}
      />

      {/* Modal: Stay & Room Request for Owner */}
      <NewStayRequestModal
        key={isNewRequestOpen ? `open-${defaultRequestType}` : 'closed'}
        visible={isNewRequestOpen}
        onClose={() => setIsNewRequestOpen(false)}
        onSubmit={handleAddRequest}
        defaultType={defaultRequestType}
      />
    </View>
  );
}

export default TenantServiceDeskScreen;
