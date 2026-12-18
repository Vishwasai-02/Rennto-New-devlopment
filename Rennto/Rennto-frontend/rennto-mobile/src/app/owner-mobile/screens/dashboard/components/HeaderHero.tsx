import React from 'react';
import { View, Text, TouchableOpacity, Image, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { PropertyDetails } from '../domain/building.types';
import { headerStyles } from '../css/BuildingHeader.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface HeaderHeroProps {
  property: PropertyDetails;
  totalRooms: number;
  unreadCount?: number;
  latestIssueTitle?: string;
  onNotificationPress?: () => void;
  onLogoutPress?: () => void;
}
export const HeaderHero: React.FC<HeaderHeroProps> = ({
  property,
  totalRooms,
  unreadCount,
  onNotificationPress,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const topPadding = insets.top + (Platform.OS === 'ios' ? 12 : 8);

  const ownerGreeting = property.ownerName || 'Owner';

  return (
    <LinearGradient
      colors={['#6C2BD9', '#8B5CF6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[headerStyles.headerHero, { paddingTop: topPadding }]}
    >
      {/* TOP ROW: LOCATION PILL & NOTIFICATION BELL */}
      <View style={headerStyles.headerTopRow}>
        <View style={headerStyles.locationPill}>
          <Ionicons name="location-outline" size={14} color="#FFFFFF" />
          <Text numberOfLines={1} style={headerStyles.locationPillText}>
            {property.address || t('location_not_specified') || 'Location Not Specified'}
          </Text>
        </View>

        <View style={headerStyles.headerActions}>
          <TouchableOpacity
            style={headerStyles.frostedIconBtn}
            onPress={onNotificationPress}
            activeOpacity={0.7}
            accessibilityLabel={t('notifications') || 'Notifications'}
          >
            <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
            {unreadCount !== undefined && unreadCount > 0 ? (
              <View style={headerStyles.redDotIndicator} />
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* GREETING & PROPERTY BADGE + AVATAR LOGO */}
      <View style={headerStyles.greetingsRow}>
        <View style={headerStyles.greetingCol}>
          <Text style={headerStyles.greetingTitle} numberOfLines={2}>
            {t('welcome_back') || 'Welcome back'}, {ownerGreeting} 👋
          </Text>

          <View style={headerStyles.propertyMetaRow}>
            <View style={headerStyles.roomsBadge}>
              <View style={headerStyles.pulsingIndicator} />
              <Text style={headerStyles.roomsBadgeText}>
                {totalRooms} {totalRooms === 1 ? (t('room') || 'Room') : (t('rooms') || 'Rooms')}
              </Text>
            </View>

            {Number(property.acExtraCharge) > 0 && (
              <View
                style={[
                  headerStyles.roomsBadge,
                  {
                    backgroundColor: 'rgba(254, 240, 138, 0.22)',
                    borderColor: 'rgba(254, 240, 138, 0.45)',
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name="air-conditioner"
                  size={12}
                  color="#FEF08A"
                  style={{ marginRight: 4 }}
                />
                <Text style={[headerStyles.roomsBadgeText, { color: '#FEF08A' }]}>
                  AC +₹{Number(property.acExtraCharge).toLocaleString('en-IN')}
                </Text>
              </View>
            )}

            {Number(property.securityDeposit) > 0 && (
              <View
                style={[
                  headerStyles.roomsBadge,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  },
                ]}
              >
                <Text style={headerStyles.roomsBadgeText}>
                  Deposit ₹{Number(property.securityDeposit).toLocaleString('en-IN')}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={headerStyles.avatarContainer}>
          <Image
            source={require('../../../../../../assets/icons/home-logo.png')}
            style={headerStyles.avatarLogoImage}
            resizeMode="contain"
          />
        </View>
      </View>
    </LinearGradient>
  );
};
