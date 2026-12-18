import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { OwnerNavTabKey } from '../domain/building.types';
import { BUILDING_COLORS } from '../domain/building.constants';

interface ComingSoonViewProps {
  tab: OwnerNavTabKey;
  onBackToHome: () => void;
}

const TAB_META_KEYS: Record<
  string,
  {
    titleKey: string;
    subtitleKey: string;
    icon: keyof typeof Ionicons.glyphMap;
    featureKeys: string[];
  }
> = {
  Issues: {
    titleKey: 'coming_issues_title',
    subtitleKey: 'coming_issues_sub',
    icon: 'construct-outline',
    featureKeys: ['coming_issues_f1', 'coming_issues_f2', 'coming_issues_f3'],
  },
  Payments: {
    titleKey: 'coming_payments_title',
    subtitleKey: 'coming_payments_sub',
    icon: 'card-outline',
    featureKeys: ['coming_payments_f1', 'coming_payments_f2', 'coming_payments_f3'],
  },
  Account: {
    titleKey: 'coming_account_title',
    subtitleKey: 'coming_account_sub',
    icon: 'person-outline',
    featureKeys: ['coming_account_f1', 'coming_account_f2', 'coming_account_f3'],
  },
};

export const ComingSoonView: React.FC<ComingSoonViewProps> = ({
  tab,
  onBackToHome,
}) => {
  const { t } = useLanguage();
  const metaKeys = TAB_META_KEYS[tab];
  const meta = metaKeys
    ? {
        title: t(metaKeys.titleKey),
        subtitle: t(metaKeys.subtitleKey),
        icon: metaKeys.icon,
        features: metaKeys.featureKeys.map((k) => t(k)),
      }
    : {
        title: tab,
        subtitle: t('details_for_section'),
        icon: 'cube-outline' as const,
        features: [],
      };

  return (
    <View style={styles.container}>
      {/* Top Bar with Back Button */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={onBackToHome}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={BUILDING_COLORS.primary} />
          <Text style={styles.backBtnText}>{t('back_to_home')}</Text>
        </TouchableOpacity>
      </View>

      {/* Main Card */}
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name={meta.icon} size={42} color={BUILDING_COLORS.primary} />
        </View>

        <View style={styles.pillWrap}>
          <View style={styles.dot} />
          <Text style={styles.pillText}>{t('coming_soon')}</Text>
        </View>

        <Text style={styles.title}>{meta.title}</Text>
        <Text style={styles.subtitle}>{meta.subtitle}</Text>

        {meta.features.length > 0 && (
          <View style={styles.featuresList}>
            {meta.features.map((item, idx) => (
              <View key={idx} style={styles.featureItem}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={BUILDING_COLORS.success}
                />
                <Text style={styles.featureText}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          onPress={onBackToHome}
          style={styles.ctaButton}
          activeOpacity={0.8}
        >
          <Ionicons name="home" size={16} color="#FFFFFF" />
          <Text style={styles.ctaButtonText}>{t('return_to_home')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 95,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F3E8FF',
    borderRadius: 8,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: BUILDING_COLORS.primary,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  pillWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D97706',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  featuresList: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    flex: 1,
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: BUILDING_COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
  },
  ctaButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default ComingSoonView;
