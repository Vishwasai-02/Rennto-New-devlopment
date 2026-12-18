// Indian Identity Proof Validation & Formatting
// Aadhaar, PAN, and Voter ID (EPIC)

export interface IdValidationResult {
  formatted: string;
  isValid: boolean;
  error?: string;
  hint: string;
  placeholder: string;
  keyboardType: 'numeric' | 'default';
  maxLength: number;
}

export function formatAndValidateId(
  idType: string,
  input: string,
  t?: (k: any, p?: Record<string, string | number>) => string
): IdValidationResult {
  const tr = t || ((k: string, _p?: any) => k);
  const trimmed = input.trim();

  // 1. AADHAAR CARD VALIDATION
  if (idType === 'Aadhaar Card') {
    const digits = input.replace(/\D/g, '').slice(0, 12);
    // Format into XXXX XXXX XXXX
    const parts: string[] = [];
    for (let i = 0; i < digits.length; i += 4) {
      parts.push(digits.slice(i, i + 4));
    }
    const formatted = parts.join(' ');
    const hint = tr('aadhaar_hint_msg');
    const placeholder = '2345 6789 0123';

    if (digits.length === 0) {
      return { formatted, isValid: false, hint, placeholder, keyboardType: 'numeric', maxLength: 14 };
    }
    if (!/^[2-9]/.test(digits)) {
      return {
        formatted,
        isValid: false,
        error: tr('aadhaar_cannot_start_0_1'),
        hint,
        placeholder,
        keyboardType: 'numeric',
        maxLength: 14,
      };
    }
    if (digits.length < 12) {
      return {
        formatted,
        isValid: false,
        error: tr('must_be_12_digits_count', { count: String(digits.length) }),
        hint,
        placeholder,
        keyboardType: 'numeric',
        maxLength: 14,
      };
    }
    return { formatted, isValid: true, hint, placeholder, keyboardType: 'numeric', maxLength: 14 };
  }

  // 2. PAN CARD VALIDATION
  if (idType === 'PAN Card') {
    const formatted = input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    const hint = tr('pan_hint_msg');
    const placeholder = 'ABCDE1234F';

    if (formatted.length === 0) {
      return { formatted, isValid: false, hint, placeholder, keyboardType: 'default', maxLength: 10 };
    }
    if (formatted.length < 10) {
      return {
        formatted,
        isValid: false,
        error: tr('must_be_10_chars_count', { count: String(formatted.length) }),
        hint,
        placeholder,
        keyboardType: 'default',
        maxLength: 10,
      };
    }

    const fourthChar = formatted[3];
    const validStatusChars = ['P', 'C', 'H', 'F', 'A', 'B', 'G', 'J', 'L', 'T'];
    if (!validStatusChars.includes(fourthChar)) {
      return {
        formatted,
        isValid: false,
        error: tr('pan_4th_char_err'),
        hint,
        placeholder,
        keyboardType: 'default',
        maxLength: 10,
      };
    }

    const panRegex = /^[A-Z]{3}[PCHFABGJLT][A-Z][0-9]{4}[A-Z]$/;
    if (!panRegex.test(formatted)) {
      return {
        formatted,
        isValid: false,
        error: tr('invalid_pan_format_err'),
        hint,
        placeholder,
        keyboardType: 'default',
        maxLength: 10,
      };
    }

    return { formatted, isValid: true, hint, placeholder, keyboardType: 'default', maxLength: 10 };
  }

  // 3. VOTER ID (EPIC) VALIDATION
  if (idType === 'Voter ID') {
    const formatted = input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    const hint = tr('voter_hint_msg');
    const placeholder = 'ABC1234567';

    if (formatted.length === 0) {
      return { formatted, isValid: false, hint, placeholder, keyboardType: 'default', maxLength: 10 };
    }
    if (formatted.length < 10) {
      return {
        formatted,
        isValid: false,
        error: tr('must_be_10_chars_count', { count: String(formatted.length) }),
        hint,
        placeholder,
        keyboardType: 'default',
        maxLength: 10,
      };
    }

    const voterRegex = /^[A-Z]{3}[0-9]{7}$/;
    if (!voterRegex.test(formatted)) {
      return {
        formatted,
        isValid: false,
        error: tr('invalid_voter_format_err'),
        hint,
        placeholder,
        keyboardType: 'default',
        maxLength: 10,
      };
    }

    return { formatted, isValid: true, hint, placeholder, keyboardType: 'default', maxLength: 10 };
  }

  return {
    formatted: trimmed,
    isValid: trimmed.length > 0,
    hint: tr('enter_your_id_number'),
    placeholder: tr('enter_id_number'),
    keyboardType: 'default',
    maxLength: 30,
  };
}
