import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { BACKEND_URL } from '../../../../../config/app.config';
import { tokenStorage } from '../../../../../services/storage/tokenStorage';
import { formatPaymentDueDate } from '../../dashboard/components/TenantDetailsModal';
import { Tenant } from '../../dashboard/domain/building.types';

export interface TenantPaymentRecord {
  id: string;
  transactionId: string;
  receiptNumber?: string;
  amount: number;
  currency?: string;
  transactionType?: string;
  paymentType?: string;
  paymentMethod?: string;
  status?: string;
  paymentProofImage?: string;
  notes?: string;
  propertyName?: string;
  paidAt?: string;
  paidAtIso?: string;
  date?: string;
  time?: string;
}

export type EnrichedTenant = Tenant & {
  floorLabel: string;
  roomLabel: string;
  checkInTime?: string;
  roomAcType?: string;
  isAc?: boolean;
  sharing?: string;
  aadhaarFrontImage?: string;
  aadhaarBackImage?: string;
  idProofStatus?: string;
  vacatedDate?: string;
  vacatedTime?: string;
  vacatedAt?: string;
  isVacated?: boolean;
  securityDeposit?: number;
  securityDepositPaid?: number;
  totalPaid?: number;
  totalRefunded?: number;
  paymentCount?: number;
  successfulPaymentCount?: number;
  paymentHistory?: TenantPaymentRecord[];
  joiningRequestId?: string;
  propertyId?: string;
  propertyName?: string;
};

export type TenantFilter = 'all' | 'active' | 'vacated' | 'blocked' | 'aadhaar';

const AADHAAR_NUMBER_KEYS = [
  'aadharId',
  'aadhar_id',
  'aadhaar_number',
  'aadhaarNumber',
  'aadharNumber',
] as const;

const AADHAAR_FRONT_KEYS = [
  'aadhaarFrontImage',
  'aadhaar_front_image',
  'aadharFrontUri',
  'idUri',
  'id_uri',
  'aadharUri',
  'aadhar_uri',
  'aadhaarUrl',
  'aadhar_card',
] as const;

const AADHAAR_BACK_KEYS = [
  'aadhaarBackImage',
  'aadhaar_back_image',
  'aadharBackUri',
  'idBackUri',
] as const;

const MIME_MAP: Record<string, { ext: string; mime: string }> = {
  '.pdf': { ext: '.pdf', mime: 'application/pdf' },
  '.png': { ext: '.png', mime: 'image/png' },
};

const pickFirstString = (record: Record<string, unknown>, keys: readonly string[]): string => {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (typeof val === 'number' && !Number.isNaN(val)) return String(val);
  }
  return '';
};

export const isTenantRecordBlocked = (tenant: Tenant): boolean =>
  tenant.status === 'Blocked' || Boolean(tenant.isBlocked);

export const isTenantRecordVacated = (tenant: Tenant): boolean =>
  tenant.status === 'Vacated' || Boolean((tenant as EnrichedTenant).isVacated);

export const resolveAadhaarNumber = (tenant: Tenant): string =>
  pickFirstString(tenant as unknown as Record<string, unknown>, AADHAAR_NUMBER_KEYS);

export const resolveAadhaarFrontUri = (tenant: Tenant): string => {
  const uri = pickFirstString(tenant as unknown as Record<string, unknown>, AADHAAR_FRONT_KEYS);
  return uri === 'dummy_aadhar.jpg' ? '' : uri;
};

export const resolveAadhaarBackUri = (tenant: Tenant): string => {
  const uri = pickFirstString(tenant as unknown as Record<string, unknown>, AADHAAR_BACK_KEYS);
  return uri === 'dummy_aadhar.jpg' ? '' : uri;
};

export const resolveAadhaarUri = (tenant: Tenant): string =>
  resolveAadhaarFrontUri(tenant) || resolveAadhaarBackUri(tenant);

export const formatAadhaarDigits = (num: string, reveal: boolean): string => {
  const digits = num.replace(/\D/g, '');
  if (!digits) return '';
  if (reveal || digits.length <= 4) {
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  return `XXXX XXXX ${digits.slice(-4)}`;
};

const escapeHtml = (value: string): string =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const sanitizeFileSlug = (name?: string): string =>
  (name || 'Tenant').replace(/[^a-zA-Z0-9_-]/g, '_');

export const buildAadhaarKycHtml = (
  tenant: EnrichedTenant,
  propertyName: string,
  aadhaarNum: string,
  embeddedFrontSrc?: string,
  embeddedBackSrc?: string
): string => {
  const rows: [string, string][] = [
    ['Tenant Name', tenant.name],
    ['Mobile Number', tenant.phone || 'N/A'],
    ['Location', `${tenant.floorLabel} • Room ${tenant.roomLabel} • Bed ${tenant.bed}`],
    ['Room Type', tenant.roomAcType || (tenant.isAc ? 'AC' : 'Non-AC')],
    ['Room Sharing', tenant.sharing || '1 Sharing'],
    ['Monthly Rent', `₹${tenant.rent || '0'}`],
    [
      'Check-in Date & Time',
      [tenant.checkIn, tenant.checkInTime].filter(Boolean).join(' • ') || 'N/A',
    ],
    ...(tenant.vacatedDate || tenant.vacatedTime
      ? [[
          'Vacated Date & Time',
          [tenant.vacatedDate, tenant.vacatedTime].filter(Boolean).join(' • '),
        ] as [string, string]]
      : []),
    ['Payment Due Date', formatPaymentDueDate(tenant)],
    [
      'Account Status',
      isTenantRecordVacated(tenant)
        ? 'Vacated'
        : isTenantRecordBlocked(tenant)
        ? 'Blocked'
        : 'Active',
    ],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) =>
        `<div class="row"><span class="label">${escapeHtml(label)}</span><span class="val">${escapeHtml(val)}</span></div>`
    )
    .join('');

  const displayAadhaar = aadhaarNum ? formatAadhaarDigits(aadhaarNum, true) : 'Not Provided';
  const isEmbeddableFront =
    Boolean(embeddedFrontSrc) && /^(https?:\/\/|data:)/i.test(embeddedFrontSrc as string);
  const isEmbeddableBack =
    Boolean(embeddedBackSrc) && /^(https?:\/\/|data:)/i.test(embeddedBackSrc as string);

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Helvetica, Arial, sans-serif; padding: 28px; color: #0F172A; }
      .header { background: #6C2BD9; color: #FFFFFF; padding: 20px 24px; border-radius: 14px; }
      .header h1 { margin: 0; font-size: 20px; }
      .header p { margin: 4px 0 0; font-size: 12px; opacity: 0.9; }
      .card { border: 1px solid #E2E8F0; border-radius: 14px; padding: 20px; margin-top: 18px; background: #F8FAFC; }
      .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #E2E8F0; }
      .row:last-child { border-bottom: none; }
      .label { font-size: 12px; color: #64748B; font-weight: 700; text-transform: uppercase; }
      .val { font-size: 14px; color: #0F172A; font-weight: 700; }
      .aadhaar-box { margin-top: 18px; padding: 18px; border-radius: 14px; border: 1.5px solid #C4B5FD; background: #F5F3FF; }
      .aadhaar-num { font-size: 19px; font-weight: 800; color: #4C1D95; letter-spacing: 1px; margin-top: 4px; }
      .aadhaar-img { margin-top: 14px; max-width: 100%; max-height: 280px; border-radius: 10px; border: 1px solid #DDD6FE; }
      .footer { margin-top: 24px; font-size: 11px; color: #64748B; text-align: center; }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>Tenant Aadhaar &amp; KYC Record</h1>
      <p>${escapeHtml(propertyName)} • Generated on ${escapeHtml(new Date().toLocaleDateString('en-IN'))}</p>
    </div>
    <div class="card">${rowsHtml}</div>
    <div class="aadhaar-box">
      <div class="label">Aadhaar ID Number</div>
      <div class="aadhaar-num">${escapeHtml(displayAadhaar)}</div>
      ${isEmbeddableFront ? `<div style="margin-top:12px;font-size:11px;font-weight:700;color:#64748B;">FRONT SIDE</div><img src="${embeddedFrontSrc}" class="aadhaar-img" />` : ''}
      ${isEmbeddableBack ? `<div style="margin-top:12px;font-size:11px;font-weight:700;color:#64748B;">BACK SIDE</div><img src="${embeddedBackSrc}" class="aadhaar-img" />` : ''}
    </div>
    <div class="footer">Rennto Owner Portal • Tenant Verification Document</div>
  </body>
</html>`;
};

const shareOrNotify = async (
  uri: string,
  mimeType: string | undefined,
  dialogTitle: string,
  fallbackTitle: string,
  uti?: string,
  t?: (k: any, p?: Record<string, string | number>) => string
): Promise<void> => {
  const tr = t || ((k: string, _p?: any) => k);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType, dialogTitle, UTI: uti });
  } else {
    Alert.alert(fallbackTitle, tr('file_saved_to_path', { path: uri }));
  }
};

const ANDROID_DOWNLOADS_URI_KEY = '@rennto_android_downloads_dir_uri';
const ANDROID_DOWNLOADS_INITIAL_URI =
  'content://com.android.externalstorage.documents/document/primary%3ADownload';

const writeItemsToDirectory = async (
  targetDir: Directory,
  items: { file: File; fileName: string; mime: string; sourceUri?: string }[]
): Promise<number> => {
  let savedCount = 0;
  for (const item of items) {
    try {
      const outFile = targetDir.createFile(item.fileName, item.mime);
      if (item.sourceUri?.startsWith('data:')) {
        const match = /^data:[^;]+;base64,([\s\S]+)$/i.exec(item.sourceUri);
        if (!match) continue;
        outFile.write(base64ToUint8Array(match[1]));
      } else {
        const buf = await item.file.arrayBuffer();
        outFile.write(new Uint8Array(buf));
      }
      savedCount += 1;
    } catch {
      // continue attempting remaining files
    }
  }
  return savedCount;
};

const saveFilesToAndroidDeviceFolder = async (
  items: { file: File; fileName: string; mime: string; sourceUri?: string }[]
): Promise<{ savedCount: number; cancelled: boolean }> => {
  // 1. Try direct write to device Downloads folder (works on Android <= 10 or when permitted)
  try {
    const directDownloadsDir = new Directory('file:///storage/emulated/0/Download');
    const directSaved = await writeItemsToDirectory(directDownloadsDir, items);
    if (directSaved > 0) {
      return { savedCount: directSaved, cancelled: false };
    }
  } catch {
    // Scoped storage on Android 11+ requires SAF directory grant below
  }

  // 2. Reuse previously granted Downloads folder URI so no picker appears on subsequent downloads
  try {
    const savedTreeUri = await AsyncStorage.getItem(ANDROID_DOWNLOADS_URI_KEY);
    if (savedTreeUri) {
      const savedDir = new Directory(savedTreeUri);
      const cachedSaved = await writeItemsToDirectory(savedDir, items);
      if (cachedSaved > 0) {
        return { savedCount: cachedSaved, cancelled: false };
      }
      await AsyncStorage.removeItem(ANDROID_DOWNLOADS_URI_KEY).catch(() => {});
    }
  } catch {
    await AsyncStorage.removeItem(ANDROID_DOWNLOADS_URI_KEY).catch(() => {});
  }

  // 3. Open folder picker directly inside device Downloads (not Google Drive) and remember it
  try {
    const pickedDir = await Directory.pickDirectoryAsync(ANDROID_DOWNLOADS_INITIAL_URI);
    const savedCount = await writeItemsToDirectory(pickedDir, items);
    if (savedCount > 0 && pickedDir.uri) {
      await AsyncStorage.setItem(ANDROID_DOWNLOADS_URI_KEY, pickedDir.uri).catch(() => {});
    }
    return { savedCount, cancelled: false };
  } catch (err: any) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('cancel') || msg.includes('dismiss')) {
      return { savedCount: 0, cancelled: true };
    }
    return { savedCount: 0, cancelled: false };
  }
};

const generateAndShareAadhaarPdf = async (
  tenant: EnrichedTenant,
  propertyName: string,
  aadhaarNum: string,
  embeddedFrontSrc?: string,
  embeddedBackSrc?: string,
  t?: (k: any, p?: Record<string, string | number>) => string
): Promise<void> => {
  const tr = t || ((k: string, _p?: any) => k);
  const html = buildAadhaarKycHtml(tenant, propertyName, aadhaarNum, embeddedFrontSrc, embeddedBackSrc);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const fileName = `${sanitizeFileSlug(tenant.name)}_Aadhaar_${Date.now()}.pdf`;
  const { uri } = await Print.printToFileAsync({ html });
  const downloadsDir = new Directory(Paths.document, 'aadhaar_downloads');
  downloadsDir.create({ intermediates: true, idempotent: true });
  const destFile = new File(downloadsDir, fileName);
  try {
    new File(uri).move(destFile);
  } catch {
    // Fallback to generated temporary URI
  }

  const finalFile = destFile.exists ? destFile : new File(uri);
  if (Platform.OS === 'android') {
    const { savedCount, cancelled } = await saveFilesToAndroidDeviceFolder([
      { file: finalFile, fileName, mime: 'application/pdf' },
    ]);
    if (cancelled) return;
    if (savedCount > 0) {
      Alert.alert(
        tr('downloaded') || 'Downloaded',
        `${tenant.name}'s Aadhaar PDF has been saved to your device.`
      );
      return;
    }
  }

  await shareOrNotify(
    finalFile.uri,
    'application/pdf',
    tr('save_tenant_aadhaar_title', { name: tenant.name }),
    tr('aadhaar_saved_title'),
    'com.adobe.pdf',
    tr
  );
};

const inferImageMeta = (uri: string): { ext: string; mime: string } => {
  const lower = uri.toLowerCase();
  if (lower.startsWith('data:')) {
    const match = /^data:([^;]+);/i.exec(uri);
    const mime = match ? match[1].toLowerCase() : 'image/jpeg';
    if (mime.includes('png')) return { ext: '.png', mime: 'image/png' };
    if (mime.includes('webp')) return { ext: '.webp', mime: 'image/webp' };
    if (mime.includes('pdf')) return { ext: '.pdf', mime: 'application/pdf' };
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  const matched = Object.keys(MIME_MAP).find((ext) => lower.includes(ext));
  if (matched) return MIME_MAP[matched];
  if (lower.includes('.webp')) return { ext: '.webp', mime: 'image/webp' };
  return { ext: '.jpg', mime: 'image/jpeg' };
};

const base64ToUint8Array = (base64: string): Uint8Array => {
  const binary = atob(base64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

interface MaterializedAadhaarFile {
  file: File;
  fileName: string;
  mime: string;
  sourceUri: string;
}

const resolveDownloadableUri = (rawUri: string): string => {
  const trimmed = String(rawUri || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    const base = BACKEND_URL.replace(/\/api\/?$/, '').replace(/\/$/, '');
    return `${base}${trimmed}`;
  }
  return trimmed;
};

const materializeAadhaarImage = async (
  rawUri: string,
  fileBaseName: string
): Promise<MaterializedAadhaarFile | null> => {
  const uri = resolveDownloadableUri(rawUri);
  if (!uri) return null;
  const { ext, mime } = inferImageMeta(uri);
  const fileName = `${fileBaseName}${ext}`;
  const downloadsDir = new Directory(Paths.document, 'aadhaar_downloads');
  downloadsDir.create({ intermediates: true, idempotent: true });
  const destFile = new File(downloadsDir, fileName);

  try {
    if (uri.startsWith('data:')) {
      const match = /^data:([^;]+);base64,([\s\S]+)$/i.exec(uri);
      if (!match) return null;
      const base64Body = match[2].replace(/\s+/g, '');
      destFile.create({ intermediates: true, overwrite: true });
      destFile.write(base64Body, { encoding: 'base64' });
      return { file: destFile, fileName, mime, sourceUri: uri };
    }

    if (/^https?:\/\//i.test(uri)) {
      const token = await tokenStorage.getAccessToken('OWNER').catch(() => null);
      const downloaded = await File.downloadFileAsync(uri, destFile, {
        idempotent: true,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      return { file: downloaded, fileName, mime, sourceUri: uri };
    }

    if (/^(file|content):\/\//i.test(uri)) {
      const src = new File(uri);
      if (uri.startsWith('file://') && !src.exists) return null;
      return { file: src, fileName, mime, sourceUri: uri };
    }
  } catch {
    return null;
  }

  return null;
};

const triggerWebDownload = (uri: string, fileName: string): void => {
  try {
    const doc = (globalThis as any)?.document;
    if (!doc?.createElement) return;
    const link = doc.createElement('a');
    link.href = uri;
    link.download = fileName;
    link.target = '_blank';
    doc.body?.appendChild(link);
    link.click();
    doc.body?.removeChild(link);
  } catch {
    // ignore web download fallback errors
  }
};

export const exportTenantAadhaar = async (
  tenant: EnrichedTenant,
  propertyName = 'Rennto Property',
  t?: (k: any, p?: Record<string, string | number>) => string
): Promise<void> => {
  const tr = t || ((k: string, _p?: any) => k);
  const frontUri = resolveAadhaarFrontUri(tenant);
  const backUri = resolveAadhaarBackUri(tenant);
  const aadhaarNum = resolveAadhaarNumber(tenant);
  const slug = sanitizeFileSlug(tenant.name);
  const stamp = Date.now();

  const targets: { uri: string; label: string }[] = [];
  if (frontUri) targets.push({ uri: frontUri, label: `${slug}_Aadhaar_Front_${stamp}` });
  if (backUri && backUri !== frontUri) {
    targets.push({ uri: backUri, label: `${slug}_Aadhaar_Back_${stamp}` });
  }

  if (targets.length === 0) {
    // No Aadhaar image attached yet — export details PDF so button still provides a record
    await generateAndShareAadhaarPdf(tenant, propertyName, aadhaarNum, undefined, undefined, tr);
    return;
  }

  // Web: trigger direct browser download of the image(s)
  if (Platform.OS === 'web') {
    for (const target of targets) {
      const { ext } = inferImageMeta(target.uri);
      triggerWebDownload(target.uri, `${target.label}${ext}`);
    }
    return;
  }

  const materialized: MaterializedAadhaarFile[] = [];
  for (const target of targets) {
    const item = await materializeAadhaarImage(target.uri, target.label);
    if (item) materialized.push(item);
  }

  if (materialized.length === 0) {
    await generateAndShareAadhaarPdf(
      tenant,
      propertyName,
      aadhaarNum,
      frontUri.startsWith('data:') ? frontUri : undefined,
      backUri.startsWith('data:') ? backUri : undefined,
      tr
    );
    return;
  }

  // Android: save the actual image file(s) directly to a phone folder (e.g. Downloads / Documents)
  if (Platform.OS === 'android') {
    const { savedCount, cancelled } = await saveFilesToAndroidDeviceFolder(materialized);
    if (cancelled) return;
    if (savedCount > 0) {
      Alert.alert(
        tr('downloaded') || 'Downloaded',
        savedCount === 1
          ? `${tenant.name}'s Aadhaar image has been saved to your device.`
          : `${savedCount} Aadhaar images for ${tenant.name} have been saved to your device.`
      );
      return;
    }
  }

  // iOS (or Android fallback): open native save/share sheet for the actual image file
  const primary = materialized[0];
  await shareOrNotify(
    primary.file.uri,
    primary.mime,
    tr('download_tenant_aadhaar_title', { name: tenant.name }),
    tr('downloaded'),
    primary.mime === 'image/png' ? 'public.png' : primary.mime === 'application/pdf' ? 'com.adobe.pdf' : 'public.jpeg',
    tr
  );
};

