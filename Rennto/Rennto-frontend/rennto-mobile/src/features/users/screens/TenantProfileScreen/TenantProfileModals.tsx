import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import styles from './TenantProfileModals.styles';
import { TenantNotificationsScreen } from '../../../../app/tenant-mobile/screens/notifications';
import { TenantRequestHistoryScreen } from '../../../../app/tenant-mobile/screens/home/tenantRequestHistoryScreen';
import { TenantPaymentHistoryScreen } from '../../../../app/tenant-mobile/screens/payment-history';
import { TenantProfileHookReturn } from './useTenantProfile';
import { TenantEditProfileModal } from './TenantEditProfileModal';
import { TenantPhotoPickerModal } from './TenantPhotoPickerModal';

export default function TenantProfileModals(props: TenantProfileHookReturn) {
  const {
    t,
    languages,
    userName,
    userPhone,
    emergencyContact,
    gender,
    permanentAddress,
    occupation,
    aadhaarNumber,
    profileImageUri,
    isEditProfileVisible,
    setIsEditProfileVisible,
    handleOpenEditProfile,
    handleSaveProfile,
    isSavingProfile,
    isLanguageModalVisible,
    setIsLanguageModalVisible,
    selectedLangTemp,
    handleSelectLanguage,
    isLogoutModalVisible,
    setIsLogoutModalVisible,
    handleLogout,
    isNotificationsModalVisible,
    setIsNotificationsModalVisible,
    isRequestHistoryModalVisible,
    setIsRequestHistoryModalVisible,
    isPaymentHistoryModalVisible,
    setIsPaymentHistoryModalVisible,
    isPhotoPickerVisible,
    setIsPhotoPickerVisible,
    handleTakePhoto,
    handlePickGallery,
    handleRemovePhoto,
    isSettingsModalVisible,
    setIsSettingsModalVisible,
    isDeleteAccountModalVisible,
    setIsDeleteAccountModalVisible,
    handleDeleteAccount,
    handleOpenLanguages,
    handleSupportPress,
  } = props;

  return (
    <>
      {/* 0. EDIT PROFILE MODAL */}
      <TenantEditProfileModal
        visible={isEditProfileVisible}
        onClose={() => setIsEditProfileVisible(false)}
        userName={userName}
        userPhone={userPhone}
        emergencyContact={emergencyContact}
        gender={gender}
        permanentAddress={permanentAddress}
        occupation={occupation}
        aadhaarNumber={aadhaarNumber}
        isSavingProfile={isSavingProfile}
        handleSaveProfile={handleSaveProfile}
      />

      {/* 1. Settings Sheet Modal */}
      <Modal
        visible={isSettingsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSettingsModalVisible(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />

            {/* Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleGroup}>
                <View style={[styles.sheetIconBox, { backgroundColor: '#EEF2FF' }]}>
                  <Feather name="settings" size={20} color="#4F46E5" />
                </View>
                <View>
                  <Text style={styles.sheetTitle}>{t('settings') || 'Settings'}</Text>
                  <Text style={styles.sheetSubtitle}>{t('preferences_support_account') || 'Preferences, Support & Account'}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsSettingsModalVisible(false)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Settings Options */}
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 4 }}>
              {/* Option 1: Edit Profile */}
              <TouchableOpacity
                style={styles.settingOptionRow}
                activeOpacity={0.75}
                onPress={() => {
                  setIsSettingsModalVisible(false);
                  handleOpenEditProfile();
                }}
              >
                <View style={styles.settingOptionLeft}>
                  <View style={[styles.settingOptionIcon, { backgroundColor: '#F3E8FF' }]}>
                    <Feather name="user-check" size={20} color="#7C3AED" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingOptionTitle}>{t('edit_profile_information') || 'Edit Profile Information'}</Text>
                    <Text style={styles.settingOptionSub}>{t('update_personal_contact_details') || 'Update contact, emergency & personal data'}</Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
              </TouchableOpacity>

              {/* Option 2: Languages */}
              <TouchableOpacity
                style={styles.settingOptionRow}
                activeOpacity={0.75}
                onPress={() => handleOpenLanguages()}
              >
                <View style={styles.settingOptionLeft}>
                  <View style={[styles.settingOptionIcon, { backgroundColor: '#ECFDF5' }]}>
                    <Feather name="globe" size={20} color="#10B981" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingOptionTitle}>{t('languages') || 'Languages'}</Text>
                    <Text style={styles.settingOptionSub}>{t('change_application_language') || 'Change application language'}</Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
              </TouchableOpacity>

              {/* Option 3: Support */}
              <TouchableOpacity
                style={styles.settingOptionRow}
                activeOpacity={0.75}
                onPress={() => handleSupportPress()}
              >
                <View style={styles.settingOptionLeft}>
                  <View style={[styles.settingOptionIcon, { backgroundColor: '#EFF6FF' }]}>
                    <Feather name="help-circle" size={20} color="#3B82F6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingOptionTitle}>{t('support') || 'Support'}</Text>
                    <Text style={styles.settingOptionSub}>{t('helpline_chat_assistance') || 'Helpline, chat & assistance'}</Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
              </TouchableOpacity>

              {/* Option 4: Delete Account */}
              <TouchableOpacity
                style={styles.settingOptionRow}
                activeOpacity={0.75}
                onPress={() => setIsDeleteAccountModalVisible(true)}
              >
                <View style={styles.settingOptionLeft}>
                  <View style={[styles.settingOptionIcon, { backgroundColor: '#FEE2E2' }]}>
                    <Feather name="trash-2" size={20} color="#EF4444" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.settingOptionTitle, { color: '#DC2626' }]}>
                      {t('delete_account') || 'Delete Account'}
                    </Text>
                    <Text style={styles.settingOptionSub}>{t('permanently_remove_account') || 'Permanently delete account and all data'}</Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
              </TouchableOpacity>

              {/* Option 5: Logout */}
              <TouchableOpacity
                style={styles.settingOptionRow}
                activeOpacity={0.75}
                onPress={() => setIsLogoutModalVisible(true)}
              >
                <View style={styles.settingOptionLeft}>
                  <View style={[styles.settingOptionIcon, { backgroundColor: '#FEF2F2' }]}>
                    <Feather name="log-out" size={20} color="#DC2626" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.settingOptionTitle, { color: '#DC2626' }]}>
                      {t('logout') || 'Logout'}
                    </Text>
                    <Text style={styles.settingOptionSub}>{t('sign_out_from_device') || 'Sign out from this device'}</Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. Delete Account Confirmation Modal */}
      <Modal
        visible={isDeleteAccountModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDeleteAccountModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalDialog}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Feather name="alert-triangle" size={22} color="#DC2626" />
              <Text style={[styles.modalTitle, { color: '#DC2626', marginBottom: 0 }]}>
                {t('delete_account') || 'Delete Account'}
              </Text>
            </View>
            <Text style={styles.modalMessage}>
              {t('delete_account_confirm_message') || 'Are you sure you want to permanently delete your Rennto account? All your tenancy and payment history will be erased. This action cannot be undone.'}
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtn}
                onPress={() => setIsDeleteAccountModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelText}>{t('cancel') || 'CANCEL'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={handleDeleteAccount}
                activeOpacity={0.75}
              >
                <Text style={styles.modalDeleteText}>{t('delete_account') ? t('delete_account').toUpperCase() : 'DELETE'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. Language Selection Modal */}
      <Modal
        visible={isLanguageModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsLanguageModalVisible(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleGroup}>
                <View style={[styles.sheetIconBox, { backgroundColor: '#ECFDF5' }]}>
                  <Feather name="globe" size={20} color="#10B981" />
                </View>
                <View>
                  <Text style={styles.sheetTitle}>{t('languages') || 'Languages'}</Text>
                  <Text style={styles.sheetSubtitle}>{t('select_preferred_language') || 'Select your preferred app language'}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsLanguageModalVisible(false)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
              {languages.map((lang) => {
                const isSelected = selectedLangTemp === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.langOptionCard, isSelected && styles.langOptionCardActive]}
                    activeOpacity={0.75}
                    onPress={() => handleSelectLanguage(lang.code)}
                  >
                    <View style={styles.langLeft}>
                      <View style={[styles.langRadioCircle, isSelected && styles.langRadioCircleActive]}>
                        {isSelected && <View style={styles.langRadioDot} />}
                      </View>
                      <View>
                        <Text style={[styles.langName, isSelected && styles.langNameActive]}>
                          {lang.name}
                        </Text>
                        <Text style={styles.langNative}>{lang.nativeName}</Text>
                      </View>
                    </View>
                    {isSelected && <Feather name="check" size={18} color="#6D28D9" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. Logout Confirmation Modal */}
      <Modal
        visible={isLogoutModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsLogoutModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalDialog}>
            <Text style={styles.modalTitle}>{t('logout') || 'Logout'}</Text>
            <Text style={styles.modalMessage}>Are you sure you want to sign out from Rennto?</Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtn}
                onPress={() => setIsLogoutModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelText}>{t('cancel') || 'CANCEL'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleLogout}
                activeOpacity={0.75}
              >
                <Text style={styles.modalConfirmText}>{t('logout') || 'LOGOUT'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 5. Notifications Fullscreen Modal Fallback */}
      <Modal
        visible={isNotificationsModalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsNotificationsModalVisible(false)}
      >
        <TenantNotificationsScreen onBack={() => setIsNotificationsModalVisible(false)} />
      </Modal>

      {/* 6. Request History Fullscreen Modal Fallback */}
      <Modal
        visible={isRequestHistoryModalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsRequestHistoryModalVisible(false)}
      >
        <TenantRequestHistoryScreen onBack={() => setIsRequestHistoryModalVisible(false)} />
      </Modal>

      {/* 6.1 Payment History Fullscreen Modal Fallback */}
      <Modal
        visible={isPaymentHistoryModalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsPaymentHistoryModalVisible(false)}
      >
        <TenantPaymentHistoryScreen
          navigation={props.navigation}
          onBack={() => setIsPaymentHistoryModalVisible(false)}
        />
      </Modal>

      {/* 7. Photo Picker Modal (Camera vs Gallery) */}
      <TenantPhotoPickerModal
        visible={isPhotoPickerVisible}
        onClose={() => setIsPhotoPickerVisible(false)}
        t={t}
        hasProfileImage={Boolean(profileImageUri)}
        onTakePhoto={handleTakePhoto}
        onPickGallery={handlePickGallery}
        onRemovePhoto={handleRemovePhoto}
      />
    </>
  );
}
