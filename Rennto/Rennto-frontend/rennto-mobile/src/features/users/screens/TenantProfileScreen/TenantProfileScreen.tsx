import React, { useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Feather,
  MaterialCommunityIcons,
  Ionicons,
} from '@expo/vector-icons';
import styles from './TenantProfileScreen.styles';
import { useTenantProfile } from './useTenantProfile';
import TenantProfileModals from './TenantProfileModals';
import { TenantProfileAccountActions } from './TenantProfileAccountActions';

export default function TenantProfileScreen() {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);
  const profile = useTenantProfile();
  const {
    navigation,
    t,
    userName,
    userPhone,
    emergencyContact,
    gender,
    permanentAddress,
    occupation,
    aadhaarNumber,
    currentPropertyName,
    currentRoom,
    currentBed,
    isVerified,
    profileImageUri,
    isLoadingProfile,
    handleOpenEditProfile,
    handleCameraPress,
    handleOpenPaymentHistory,
    handleOpenStayHistory,
    handleOpenRequestHistory,
    handleOpenSettings,
    handleSupportPress,
  } = profile;

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in Service Desk theme (#6D28D9) */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: '#6D28D9',
            zIndex: 1000,
          }}
          pointerEvents="none"
        />
      )}

      {/* Top overscroll backdrop so pulling down shows seamless purple (#6D28D9) */}
      <View
        style={{
          position: 'absolute',
          top: -1000,
          left: 0,
          right: 0,
          height: 1000,
          backgroundColor: '#6D28D9',
          zIndex: -1,
        }}
      />

      {/* Main Content Area */}
      <View style={styles.contentWrapper}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          scrollEventThrottle={16}
          onScroll={(e) => {
            const y = e.nativeEvent.contentOffset.y;
            if (y > 10 && !isScrolled) {
              setIsScrolled(true);
            } else if (y <= 10 && isScrolled) {
              setIsScrolled(false);
            }
          }}
        >
          {/* Top Curved Purple Header matching Service Desk */}
          <View
            style={[
              styles.gradientHeader,
              { backgroundColor: '#6D28D9', paddingTop: statusBarHeight + 10 },
            ]}
          >
            {/* Top Bar with Back Arrow */}
            <View style={styles.headerTopBar}>
              <TouchableOpacity
                onPress={() => (navigation?.canGoBack?.() ? navigation.goBack() : navigation?.navigate('TenantHome'))}
                style={styles.headerBackBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>{t('profile') || 'Profile'}</Text>
              <TouchableOpacity
                onPress={handleOpenEditProfile}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 14,
                }}
              >
                <Feather name="edit-2" size={13} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{t('edit') || 'Edit'}</Text>
              </TouchableOpacity>
            </View>

            {/* Profile Avatar with Camera Button */}
            <View style={styles.avatarContainer}>
              <View style={styles.avatarCircle}>
                {profileImageUri ? (
                  <Image source={{ uri: profileImageUri }} style={styles.avatarImage} />
                ) : (
                  <Ionicons name="person" size={46} color="rgba(255, 255, 255, 0.9)" />
                )}
              </View>

              {/* Camera Icon Overlay */}
              <TouchableOpacity
                style={styles.cameraBadge}
                activeOpacity={0.8}
                onPress={handleCameraPress}
                accessibilityLabel="Set profile photo from camera or gallery"
              >
                <Feather name="camera" size={15} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* User Name */}
            <Text style={styles.userName}>
              {userName || (isLoadingProfile ? ' ' : userPhone || '')}
            </Text>
            {Boolean(userPhone) && (
              <Text style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.8)', marginBottom: 8, fontWeight: '500' }}>
                {userPhone}
              </Text>
            )}

            {/* Resident Pill Badge */}
            <View style={styles.residentBadge}>
              <Ionicons
                name={isVerified ? 'shield-checkmark' : 'checkmark-circle'}
                size={16}
                color={isVerified ? '#4ADE80' : 'rgba(255, 255, 255, 0.85)'}
              />
              <Text style={styles.residentText}>
                {isVerified ? (t('verified_resident') || 'Verified Resident') : (t('resident') || 'Resident')}
              </Text>
            </View>
          </View>

          {/* Body Sections */}
          <View style={styles.bodyContainer}>
            {/* Section 1: Basic Information */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                {t('basic_information') || 'Basic Information'}
              </Text>
            </View>

            <View style={styles.basicInfoCard}>
              {/* Full Name */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#F3E8FF' }]}>
                  <Feather name="user" size={18} color="#6D28D9" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('name') || 'Full Name'}</Text>
                  <Text style={styles.infoValue}>
                    {userName || (isLoadingProfile ? ' ' : t('add_name') || 'Add your name')}
                  </Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Mobile Number */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#ECFDF5' }]}>
                  <Feather name="phone" size={18} color="#059669" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('mobile_number') || 'Mobile Number'}</Text>
                  <Text style={styles.infoValue}>{userPhone || t('not_available') || 'Not available'}</Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Emergency Contact */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#FEF2F2' }]}>
                  <Feather name="phone-call" size={18} color="#DC2626" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('emergency_contact') || 'Emergency Contact'}</Text>
                  <Text style={styles.infoValue}>{emergencyContact || t('add_emergency_contact') || 'Add emergency contact'}</Text>
                </View>
              </View>
            </View>

            {/* Section 2: Current Stay & Allotment Details */}
            {(Boolean(currentPropertyName) || Boolean(currentRoom)) && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 22 }]}>{t('current_stay') || 'Current Stay'}</Text>
                <View style={styles.basicInfoCard}>
                  <View style={styles.infoRow}>
                    <View style={[styles.infoIconBox, { backgroundColor: '#EDE9FE' }]}>
                      <Ionicons name="business-outline" size={20} color="#7C3AED" />
                    </View>
                    <View style={styles.infoTextBox}>
                      <Text style={styles.infoLabel}>{t('hostel_property') || 'Hostel / Property'}</Text>
                      <Text style={styles.infoValue}>{currentPropertyName || 'My Hostel'}</Text>
                    </View>
                  </View>

                  <View style={styles.infoDivider} />

                  <View style={styles.infoRow}>
                    <View style={[styles.infoIconBox, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="bed-outline" size={20} color="#D97706" />
                    </View>
                    <View style={styles.infoTextBox}>
                      <Text style={styles.infoLabel}>{t('room_bed_allocation') || 'Room & Bed Allocation'}</Text>
                      <Text style={styles.infoValue}>
                        {t('room') || 'Room'} {currentRoom || 'N/A'}{currentBed ? ` • ${t('bed') || 'Bed'} ${currentBed}` : ''}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {/* Section 3: Personal & Identification Details */}
            <Text style={[styles.sectionTitle, { marginTop: 22 }]}>{t('personal_id_details') || 'Personal & ID Details'}</Text>
            <View style={styles.basicInfoCard}>
              {/* Occupation */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#F0FDF4' }]}>
                  <Feather name="briefcase" size={18} color="#16A34A" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('occupation') || 'Occupation'}</Text>
                  <Text style={styles.infoValue}>{occupation || t('add_occupation') || 'Add occupation'}</Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Gender */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#FFF7ED' }]}>
                  <Feather name="info" size={18} color="#EA580C" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('gender') || 'Gender'}</Text>
                  <Text style={styles.infoValue}>{gender || t('not_specified') || 'Not specified'}</Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Permanent Address */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#F1F5F9' }]}>
                  <Feather name="map-pin" size={18} color="#475569" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('permanent_address') || 'Permanent Address'}</Text>
                  <Text style={styles.infoValue}>{permanentAddress || t('add_permanent_address') || 'Add permanent address'}</Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Aadhaar Number */}
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: '#EDE9FE' }]}>
                  <Ionicons name="id-card-outline" size={18} color="#7C3AED" />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoLabel}>{t('aadhaar_card') || 'Aadhaar Card'}</Text>
                  <Text style={styles.infoValue}>
                    {aadhaarNumber
                      ? `XXXX XXXX ${aadhaarNumber.replace(/\D/g, '').slice(-4)}`
                      : t('add_aadhaar_id') || 'Add Aadhaar ID'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Section 4: Account Actions */}
            <TenantProfileAccountActions
              t={t}
              onOpenPaymentHistory={handleOpenPaymentHistory}
              onOpenStayHistory={handleOpenStayHistory}
              onOpenRequestHistory={handleOpenRequestHistory}
              onOpenScheduledVisits={() => {
                if (navigation?.navigate) {
                  try {
                    navigation.navigate('TenantVisitHistory');
                  } catch {
                    navigation.navigate('ScheduleVisit');
                  }
                }
              }}
              onOpenSettings={handleOpenSettings}
            />
          </View>
        </ScrollView>

        {/* Floating Support Button (FAB) */}
        <TouchableOpacity
          style={styles.fabButton}
          activeOpacity={0.85}
          onPress={handleSupportPress}
        >
          <LinearGradient
            colors={['#4A00E0', '#8E2DE2']}
            style={styles.fabGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <MaterialCommunityIcons
              name="face-agent"
              size={28}
              color="#FFFFFF"
            />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* All Dialog & Fullscreen Modals including Edit Profile */}
      <TenantProfileModals {...profile} />
    </View>
  );
}
