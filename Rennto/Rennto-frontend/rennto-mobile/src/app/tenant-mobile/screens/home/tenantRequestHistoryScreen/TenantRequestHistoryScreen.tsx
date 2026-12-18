import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../../components/common/EmptyState';
import { useNavigation } from '@react-navigation/native';
import { styles } from './TenantRequestHistoryScreen.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { HostelIdProofModal } from '../HostelDetailsScreen/components/HostelIdProofModal';
import { TenantRequestHistoryCard } from './TenantRequestHistoryCard';
import { useTenantRequestHistory } from './useTenantRequestHistory';

export type RequestCategory = 'All' | 'Bookings' | 'Vacate' | 'Hostel Change';

export interface StayRequestItem {
  id: string;
  type: 'Joining Request' | 'Vacate' | 'Hostel Change' | 'Existing Resident' | 'Existing Tenant';
  propertyName: string;
  roomInfo: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Under Review' | 'Withdrawn';
  submittedDate: string;
  notes?: string;
  adminNote?: string;
  idProofStatus?: 'Not Submitted' | 'Submitted' | 'Approved' | 'Rejected';
  aadhaarNumber?: string;
  aadhaarFrontImage?: string;
  aadhaarBackImage?: string;
  propertyId?: string;
  paymentStatus?: 'Pending' | 'Advance Paid' | 'Fully Paid' | string;
  paymentType?: string;
  paidAmount?: string;
  category?: string;
  floor?: string;
  roomNumber?: string;
  bedNumber?: string | number;
  sharing?: string;
  roomAcType?: string;
  monthlyRent?: string | number;
  isVacated?: boolean;
  rawRequest?: any;
}

export interface TenantRequestHistoryScreenProps {
  navigation?: any;
  onBack?: () => void;
}

export function TenantRequestHistoryScreen({
  navigation: propNavigation,
  onBack,
}: TenantRequestHistoryScreenProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const hookNavigation = useNavigation<any>();
  const navigation = propNavigation || hookNavigation;

  const {
    searchQuery,
    setSearchQuery,
    selectedFilter,
    setSelectedFilter,
    requests,
    filteredRequests,
    isLoading,
    refreshing,
    activeUploadRequest,
    setActiveUploadRequest,
    bookingCount,
    vacateCount,
    hostelChangeCount,
    handleRefresh,
    handleWithdraw,
    handleOpenIdProof,
    handlePayMoveIn,
    handleIdProofSubmitted,
    handleBack,
  } = useTenantRequestHistory(navigation, onBack);

  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);

  return (
    <View style={styles.container}>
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
            borderBottomColor: '#F1F5F9',
          }}
        />
      )}

      {/* Top Header */}
      <View style={[styles.headerContainer, { paddingTop: statusBarHeight }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Feather name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.titleGroup}>
            <Text style={styles.headerTitle}>{t('request_history') || 'Request History'}</Text>
            <Text style={styles.headerSubtitle}>
              {t('request_history_subtitle') || 'All past and active stay requests'}
            </Text>
          </View>
        </View>

        {/* Subtle Horizontal Divider */}
        <View style={styles.headerDivider} />
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchContainer}>
          <Feather name="search" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder={t('search_requests_placeholder') || 'Search by property or status...'}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Category Pills with Horizontal Scroll & Hidden Scrollbar */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
          bounces={true}
          overScrollMode="never"
        >
          <TouchableOpacity
            onPress={() => setSelectedFilter('All')}
            style={[
              styles.filterPill,
              selectedFilter === 'All'
                ? styles.filterPillActive
                : styles.filterPillInactive,
            ]}
            activeOpacity={0.75}
          >
            <Text
              style={
                selectedFilter === 'All'
                  ? styles.filterPillActiveText
                  : styles.filterPillInactiveText
              }
            >
              {t('filter_all') || 'All'} ({requests.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('Bookings')}
            style={[
              styles.filterPill,
              selectedFilter === 'Bookings'
                ? styles.filterPillActive
                : styles.filterPillInactive,
            ]}
            activeOpacity={0.75}
          >
            <Text
              style={
                selectedFilter === 'Bookings'
                  ? styles.filterPillActiveText
                  : styles.filterPillInactiveText
              }
            >
              {t('hostel_booking') || 'Hostel Booking'} ({bookingCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('Vacate')}
            style={[
              styles.filterPill,
              selectedFilter === 'Vacate'
                ? styles.filterPillActive
                : styles.filterPillInactive,
            ]}
            activeOpacity={0.75}
          >
            <Text
              style={
                selectedFilter === 'Vacate'
                  ? styles.filterPillActiveText
                  : styles.filterPillInactiveText
              }
            >
              {t('vacate') || 'Vacate'} ({vacateCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('Hostel Change')}
            style={[
              styles.filterPill,
              selectedFilter === 'Hostel Change'
                ? styles.filterPillActive
                : styles.filterPillInactive,
            ]}
            activeOpacity={0.75}
          >
            <Text
              style={
                selectedFilter === 'Hostel Change'
                  ? styles.filterPillActiveText
                  : styles.filterPillInactiveText
              }
            >
              {t('hostel_change') || 'Hostel Change'} ({hostelChangeCount})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Main Content Area */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollBody,
          filteredRequests.length === 0 && { justifyContent: 'center' },
          { paddingBottom: insets.bottom + 30 },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 10 && !isScrolled) {
            setIsScrolled(true);
          } else if (y <= 10 && isScrolled) {
            setIsScrolled(false);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#7C3AED']}
            tintColor="#7C3AED"
          />
        }
      >
        {isLoading ? (
          <View style={styles.centerLoadingContainer}>
            <ActivityIndicator
              size="large"
              color="#7C3AED"
              style={styles.loadingSpinner}
            />
            <Text style={styles.loadingText}>
              {t('loading_request_history') || 'Loading request history...'}
            </Text>
          </View>
        ) : filteredRequests.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../../assets/images/empty_requests.png')}
            title={t('no_requests_found') || 'No Requests Found'}
            subtitle={
              searchQuery.trim()
                ? t('no_requests_search_match') || 'No stay requests match your search criteria.'
                : t('no_requests_submitted') || 'You haven\'t submitted any stay or joining applications yet.'
            }
            actionLabel={
              searchQuery.trim()
                ? t('clear_search') || 'Clear Search'
                : t('explore_hostels') || 'Explore Hostels'
            }
            onAction={() => {
              if (searchQuery.trim()) {
                setSearchQuery('');
              } else {
                if (onBack) onBack();
                navigation?.navigate?.('Hostels');
              }
            }}
          />
        ) : (
          <View style={styles.cardsList}>
            {filteredRequests.map((item) => (
              <TenantRequestHistoryCard
                key={item.id}
                item={item}
                t={t}
                onWithdraw={handleWithdraw}
                onOpenIdProof={handleOpenIdProof}
                onPayMoveIn={handlePayMoveIn}
                navigation={navigation}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* ID Proof Upload Modal */}
      {activeUploadRequest && (
        <HostelIdProofModal
          visible={!!activeUploadRequest}
          onClose={() => setActiveUploadRequest(null)}
          propertyTitle={activeUploadRequest.propertyName}
          requestId={activeUploadRequest.id}
          currentAadhaarNumber={activeUploadRequest.aadhaarNumber || ''}
          currentFrontImage={activeUploadRequest.aadhaarFrontImage || ''}
          currentBackImage={activeUploadRequest.aadhaarBackImage || ''}
          currentIdProofStatus={activeUploadRequest.idProofStatus || 'Not Submitted'}
          adminNote={activeUploadRequest.notes || ''}
          onSubmitSuccess={handleIdProofSubmitted}
        />
      )}
    </View>
  );
}

export default TenantRequestHistoryScreen;
