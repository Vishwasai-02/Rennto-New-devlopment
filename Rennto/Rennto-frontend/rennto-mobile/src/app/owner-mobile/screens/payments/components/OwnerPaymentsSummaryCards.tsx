import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import styles from '../OwnerPaymentsScreen.styles';

interface OwnerPaymentsSummaryCardsProps {
  verificationQueue: any[];
  setSelectedProof: (proof: any) => void;
  setShowVerifyModal: (show: boolean) => void;
  filterTab: 'all' | 'due' | 'paid';
  setFilterTab: (tab: 'all' | 'due' | 'paid') => void;
  stats: {
    collected: number;
    pending: number;
    tenants: number;
    collectedCount: number;
    pendingCount: number;
    cashCount: number;
  };
  t: (key: string) => string;
}

export const OwnerPaymentsSummaryCards: React.FC<OwnerPaymentsSummaryCardsProps> = ({
  verificationQueue,
  setSelectedProof,
  setShowVerifyModal,
  filterTab,
  setFilterTab,
  stats,
  t,
}) => {
  return (
    <>
      {/* Action Required Verification Alert */}
      {verificationQueue.length > 0 && (
        <TouchableOpacity
          style={styles.premiumVerificationAlert}
          onPress={() => {
            setSelectedProof(verificationQueue[0]);
            setShowVerifyModal(true);
          }}
          activeOpacity={0.88}
        >
          <LinearGradient
            colors={['#7C3AED', '#6D28D9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.verificationGradient}
          >
            <View style={styles.alertContent}>
              <View style={styles.alertIconCircle}>
                <MaterialCommunityIcons name="lightning-bolt" size={20} color="#FBBF24" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle} numberOfLines={1}>
                  {t('Action required') || 'Action Required'}
                </Text>
                <Text style={styles.alertText} numberOfLines={1}>
                  {verificationQueue.length}{' '}
                  {verificationQueue.length > 1
                    ? t('New payments uploaded') || 'new payments uploaded'
                    : t('New payment uploaded') || 'new payment uploaded'}
                </Text>
              </View>
            </View>
            <View style={styles.alertActionBtn}>
              <Text style={styles.alertActionText}>{t('Verify now') || 'Verify Now'}</Text>
              <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* 3-Column Summary Cards Row */}
      <View style={styles.summaryCards}>
        {/* Blue Card - Total Tenants */}
        <TouchableOpacity
          activeOpacity={0.75}
          style={[
            styles.summaryCard,
            styles.summaryCardBlue,
            filterTab === 'all' && styles.summaryCardActiveBlue,
          ]}
          onPress={() => setFilterTab('all')}
        >
          <View style={[styles.summaryIcon, filterTab === 'all' && styles.summaryIconActiveBlue]}>
            <Ionicons
              name="people"
              size={18}
              color={filterTab === 'all' ? '#6D28D9' : '#6366F1'}
            />
          </View>
          <View>
            <Text
              style={[styles.summaryLabel, filterTab === 'all' && styles.summaryLabelActiveBlue]}
              numberOfLines={1}
            >
              {t('Total tenants') || 'Total Tenants'}
            </Text>
            <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
              {stats.tenants}
            </Text>
            <Text style={styles.summarySubtext} numberOfLines={1}>
              {t('This month') || 'This Month'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Green Card - Total Collected */}
        <TouchableOpacity
          activeOpacity={0.75}
          style={[
            styles.summaryCard,
            styles.summaryCardGreen,
            filterTab === 'paid' && styles.summaryCardActiveGreen,
          ]}
          onPress={() => setFilterTab('paid')}
        >
          <View style={[styles.summaryIcon, filterTab === 'paid' && styles.summaryIconActiveGreen]}>
            <Ionicons
              name="wallet"
              size={18}
              color={filterTab === 'paid' ? '#15803D' : '#10B981'}
            />
          </View>
          <View>
            <Text
              style={[styles.summaryLabel, filterTab === 'paid' && styles.summaryLabelActiveGreen]}
              numberOfLines={1}
            >
              {t('Total collected') || 'Collected'}
            </Text>
            <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
              ₹{stats.collected.toLocaleString()}
            </Text>
            <Text style={styles.summarySubtext} numberOfLines={1}>
              {stats.collectedCount} {t('Payments') || 'Payments'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Orange Card - Total Pending */}
        <TouchableOpacity
          activeOpacity={0.75}
          style={[
            styles.summaryCard,
            styles.summaryCardOrange,
            filterTab === 'due' && styles.summaryCardActiveOrange,
          ]}
          onPress={() => setFilterTab('due')}
        >
          <View style={[styles.summaryIcon, filterTab === 'due' && styles.summaryIconActiveOrange]}>
            <Ionicons
              name="time"
              size={18}
              color={filterTab === 'due' ? '#B45309' : '#F59E0B'}
            />
          </View>
          <View>
            <Text
              style={[styles.summaryLabel, filterTab === 'due' && styles.summaryLabelActiveOrange]}
              numberOfLines={1}
            >
              {t('Total pending') || 'Pending'}
            </Text>
            <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
              ₹{stats.pending.toLocaleString()}
            </Text>
            <Text style={styles.summarySubtext} numberOfLines={1}>
              {stats.pendingCount} {t('Payments') || 'Payments'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
};

export default OwnerPaymentsSummaryCards;
