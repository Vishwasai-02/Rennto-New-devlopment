import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Animated,
  Easing,
  RefreshControl,
  Platform,
  StyleSheet,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useIssues } from '../../../../context/IssuesContext';
import { EmptyState } from '../../../../components/common/EmptyState';
import { useLanguage } from '../../../../utils/LanguageContext';
import styles from './OwnerNotificationsScreen.styles';

export interface OwnerNotificationsScreenProps {
  navigation?: any;
  onBack?: () => void;
}

export function OwnerNotificationsScreen({
  navigation: propNavigation,
  onBack,
}: OwnerNotificationsScreenProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const hookNavigation = useNavigation<any>();
  const navigation = propNavigation || hookNavigation;

  const { issues, markAsRead, markAllRead, clearAllIssues, deleteIssue, resetDefaultIssues } = useIssues();
  const [refreshing, setRefreshing] = useState(false);
  const spinValue = useRef(new Animated.Value(0)).current;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate('OwnerDashboard');
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    spinValue.setValue(0);
    Animated.timing(spinValue, {
      toValue: 1,
      duration: 650,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start(() => {
      setRefreshing(false);
      if (!issues || issues.length === 0) {
        resetDefaultIssues();
      }
    });
  };

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handleClearAll = () => {
    Alert.alert(t('clear_notifications'), t('clear_notifications_confirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('clear_all'),
        style: 'destructive',
        onPress: () => {
          clearAllIssues();
        },
      },
    ]);
  };

  const handleNotificationPress = (issueId: string) => {
    markAsRead(issueId);
    navigation?.navigate('Issues');
  };

  const statusBarHeight =
    insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);

  const hasNotifications = issues && issues.length > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Fixed Status Bar Container */}
      <View
        style={{
          height: statusBarHeight,
          backgroundColor: '#FFFFFF',
          width: '100%',
          zIndex: 1000,
        }}
      />

      {/* Top Header */}
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
          {/* Back Button & Title Group */}
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Feather name="arrow-left" size={24} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.titleGroup}>
              <Text style={styles.headerTitle}>{t('notifications')}</Text>
              <Text style={styles.headerSubtitle}>{t('notifications_subtitle')}</Text>
            </View>
          </View>

          {/* Refresh Action Button */}
          <TouchableOpacity
            onPress={handleRefresh}
            style={styles.refreshButton}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Refresh notifications"
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Feather name="rotate-cw" size={19} color="#7C3AED" />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Subtle Horizontal Divider */}
        <View style={styles.headerDivider} />
      </View>

      {/* Content Area */}
      <ScrollView
        contentContainerStyle={[
          hasNotifications ? styles.notificationsListContent : styles.scrollBody,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#7C3AED']}
            tintColor="#7C3AED"
          />
        }
      >
        {hasNotifications ? (
          <View style={styles.listContainer}>
            {/* Top Toolbar for Notifications */}
            <View style={styles.toolbarRow}>
              <View style={styles.unreadCountBadge}>
                <View style={styles.activeDot} />
                <Text style={styles.unreadCountText}>{t('tenant_complaints')}</Text>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={markAllRead}
                  style={styles.actionTextBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.actionBtnLabel}>{t('mark_all_read')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleClearAll}
                  style={styles.actionTextBtn}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.actionBtnLabel, { color: '#EF4444' }]}>{t('clear_all')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Notification Cards */}
            {issues.map((item) => {
              const isUnread = !item.isRead;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.notificationCard,
                    isUnread && styles.notificationCardUnread,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => handleNotificationPress(item.id)}
                >
                  {/* 1. REASON */}
                  <View style={styles.cardReasonContainer}>
                    <View style={styles.reasonBadge}>
                      <Text style={styles.reasonBadgeText}>{t('rejection_reason')}</Text>
                    </View>
                    <Text style={styles.cardReasonTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                  </View>

                  {item.description ? (
                    <Text style={styles.cardReasonDescription} numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : null}

                  <View style={styles.cardDivider} />

                  {/* 2. TENANT NAME, ROOM & FLOOR (ALL INSIDE THE BOX, NOTHING OUTSIDE) */}
                  <View style={styles.cardMetaContainer}>
                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardMetaLabel}>{t('tenant_name_label')}</Text>
                      <Text style={styles.cardMetaValue} numberOfLines={1}>
                        {item.tenantName}
                      </Text>
                    </View>

                    <View style={styles.cardMetaGrid}>
                      <View style={styles.cardMetaCol}>
                        <Text style={styles.cardMetaLabel}>{t('room_label')}</Text>
                        <Text style={styles.cardMetaValue}>{item.roomNo || '101'}</Text>
                      </View>

                      <View style={styles.cardMetaCol}>
                        <Text style={styles.cardMetaLabel}>{t('floor_label')}</Text>
                        <Text style={styles.cardMetaValue}>{`${t('floor')} ${item.floorNo || '1'}`}</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          /* Empty State */
          <EmptyState
            imageSource={require('../../../../../assets/images/empty_notifications.png')}
            title={t('no_notifications_yet')}
            subtitle={t('owner_notifications_empty_sub')}
            actionLabel={t('refresh_notifications')}
            onAction={handleRefresh}
          />
        )}
      </ScrollView>
    </View>
  );
}

export default OwnerNotificationsScreen;
