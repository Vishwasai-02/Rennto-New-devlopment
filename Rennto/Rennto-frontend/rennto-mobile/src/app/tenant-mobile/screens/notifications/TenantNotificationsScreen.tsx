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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import { useNavigation } from '@react-navigation/native';
import { styles } from './TenantNotificationsScreen.styles';
import { useLanguage } from '../../../../utils/LanguageContext';

export interface TenantNotificationsScreenProps {
  navigation?: any;
  onBack?: () => void;
}

export function TenantNotificationsScreen({
  navigation: propNavigation,
  onBack,
}: TenantNotificationsScreenProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const hookNavigation = useNavigation<any>();
  const navigation = propNavigation || hookNavigation;

  const [refreshing, setRefreshing] = useState(false);
  const spinValue = useRef(new Animated.Value(0)).current;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('TenantHome');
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
    });
  };

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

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
              <Text style={styles.headerTitle}>{t('notifications') || 'Notifications'}</Text>
              <Text style={styles.headerSubtitle}>
                {t('notifications_subtitle') || 'Stay updated on your booking status'}
              </Text>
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

      {/* Center Empty State */}
      <ScrollView
        contentContainerStyle={styles.scrollBody}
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
        <EmptyState
          imageSource={require('../../../../../assets/images/empty_notifications.png')}
          title={t('no_notifications') || 'No Notifications Yet'}
          subtitle={t('all_caught_up') || 'All caught up! New booking updates, rent reminders, and owner notices will appear here.'}
          actionLabel={t('refresh') || 'Check for Updates'}
          onAction={handleRefresh}
        />
      </ScrollView>
    </View>
  );
}

export default TenantNotificationsScreen;

