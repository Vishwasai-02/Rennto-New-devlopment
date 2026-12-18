import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Alert,
  Platform,
  Keyboard,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { bookingApi } from '../../../../../services/api/bookingApi';
import { tenantApi } from '../../../../../services/api/tenantApi';
import {
  formatDateToDDMMYYYY,
  formatLocalDate,
} from '../HostelDetailsScreen/components/bookingDateUtils';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeSlotTitle } from '../../../../../utils/translations/domainLabels';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function getDefaultVisitDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return formatLocalDate(tomorrow);
}

export const TIME_SLOTS = [
  { title: 'Morning Slot', time: '9:00 AM - 12:00 PM', id: 'Morning (9 - 12 PM)' },
  { title: 'Afternoon Slot', time: '1:00 PM - 4:00 PM', id: 'Afternoon (1 - 4 PM)' },
  { title: 'Evening Slot', time: '5:00 PM - 8:00 PM', id: 'Evening (5 - 8 PM)' },
];

export interface UseScheduleVisitParams {
  navigation?: any;
  route?: any;
  onBack?: () => void;
}

export function useScheduleVisit({
  navigation,
  route,
  onBack,
}: UseScheduleVisitParams) {
  const { t } = useLanguage();
  const property = route?.params?.property;

  const scrollViewRef = useRef<any>(null);
  const phoneInputRef = useRef<any>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const [selectedDay, setSelectedDay] = useState(getDefaultVisitDate);
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('Evening (5 - 8 PM)');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scrollToInputs = (delay = 60) => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, delay);
  };

  useEffect(() => {
    let isMounted = true;
    async function loadTenantProfile() {
      try {
        const cached = await AsyncStorage.getItem('@tenant_profile_data');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (isMounted) {
            if (parsed.fullName || parsed.name) setName((parsed.fullName || parsed.name) ?? '');
            if (parsed.mobileNumber || parsed.phone) {
              const raw = (parsed.mobileNumber || parsed.phone).replace(/[^0-9]/g, '').slice(-10);
              setPhone(raw);
            }
          }
        }
        const cachedName = await AsyncStorage.getItem('tenantName');
        const cachedPhone = await AsyncStorage.getItem('tenantPhone');
        if (cachedName && isMounted) setName((prev) => prev || cachedName);
        if (cachedPhone && isMounted) setPhone((prev) => prev || cachedPhone.replace(/[^0-9]/g, '').slice(-10));

        const rawUser = (await AsyncStorage.getItem('@tenant_user')) || (await AsyncStorage.getItem('@user'));
        if (rawUser && isMounted) {
          const u = JSON.parse(rawUser);
          setName((prev) => prev || (u.fullName || u.name) || '');
          const uPhone = (u.mobile || u.mobile_number || u.phone || '').replace(/[^0-9]/g, '').slice(-10);
          setPhone((prev) => prev || uPhone);
        }

        const res = await tenantApi.getProfile();
        const p = res?.data?.data || res?.data;
        if (p && isMounted) {
          if (p.fullName || p.name) setName((p.fullName || p.name) ?? '');
          const rawPPhone = p.mobileNumber || p.phone || '';
          if (rawPPhone) {
            const freshPhone = rawPPhone.replace(/[^0-9]/g, '').slice(-10);
            setPhone(freshPhone);
          }
        }
      } catch {
        // Fallback gracefully
      }
    }
    loadTenantProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      const h = (e && e.endCoordinates && e.endCoordinates.height) ? e.endCoordinates.height : 0;
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardHeight(h);
      scrollToInputs(50);
    };
    const onHide = () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const title = property?.title || property?.name || t('default_hostel_title');
  const address = property?.address || property?.location || t('default_hitech_location');
  const img = useMemo(
    () => property?.image || require('../../../../../../assets/images/property_hostel_banner.jpg'),
    [property?.image]
  );

  const { cleanOwnerName, wardenDisplayText } = useMemo(() => {
    const rawOwner =
      property?.wardenName ||
      property?.warden_name ||
      property?.ownerName ||
      property?.owner_name ||
      property?.raw?.ownerName ||
      property?.raw?.owner_name ||
      (property?.owner && typeof property.owner === 'object'
        ? property.owner.full_name || property.owner.fullName || property.owner.name
        : null) ||
      (property?.raw?.owner && typeof property.raw.owner === 'object'
        ? property.raw.owner.full_name || property.raw.owner.fullName || property.raw.owner.name
        : null) ||
      (typeof property?.owner === 'string' && property.owner.trim()
        ? property.owner.replace(/^Owned by\s+/i, '').trim()
        : null);

    const clean =
      rawOwner && rawOwner.trim() && !['Property Owner', 'Owner', 'null', 'undefined'].includes(rawOwner.trim())
        ? rawOwner.trim()
        : null;

    return {
      cleanOwnerName: clean,
      wardenDisplayText: clean ? `${t('warden_prefix')} ${clean}` : t('the_hostel_warden'),
    };
  }, [property, t]);

  const handleBack = () => {
    if (onBack) return onBack();
    if (navigation?.goBack) return navigation.goBack();
    if (navigation?.navigate) navigation.navigate('HostelDetails');
  };

  const handleConfirm = async () => {
    Keyboard.dismiss();
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert(t('name_required_title'), t('enter_full_name_visit_pass'));
      return;
    }
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      Alert.alert(t('phone_number_required_title'), t('enter_valid_10_digit_mobile'));
      return;
    }

    try {
      setIsSubmitting(true);
      const propId = String(
        property?.id ||
        property?.propertyCode ||
        property?.raw?.id ||
        property?.raw?.property_code ||
        property?.raw?.propertyCode ||
        ''
      );

      await bookingApi.createScheduledVisit({
        propertyId: propId || undefined,
        propertyName: title,
        selectedDay,
        timeSlot: selectedSlot,
        visitorName: trimmedName,
        visitorPhone: cleanPhone,
        sharingPreference: route?.params?.selectedSharing || '',
        isAcSelected: route?.params?.isAcSelected,
      });

      Alert.alert(
        t('hostel_visit_confirmed_title'),
        t('hostel_visit_confirmed_msg', {
          day: formatDateToDDMMYYYY(selectedDay) || selectedDay,
          slot: localizeSlotTitle(selectedSlot, t),
          warden: wardenDisplayText,
          title,
        }),
        [
          {
            text: t('great_thanks_btn'),
            onPress: handleBack,
          },
        ]
      );
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t('visit_schedule_failed_msg');
      Alert.alert(t('scheduling_error_title'), errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    scrollViewRef,
    phoneInputRef,
    keyboardHeight,
    selectedDay,
    setSelectedDay,
    showCalendarPicker,
    setShowCalendarPicker,
    selectedSlot,
    setSelectedSlot,
    name,
    setName,
    phone,
    setPhone,
    isSubmitting,
    scrollToInputs,
    title,
    address,
    img,
    cleanOwnerName,
    handleBack,
    handleConfirm,
  };
}
