import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetwork } from '../hooks/useNetwork';

export interface OfflineViewProps {
  title?: string;
  subtitle?: string;
  onRetry?: () => void | Promise<void>;
}

export const OfflineView: React.FC<OfflineViewProps> = ({
  title = 'You are offline',
  subtitle = 'Please check your internet connection to continue.',
  onRetry,
}) => {
  const { recheckNetwork } = useNetwork();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      const online = await recheckNetwork();
      if (online && onRetry) {
        await onRetry();
      }
    } finally {
      setRetrying(false);
    }
  };

  return (
    <View style={styles.container}>
      <Ionicons name="cloud-offline-outline" size={54} color="#94A3B8" />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <TouchableOpacity
        onPress={handleRetry}
        disabled={retrying}
        activeOpacity={0.8}
        style={styles.retryButton}
      >
        {retrying ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.retryText}>Try Again</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 6,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#1E293B',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
});

export default OfflineView;
