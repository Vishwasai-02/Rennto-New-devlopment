import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { translateText } from '../../../../../utils/LanguageContext';
import { localizeBedText, localizeRoomText } from '../../../../../utils/translations/domainLabels';
import { Floor, Tenant } from '../domain/building.types';
import { useBuilding } from '../../../../../context/BuildingContext';
import { getRoomBedState } from '../../../../../context/building/floorOperations';
import { bookingApi } from '../../../../../services/api/bookingApi';
import { demoOtpNotifier } from '../../../../../services/auth/demoOtpNotifier';

export type TenantRegistrationMode = 'otp_kyc' | 'direct';

export const getTodayFormatted = (): string => {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
};

export const formatDateDigits = (raw: string): string => {
  const d = raw.slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

export const validateDateString = (dateStr: string): { isValid: boolean; error?: string } => {
  const digits = dateStr.replace(/[^0-9]/g, '');
  if (!digits) return { isValid: false, error: translateText('please_enter_valid_date') };
  if (digits.length < 8) return { isValid: false, error: translateText('invalid_date_ddmmyyyy_full') };
  const day = parseInt(digits.slice(0, 2), 10);
  const month = parseInt(digits.slice(2, 4), 10);
  const year = parseInt(digits.slice(4, 8), 10);
  if (month < 1 || month > 12) return { isValid: false, error: translateText('invalid_month_range') };
  if (day < 1 || day > 31) return { isValid: false, error: translateText('invalid_day_range') };
  if (year < 1990 || year > 2100) return { isValid: false, error: translateText('invalid_year_label') };
  const dObj = new Date(year, month - 1, day);
  if (dObj.getFullYear() !== year || dObj.getMonth() !== month - 1 || dObj.getDate() !== day) {
    return { isValid: false, error: translateText('invalid_date_for_month') };
  }
  return { isValid: true };
};

interface UseTenantRegistrationModalParams {
  visible: boolean;
  floor: Floor | null;
  roomId: string | null;
  onSaveTenant: (tenant: Omit<Tenant, 'id'>, targetFloorId?: string, targetRoomId?: string) => void;
  isTenantBlocked?: (name: string) => boolean;
}

export function useTenantRegistrationModal({
  visible,
  floor,
  roomId,
  onSaveTenant,
  isTenantBlocked,
}: UseTenantRegistrationModalParams) {
  const { property, floors } = useBuilding();
  const [registrationMode, setRegistrationMode] = useState<TenantRegistrationMode>('otp_kyc');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(floor?.id ?? null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(roomId ?? null);
  const [bedNumber, setBedNumber] = useState<number | null>(null);
  const [rent, setRent] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  // OTP Verification State
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [demoOtpValue, setDemoOtpValue] = useState<string | null>(null);

  // Aadhaar KYC State
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarFrontImage, setAadhaarFrontImage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableFloors = floors.length > 0 ? floors : floor ? [floor] : [];
  const selectedFloor =
    availableFloors.find((f) => f.id === selectedFloorId) || null;
  const availableRooms = selectedFloor?.rooms || [];
  const room =
    availableRooms.find((r) => r.id === selectedRoomId) || undefined;
  const bedState = getRoomBedState(room);
  const isCandidateBlocked = isTenantBlocked ? isTenantBlocked(name) : false;

  const isAc = Boolean(
    room?.isAc === true ||
    room?.acType === 'AC' ||
    (room as any)?.ac === true ||
    String(room?.acType || '').toUpperCase() === 'AC'
  );

  const baseRent = Number(property?.basicRent) || 0;
  const acExtra = Number(room?.acExtraCharge || property?.acExtraCharge) || 0;
  const computeRoomRent = (targetRoom?: Floor['rooms'][number]) => {
    const tIsAc = Boolean(
      targetRoom?.isAc === true ||
      targetRoom?.acType === 'AC' ||
      (targetRoom as any)?.ac === true ||
      String(targetRoom?.acType || '').toUpperCase() === 'AC'
    );
    const tAcExtra = Number(targetRoom?.acExtraCharge || property?.acExtraCharge) || 0;
    const tRaw = Number(targetRoom?.rent ?? targetRoom?.price);
    if (!isNaN(tRaw) && tRaw > 0) return tRaw;
    if (tIsAc && tAcExtra > 0) return baseRent + tAcExtra;
    return baseRent;
  };

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  useEffect(() => {
    if (visible) {
      const initFloorId = floor?.id ?? null;
      const initRoomId = roomId ?? null;
      const initFloor = (floors.length > 0 ? floors : floor ? [floor] : []).find(
        (f) => f.id === initFloorId
      );
      const initRoom = initFloor?.rooms.find((r) => r.id === initRoomId);
      const initRent = computeRoomRent(initRoom);

      setRegistrationMode('otp_kyc');
      setName('');
      setPhone('');
      setSelectedFloorId(initFloorId);
      setSelectedRoomId(initRoomId);
      setRent(initRent > 0 ? String(initRent) : '');
      setCheckIn(getTodayFormatted());
      setDateError(null);
      setOtpCode('');
      setOtpSent(false);
      setOtpVerified(false);
      setOtpSending(false);
      setOtpVerifying(false);
      setOtpCooldown(0);
      setOtpError(null);
      setDemoOtpValue(null);
      setAadhaarNumber('');
      setAadhaarFrontImage('');
      setIsSubmitting(false);

      const currentBedState = getRoomBedState(initRoom);
      setBedNumber(
        !initRoom || currentBedState.isRoomFull
          ? null
          : (currentBedState.availableBeds[0] ?? null)
      );
    }
  }, [visible, floor?.id, roomId]);

  const handleSelectFloor = (floorIdToSelect: string) => {
    setSelectedFloorId(floorIdToSelect);
    setSelectedRoomId(null);
    setBedNumber(null);
  };

  const handleSelectRoom = (roomIdToSelect: string) => {
    setSelectedRoomId(roomIdToSelect);
    const nextRoom = selectedFloor?.rooms.find((r) => r.id === roomIdToSelect);
    const nextBedState = getRoomBedState(nextRoom);
    setBedNumber(
      !nextRoom || nextBedState.isRoomFull
        ? null
        : (nextBedState.availableBeds[0] ?? null)
    );
    const nextRent = computeRoomRent(nextRoom);
    if (nextRent > 0) {
      setRent(String(nextRent));
    }
  };

  const handlePhoneChange = (text: string) => {
    const clean = text.replace(/[^0-9]/g, '').slice(0, 10);
    setPhone(clean);
    if (otpSent || otpVerified) {
      setOtpSent(false);
      setOtpVerified(false);
      setOtpCode('');
      setOtpError(null);
      setDemoOtpValue(null);
    }
  };

  const handleSendOtp = async () => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length !== 10) {
      setOtpError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setOtpSending(true);
    setOtpError(null);
    try {
      const res = await bookingApi.sendTenantRegistrationOtp(cleanPhone);
      const data = res?.data?.data ?? res?.data;
      setOtpSent(true);
      setOtpVerified(false);
      setOtpCode('');
      setOtpCooldown(30);
      if (data?.demoOtp) {
        const otpStr = String(data.demoOtp);
        setDemoOtpValue(otpStr);
        demoOtpNotifier.show(otpStr);
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to send OTP. Please try again.';
      setOtpError(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const cleanOtp = otpCode.replace(/[^0-9]/g, '');
    if (cleanPhone.length !== 10) {
      setOtpError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanOtp.length < 4) {
      setOtpError('Please enter the OTP sent to the tenant.');
      return;
    }
    setOtpVerifying(true);
    setOtpError(null);
    try {
      const res = await bookingApi.verifyTenantRegistrationOtp(cleanPhone, cleanOtp);
      const data = res?.data?.data ?? res?.data;
      if (data?.verified) {
        setOtpVerified(true);
        setDemoOtpValue(null);
        demoOtpNotifier.clear();
        if (data?.tenantName && !name.trim()) {
          setName(String(data.tenantName));
        }
      } else {
        setOtpError('OTP verification failed. Please check the code and try again.');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Invalid or expired OTP.';
      setOtpError(msg);
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleAadhaarChange = (text: string) => {
    setAadhaarNumber(text.replace(/[^0-9]/g, '').slice(0, 12));
  };

  const formattedAadhaar = aadhaarNumber.replace(/(\d{4})(?=\d)/g, '$1 ');

  const pickAadhaarImage = async (source: 'camera' | 'library') => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert(
          source === 'camera' ? 'Camera Access Required' : 'Gallery Access Required',
          source === 'camera'
            ? 'Please grant camera permission to capture the Aadhaar card.'
            : 'Please grant gallery permission to upload the Aadhaar card.'
        );
        return;
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.7,
        base64: true,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const imgUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        setAadhaarFrontImage(imgUri);
      }
    } catch {
      Alert.alert('Image Upload', 'Failed to pick image. Please try again.');
    }
  };

  const handlePickAadhaarImage = () => {
    Alert.alert(
      'Upload Aadhaar Card',
      'Choose how to upload the Aadhaar card image:',
      [
        { text: 'Take Photo', onPress: () => pickAadhaarImage('camera') },
        { text: 'Choose from Gallery', onPress: () => pickAadhaarImage('library') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const isAadhaarComplete = aadhaarNumber.length === 12 && Boolean(aadhaarFrontImage);

  const handleDateChange = (text: string) => {
    // Only allow numbers
    const digits = text.replace(/[^0-9]/g, '');
    const formatted = formatDateDigits(digits);
    setCheckIn(formatted);

    if (digits.length === 0) {
      setDateError(translateText('please_enter_valid_date'));
    } else if (digits.length === 8) {
      const val = validateDateString(formatted);
      setDateError(val.isValid ? null : val.error || translateText('invalid_date_label'));
    } else {
      if (digits.length >= 2) {
        const d = parseInt(digits.slice(0, 2), 10);
        if (d < 1 || d > 31) {
          setDateError(translateText('invalid_day_range'));
          return;
        }
      }
      if (digits.length >= 4) {
        const m = parseInt(digits.slice(2, 4), 10);
        if (m < 1 || m > 12) {
          setDateError(translateText('invalid_month_range'));
          return;
        }
      }
      setDateError(null);
    }
  };

  const handleSetTodayDate = () => {
    setCheckIn(getTodayFormatted());
    setDateError(null);
  };

  const handleConfirm = async () => {
    if (isSubmitting) return;
    if (!selectedFloor) {
      Alert.alert('Floor Required', 'Please select a floor first.');
      return;
    }
    if (!room) {
      Alert.alert('Room Required', 'Please select a room on the selected floor.');
      return;
    }
    if (bedState.isRoomFull || bedNumber === null) {
      Alert.alert(
        translateText('room_full_title'),
        translateText('room_full_beds_msg', {
          room: localizeRoomText(room?.label || '', translateText),
          count: String(bedState.totalBeds),
        })
      );
      return;
    }
    if (bedState.occupiedBeds.includes(bedNumber)) {
      Alert.alert(
        translateText('bed_occupied_title'),
        translateText('bed_already_occupied_msg', {
          bed: localizeBedText(String(bedNumber), translateText),
        })
      );
      return;
    }
    if (!name.trim()) {
      Alert.alert(translateText('validation_error'), translateText('enter_valid_full_name'));
      return;
    }
    if (isCandidateBlocked) {
      Alert.alert(
        translateText('candidate_blocked_title'),
        translateText('candidate_blocked_msg')
      );
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      Alert.alert(translateText('validation_error'), translateText('enter_10_digit_contact_msg'));
      return;
    }
    if (registrationMode === 'otp_kyc') {
      if (!otpVerified) {
        Alert.alert('OTP Verification Required', 'Please send and verify the OTP on the tenant\'s mobile number first.');
        return;
      }
      if (aadhaarNumber.length !== 12) {
        Alert.alert('Invalid Aadhaar Number', 'Please enter a valid 12-digit Aadhaar card number.');
        return;
      }
      if (!aadhaarFrontImage) {
        Alert.alert('Aadhaar Upload Required', 'Please upload the front side of the tenant\'s Aadhaar card.');
        return;
      }
    }
    if (!rent.trim()) {
      Alert.alert(translateText('validation_error'), translateText('enter_monthly_rent_msg'));
      return;
    }

    const dateVal = validateDateString(checkIn);
    if (!dateVal.isValid) {
      setDateError(dateVal.error || translateText('invalid_date_label'));
      Alert.alert(
        translateText('invalid_date_label'),
        dateVal.error || translateText('enter_valid_ddmmyyyy_numbers_only')
      );
      return;
    }

    const nowTime = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const roomSharing =
      room?.sharing || (room?.beds ? `${room.beds} Sharing` : '1 Sharing');

    if (registrationMode === 'otp_kyc') {
      setIsSubmitting(true);
      try {
        const res = await bookingApi.registerTenantWithKyc({
          propertyId: property?.id || undefined,
          name: name.trim(),
          phone: cleanPhone,
          aadhaarNumber,
          aadhaarFrontImage,
          floor: selectedFloor?.label || (selectedFloor?.floorNo !== undefined ? `Floor ${selectedFloor.floorNo}` : ''),
          roomNumber: String(room?.roomNo || room?.label || '101'),
          bedNumber: `Bed ${bedNumber}`,
          monthlyRent: Number(rent.replace(/[^0-9.]/g, '')) || 0,
          checkInDate: checkIn,
          checkInTime: nowTime,
          roomAcType: isAc ? 'AC' : 'Non-AC',
          isAc,
          sharing: roomSharing,
        });
        const serverData = res?.data?.data ?? res?.data;
        onSaveTenant(
          {
            name: name.trim(),
            phone: cleanPhone,
            bed: bedNumber,
            rent: rent.trim(),
            checkIn,
            checkInTime: nowTime,
            roomAcType: isAc ? 'AC' : 'Non-AC',
            isAc,
            sharing: roomSharing,
            floor: selectedFloor?.floorNo,
            roomno: Number(room?.roomNo) || 101,
            status: 'Active',
            aadharId: aadhaarNumber,
            aadhaarFrontImage,
            idProofStatus: 'Approved',
            joiningRequestId: serverData?.joiningRequestId || serverData?.id,
            hasApp: true,
          },
          selectedFloor.id,
          room.id
        );
        Alert.alert(
          'Tenant Registered',
          `${name.trim()} has been verified, Aadhaar KYC saved, and Bed ${bedNumber} allotted. When the tenant logs in, their stay details will appear in My Stay.`
        );
      } catch (err: any) {
        const msg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          'Failed to register tenant. Please try again.';
        const isAlreadyInHostel =
          err?.response?.status === 409 ||
          /already.*(in|hostel|stay)/i.test(String(msg));
        Alert.alert(
          isAlreadyInHostel ? 'Tenant Already in a Hostel' : 'Registration Failed',
          msg
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    onSaveTenant(
      {
        name: name.trim(),
        phone: cleanPhone,
        bed: bedNumber,
        rent: rent.trim(),
        checkIn: checkIn,
        checkInTime: nowTime,
        roomAcType: isAc ? 'AC' : 'Non-AC',
        isAc,
        sharing: roomSharing,
        floor: selectedFloor?.floorNo,
        roomno: Number(room?.roomNo) || 101,
        status: 'Active',
      },
      selectedFloor.id,
      room.id
    );
  };

  return {
    registrationMode,
    setRegistrationMode,
    name,
    setName,
    phone,
    setPhone: handlePhoneChange,
    otpCode,
    setOtpCode,
    otpSent,
    otpVerified,
    otpSending,
    otpVerifying,
    otpCooldown,
    otpError,
    demoOtpValue,
    handleSendOtp,
    handleVerifyOtp,
    aadhaarNumber,
    formattedAadhaar,
    handleAadhaarChange,
    aadhaarFrontImage,
    setAadhaarFrontImage,
    handlePickAadhaarImage,
    isAadhaarComplete,
    isSubmitting,
    availableFloors,
    selectedFloor,
    selectedFloorId,
    availableRooms,
    selectedRoomId,
    handleSelectFloor,
    handleSelectRoom,
    bedNumber,
    setBedNumber,
    rent,
    setRent,
    checkIn,
    dateError,
    room,
    bedState,
    isCandidateBlocked,
    isAc,
    baseRent,
    acExtra,
    handleDateChange,
    handleSetTodayDate,
    handleConfirm,
  };
}
