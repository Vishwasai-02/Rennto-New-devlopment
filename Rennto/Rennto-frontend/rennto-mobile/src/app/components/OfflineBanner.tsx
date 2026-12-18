import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetwork } from '../../hooks/useNetwork';
import { useLanguage } from '../../utils/LanguageContext';

export const OfflineBanner: React.FC = () => {
  const { isOffline, justReconnected, recheckNetwork } = useNetwork();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);

  if (!isOffline && !justReconnected) {
    return null;
  }

  const handleRetry = async () => {
    if (checking) return;
    setChecking(true);
    try {
      await recheckNetwork();
    } finally {
      setChecking(false);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingTop: Math.max(insets.top, 8) }]}
    >
      <View
        style={[
          styles.banner,
          justReconnected ? styles.onlineBanner : styles.offlineBanner,
        ]}
      >
        <View style={styles.leftContent}>
          <Ionicons
            name={justReconnected ? 'checkmark-circle' : 'cloud-offline-outline'}
            size={16}
            color="#FFFFFF"
          />
          <Text style={styles.text} numberOfLines={1}>
            {justReconnected
              ? t('back_online')
              : t('you_are_offline_saved')}
          </Text>
        </View>

        {isOffline && (
          <TouchableOpacity
            onPress={handleRetry}
            disabled={checking}
            activeOpacity={0.75}
            style={styles.retryButton}
          >
            {checking ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.retryText}>{t('retry')}</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    paddingHorizontal: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 5,
  },
  offlineBanner: {
    backgroundColor: '#1E293B',
  },
  onlineBanner: {
    backgroundColor: '#15803D',
  },
  leftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  retryButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    minWidth: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default OfflineBanner;
