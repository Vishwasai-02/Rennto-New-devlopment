import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../../../services/api/authApi';
import { propertyApi } from '../../../services/api/propertyApi';
import { tokenStorage } from '../../../services/storage/tokenStorage';
import { mockAuthService } from '../../../services/auth/mockAuthService';
import { convertFloors, parseStayType } from '../../../context/BuildingContext';
import {
  compactOwnerAccountsForStorage,
  compactPropertyCachePayload,
  offloadDataUriToCache,
  safeSetItem,
  sanitizeFloorsForStorage,
} from '../../../services/storage/asyncStorageSafe';
import { FloorItem } from '../RegisterFloorStep';

export interface OwnerRegistrationSubmitParams {
  route: any;
  ownerName: string;
  selectedIdType: string;
  idNumber: string;
  selectedStayType: string;
  propertyName: string;
  location: string;
  stayCategory: string;
  selectedFacilities: string[];
  basicRent: string;
  deposit: string;
  acExtraCharge: string;
  coverImage: string | null;
  galleryImages: string[];
  totalFloorsInput: string;
  floors: FloorItem[];
  setOwnerData: (property: any, floors: any[]) => void;
  setIsSubmitting: (submitting: boolean) => void;
  setCurrentStep: (step: 1 | 2 | 3) => void;
  onAccountsUpdated?: () => Promise<any>;
}

export async function submitOwnerRegistration({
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
  onAccountsUpdated,
}: OwnerRegistrationSubmitParams) {
  setIsSubmitting(true);

  const prevPhoneRaw = (await AsyncStorage.getItem('ownerPhone')) || '';
  const prevPhone = prevPhoneRaw.replace(/\D/g, '').slice(-10);
  if (Boolean(route?.params?.isAddingAccount) && prevPhone) {
    await tokenStorage.snapshotOwnerTokensForPhone(prevPhone);
  }

  // 1. Resolve phone and build preliminary owner property model
  const storedPhone =
    route?.params?.phone ||
    (await AsyncStorage.getItem('ownerPhone')) ||
    (await AsyncStorage.getItem('userPhone')) ||
    '';
  const cleanPhone = storedPhone.replace(/\D/g, '').slice(-10) || '9876543210';
  const baseRentNum = Number(basicRent) || 0;
  const acExtraNum = Number(acExtraCharge) || 0;
  const enrichedFloors = floors.map((f: any) => ({
    ...f,
    rooms: (f.rooms || []).map((r: any) => {
      const isAc = Boolean(r.isAc === true || r.acType === 'AC' || String(r.acType || '').toUpperCase() === 'AC');
      const defaultRent = isAc ? baseRentNum + acExtraNum : baseRentNum;
      const roomRent = Number(r.rent ?? r.price) || defaultRent;
      return {
        ...r,
        isAc,
        acType: isAc ? 'AC' : 'Non AC',
        rent: roomRent,
        price: roomRent,
      };
    }),
  }));
  const converted = convertFloors(enrichedFloors);
  const isAddingAccount = Boolean(route?.params?.isAddingAccount);
  let assignedPropertyCode = isAddingAccount
    ? `PRP-${cleanPhone}-${Date.now().toString().slice(-4)}`
    : `PRP-${cleanPhone}`;
  const newPropName = propertyName?.trim() || `${ownerName.trim()}'s Stay`;

  const newProperty = {
    id: assignedPropertyCode,
    name: newPropName,
    ownerName: ownerName.trim(),
    ownerPhone: cleanPhone,
    address: location.trim(),
    stayType: parseStayType(selectedStayType),
    unreadCount: 0,
    basicRent: basicRent || '0',
    securityDeposit: deposit || '0',
    acExtraCharge: acExtraCharge || '0',
  };

  // 2. For initial registration, optimistically populate BuildingContext.
  // When adding an extra property under an existing owner, wait for backend confirmation
  // so failed requests never pollute active state or existing property caches.
  if (!isAddingAccount) {
    setOwnerData(newProperty, converted);
  }

  // 3. For initial registration, store owner-scoped local persistence immediately
  if (!isAddingAccount) {
    try {
      await safeSetItem('ownerPhone', cleanPhone);
      await safeSetItem('userPhone', cleanPhone);
      await safeSetItem('ownerName', ownerName.trim());
      await safeSetItem('@owner_user', JSON.stringify({
        mobile: cleanPhone,
        phone: cleanPhone,
        fullName: ownerName.trim(),
        name: ownerName.trim(),
        role: 'OWNER',
      }));

      await mockAuthService.saveSession({
        phone: cleanPhone,
        fullName: ownerName.trim(),
        role: 'owner',
        registeredAt: new Date().toISOString(),
      });

      await AsyncStorage.removeItem('@local_floors_data');
      const safeFloors = await sanitizeFloorsForStorage(converted, cleanPhone);
      await safeSetItem(`@local_floors_data_${cleanPhone}`, JSON.stringify(safeFloors), { optional: true });

      const registeredDataPayload = await compactPropertyCachePayload(
        {
          propertyCode: assignedPropertyCode,
          propertyName: newPropName,
          ownerName: ownerName.trim(),
          ownerPhone: cleanPhone,
          address: location.trim(),
          stayType: selectedStayType || 'Hostel',
          basicRent: basicRent || '0',
          deposit: deposit || '0',
          depositAmount: deposit || '0',
          securityDeposit: deposit || '0',
          acExtraCharge: acExtraCharge || '0',
          acCharges: acExtraCharge || '0',
          acCost: acExtraCharge || '0',
          coverImage: coverImage || '',
          facilities: selectedFacilities || [],
          floors: safeFloors,
        },
        cleanPhone
      );
      const compactPayloadJson = JSON.stringify(registeredDataPayload);
      await safeSetItem(`@registered_property_data_${cleanPhone}`, compactPayloadJson, { optional: true });
      await safeSetItem('@registered_property_data', compactPayloadJson, { optional: true });

      const rawAccs = await AsyncStorage.getItem('loggedInOwnerAccounts');
      let accList = rawAccs ? JSON.parse(rawAccs) : [];
      if (!Array.isArray(accList)) accList = [];
      const propThumb = await offloadDataUriToCache(
        coverImage || galleryImages?.[0] || '',
        `prop_${assignedPropertyCode}`
      );
      const newAccountEntry = {
        id: `owner_${cleanPhone}`,
        phone: cleanPhone,
        name: ownerName.trim(),
        owner_name: ownerName.trim(),
        property_name: newPropName,
        location: location.trim(),
        property_type: selectedStayType || 'Hostel',
        property_image: propThumb || undefined,
        status: 'active',
        lastLogin: new Date().toISOString(),
      };
      const updatedAccList = await compactOwnerAccountsForStorage([
        newAccountEntry,
        ...accList.filter((a: any) => a.id !== newAccountEntry.id),
      ]);
      await safeSetItem('loggedInOwnerAccounts', JSON.stringify(updatedAccList));
      await safeSetItem('selectedAccountId', newAccountEntry.id);

      const rawRegImages = [
        ...(coverImage ? [coverImage] : []),
        ...(Array.isArray(galleryImages) ? galleryImages : []),
      ].filter((u, idx, arr) => typeof u === 'string' && u.trim().length > 0 && arr.indexOf(u) === idx);
      if (rawRegImages.length > 0) {
        const cachedRegImages = (
          await Promise.all(
            rawRegImages.map((u, idx) => offloadDataUriToCache(u, `prop_upload_${cleanPhone}_${idx}`))
          )
        ).filter(Boolean);
        if (cachedRegImages.length > 0) {
          const regImagesJson = JSON.stringify(cachedRegImages);
          await safeSetItem(`@owner_property_images_${cleanPhone}`, regImagesJson, { optional: true });
          await safeSetItem(`@owner_property_images_${cleanPhone}_${newAccountEntry.id}`, regImagesJson, { optional: true });
        }
      }
    } catch (persistErr) {
      console.warn('Local owner pre-save error:', persistErr);
    }
  }

  // 4. Submit registration to backend
  try {
    const payload = {
      ownerName: ownerName.trim(),
      fullName: ownerName.trim(),
      name: ownerName.trim(),
      selectedIdType,
      idType: selectedIdType,
      idNumber,
      selectedStayType,
      stayType: selectedStayType,
      propertyName: newPropName,
      location: location.trim(),
      stayCategory,
      selectedFacilities,
      facilities: selectedFacilities,
      basicRent: basicRent || '0',
      deposit: deposit || '0',
      depositAmount: deposit || '0',
      securityDeposit: deposit || '0',
      acExtraCharge: acExtraCharge || '0',
      acCharges: acExtraCharge || '0',
      acCost: acExtraCharge || '0',
      coverImage: coverImage || '',
      galleryImages,
      totalFloorsInput,
      floors: enrichedFloors,
      mobile: cleanPhone,
      phone: cleanPhone,
      role: 'OWNER',
      is_mobile_verified: true,
    };

    const isSameOwnerPhone = Boolean(prevPhone && prevPhone === cleanPhone);
    const activeOwnerToken =
      isAddingAccount && isSameOwnerPhone
        ? await tokenStorage.getAccessToken('OWNER').catch(() => null)
        : null;

    const idempotencyKey = `prop_create_${cleanPhone}_${newPropName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${location.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    let regRes: any;
    if (isAddingAccount && isSameOwnerPhone && activeOwnerToken) {
      regRes = await propertyApi.create(payload, { idempotencyKey });
    } else {
      regRes = await authApi.register(payload);
    }
    const token = regRes?.data?.data?.accessToken || regRes?.data?.accessToken;
    const refreshToken = regRes?.data?.data?.refreshToken || regRes?.data?.refreshToken;
    if (token) {
      await tokenStorage.setTokens(token, refreshToken, 'OWNER', cleanPhone);
    }
    const returnedPropCode =
      regRes?.data?.data?.propertyCode ||
      regRes?.data?.propertyCode ||
      regRes?.data?.data?.property_code ||
      regRes?.data?.data?.id;
    if (returnedPropCode) {
      assignedPropertyCode = returnedPropCode;
    }

    newProperty.id = assignedPropertyCode;
    setOwnerData(newProperty, converted);

    if (isAddingAccount) {
      await safeSetItem('ownerPhone', cleanPhone);
      await safeSetItem('userPhone', cleanPhone);
      await safeSetItem('ownerName', ownerName.trim());
      await safeSetItem('@owner_user', JSON.stringify({
        mobile: cleanPhone,
        phone: cleanPhone,
        fullName: ownerName.trim(),
        name: ownerName.trim(),
        role: 'OWNER',
      }));

      const safeFloors = await sanitizeFloorsForStorage(converted, assignedPropertyCode);
      const safeFloorsJson = JSON.stringify(safeFloors);
      await safeSetItem(`@local_floors_data_${assignedPropertyCode}`, safeFloorsJson, { optional: true });
      await safeSetItem('@local_floors_data', safeFloorsJson, { optional: true });

      const propCachePayload = await compactPropertyCachePayload(
        {
          propertyCode: assignedPropertyCode,
          propertyName: newPropName,
          ownerName: ownerName.trim(),
          ownerPhone: cleanPhone,
          address: location.trim(),
          stayType: selectedStayType || 'Hostel',
          basicRent: basicRent || '0',
          deposit: deposit || '0',
          depositAmount: deposit || '0',
          securityDeposit: deposit || '0',
          acExtraCharge: acExtraCharge || '0',
          acCharges: acExtraCharge || '0',
          acCost: acExtraCharge || '0',
          coverImage: coverImage || '',
          facilities: selectedFacilities || [],
          floors: safeFloors,
        },
        assignedPropertyCode
      );
      const propCacheJson = JSON.stringify(propCachePayload);
      await safeSetItem(`@registered_property_data_${assignedPropertyCode}`, propCacheJson, { optional: true });
      await safeSetItem('@registered_property_data', propCacheJson, { optional: true });

      const rawAccs = await AsyncStorage.getItem('loggedInOwnerAccounts');
      const curList = rawAccs ? JSON.parse(rawAccs) : [];
      const existingList = Array.isArray(curList) ? curList : [];
      const propThumb = await offloadDataUriToCache(
        coverImage || galleryImages?.[0] || '',
        `prop_${assignedPropertyCode}`
      );
      const newAccountEntry = {
        id: assignedPropertyCode,
        phone: cleanPhone,
        name: ownerName.trim(),
        owner_name: ownerName.trim(),
        property_name: newPropName,
        location: location.trim(),
        property_type: selectedStayType || 'Hostel',
        property_image: propThumb || undefined,
        status: 'active',
        lastLogin: new Date().toISOString(),
      };
      const updatedAccList = await compactOwnerAccountsForStorage([
        newAccountEntry,
        ...existingList.filter((a: any) => a.id !== assignedPropertyCode),
      ]);
      await safeSetItem('loggedInOwnerAccounts', JSON.stringify(updatedAccList), { optional: true });
      await safeSetItem('selectedAccountId', assignedPropertyCode, { optional: true });

      const rawRegImages = [
        ...(coverImage ? [coverImage] : []),
        ...(Array.isArray(galleryImages) ? galleryImages : []),
      ].filter((u, idx, arr) => typeof u === 'string' && u.trim().length > 0 && arr.indexOf(u) === idx);
      if (rawRegImages.length > 0) {
        const cachedRegImages = (
          await Promise.all(
            rawRegImages.map((u, idx) => offloadDataUriToCache(u, `prop_upload_${assignedPropertyCode}_${idx}`))
          )
        ).filter(Boolean);
        if (cachedRegImages.length > 0) {
          await safeSetItem(
            `@owner_property_images_${cleanPhone}_${assignedPropertyCode}`,
            JSON.stringify(cachedRegImages),
            { optional: true }
          );
        }
      }
    } else if (returnedPropCode) {
      const cachedPhoneImages = await AsyncStorage.getItem(`@owner_property_images_${cleanPhone}`).catch(() => null);
      if (cachedPhoneImages) {
        await safeSetItem(`@owner_property_images_${cleanPhone}_${assignedPropertyCode}`, cachedPhoneImages, { optional: true });
      }
    }
    if (regRes?.data?.data?.userId) {
      await safeSetItem('@owner_user', JSON.stringify({
        mobile: cleanPhone,
        phone: cleanPhone,
        fullName: ownerName.trim(),
        name: ownerName.trim(),
        role: 'OWNER',
        userId: regRes.data.data.userId,
      }));
    }
  } catch (err: any) {
    const errMsg =
      err?.response?.data?.error?.message ||
      err?.response?.data?.detail ||
      err?.message ||
      'Unable to register property. Please try again.';
    console.warn('Backend owner registration error:', err?.response?.data || errMsg);
    if (isAddingAccount) {
      Alert.alert('Property Creation Failed', String(errMsg));
      setIsSubmitting(false);
      return;
    }
  } finally {
    await onAccountsUpdated?.().catch(() => {});
    setIsSubmitting(false);
  }
  setCurrentStep(3);
}
