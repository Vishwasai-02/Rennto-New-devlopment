import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { styles } from '../css/OwnerDashboard.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  PinIcon,
  BellIcon,
  AvatarHouseLogo,
  GridDotsIcon,
  OccupiedUsersIcon,
  VacantHouseIcon,
} from './DashboardIcons';

interface DashboardHeaderProps {
  totalRooms: number;
  totalBeds: number;
  totalOccupied: number;
  onPressBell: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  totalRooms,
  totalBeds,
  totalOccupied,
  onPressBell,
}) => {
  const { t } = useLanguage();
  return (
    <>
      {/* PURPLE HERO HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.locationPill}>
            <PinIcon />
            <Text style={styles.locationText} numberOfLines={1}>
              {t('default_location_hyderabad')}
            </Text>
          </View>

          <Pressable style={styles.bellButton} onPress={onPressBell}>
            <BellIcon />
          </Pressable>
        </View>

        <View style={styles.headerHeroRow}>
          <View style={styles.welcomeInfo}>
            <Text style={styles.welcomeGreeting}>{t('welcome_back_comma')}</Text>
            <Text style={styles.welcomeName}>{t('owner_role')} 👋</Text>
            <View style={styles.hostelBadge}>
              <View style={styles.greenStatusDot} />
              <Text style={styles.hostelText}>{t('hostel_rooms_count', { count: String(totalRooms) })}</Text>
            </View>
          </View>

          <View style={styles.avatarCircle}>
            <AvatarHouseLogo />
          </View>
        </View>
      </View>

      {/* METRIC STATS ROW (3 CARDS) */}
      <View style={styles.metricsRow}>
        <View style={[styles.metricCard, styles.metricCardActive]}>
          <View style={[styles.metricIconWrap, { backgroundColor: '#EDE9FE' }]}>
            <GridDotsIcon />
          </View>
          <Text style={styles.metricValue}>{totalBeds}</Text>
          <Text style={styles.metricLabel}>{t('total_beds')}</Text>
        </View>

        <View style={styles.metricCard}>
          <View style={[styles.metricIconWrap, { backgroundColor: '#DCFCE7' }]}>
            <OccupiedUsersIcon />
          </View>
          <Text style={styles.metricValue}>{totalOccupied}</Text>
          <Text style={styles.metricLabel}>{t('beds_occupied')}</Text>
        </View>

        <View style={styles.metricCard}>
          <View style={[styles.metricIconWrap, { backgroundColor: '#FEE2E2' }]}>
            <VacantHouseIcon />
          </View>
          <Text style={styles.metricValue}>{totalBeds - totalOccupied}</Text>
          <Text style={styles.metricLabel}>{t('beds_vacant')}</Text>
        </View>
      </View>
    </>
  );
};

export default DashboardHeader;
