import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Alert } from 'react-native';
import { bookingApi } from '../../../../../../services/api/bookingApi';
import { PropertyItem } from '../../types';
import { validateExistingTenantDate } from './bookingDateUtils';
import type { ParsedRoom } from './existingTenantUtils';
import { localizeFloorText } from '../../../../../../utils/translations/domainLabels';

export async function pickExistingTenantDocument(
  type: 'aadharFront' | 'aadharBack' | 'payment',
  t?: (k: any, p?: Record<string, string>) => string
): Promise<{ uri: string; name: string } | null> {
  const tr = t || ((k: string) => k);
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        tr('permission_needed_title'),
        tr('photo_library_permission_verification')
      );
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.6,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      const defaultName =
        type === 'aadharFront'
          ? 'aadhaar_front.jpg'
          : type === 'aadharBack'
            ? 'aadhaar_back.jpg'
            : 'payment_receipt.jpg';
      const fileName = asset.fileName || defaultName;

      let dataUri = asset.uri;
      if (asset.base64) {
        dataUri = `data:image/jpeg;base64,${asset.base64}`;
      } else {
        try {
          const b64 = await FileSystem.readAsStringAsync(asset.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          if (b64) {
            dataUri = `data:image/jpeg;base64,${b64}`;
          }
        } catch (e) {
          console.warn('Could not read image base64:', e);
        }
      }

      return { uri: dataUri, name: fileName };
    }
    return null;
  } catch (err) {
    console.warn('Error selecting document:', err);
    Alert.alert(tr('selection_error_title'), tr('unable_pick_document_retry'));
    return null;
  }
}

export interface SubmitExistingTenantParams {
  property?: PropertyItem;
  selectedFloor: string;
  selectedRoom: string;
  selectedBed: string;
  activeRoom?: ParsedRoom;
  monthlyRentInput: string;
  checkInDate: string;
  aadharId: string;
  aadharFrontFile: { uri: string; name: string } | null;
  aadharBackFile: { uri: string; name: string } | null;
  paymentFile: { uri: string; name: string } | null;
  setIsSubmitting: (submitting: boolean) => void;
  onClose: () => void;
  onSubmitSuccess?: (createdRequest?: any) => void;
  t?: (k: any, p?: Record<string, string | number>) => string;
}

export async function submitExistingTenantRequest({
  property,
  selectedFloor,
  selectedRoom,
  selectedBed,
  activeRoom,
  monthlyRentInput,
  checkInDate,
  aadharId,
  aadharFrontFile,
  aadharBackFile,
  paymentFile,
  setIsSubmitting,
  onClose,
  onSubmitSuccess,
  t,
}: SubmitExistingTenantParams): Promise<void> {
  const tr = t || ((k: string, _p?: any) => k);
  if (!selectedFloor) {
    Alert.alert(tr('floor_required_title'), tr('please_select_your_floor'));
    return;
  }
  if (!selectedRoom) {
    Alert.alert(tr('room_required_title'), tr('please_select_room_number'));
    return;
  }
  if (!selectedBed) {
    Alert.alert(tr('bed_required_title'), tr('please_select_bed_number'));
    return;
  }
  if (!monthlyRentInput || isNaN(Number(monthlyRentInput)) || Number(monthlyRentInput) <= 0) {
    Alert.alert(tr('monthly_rent_required_title'), tr('enter_current_monthly_rent_bed'));
    return;
  }
  const dateValidation = validateExistingTenantDate(checkInDate, tr);
  if (!dateValidation.isValid) {
    Alert.alert(tr('invalid_move_in_date_title'), dateValidation.error || tr('select_valid_checkin_dd_mm_yyyy'));
    return;
  }
  if (aadharId.trim().length !== 12) {
    Alert.alert(tr('invalid_aadhaar_title'), tr('aadhaar_id_must_be_12_digits'));
    return;
  }
  if (!aadharFrontFile) {
    Alert.alert(tr('document_missing_title'), tr('attach_aadhaar_front_photo'));
    return;
  }
  if (!paymentFile) {
    Alert.alert(tr('proof_missing_title'), tr('attach_payment_proof_screenshot'));
    return;
  }

  const propId = String(property?.id || property?.raw?.id || property?.raw?.property_code || '');
  if (!propId) {
    Alert.alert(tr('error'), tr('property_id_missing'));
    return;
  }

  setIsSubmitting(true);
  try {
    const roomIsAc = Boolean(activeRoom?.isAc || activeRoom?.acType === 'AC');
    const submitRes = await bookingApi.submitJoiningRequest({
      propertyId: propId,
      category: 'Existing Tenant',
      floor: selectedFloor,
      roomNumber: selectedRoom,
      bedNumber: selectedBed,
      sharing: activeRoom?.sharing || '1 Sharing',
      roomAcType: activeRoom?.acType || (roomIsAc ? 'AC' : 'Non-AC'),
      isAc: roomIsAc,
      monthlyRent: Math.round(Number(monthlyRentInput.trim()) * 100) / 100,
      checkInDate: (dateValidation.normalizedDate || checkInDate).trim(),
      aadhaarNumber: aadharId.trim(),
      aadhaarFile: aadharFrontFile.uri,
      aadhaarFrontImage: aadharFrontFile.uri,
      aadhaarBackImage: aadharBackFile?.uri || '',
      paymentProof: paymentFile.uri,
    });

    const createdRequest = submitRes?.data?.data || submitRes?.data;
    onClose();
    if (onSubmitSuccess) onSubmitSuccess(createdRequest);
    Alert.alert(
      tr('request_sent_title'),
      tr('existing_resident_request_saved_msg', {
        owner: property?.ownerName || tr('property_caretaker_label'),
        floor: localizeFloorText(selectedFloor, tr),
        room: selectedRoom,
        bed: selectedBed,
      })
    );
  } catch (err: any) {
    const msg =
      err?.response?.data?.error?.details?.[0]?.message ||
      err?.response?.data?.error?.message ||
      err?.response?.data?.message ||
      err?.response?.data?.detail ||
      err?.message ||
      tr('failed_submit_existing_tenant_retry');
    Alert.alert(tr('submission_failed_title'), msg);
  } finally {
    setIsSubmitting(false);
  }
}
