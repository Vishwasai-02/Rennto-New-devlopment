import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Platform,
  Alert,
  Image,
  KeyboardAvoidingView,
  UIManager,
  LayoutAnimation,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../components/common/FocusAwareStatusBar';
import { RootStackParamList } from '../../navigation/navigation.types';
import { styles, colors } from './RegisterScreen.styles';
import { RegisterOwnerStep } from './RegisterOwnerStep';
import { RegisterFloorStep, FloorItem } from './RegisterFloorStep';
import { formatAndValidateId } from '../../validation/idValidation';
import { useBuilding } from '../../context/BuildingContext';
import { useOwnerAccount } from '../../context/OwnerAccountContext';
import { AccountUnderReviewScreen } from './components/AccountUnderReviewScreen';
import { RegisterStepper } from './components/RegisterStepper';
import { submitOwnerRegistration } from './hooks/useOwnerRegistrationSubmit';
import { apiClient } from '../../services/api/apiClient';
import { useLanguage } from '../../utils/LanguageContext';

type Props =
  | NativeStackScreenProps<RootStackParamList, 'Register'>
  | NativeStackScreenProps<RootStackParamList, 'OwnerRegistration'>;

export function RegisterScreen({ navigation, route }: any) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { setOwnerData, refreshBuildingData } = useBuilding();
  const { loadAccounts } = useOwnerAccount();
  const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const [isScrolled, setIsScrolled] = useState(false);

  // Current Step: 1 = Owner & Stay, 2 = Floor Details, 3 = Account Under Review
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Form State - Step 1: Owner & Stay
  const [ownerName, setOwnerName] = useState(route?.params?.name || '');
  const [selectedIdType, setSelectedIdType] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [lockOwnerName, setLockOwnerName] = useState(false);
  const [lockKyc, setLockKyc] = useState(false);
  const [selectedStayType, setSelectedStayType] = useState('');
  const [propertyName, setPropertyName] = useState('');
  const [location, setLocation] = useState('');
  const [stayCategory, setStayCategory] = useState('Boys');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [basicRent, setBasicRent] = useState('0');
  const [deposit, setDeposit] = useState('0');
  const [acExtraCharge, setAcExtraCharge] = useState('0');
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);

  // Form State - Step 2: Floors & Rooms
  const [totalFloorsInput, setTotalFloorsInput] = useState('0');
  const [floors, setFloors] = useState<FloorItem[]>([]);
  const [isLayoutEditorVisible, setIsLayoutEditorVisible] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const prefillExistingOwnerDetails = async () => {
      if (!route?.params?.isAddingAccount) return;
      const routePhone = String(route?.params?.phone || '').replace(/\D/g, '').slice(-10);
      const activePhone = String((await AsyncStorage.getItem('ownerPhone')) || '').replace(/\D/g, '').slice(-10);
      if (!activePhone || (routePhone && routePhone !== activePhone)) {
        return;
      }
      if (route?.params?.name && String(route.params.name).trim()) {
        setOwnerName(String(route.params.name).trim());
        setLockOwnerName(true);
      }
      try {
        const res = await apiClient.get('/owners/me/');
        if (!active) return;
        const me = res?.data?.data ?? res?.data ?? {};
        const fullName = String(me.fullName || me.name || route?.params?.name || '').trim();
        if (fullName) {
          setOwnerName(fullName);
          setLockOwnerName(true);
        }
        const rawType = String(me.idType || me.id_type || '').trim();
        const lowerType = rawType.toLowerCase();
        const normalizedType =
          lowerType.includes('aadhaar') || lowerType.includes('aadhar')
            ? 'Aadhaar Card'
            : lowerType.includes('pan')
            ? 'PAN Card'
            : lowerType.includes('voter')
            ? 'Voter ID'
            : rawType;
        const rawNumber = String(me.idNumber || me.id_number || '').trim();
        if (normalizedType && rawNumber) {
          const formatted = formatAndValidateId(normalizedType, rawNumber).formatted;
          setSelectedIdType(normalizedType);
          setIdNumber(formatted);
          setLockKyc(true);
        }
      } catch {
        // Keep editable fallback if profile fetch fails
      }
    };
    void prefillExistingOwnerDetails();
    return () => {
      active = false;
    };
  }, [route?.params?.isAddingAccount, route?.params?.phone, route?.params?.name]);

  // Back button handler
  const handleBack = () => {
    if (isSubmitting) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (currentStep === 2) {
      setCurrentStep(1);
    } else if (currentStep === 3) {
      setCurrentStep(2);
    } else {
      navigation.goBack();
    }
  };

  // Next / Submit handler
  const handleNext = () => {
    if (isSubmitting) return;
    if (currentStep === 1) {
      if (!ownerName.trim()) {
        Alert.alert(t('required_field'), t('enter_owner_full_name'));
        return;
      }
      if (!selectedIdType) {
        Alert.alert(t('required_field'), t('select_id_proof_type'));
        return;
      }
      const idCheck = formatAndValidateId(selectedIdType, idNumber, t);
      if (!idCheck.isValid) {
        const localizedIdType =
          selectedIdType === 'Aadhaar Card'
            ? t('aadhaar_card')
            : selectedIdType === 'PAN Card'
            ? t('pan_card')
            : selectedIdType === 'Voter ID'
            ? t('voter_id')
            : selectedIdType;
        Alert.alert(
          t('invalid_id_number'),
          idCheck.error || t('enter_valid_id_number', { type: localizedIdType })
        );
        return;
      }
      if (!selectedStayType) {
        Alert.alert(t('required_field'), t('select_stay_type_err'));
        return;
      }
      if (!location.trim()) {
        Alert.alert(t('required_field'), t('enter_or_select_location_err'));
        return;
      }
      if (!coverImage) {
        Alert.alert(t('required_field'), t('upload_cover_image_err'));
        return;
      }
      if (galleryImages.length === 0) {
        Alert.alert(t('required_field'), t('upload_gallery_image_err'));
        return;
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (floors.length === 0) {
        Alert.alert(t('floors_required_title'), t('add_at_least_one_floor'));
        setIsLayoutEditorVisible(true);
        return;
      }
      setShowConfirmModal(true);
    }
  };

  // STEP 3: ACCOUNT UNDER REVIEW SCREEN
  if (currentStep === 3) {
    return <AccountUnderReviewScreen navigation={navigation} />;
  }

  // STEPS 1 & 2 SCREEN
  const handleOwnerRegistrationSubmit = async () => {
    if (isSubmitting) return;
    await submitOwnerRegistration({
      route,
      ownerName,
      selectedIdType,
      idNumber,
      selectedStayType,
      propertyName,
      location,
      stayCategory,
      selectedFacilities,
      basicRent,
      deposit,
      acExtraCharge,
      coverImage,
      galleryImages,
      totalFloorsInput,
      floors,
      setOwnerData,
      setIsSubmitting,
      setCurrentStep,
      onAccountsUpdated: () => loadAccounts(true),
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in screen theme */}
      {isScrolled && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: colors.bgLight,
            zIndex: 1000,
            borderBottomWidth: 1,
            borderBottomColor: '#EEF0F8',
          }}
        />
      )}

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={handleBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backIconBtn}
          >
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </Pressable>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>
              {currentStep === 1 ? t('registration_step_title') : t('floor_details_title')}
            </Text>
            <Text style={styles.headerSubtitle}>
              {currentStep === 1
                ? t('provide_owner_info')
                : t('manage_building_floors_layout')}
            </Text>
          </View>
        </View>

        {/* Rennto Logo Badge */}
        <View style={styles.logoCard}>
          <Image
            source={require('../../../assets/images/rent1.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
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
          {/* Stepper Flow Diagram */}
          <RegisterStepper
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            ownerName={ownerName}
            selectedIdType={selectedIdType}
            idNumber={idNumber}
            selectedStayType={selectedStayType}
            location={location}
            onInvalidNext={handleNext}
          />

          {currentStep === 1 ? (
            <RegisterOwnerStep
              ownerName={ownerName}
              setOwnerName={setOwnerName}
              selectedIdType={selectedIdType}
              setSelectedIdType={setSelectedIdType}
              idNumber={idNumber}
              setIdNumber={setIdNumber}
              lockOwnerName={lockOwnerName}
              lockKyc={lockKyc}
              selectedStayType={selectedStayType}
              setSelectedStayType={setSelectedStayType}
              propertyName={propertyName}
              setPropertyName={setPropertyName}
              location={location}
              setLocation={setLocation}
              stayCategory={stayCategory}
              setStayCategory={setStayCategory}
              selectedFacilities={selectedFacilities}
              setSelectedFacilities={setSelectedFacilities}
              basicRent={basicRent}
              setBasicRent={setBasicRent}
              deposit={deposit}
              setDeposit={setDeposit}
              acExtraCharge={acExtraCharge}
              setAcExtraCharge={setAcExtraCharge}
              coverImage={coverImage}
              setCoverImage={setCoverImage}
              galleryImages={galleryImages}
              setGalleryImages={setGalleryImages}
            />
          ) : (
            <RegisterFloorStep
              floors={floors}
              setFloors={setFloors}
              totalFloorsInput={totalFloorsInput}
              setTotalFloorsInput={setTotalFloorsInput}
              onSubmitSuccess={handleOwnerRegistrationSubmit}
              showConfirmModal={showConfirmModal}
              setShowConfirmModal={setShowConfirmModal}
              isLayoutEditorVisible={isLayoutEditorVisible}
              setIsLayoutEditorVisible={setIsLayoutEditorVisible}
              isSubmitting={isSubmitting}
              basicRent={basicRent}
              acExtraCharge={acExtraCharge}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Actions Footer */}
      <View
        style={[
          styles.footerContainer,
          { paddingBottom: Math.max(insets.bottom + 8, 22) },
        ]}
      >
        <View style={styles.footerButtonsRow}>
          <Pressable
            onPress={handleBack}
            disabled={isSubmitting}
            style={[styles.btnBack, isSubmitting && { opacity: 0.5 }]}
          >
            <Ionicons name="arrow-back" size={17} color={colors.purpleLight} />
            <Text style={styles.btnBackText}>{t('back')}</Text>
          </Pressable>

          <Pressable
            onPress={handleNext}
            disabled={isSubmitting}
            style={[styles.btnNext, isSubmitting && { opacity: 0.85 }]}
          >
            {isSubmitting ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.btnNextText}>{t('submitting_dots')}</Text>
              </View>
            ) : (
              <>
                <Text style={styles.btnNextText}>
                  {currentStep === 1 ? t('next') : t('submit')}
                </Text>
                <View style={styles.btnNextCircle}>
                  {currentStep === 1 ? (
                    <Ionicons
                      name="arrow-forward"
                      size={14}
                      color={colors.purplePrimary}
                    />
                  ) : (
                    <Ionicons
                      name="checkmark"
                      size={14}
                      color={colors.purplePrimary}
                    />
                  )}
                </View>
              </>
            )}
          </Pressable>
        </View>

        <View style={styles.encryptionRow}>
          <MaterialCommunityIcons
            name="shield-check"
            size={14}
            color={colors.purplePrimary}
          />
          <Text style={styles.encryptionText}>
            {t('encrypted_data_safe')}
          </Text>
        </View>
      </View>
    </View>
  );
}
