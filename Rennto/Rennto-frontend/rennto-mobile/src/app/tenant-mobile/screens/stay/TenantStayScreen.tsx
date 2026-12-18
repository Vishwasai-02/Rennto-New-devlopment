import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import { useLanguage } from '../../../../utils/LanguageContext';
import { styles as s } from './TenantStayScreen.styles';
import { AdvanceStayView } from './components/AdvanceStayView';
import { AwaitingAllotmentCard } from './components/AwaitingAllotmentCard';
import { TenantStayDetailsCard } from './components/TenantStayDetailsCard';
import { TenantRentPaymentCard } from './components/TenantRentPaymentCard';
import { useTenantStayScreen } from './useTenantStayScreen';

export interface TenantStayScreenProps {
  navigation?: any;
}

export function TenantStayScreen({ navigation: navProp }: TenantStayScreenProps) {
  const navHook = useNavigation<any>();
  const navigation = navProp || navHook;
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const {
    refreshing,
    isLoading,
    announcementDismissed,
    setAnnouncementDismissed,
    announcementsExpanded,
    setAnnouncementsExpanded,
    stayDetails,
    advanceStayRequest,
    awaitingAllotmentRequest,
    refundNoticeRequest,
    vacateNoticeBanner,
    announcement,
    announcements,
    payment,
    onRefresh,
    handleCallWarden,
    handleWhatsAppWarden,
    handlePayRentNow,
    handlePayRemaining,
    handleExploreHostels,
  } = useTenantStayScreen(navigation);

  const renderVacateNoticeBanner = (horizontalMargin: number) => {
    if (!vacateNoticeBanner) return null;
    const propertyName = vacateNoticeBanner.propertyName || t('hostel');
    const moveOutDate = vacateNoticeBanner.effectiveDate || t('recent_label');
    const bodyText = vacateNoticeBanner.hasPaidRent
      ? vacateNoticeBanner.daysStayed !== undefined
        ? t('vacate_accepted_refund_days_desc', {
            property: propertyName,
            date: moveOutDate,
            days: String(vacateNoticeBanner.daysStayed),
          })
        : t('vacate_accepted_refund_desc', {
            property: propertyName,
            date: moveOutDate,
          })
      : t('vacate_accepted_simple_desc', {
          property: propertyName,
          date: moveOutDate,
        });

    return (
      <View
        style={{
          backgroundColor: '#ECFDF5',
          borderWidth: 1,
          borderColor: '#A7F3D0',
          borderRadius: 14,
          padding: 14,
          marginBottom: horizontalMargin ? 16 : 14,
          marginHorizontal: horizontalMargin,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="checkmark-circle" size={18} color="#059669" />
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#065F46' }}>
            {t('vacate_request_accepted_title')}
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: '#064E3B', marginTop: 4, lineHeight: 17 }}>
          {bodyText}
        </Text>
      </View>
    );
  };

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#6D28D9" />

      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <View style={s.headerContent}>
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
            <Text style={s.headerTitle}>
              {t('my_stay') || t('tab_stay') || 'My Stay'}
            </Text>
          </View>
          {stayDetails ? (
            <View style={s.activePillHeader}>
              <View style={s.activeDot} />
              <Text style={s.activePillText}>
                {t('resident') ? t('resident').toUpperCase() : 'RESIDENT'}
              </Text>
            </View>
          ) : advanceStayRequest ? (
            <View
              style={[
                s.activePillHeader,
                { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
              ]}
            >
              <View style={[s.activeDot, { backgroundColor: '#D97706' }]} />
              <Text style={[s.activePillText, { color: '#92400E' }]}>
                {t('advance_paid') ? t('advance_paid').toUpperCase() : 'ADVANCE PAID'}
              </Text>
            </View>
          ) : awaitingAllotmentRequest ? (
            <View
              style={[
                s.activePillHeader,
                { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
              ]}
            >
              <View style={[s.activeDot, { backgroundColor: '#D97706' }]} />
              <Text style={[s.activePillText, { color: '#92400E' }]}>
                {t('awaiting_allotment_caps')}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          s.scrollContent,
          !stayDetails &&
            !advanceStayRequest &&
            !awaitingAllotmentRequest && { flexGrow: 1, justifyContent: 'center' },
        ]}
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
        {isLoading ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <ActivityIndicator size="large" color="#6D28D9" />
          </View>
        ) : advanceStayRequest && !stayDetails ? (
          <AdvanceStayView
            advanceStayRequest={advanceStayRequest}
            t={t}
            onPayRemaining={handlePayRemaining}
          />
        ) : awaitingAllotmentRequest && !stayDetails ? (
          <AwaitingAllotmentCard
            request={awaitingAllotmentRequest}
            t={t}
            onPayRent={handlePayRemaining}
          />
        ) : !stayDetails ? (
          <View style={{ flex: 1 }}>
            {vacateNoticeBanner ? (
              renderVacateNoticeBanner(16)
            ) : refundNoticeRequest ? (
              (() => {
                const paidAmt = Number(refundNoticeRequest.paidAmount || 0);
                const hasRefund =
                  paidAmt > 0 ||
                  refundNoticeRequest.paymentStatus === 'Refund Initiated' ||
                  refundNoticeRequest.paymentStatus === 'Refund Completed';
                const propLabel = refundNoticeRequest.propertyName || t('hostel');
                return (
                  <View
                    style={{
                      backgroundColor: '#FEF2F2',
                      borderWidth: 1,
                      borderColor: '#FECACA',
                      borderRadius: 14,
                      padding: 14,
                      marginBottom: 16,
                      marginHorizontal: 16,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons
                        name={hasRefund ? 'cash-outline' : 'close-circle-outline'}
                        size={18}
                        color="#DC2626"
                      />
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#DC2626' }}>
                        {hasRefund
                          ? `${t('booking_cancelled_refund_initiated')} 💸`
                          : t('booking_cancelled_title')}
                      </Text>
                    </View>
                    <Text
                      style={{ fontSize: 11.5, color: '#475569', marginTop: 4, lineHeight: 16 }}
                    >
                      {hasRefund
                        ? t('booking_cancelled_refund_desc', {
                            propertyName: propLabel,
                            amount: String(paidAmt),
                          })
                        : refundNoticeRequest.adminNote ||
                          t('booking_cancelled_owner_desc', { propertyName: propLabel })}
                    </Text>
                  </View>
                );
              })()
            ) : null}

            {/* Empty State when no real active stay */}
            <EmptyState
              imageSource={require('../../../../../assets/images/empty_stay.png')}
              title={t('no_active_stay') || 'No Active Stay'}
              subtitle={
                t('no_active_stay_sub') ||
                "You haven't checked into any property yet. Browse verified rooms and hostels to book your stay."
              }
              actionLabel={t('explore_hostels') || 'Explore Hostels'}
              onAction={handleExploreHostels}
            />
          </View>
        ) : (
          <>
            {renderVacateNoticeBanner(0)}

            {/* 1. Announcement Bar (Only if real announcement exists) */}
            {announcement &&
              (!announcementDismissed ? (
                <View style={s.announcementCard}>
                  <View style={s.announcementHeader}>
                    <View style={s.announcementBadgeRow}>
                      <View style={s.announcementIconWrap}>
                        <Ionicons name="megaphone" size={13} color="#D97706" />
                      </View>
                      <Text style={s.announcementTag}>
                        {announcement.tag || t('notice') || 'Notice'}
                      </Text>
                      {announcement.time && (
                        <>
                          <View style={s.announcementDot} />
                          <Text style={s.announcementTime}>{announcement.time}</Text>
                        </>
                      )}
                    </View>
                    <TouchableOpacity
                      style={s.dismissBtn}
                      onPress={() => setAnnouncementDismissed(true)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close" size={14} color="#B45309" />
                    </TouchableOpacity>
                  </View>
                  <Text style={s.announcementTitle}>{announcement.title}</Text>
                  <Text style={s.announcementBody}>{announcement.body}</Text>
                  {announcement.issuer && (
                    <View style={s.announcementIssuerRow}>
                      <Ionicons name="person-circle-outline" size={14} color="#B45309" />
                      <Text style={s.announcementIssuer}>{announcement.issuer}</Text>
                    </View>
                  )}
                  {announcements.length > 1 && (
                    <>
                      <TouchableOpacity
                        style={s.announcementDropdownBtn}
                        onPress={() => setAnnouncementsExpanded((prev) => !prev)}
                        activeOpacity={0.75}
                      >
                        <Text style={s.announcementDropdownText}>
                          {announcementsExpanded
                            ? 'Hide Recent Announcements'
                            : `Recent Announcements (${announcements.length - 1} more)`}
                        </Text>
                        <Ionicons
                          name={announcementsExpanded ? 'chevron-up' : 'chevron-down'}
                          size={16}
                          color="#B45309"
                        />
                      </TouchableOpacity>
                      {announcementsExpanded && (
                        <View style={s.announcementHistoryList}>
                          {announcements.slice(1).map((item) => (
                            <View key={item.id} style={s.announcementHistoryItem}>
                              <View style={s.announcementHistoryHeader}>
                                <Text style={s.announcementTag}>
                                  {item.tag || t('notice') || 'Notice'}
                                </Text>
                                {item.time && (
                                  <>
                                    <View style={s.announcementDot} />
                                    <Text style={s.announcementTime}>{item.time}</Text>
                                  </>
                                )}
                              </View>
                              <Text style={s.announcementHistoryTitle}>{item.title}</Text>
                              <Text style={s.announcementHistoryBody}>{item.body}</Text>
                              {item.issuer && (
                                <View style={s.announcementIssuerRow}>
                                  <Ionicons
                                    name="person-circle-outline"
                                    size={13}
                                    color="#B45309"
                                  />
                                  <Text style={s.announcementIssuer}>{item.issuer}</Text>
                                </View>
                              )}
                            </View>
                          ))}
                        </View>
                      )}
                    </>
                  )}
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    s.announcementCard,
                    { paddingVertical: 10, backgroundColor: '#FEF3C7', marginBottom: 14 },
                  ]}
                  onPress={() => setAnnouncementDismissed(false)}
                  activeOpacity={0.8}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="megaphone-outline" size={14} color="#B45309" />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#B45309' }}>
                        {t('view_hostel_announcements') || 'View Hostel Announcements'}
                        {announcements.length > 1 ? ` (${announcements.length})` : ''}
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={16} color="#B45309" />
                  </View>
                </TouchableOpacity>
              ))}

            {/* 2. Registered Stay Details Card with Image Banner */}
            <TenantStayDetailsCard
              stayDetails={stayDetails}
              t={t}
              onCallWarden={handleCallWarden}
              onWhatsAppWarden={handleWhatsAppWarden}
            />

            {/* 3. Payment Option & Details */}
            <TenantRentPaymentCard
              payment={payment}
              t={t}
              onPayRentNow={handlePayRentNow}
              onViewHistory={() => navigation?.navigate?.('TenantPaymentHistory')}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

export default TenantStayScreen;
