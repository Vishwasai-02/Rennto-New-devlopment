/**
 * Date validation and formatting utilities for Tenant Booking Screens
 * (HostelNewTenantModal and HostelExistingTenantModal)
 */

export interface DateValidationResult {
  isValid: boolean;
  error?: string;
  formattedPreview?: string;
  normalizedDate?: string;
  displayDate?: string;
}

/**
 * Format a Date object to YYYY-MM-DD in local time (canonical API format)
 */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Format a Date object to DD-MM-YYYY in local time
 */
export function formatLocalDateDDMMYYYY(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${d}-${m}-${y}`;
}

/**
 * Convert a YYYY-MM-DD or DD-MM-YYYY string to DD-MM-YYYY for UI display
 */
export function formatDateToDDMMYYYY(dateStr?: string): string {
  if (!dateStr) return '';
  const clean = dateStr.trim();
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  const dmyMatch = clean.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmyMatch) {
    return clean;
  }
  return clean;
}

/**
 * Parse a YYYY-MM-DD or DD-MM-YYYY string into a local Date object (midnight)
 */
export function parseCalendarDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const clean = dateStr.trim();
  let year: number;
  let month: number;
  let day: number;

  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    [year, month, day] = clean.split('-').map(Number);
  } else if (/^\d{2}-\d{2}-\d{4}$/.test(clean)) {
    [day, month, year] = clean.split('-').map(Number);
  } else {
    return null;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

/**
 * Smart formatter for Date TextInput
 * - Converts pasted DD-MM-YYYY or DD/MM/YYYY to YYYY-MM-DD
 * - Auto-inserts hyphens when typing YYYY-MM-DD
 * - Smoothly handles backspaces
 */
export function formatToDateInput(text: string, prevText?: string): string {
  if (!text) return '';

  const trimmed = text.trim();

  // Handle paste of DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
  const ddmmyyyyMatch = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (ddmmyyyyMatch) {
    const day = ddmmyyyyMatch[1].padStart(2, '0');
    const month = ddmmyyyyMatch[2].padStart(2, '0');
    const year = ddmmyyyyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Handle paste of YYYY/MM/DD or YYYY.MM.DD
  const yyyymmddMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (yyyymmddMatch) {
    const year = yyyymmddMatch[1];
    const month = yyyymmddMatch[2].padStart(2, '0');
    const day = yyyymmddMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Handle user deleting character
  if (prevText && text.length < prevText.length) {
    if (prevText.endsWith('-') && text === prevText.slice(0, -1)) {
      return text.slice(0, -1);
    }
    return text;
  }

  // Extract digits only and cap at 8 digits (YYYYMMDD)
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) {
    return digits;
  }
  if (digits.length <= 6) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
}

/**
 * Common date parser and calendar sanity checker (accepts YYYY-MM-DD or DD-MM-YYYY)
 */
function parseAndValidateCalendar(
  dateStr: string,
  t?: (k: any, p?: Record<string, string | number>) => string
): {
  parsed?: Date;
  year?: number;
  month?: number;
  day?: number;
  normalizedDate?: string;
  displayDate?: string;
  error?: string;
} {
  const tr = t || ((k: string, _p?: any) => k);
  const clean = dateStr ? dateStr.trim() : '';
  if (!clean) {
    return { error: tr('date_select_required') };
  }

  let year: number;
  let month: number;
  let day: number;

  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    [year, month, day] = clean.split('-').map(Number);
  } else if (/^\d{2}-\d{2}-\d{4}$/.test(clean)) {
    [day, month, year] = clean.split('-').map(Number);
  } else {
    return { error: tr('date_format_dmy_err') };
  }

  const currentYear = new Date().getFullYear();

  if (year < 1980 || year > currentYear + 5) {
    return { error: tr('date_valid_year_err', { year: String(currentYear) }) };
  }

  if (month < 1 || month > 12) {
    return { error: tr('date_month_range_err') };
  }

  if (day < 1 || day > 31) {
    return { error: tr('date_day_range_err') };
  }

  const parsed = new Date(year, month - 1, day);
  // Verify day didn't overflow into next month (e.g. Feb 30 or Apr 31)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return {
      error: tr('date_invalid_day_in_month_err', {
        day: String(day),
        month: String(month).padStart(2, '0'),
      }),
    };
  }

  const normalizedDate = formatLocalDate(parsed);
  const displayDate = formatLocalDateDDMMYYYY(parsed);

  return { parsed, year, month, day, normalizedDate, displayDate };
}

/**
 * Format a Date to a friendly human readable string: "Thu, 15 May 2026"
 */
function getFriendlyDatePreview(
  date: Date,
  t?: (k: any, p?: Record<string, string | number>) => string
): string {
  const dayKeys = ['wk_sun', 'wk_mon', 'wk_tue', 'wk_wed', 'wk_thu', 'wk_fri', 'wk_sat'];
  const monthKeys = [
    'short_jan', 'short_feb', 'short_mar', 'short_apr', 'short_may', 'short_jun',
    'short_jul', 'short_aug', 'short_sep', 'short_oct', 'short_nov', 'short_dec',
  ];
  const tr = t || ((k: string) => k);
  return `${tr(dayKeys[date.getDay()])}, ${date.getDate()} ${tr(monthKeys[date.getMonth()])} ${date.getFullYear()}`;
}

/**
 * Validate Check-in Date for New Tenant (Upcoming Stay)
 * Rules:
 * - Valid real calendar date (YYYY-MM-DD or DD-MM-YYYY)
 * - Must be today or in the future
 * - Cannot be in the past
 * - Cannot be more than 1 year in advance
 */
export function validateNewTenantDate(
  dateStr: string,
  t?: (k: any, p?: Record<string, string | number>) => string
): DateValidationResult {
  const tr = t || ((k: string, _p?: any) => k);
  const cal = parseAndValidateCalendar(dateStr, tr);
  if (cal.error || !cal.parsed) {
    return {
      isValid: false,
      error: cal.error || tr('select_valid_checkin_dd_mm_yyyy'),
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (cal.parsed < today) {
    return {
      isValid: false,
      error: tr('checkin_date_past_err'),
    };
  }

  const maxFuture = new Date(today);
  maxFuture.setFullYear(maxFuture.getFullYear() + 1);
  if (cal.parsed > maxFuture) {
    return {
      isValid: false,
      error: tr('checkin_date_max_future_err'),
    };
  }

  return {
    isValid: true,
    normalizedDate: cal.normalizedDate,
    displayDate: cal.displayDate,
    formattedPreview: getFriendlyDatePreview(cal.parsed, tr),
  };
}

/**
 * Validate Check-in / Move-in Date for Existing Tenant (Already Residing)
 * Rules:
 * - Valid real calendar date (YYYY-MM-DD or DD-MM-YYYY)
 * - Must be today or in the past (an existing tenant cannot have moved in the future)
 * - Cannot be more than 10 years ago
 */
export function validateExistingTenantDate(
  dateStr: string,
  t?: (k: any, p?: Record<string, string | number>) => string
): DateValidationResult {
  const tr = t || ((k: string, _p?: any) => k);
  const cal = parseAndValidateCalendar(dateStr, tr);
  if (cal.error || !cal.parsed) {
    return {
      isValid: false,
      error: cal.error || tr('select_valid_checkin_dd_mm_yyyy'),
    };
  }

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  if (cal.parsed > endOfToday) {
    return {
      isValid: false,
      error: tr('movein_date_future_err'),
    };
  }

  const minPast = new Date();
  minPast.setFullYear(minPast.getFullYear() - 10);
  minPast.setHours(0, 0, 0, 0);

  if (cal.parsed < minPast) {
    return {
      isValid: false,
      error: tr('movein_date_max_past_err'),
    };
  }

  return {
    isValid: true,
    normalizedDate: cal.normalizedDate,
    displayDate: cal.displayDate,
    formattedPreview: getFriendlyDatePreview(cal.parsed, tr),
  };
}
