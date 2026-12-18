import { useState, useEffect, useMemo } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PropertyItem } from '../../types';
import { propertyApi } from '../../../../../../services/api/propertyApi';
import { tenantApi } from '../../../../../../services/api/tenantApi';
import {
  ParsedFloor,
  formatLocalDate,
  parseFloorsList,
  findBedOccupant,
  isOccupantMatchingTenant,
  detectTenantPreAllotment,
  DetectedAllotment,
  pickExistingTenantDocument,
  submitExistingTenantRequest,
  validateExistingTenantDate,
} from './existingTenantUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';

export interface UseExistingTenantModalParams {
  visible: boolean;
  onClose: () => void;
  property?: PropertyItem;
  onSubmitSuccess?: (createdRequest?: any) => void;
}

export function useExistingTenantModal({
  visible,
  onClose,
  property,
  onSubmitSuccess,
}: UseExistingTenantModalParams) {
  const { t } = useLanguage();
  const [selectedFloor, setSelectedFloor] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [selectedBed, setSelectedBed] = useState<string>('');

  const [monthlyRentInput, setMonthlyRentInput] = useState<string>('');
  const [checkInDate, setCheckInDate] = useState<string>(formatLocalDate(new Date()));

  const [aadharId, setAadharId] = useState('');
  const [aadharFrontFile, setAadharFrontFile] = useState<{ uri: string; name: string } | null>(null);
  const [aadharBackFile, setAadharBackFile] = useState<{ uri: string; name: string } | null>(null);
  const [paymentFile, setPaymentFile] = useState<{ uri: string; name: string } | null>(null);

  const [loadingBackendData, setLoadingBackendData] = useState(false);
  const [backendFloors, setBackendFloors] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentUserPhone, setCurrentUserPhone] = useState<string>('');
  const [currentUserName, setCurrentUserName] = useState<string>('');
  const [detectedAllotment, setDetectedAllotment] = useState<DetectedAllotment | null>(null);

  // Retrieve current tenant identity to match against manual owner allotments
  useEffect(() => {
    if (!visible) return;

    let isMounted = true;
    async function loadTenantIdentity() {
      try {
        const cached = await AsyncStorage.getItem('@tenant_profile_data');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (isMounted) {
            if (parsed.fullName || parsed.name) setCurrentUserName(String(parsed.fullName || parsed.name));
            if (parsed.mobileNumber || parsed.phone) {
              setCurrentUserPhone(String(parsed.mobileNumber || parsed.phone).replace(/[^0-9]/g, '').slice(-10));
            }
          }
        }
        const cachedName = await AsyncStorage.getItem('tenantName');
        const cachedPhone = await AsyncStorage.getItem('tenantPhone');
        if (cachedName && isMounted) setCurrentUserName((prev) => prev || cachedName);
        if (cachedPhone && isMounted) setCurrentUserPhone((prev) => prev || cachedPhone.replace(/[^0-9]/g, '').slice(-10));

        const rawUser = (await AsyncStorage.getItem('@tenant_user')) || (await AsyncStorage.getItem('@user'));
        if (rawUser && isMounted) {
          const u = JSON.parse(rawUser);
          if (u.fullName || u.name) setCurrentUserName((prev) => prev || String(u.fullName || u.name));
          const uPhone = (u.mobile || u.mobile_number || u.phone || '').replace(/[^0-9]/g, '').slice(-10);
          if (uPhone) setCurrentUserPhone((prev) => prev || uPhone);
        }

        const res = await tenantApi.getProfile();
        const p = res?.data?.data || res?.data;
        if (p && isMounted) {
          const pName = p.fullName || p.name;
          if (pName) setCurrentUserName(String(pName));
          const rawPPhone = p.mobileNumber || p.phone || '';
          if (rawPPhone) {
            setCurrentUserPhone(String(rawPPhone).replace(/[^0-9]/g, '').slice(-10));
          }
        }
      } catch {
        // Fallback gracefully
      }
    }

    loadTenantIdentity();
    return () => {
      isMounted = false;
    };
  }, [visible]);

  // Retrieve backend data scoped strictly to this owner and property id
  useEffect(() => {
    if (!visible) return;

    let isMounted = true;

    // 1. Preload from local property object if available
    const initialFloors = property?.floors || property?.raw?.floors || property?.raw?.layout_data;
    if (Array.isArray(initialFloors) && initialFloors.length > 0) {
      setBackendFloors(initialFloors);
    }

    // 2. Fetch fresh details from backend using property id and owner
    const propId = property?.id || property?.raw?.id || property?.raw?.property_code;

    if (propId) {
      setLoadingBackendData(true);
      propertyApi
        .detail(propId)
        .then((res: any) => {
          if (!isMounted) return;
          const data = res?.data?.data || res?.data;
          if (data) {
            const freshFloors = data.floors || data.layout_data;
            if (Array.isArray(freshFloors) && freshFloors.length > 0) {
              setBackendFloors(freshFloors);
            }
          }
        })
        .catch((err: any) => {
          console.log('Error fetching backend floors for property:', propId, err);
        })
        .finally(() => {
          if (isMounted) setLoadingBackendData(false);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [visible, property?.id, property?.ownerPhone]);

  // Parse floors, rooms, and beds dynamically
  const floorsList: ParsedFloor[] = useMemo(() => parseFloorsList(backendFloors), [backendFloors]);

  // Selected floor object and its rooms
  const activeFloor = floorsList.find((f) => f.name === selectedFloor);
  const activeRoom = activeFloor?.rooms.find((r) => r.roomNo === selectedRoom);

  // Auto-detect if owner already manually allotted this tenant to a room/bed
  useEffect(() => {
    if (!visible || floorsList.length === 0) return;
    const found = detectTenantPreAllotment(floorsList, currentUserPhone, currentUserName);
    if (found) {
      setDetectedAllotment(found);
      setSelectedFloor(found.floorName);
      setSelectedRoom(found.roomNo);
      setSelectedBed(found.bedLabel);
      if (found.rent) {
        setMonthlyRentInput(found.rent);
      }
      if (found.checkIn) {
        setCheckInDate(found.checkIn);
      }
    }
  }, [visible, floorsList, currentUserPhone, currentUserName]);

  // Sync monthly payment input with activeRoom price or property base rent
  useEffect(() => {
    if (activeRoom?.price) {
      setMonthlyRentInput(String(activeRoom.price));
    } else if (property?.basicRent && !monthlyRentInput) {
      setMonthlyRentInput(String(property.basicRent));
    }
  }, [activeRoom?.price, property?.basicRent]);

  const handlePickDocument = async (type: 'aadharFront' | 'aadharBack' | 'payment') => {
    const file = await pickExistingTenantDocument(type, t);
    if (!file) return;
    if (type === 'aadharFront') {
      setAadharFrontFile(file);
    } else if (type === 'aadharBack') {
      setAadharBackFile(file);
    } else {
      setPaymentFile(file);
    }
  };

  const handleFloorChange = (floorName: string) => {
    setSelectedFloor(floorName);
    setSelectedRoom('');
    setSelectedBed('');
  };

  const handleRoomChange = (roomNo: string) => {
    setSelectedRoom(roomNo);
    const rm = activeFloor?.rooms.find((r) => r.roomNo === roomNo);
    if (rm) {
      // Prioritize tenant's own pre-allotted bed if present, else first vacant bed
      const myBed = rm.beds.find((b, idx) => {
        const occ = findBedOccupant(b, idx, rm.tenants);
        return occ && isOccupantMatchingTenant(occ, currentUserPhone, currentUserName);
      });
      const firstVacant = rm.beds.find((b, idx) => !findBedOccupant(b, idx, rm.tenants));
      setSelectedBed(myBed || firstVacant || '');
    } else {
      setSelectedBed('');
    }
  };

  // Live validation for Move-in / Check-in date
  const dateValidation = useMemo(
    () => validateExistingTenantDate(checkInDate, t),
    [checkInDate, t]
  );

  const handleSubmit = async () => {
    if (!dateValidation.isValid) {
      Alert.alert(t('invalid_move_in_date_title'), dateValidation.error || t('enter_valid_move_in_date'));
      return;
    }

    if (activeRoom && selectedBed) {
      const selectedOccupant = findBedOccupant(
        selectedBed,
        activeRoom.beds.indexOf(selectedBed),
        activeRoom.tenants
      );
      const isMyBed = isOccupantMatchingTenant(selectedOccupant, currentUserPhone, currentUserName);
      if (selectedOccupant && !isMyBed) {
        Alert.alert(
          t('bed_occupied_title'),
          selectedOccupant.name
            ? t('bed_already_occupied_by_msg', { bed: selectedBed, name: selectedOccupant.name })
            : t('bed_already_occupied_msg', { bed: selectedBed })
        );
        return;
      }
    }

    await submitExistingTenantRequest({
      property,
      selectedFloor,
      selectedRoom,
      selectedBed,
      activeRoom,
      monthlyRentInput,
      checkInDate: (dateValidation.normalizedDate || checkInDate).trim(),
      aadharId,
      aadharFrontFile,
      aadharBackFile,
      paymentFile,
      setIsSubmitting,
      onClose,
      onSubmitSuccess,
      t,
    });
  };

  return {
    selectedFloor,
    selectedRoom,
    selectedBed,
    setSelectedBed,
    monthlyRentInput,
    setMonthlyRentInput,
    checkInDate,
    setCheckInDate,
    aadharId,
    setAadharId,
    aadharFrontFile,
    aadharBackFile,
    paymentFile,
    loadingBackendData,
    isSubmitting,
    currentUserPhone,
    currentUserName,
    detectedAllotment,
    floorsList,
    activeFloor,
    activeRoom,
    dateValidation,
    handlePickDocument,
    handleFloorChange,
    handleRoomChange,
    handleSubmit,
  };
}
