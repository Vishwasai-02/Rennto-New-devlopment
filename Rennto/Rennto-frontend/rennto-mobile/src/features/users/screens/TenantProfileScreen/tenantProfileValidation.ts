import { translateText } from '../../../../utils/LanguageContext';

export type EditProfileFieldKey =
  | 'fullName'
  | 'emergencyContact'
  | 'occupation'
  | 'permanentAddress'
  | 'aadhaarNumber';

export interface EditProfileScrollTargetInput {
  fieldTop: number;
  fieldHeight: number;
  currentScrollY: number;
  scrollViewHeight: number;
  unshrunkScrollViewHeight: number;
  keyboardHeight: number;
  windowHeight: number;
  isInputFocused: boolean;
}

export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;

export const normalizeTenDigitIndianNumber = (rawDigits: string): string => {
  if (rawDigits.length === 12 && rawDigits.startsWith('91')) {
    return rawDigits.slice(2);
  }
  if (rawDigits.length === 11 && rawDigits.startsWith('0')) {
    return rawDigits.slice(1);
  }
  return rawDigits;
};

export const sanitizeEmergencyContactInput = (value: string): string => {
  const digits = normalizeTenDigitIndianNumber((value || '').replace(/\D/g, ''));
  return digits.slice(0, 10);
};

export const validateEmergencyContact = (
  value: string,
  currentUserPhone?: string
): { isValid: boolean; error: string; cleaned: string } => {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return {
      isValid: false,
      error: translateText('emergency_contact_required'),
      cleaned: '',
    };
  }

  // Reject alphabetic or unexpected symbols; allow digits and optional phone formatting (+91, spaces, hyphens)
  if (/[A-Za-z]/.test(trimmed) || !/^[+\d\s()-]+$/.test(trimmed)) {
    return {
      isValid: false,
      error: translateText('emergency_only_10_digits'),
      cleaned: sanitizeEmergencyContactInput(trimmed),
    };
  }

  const rawDigits = trimmed.replace(/\D/g, '');
  const normalized = normalizeTenDigitIndianNumber(rawDigits);
  const cleaned = normalized.slice(0, 10);

  // Must be strictly 10 digits (never silently pass >10 digits)
  if (normalized.length !== 10) {
    return {
      isValid: false,
      error: translateText('emergency_exact_10_digits'),
      cleaned,
    };
  }

  // Must start with 6, 7, 8, or 9
  if (!/^[6-9]/.test(normalized)) {
    return {
      isValid: false,
      error: translateText('emergency_start_6_9'),
      cleaned,
    };
  }

  // Check repeating digits like 0000000000, 1111111111, 9999999999
  if (/^(\d)\1{9}$/.test(normalized)) {
    return {
      isValid: false,
      error: translateText('emergency_valid_number'),
      cleaned,
    };
  }

  // Check if same as user's own phone number
  if (currentUserPhone) {
    const cleanUserPhone = normalizeTenDigitIndianNumber(
      currentUserPhone.replace(/\D/g, '')
    ).slice(0, 10);
    if (normalized === cleanUserPhone) {
      return {
        isValid: false,
        error: translateText('emergency_not_own_number'),
        cleaned,
      };
    }
  }

  return { isValid: true, error: '', cleaned: normalized };
};

export const getEmergencyContactLiveFeedback = (
  cleaned: string,
  touched: boolean,
  currentUserPhone?: string
): string => {
  if (cleaned.length === 0) {
    return touched ? translateText('emergency_contact_required') : '';
  }
  if (cleaned.length < 10) {
    if (!/^[6-9]/.test(cleaned)) {
      return translateText('emergency_start_6_9');
    }
    return touched
      ? translateText('emergency_live_digits', { count: String(cleaned.length) })
      : '';
  }
  const result = validateEmergencyContact(cleaned, currentUserPhone);
  return result.isValid ? '' : result.error;
};

export const computeModalKeyboardOverlap = (params: {
  visible: boolean;
  keyboardHeight: number;
  keyboardScreenY?: number;
  overlayHeight: number;
  overlayTopY?: number;
  closedOverlayHeight: number;
  screenHeight?: number;
  topInset?: number;
  bottomInset: number;
  isAndroid: boolean;
}): number => {
  const {
    visible,
    keyboardHeight,
    overlayHeight,
    closedOverlayHeight,
    screenHeight = 0,
    bottomInset,
    isAndroid,
  } = params;

  if (!visible || keyboardHeight <= 0) {
    return 0;
  }

  // Compare within the Dialog's own coordinate space rather than mixing Dialog-local
  // measureInWindow values with physical-screen keyboardScreenY coordinates.
  const modalShrink =
    closedOverlayHeight > 0 && overlayHeight > 0
      ? Math.max(0, closedOverlayHeight - overlayHeight)
      : 0;

  // On Android, ReactRootView subtracts barInsets.bottom from keyboardHeight.
  // If the Modal Dialog stops above the navigation bar (default disableEdgeToEdge),
  // keyboardHeight already equals the exact overlap above the bottom of the Dialog.
  // If an OS-enforced edge-to-edge Dialog includes the bottom navigation bar, add bottomInset.
  const dialogExcludesBottomBar =
    !isAndroid ||
    bottomInset <= 0 ||
    (closedOverlayHeight > 0 &&
      screenHeight > 0 &&
      screenHeight - closedOverlayHeight >= Math.max(bottomInset - 8, 8));

  const effectiveKeyboardHeight =
    isAndroid && !dialogExcludesBottomBar ? keyboardHeight + bottomInset : keyboardHeight;

  return Math.max(0, effectiveKeyboardHeight - modalShrink);
};

export const computeEditProfileScrollMetrics = ({
  fieldTop,
  fieldHeight,
  currentScrollY,
  scrollViewHeight,
  unshrunkScrollViewHeight,
  keyboardHeight,
  windowHeight,
  isInputFocused,
}: EditProfileScrollTargetInput): {
  remainingKeyboardOverlap: number;
  visibleHeight: number;
  targetScrollY: number | null;
} => {
  const baseHeight = Math.max(unshrunkScrollViewHeight, scrollViewHeight);
  const alreadyShrunk = Math.max(0, baseHeight - scrollViewHeight);

  const effectiveKeyboardHeight =
    keyboardHeight > 0
      ? keyboardHeight
      : isInputFocused && alreadyShrunk < 120
        ? Math.round(windowHeight * 0.4)
        : 0;

  const remainingKeyboardOverlap = Math.max(0, effectiveKeyboardHeight - alreadyShrunk);
  const visibleHeight = Math.max(0, scrollViewHeight - remainingKeyboardOverlap);

  if (visibleHeight <= 0 || fieldHeight <= 0) {
    return { remainingKeyboardOverlap, visibleHeight, targetScrollY: null };
  }

  const bottomClearance = 28;
  const topComfortInset = Math.min(72, Math.max(20, Math.round(visibleHeight * 0.16)));
  const fieldBottom = fieldTop + fieldHeight;

  const minScrollForBottom = Math.max(0, fieldBottom + bottomClearance - visibleHeight);
  const desiredScrollY = Math.max(0, fieldTop - topComfortInset);
  const maxSafeTopScrollY = Math.max(0, fieldTop - 12);

  const rawTargetY = Math.max(
    minScrollForBottom,
    Math.min(maxSafeTopScrollY, desiredScrollY)
  );

  // Skip tiny adjustments so the scroll view never jitters
  const targetScrollY =
    Math.abs(rawTargetY - currentScrollY) < 4 ? null : Math.max(0, rawTargetY);

  return {
    remainingKeyboardOverlap,
    visibleHeight,
    targetScrollY,
  };
};
