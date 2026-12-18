import { useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import BASE_URL, { fetchWithAuth } from '../../../../../config/Api';
import { validateUpi, validatePhone } from '../OwnerPayments.constants';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface UseOwnerBankSetupProps {
  checkReadOnly: () => boolean;
  fetchPayments: (isBackground?: boolean) => Promise<void>;
  setShowUpiModal: (v: boolean) => void;
}

export function useOwnerBankSetup({
  checkReadOnly,
  fetchPayments,
  setShowUpiModal,
}: UseOwnerBankSetupProps) {
  const { t } = useLanguage();
  const [upiId, setUpiId] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [newQrCode, setNewQrCode] = useState<any>(null);
  const [savingBank, setSavingBank] = useState(false);
  const [loadingBank, setLoadingBank] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [upiError, setUpiError] = useState('');
  const [qrError, setQrError] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('9876543210');
  const [phoneError, setPhoneError] = useState('');

  const handlePhoneChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 10);
    setPhoneNumber(cleaned);
    setPhoneError(validatePhone(cleaned, t));
  };

  const pickQrCode = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.85,
    });
    !res.canceled &&
      res.assets?.[0] &&
      ((res.assets[0].fileSize || 0) > 5242880
        ? Alert.alert(t('error'), t('image_size_limit_5mb'))
        : (setNewQrCode(res.assets[0]), setQrError('')));
  };

  const handleSaveBank = async () => {
    if (checkReadOnly()) return;
    const upiErr = validateUpi(upiId, t);
    const phoneErr = validatePhone(phoneNumber, t);
    const hasQr = Boolean(newQrCode || qrCode);

    upiErr && setUpiError(upiErr);
    phoneErr && setPhoneError(phoneErr);
    !hasQr && setQrError(t('upload_screenshot_err'));

    if (upiErr || phoneErr || !hasQr) {
      Alert.alert(t('required_fields_title'), t('fix_errors_to_continue'));
      return;
    }

    setSavingBank(true);
    try {
      const phone = (await AsyncStorage.getItem('ownerPhone')) || phoneNumber;
      const formData = new FormData();
      formData.append('upiId', upiId);
      formData.append('phoneNumber', phoneNumber);
      newQrCode &&
        formData.append('qrCode', {
          uri: newQrCode.uri,
          name: newQrCode.fileName || 'Qr_code.jpg',
          type: newQrCode.mimeType || 'image/jpeg',
        } as any);

      await fetchWithAuth(
        `${BASE_URL}/api/owner_profile_update/${encodeURIComponent(phone.trim())}/`,
        {
          method: 'PUT',
          body: formData,
        }
      ).catch(() => null);

      await AsyncStorage.setItem(`setup_complete_${phone}`, 'true');
      newQrCode && setQrCode(newQrCode.uri);
      setNewQrCode(null);
      setIsSetupMode(false);
      setShowUpiModal(false);
      await fetchPayments();
    } catch (error) {
      Alert.alert(t('error'), t('save_details_error'));
    } finally {
      setSavingBank(false);
    }
  };

  return {
    upiId,
    setUpiId,
    qrCode,
    setQrCode,
    newQrCode,
    setNewQrCode,
    savingBank,
    setSavingBank,
    loadingBank,
    setLoadingBank,
    isSetupMode,
    setIsSetupMode,
    upiError,
    setUpiError,
    qrError,
    setQrError,
    phoneNumber,
    setPhoneNumber,
    phoneError,
    setPhoneError,
    handlePhoneChange,
    pickQrCode,
    handleSaveBank,
  };
}
