import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import type { Floor } from '../../app/owner-mobile/screens/dashboard/domain/building.types';
import type { OwnerAccount } from '../../context/OwnerAccountContext';

const MAX_INLINE_URI_CHARS = 4096;

export const isSqliteFullError = (err: unknown): boolean => {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    msg.includes('sqlite_full') ||
    msg.includes('database or disk is full') ||
    msg.includes('disk is full') ||
    msg.includes('code 13')
  );
};

const hashString = (input: string): string => {
  let h1 = 5381;
  let h2 = 2166136261;
  const step = Math.max(1, Math.floor(input.length / 1024));
  for (let i = 0; i < input.length; i += step) {
    const code = input.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + code) >>> 0;
    h2 = Math.imul(h2 ^ code, 16777619) >>> 0;
  }
  return `${h1.toString(36)}_${h2.toString(36)}_${input.length}`;
};

export const sanitizeSlug = (val: string): string =>
  val.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32) || 'media';

/**
 * Converts bulky data:image/...;base64 URIs into lightweight local cache file URIs
 * so AsyncStorage never exceeds Android's 6MB SQLite RKStorage limit.
 */
export async function offloadDataUriToCache(
  uri?: string | null,
  prefix = 'img'
): Promise<string> {
  if (!uri || typeof uri !== 'string') return '';
  const trimmed = uri.trim();
  if (!trimmed) return '';

  if (!trimmed.startsWith('data:')) {
    return trimmed.length <= MAX_INLINE_URI_CHARS ? trimmed : '';
  }

  if (Platform.OS === 'web') {
    return trimmed.length <= MAX_INLINE_URI_CHARS ? trimmed : '';
  }

  const match = /^data:([^;]+);base64,([\s\S]+)$/i.exec(trimmed);
  if (!match) return '';

  const mime = match[1].toLowerCase();
  const base64Body = match[2];
  const ext = mime.includes('png')
    ? 'png'
    : mime.includes('webp')
      ? 'webp'
      : mime.includes('pdf')
        ? 'pdf'
        : 'jpg';

  try {
    const file = new File(
      Paths.document,
      'rennto_media_cache',
      `${sanitizeSlug(prefix)}_${hashString(base64Body)}.${ext}`
    );
    if (!file.exists) {
      file.create({ intermediates: true, overwrite: true });
      await file.write(base64Body, { encoding: 'base64' });
    }
    return file.uri;
  } catch {
    return '';
  }
}

const IMAGE_URI_FIELDS = [
  'idUri',
  'id_uri',
  'aadharUri',
  'aadhar_uri',
  'aadhaarUrl',
  'aadhar_card',
  'photo',
  'image',
  'profileImage',
  'paymentProof',
] as const;

export async function sanitizeFloorsForStorage(
  floors: any[],
  phoneHint = 'floors'
): Promise<Floor[] | any[]> {
  if (!Array.isArray(floors) || floors.length === 0) return [];

  return Promise.all(
    floors.map(async (floor, fIdx) => {
      if (!floor || typeof floor !== 'object') return floor;
      const rooms = Array.isArray(floor.rooms)
        ? await Promise.all(
            floor.rooms.map(async (room: any, rIdx: number) => {
              if (!room || typeof room !== 'object') return room;
              const nextRoom: any = { ...room };
              for (const field of IMAGE_URI_FIELDS) {
                if (typeof nextRoom[field] === 'string' && nextRoom[field].length > MAX_INLINE_URI_CHARS) {
                  nextRoom[field] = await offloadDataUriToCache(
                    nextRoom[field],
                    `${phoneHint}_r${fIdx}_${rIdx}_${field}`
                  );
                }
              }
              if (Array.isArray(room.tenants)) {
                nextRoom.tenants = await Promise.all(
                  room.tenants.map(async (tenant: any, tIdx: number) => {
                    if (!tenant || typeof tenant !== 'object') return tenant;
                    const nextTenant: any = { ...tenant };
                    for (const field of IMAGE_URI_FIELDS) {
                      if (
                        typeof nextTenant[field] === 'string' &&
                        nextTenant[field].length > MAX_INLINE_URI_CHARS
                      ) {
                        nextTenant[field] = await offloadDataUriToCache(
                          nextTenant[field],
                          `${phoneHint}_t${fIdx}_${rIdx}_${tIdx}_${field}`
                        );
                      }
                    }
                    return nextTenant;
                  })
                );
              }
              return nextRoom;
            })
          )
        : floor.rooms;

      return { ...floor, rooms };
    })
  );
}

/**
 * Strips duplicated step2/gallery base64 blobs from property caches so each
 * property fits in a few kilobytes instead of several megabytes.
 */
export async function compactPropertyCachePayload(
  rawData: any,
  phoneHint?: string
): Promise<Record<string, any>> {
  if (!rawData || typeof rawData !== 'object') return {};

  const step1 = rawData.step1 || {};
  const step2Details = rawData.step2?.property_details || {};
  const ownerPhone = String(
    rawData.ownerPhone || step1.phone || phoneHint || ''
  )
    .replace(/\D/g, '')
    .slice(-10);

  const rawCover =
    rawData.coverImage ||
    rawData.cover_image ||
    step2Details.cover_image ||
    (Array.isArray(rawData.galleryImages) ? rawData.galleryImages[0] : '') ||
    (Array.isArray(step2Details.gallery_images) ? step2Details.gallery_images[0] : '') ||
    '';

  const compactCover = await offloadDataUriToCache(
    rawCover,
    `prop_${ownerPhone || 'cover'}`
  );

  const rawFloors =
    rawData.floors ||
    step2Details.floors ||
    rawData.step2?.floors ||
    [];

  const compactFloors = await sanitizeFloorsForStorage(
    rawFloors,
    ownerPhone || 'prop'
  );

  return {
    propertyCode: rawData.propertyCode || rawData.property_code || step1.property_code || '',
    id: rawData.id || rawData.propertyCode || rawData.property_code || step1.property_code || '',
    propertyName:
      rawData.propertyName ||
      rawData.property_name ||
      step2Details.property_name ||
      step1.property_name ||
      '',
    ownerName: rawData.ownerName || rawData.owner_name || step1.name || '',
    ownerPhone,
    address: rawData.address || rawData.location || step2Details.location || step1.area || '',
    location: rawData.location || rawData.address || step2Details.location || step1.area || '',
    stayType: rawData.stayType || rawData.property_type || 'Hostel',
    basicRent: rawData.basicRent ?? rawData.basic_rent ?? step2Details.basic_rent ?? '0',
    securityDeposit:
      rawData.securityDeposit ??
      rawData.security_deposit ??
      rawData.deposit ??
      rawData.depositAmount ??
      step2Details.security_deposit ??
      step2Details.deposit ??
      '0',
    deposit:
      rawData.deposit ??
      rawData.securityDeposit ??
      rawData.security_deposit ??
      step2Details.deposit ??
      '0',
    depositAmount:
      rawData.depositAmount ??
      rawData.securityDeposit ??
      rawData.security_deposit ??
      step2Details.security_deposit ??
      '0',
    acExtraCharge:
      rawData.acExtraCharge ??
      rawData.ac_extra_charge ??
      rawData.acCharges ??
      rawData.acCost ??
      step2Details.ac_extra_charge ??
      step2Details.acExtraCharge ??
      '0',
    acCharges:
      rawData.acCharges ??
      rawData.acExtraCharge ??
      rawData.ac_extra_charge ??
      step2Details.ac_extra_charge ??
      '0',
    acCost:
      rawData.acCost ??
      rawData.acExtraCharge ??
      rawData.ac_extra_charge ??
      step2Details.ac_extra_charge ??
      '0',
    coverImage: compactCover,
    facilities: rawData.facilities || step2Details.facilities || [],
    floors: compactFloors,
  };
}

export async function compactOwnerAccountsForStorage(
  accounts: OwnerAccount[]
): Promise<OwnerAccount[]> {
  if (!Array.isArray(accounts)) return [];
  return Promise.all(
    accounts.map(async (acc) => {
      if (!acc || typeof acc !== 'object') return acc;
      const anyAcc = acc as OwnerAccount & { profileImage?: string | null };
      const propImg = anyAcc.property_image
        ? await offloadDataUriToCache(anyAcc.property_image, `acc_prop_${anyAcc.id || anyAcc.phone || 'p'}`)
        : anyAcc.property_image;
      const profImg = anyAcc.profileImage
        ? await offloadDataUriToCache(anyAcc.profileImage, `acc_prof_${anyAcc.id || anyAcc.phone || 'p'}`)
        : anyAcc.profileImage;

      return {
        ...acc,
        property_image: propImg || undefined,
        ...(profImg !== undefined ? { profileImage: profImg || null } : {}),
      };
    })
  );
}
