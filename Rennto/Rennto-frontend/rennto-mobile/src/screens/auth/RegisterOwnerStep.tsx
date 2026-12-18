import React, { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { compressImageTo100KB } from '../../utils/imageCompressor';
import {
  DEFAULT_FACILITIES,
  SAMPLE_COVER_IMAGE,
  SAMPLE_GALLERY_IMAGE,
} from './components/registerOwnerConstants';
import { OwnerDetailsCard } from './components/OwnerDetailsCard';
import { PropertyDetailsCard, DetectedLocationData } from './components/PropertyDetailsCard';
import { PropertyMediaCard } from './components/PropertyMediaCard';
import { RegisterOwnerModals } from './components/RegisterOwnerModals';
import { getExactOwnerLocation, openLocationInMaps } from './registerOwnerLocation';
import { useLanguage } from '../../utils/LanguageContext';

export interface RegisterOwnerStepProps {
  ownerName: string; setOwnerName: (val: string) => void;
  selectedIdType: string; setSelectedIdType: (val: string) => void;
  idNumber: string; setIdNumber: (val: string) => void;
  lockOwnerName?: boolean;
  lockKyc?: boolean;
  selectedStayType: string; setSelectedStayType: (val: string) => void;
  propertyName: string; setPropertyName: (val: string) => void;
  location: string; setLocation: (val: string) => void;
  stayCategory: string; setStayCategory: (val: string) => void;
  selectedFacilities: string[]; setSelectedFacilities: React.Dispatch<React.SetStateAction<string[]>>;
  basicRent: string; setBasicRent: (val: string) => void;
  deposit: string; setDeposit: (val: string) => void;
  acExtraCharge: string; setAcExtraCharge: (val: string) => void;
  coverImage: string | null; setCoverImage: (val: string | null) => void;
  galleryImages: string[]; setGalleryImages: React.Dispatch<React.SetStateAction<string[]>>;
}

export function RegisterOwnerStep({
  ownerName, setOwnerName, selectedIdType, setSelectedIdType,
  idNumber, setIdNumber, lockOwnerName, lockKyc, selectedStayType, setSelectedStayType,
  propertyName, setPropertyName, location, setLocation,
  stayCategory, setStayCategory, selectedFacilities, setSelectedFacilities,
  basicRent, setBasicRent, deposit, setDeposit, acExtraCharge, setAcExtraCharge,
  coverImage, setCoverImage, galleryImages, setGalleryImages,
}: RegisterOwnerStepProps) {
  const { t } = useLanguage();
  const [modalType, setModalType] = useState<'id' | 'stay' | 'category' | null>(null);
  const [uploadModalTarget, setUploadModalTarget] = useState<'cover' | 'gallery' | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = useState(false);
  const [customFacility, setCustomFacility] = useState('');
  const [facilitiesList, setFacilitiesList] = useState(DEFAULT_FACILITIES);

  // Exact location state
  const [isLocating, setIsLocating] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState<DetectedLocationData | null>(null);

  const handleToggleFacility = (facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility]
    );
  };

  const handleAddCustomFacility = () => {
    const trimmed = customFacility.trim();
    if (!trimmed) return;
    const existingIndex = facilitiesList.findIndex(
      (f) => f.toLowerCase() === trimmed.toLowerCase()
    );
    if (existingIndex !== -1) {
      const canonical = facilitiesList[existingIndex];
      setSelectedFacilities((prev) =>
        prev.includes(canonical) ? prev : [...prev, canonical]
      );
    } else {
      setFacilitiesList((prev) => [...prev, trimmed]);
      setSelectedFacilities((prev) => [...prev, trimmed]);
    }
    setCustomFacility('');
  };

  const applyImage = (target: 'cover' | 'gallery' | null, uri: string) => {
    if (target === 'cover') setCoverImage(uri);
    else if (target === 'gallery') setGalleryImages((prev) => [...prev, uri]);
  };

  const handlePickMedia = async (isCamera: boolean) => {
    const target = uploadModalTarget;
    setUploadModalTarget(null);
    try {
      const perm = isCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        return applyImage(target, target === 'cover' ? SAMPLE_COVER_IMAGE : SAMPLE_GALLERY_IMAGE);
      }

      const isGallery = target === 'gallery';
      const remainingLimit = isGallery ? Math.max(1, 30 - galleryImages.length) : 1;

      const res = isCamera
        ? await ImagePicker.launchCameraAsync({ allowsEditing: false, quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            allowsMultipleSelection: isGallery,
            selectionLimit: remainingLimit,
            quality: 0.8,
          });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        setIsProcessingMedia(true);
        if (target === 'cover') {
          const compressedUri = await compressImageTo100KB(res.assets[0].uri);
          setCoverImage(compressedUri);
        } else if (target === 'gallery') {
          const compressedList = await Promise.all(
            res.assets.map(async (asset) => {
              try {
                return await compressImageTo100KB(asset.uri);
              } catch {
                return asset.uri;
              }
            })
          );
          setGalleryImages((prev) => {
            const combined = [...prev, ...compressedList];
            return combined.slice(0, 30);
          });
        }
      }
    } catch (err) {
      console.warn('handlePickMedia error:', err);
      applyImage(target, target === 'cover' ? SAMPLE_COVER_IMAGE : SAMPLE_GALLERY_IMAGE);
    } finally {
      setIsProcessingMedia(false);
    }
  };

  // Directly locate exact current position and populate location field without down pop message
  const handleLocateExactPosition = async () => {
    setIsLocating(true);
    try {
      const loc = await getExactOwnerLocation(t);
      if (loc) {
        setLocation(loc.address);
        setDetectedLocation({
          place: loc.place,
          pincode: loc.pincode,
          city: loc.city,
          state: loc.state,
          lat: loc.lat,
          lon: loc.lon,
        });
      }
    } finally {
      setIsLocating(false);
    }
  };

  // Directly navigate to map showing the owner's exact current location without any popup
  const handleOpenMapDirectly = async () => {
    let lat = detectedLocation?.lat;
    let lon = detectedLocation?.lon;
    let place = detectedLocation?.place || t('current_location');

    if (lat === undefined || lon === undefined) {
      setIsLocating(true);
      const loc = await getExactOwnerLocation(t);
      setIsLocating(false);
      if (!loc) return;
      lat = loc.lat;
      lon = loc.lon;
      place = loc.place;
      setLocation(loc.address);
      setDetectedLocation({
        place: loc.place,
        pincode: loc.pincode,
        city: loc.city,
        state: loc.state,
        lat: loc.lat,
        lon: loc.lon,
      });
    }

    await openLocationInMaps(lat, lon, place);
  };

  return (
    <>
      <OwnerDetailsCard
        ownerName={ownerName}
        setOwnerName={setOwnerName}
        selectedIdType={selectedIdType}
        onOpenIdModal={() => setModalType('id')}
        idNumber={idNumber}
        setIdNumber={setIdNumber}
        lockOwnerName={lockOwnerName}
        lockKyc={lockKyc}
      />

      <PropertyDetailsCard
        selectedStayType={selectedStayType}
        onOpenStayModal={() => setModalType('stay')}
        propertyName={propertyName}
        setPropertyName={setPropertyName}
        location={location}
        setLocation={setLocation}
        isLocating={isLocating}
        onLocateExactPosition={handleLocateExactPosition}
        onOpenMap={handleOpenMapDirectly}
        onOpenMapModal={handleOpenMapDirectly}
        detectedLocation={detectedLocation}
        stayCategory={stayCategory}
        onOpenCategoryModal={() => setModalType('category')}
        customFacility={customFacility}
        setCustomFacility={setCustomFacility}
        onAddCustomFacility={handleAddCustomFacility}
        facilitiesList={facilitiesList}
        selectedFacilities={selectedFacilities}
        onToggleFacility={handleToggleFacility}
        basicRent={basicRent}
        setBasicRent={setBasicRent}
        deposit={deposit}
        setDeposit={setDeposit}
        acExtraCharge={acExtraCharge}
        setAcExtraCharge={setAcExtraCharge}
      />

      {selectedStayType ? (
        <PropertyMediaCard
          coverImage={coverImage}
          onOpenUploadCover={() => setUploadModalTarget('cover')}
          galleryImages={galleryImages}
          setGalleryImages={setGalleryImages}
          onOpenUploadGallery={() => setUploadModalTarget('gallery')}
          isProcessingMedia={isProcessingMedia}
        />
      ) : null}

      <RegisterOwnerModals
        modalType={modalType}
        setModalType={setModalType}
        selectedIdType={selectedIdType}
        setSelectedIdType={setSelectedIdType}
        setIdNumber={setIdNumber}
        selectedStayType={selectedStayType}
        setSelectedStayType={setSelectedStayType}
        stayCategory={stayCategory}
        setStayCategory={setStayCategory}
        uploadModalTarget={uploadModalTarget}
        setUploadModalTarget={setUploadModalTarget}
        onPickMedia={handlePickMedia}
      />
    </>
  );
}

export default RegisterOwnerStep;
