import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { bookingApi } from '../../../../../../services/api/bookingApi';
import { useLanguage } from '../../../../../../utils/LanguageContext';

interface UseHostelIdProofProps {
  visible: boolean;
  requestId: string;
  currentAadhaarNumber?: string;
  currentFrontImage?: string;
  currentBackImage?: string;
  currentIdProofStatus?: string;
  onClose: () => void;
  onSubmitSuccess?: (updatedRequest?: any) => void;
}

export function useHostelIdProof({
  visible,
  requestId,
  currentAadhaarNumber = '',
  currentFrontImage = '',
  currentBackImage = '',
  currentIdProofStatus = 'Not Submitted',
  onClose,
  onSubmitSuccess,
}: UseHostelIdProofProps) {
  const { t } = useLanguage();
  const [aadhaarNumber, setAadhaarNumber] = useState(currentAadhaarNumber || '');
  const [frontImage, setFrontImage] = useState<string>(currentFrontImage || '');
  const [backImage, setBackImage] = useState<string>(currentBackImage || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      if (currentAadhaarNumber) setAadhaarNumber(currentAadhaarNumber);
      if (currentFrontImage) setFrontImage(currentFrontImage);
      if (currentBackImage) setBackImage(currentBackImage);
    }
  }, [visible, currentAadhaarNumber, currentFrontImage, currentBackImage]);

  const requestPermissionAndPickImage = async (
    source: 'camera' | 'library',
    side: 'front' | 'back'
  ) => {
    try {
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Camera Access Required',
            'Please grant camera permissions in system settings to take photos of your Aadhaar card.'
          );
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [16, 10],
          quality: 0.8,
          base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          const imgUri = asset.base64
            ? `data:image/jpeg;base64,${asset.base64}`
            : asset.uri;
          if (side === 'front') {
            setFrontImage(imgUri);
          } else {
            setBackImage(imgUri);
          }
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Gallery Access Required',
            'Please grant photo gallery permissions to choose your Aadhaar card image.'
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [16, 10],
          quality: 0.8,
          base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          const imgUri = asset.base64
            ? `data:image/jpeg;base64,${asset.base64}`
            : asset.uri;
          if (side === 'front') {
            setFrontImage(imgUri);
          } else {
            setBackImage(imgUri);
          }
        }
      }
    } catch {
      Alert.alert(t('image_picker_title'), t('failed_select_image_retry'));
    }
  };

  const handleSelectImageOption = (side: 'front' | 'back') => {
    Alert.alert(
      side === 'front' ? t('upload_aadhaar_front_side') : t('upload_aadhaar_back_side'),
      t('choose_upload_document_method'),
      [
        {
          text: t('take_photo'),
          onPress: () => requestPermissionAndPickImage('camera', side),
        },
        {
          text: t('choose_from_gallery'),
          onPress: () => requestPermissionAndPickImage('library', side),
        },
        { text: t('cancel'), style: 'cancel' },
      ]
    );
  };

  const handleSubmitIdProof = async () => {
    const rawDigits = aadhaarNumber.replace(/\D/g, '');
    if (rawDigits.length !== 12) {
      Alert.alert(
        t('invalid_aadhaar_number_title'),
        t('enter_valid_12_digit_aadhaar_msg')
      );
      return;
    }

    if (!frontImage) {
      Alert.alert(
        t('front_image_missing_title'),
        t('upload_front_side_aadhaar_msg')
      );
      return;
    }

    if (!requestId) {
      Alert.alert(
        t('missing_request_id_title'),
        t('unable_identify_accepted_request')
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await bookingApi.uploadIdProof(requestId, {
        aadhaarNumber: rawDigits,
        aadhaarFrontImage: frontImage,
        aadhaarBackImage: backImage || '',
      });

      setIsSubmitting(false);
      onClose();
      if (onSubmitSuccess) onSubmitSuccess(res?.data?.data);

      setTimeout(() => {
        Alert.alert(
          t('id_proof_submitted_title'),
          t('id_proof_transmitted_owner_msg')
        );
      }, 350);
    } catch (err: any) {
      setIsSubmitting(false);
      const serverMsg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t('failed_submit_id_proof_retry');
      Alert.alert(t('upload_failed_title'), serverMsg);
    }
  };

  const formatAadhaarInput = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 12);
    setAadhaarNumber(digits);
  };

  const formattedDisplay = aadhaarNumber.replace(/(\d{4})(?=\d)/g, '$1 ');

  const isSubmittedOrApproved =
    currentIdProofStatus === 'Submitted' || currentIdProofStatus === 'Approved';

  return {
    aadhaarNumber,
    formattedDisplay,
    frontImage,
    backImage,
    setFrontImage,
    setBackImage,
    isSubmitting,
    isSubmittedOrApproved,
    formatAadhaarInput,
    handleSelectImageOption,
    handleSubmitIdProof,
  };
}
