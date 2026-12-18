import type { TranslationParams } from './types';

export type TranslateFn = (key: string, params?: TranslationParams) => string;

export function localizePropertyCategory(raw: string | undefined | null, t: TranslateFn): string {
  const lower = String(raw || '').trim().toLowerCase();
  if (!lower || lower.includes('hostel') || lower.includes('pg')) {
    return t('cat_hostel_single');
  }
  if (lower.includes('apartment') || lower.includes('flat')) {
    return t('cat_apartment_single');
  }
  if (lower.includes('commercial') || lower.includes('office') || lower.includes('workspace')) {
    return t('cat_commercial_single');
  }
  return String(raw);
}

const FACILITY_TRANSLATION_MAP: Record<string, { nameKey: string; subKey: string }> = {
  wifi: { nameKey: 'fac_wifi', subKey: 'fac_wifi_sub' },
  'wi-fi': { nameKey: 'fac_wifi', subKey: 'fac_wifi_sub' },
  'high-speed wi-fi': { nameKey: 'fac_wifi', subKey: 'fac_wifi_sub' },
  mess: { nameKey: 'fac_mess', subKey: 'fac_mess_sub' },
  '3 meals daily': { nameKey: 'three_meals_daily', subKey: 'fac_mess_sub' },
  food: { nameKey: 'fac_food', subKey: 'fac_food_sub' },
  laundry: { nameKey: 'fac_laundry', subKey: 'fac_laundry_sub' },
  ac: { nameKey: 'fac_ac', subKey: 'fac_ac_sub' },
  'air conditioning': { nameKey: 'fac_ac', subKey: 'fac_ac_sub' },
  'air conditioner': { nameKey: 'fac_ac', subKey: 'fac_ac_sub' },
  parking: { nameKey: 'fac_parking', subKey: 'fac_parking_sub' },
  'two-wheeler parking': { nameKey: 'fac_parking', subKey: 'fac_parking_sub' },
  gym: { nameKey: 'fac_gym', subKey: 'fac_gym_sub' },
  cctv: { nameKey: 'fac_cctv', subKey: 'fac_cctv_sub' },
  security: { nameKey: 'fac_security', subKey: 'fac_security_sub' },
  power: { nameKey: 'fac_power', subKey: 'fac_power_sub' },
  'power backup': { nameKey: 'fac_power', subKey: 'fac_power_sub' },
  lift: { nameKey: 'fac_lift', subKey: 'fac_lift_sub' },
  elevator: { nameKey: 'fac_lift', subKey: 'fac_lift_sub' },
  'lift / elevator': { nameKey: 'fac_lift', subKey: 'fac_lift_sub' },
  geyser: { nameKey: 'fac_geyser', subKey: 'fac_geyser_sub' },
  'hot water': { nameKey: 'fac_geyser', subKey: 'fac_geyser_sub' },
  'geyser & hot water': { nameKey: 'fac_geyser', subKey: 'fac_geyser_sub' },
  water: { nameKey: 'fac_water', subKey: 'fac_water_sub' },
  'ro drinking water': { nameKey: 'fac_water', subKey: 'fac_water_sub' },
  'drinking water': { nameKey: 'fac_water', subKey: 'fac_water_sub' },
  cleaning: { nameKey: 'fac_cleaning', subKey: 'fac_cleaning_sub' },
  'daily cleaning': { nameKey: 'fac_cleaning', subKey: 'fac_cleaning_sub' },
  housekeeping: { nameKey: 'fac_cleaning', subKey: 'fac_cleaning_sub' },
  tv: { nameKey: 'fac_tv', subKey: 'fac_tv_sub' },
  television: { nameKey: 'fac_tv', subKey: 'fac_tv_sub' },
  'personal desk': { nameKey: 'fac_desk', subKey: 'fac_desk_sub' },
  'lounge & fridge': { nameKey: 'fac_lounge', subKey: 'fac_lounge_sub' },
};

export function localizeFacilityName(rawName: string, t: TranslateFn): string {
  const key = String(rawName || '').trim().toLowerCase();
  const entry = FACILITY_TRANSLATION_MAP[key];
  return entry ? t(entry.nameKey) : rawName;
}

export function localizeFacilitySubtitle(
  rawName: string,
  fallbackSub: string | undefined,
  t: TranslateFn
): string {
  const key = String(rawName || '').trim().toLowerCase();
  const entry = FACILITY_TRANSLATION_MAP[key];
  if (entry) return t(entry.subKey);
  if (!fallbackSub || fallbackSub === 'Included facility') {
    return t('included_facility');
  }
  return fallbackSub;
}

export function localizeSharingText(raw: string | undefined | null, t: TranslateFn): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';

  if (/^ac$/i.test(clean) || /^ac\s*room$/i.test(clean)) {
    return t('ac_label');
  }
  if (/^non[-\s]?ac$/i.test(clean) || /^non[-\s]?ac\s*room$/i.test(clean)) {
    return t('non_ac_label');
  }

  // "Private Room (1 Sharing)"
  if (/private\s*room/i.test(clean)) {
    return t('private_room_1_sharing');
  }
  // "2 Sharing Room"
  const roomMatch = clean.match(/^(\d+)\s*sharing\s*room$/i);
  if (roomMatch) {
    return t('sharing_room_format', { count: roomMatch[1] });
  }
  // "1, 2, 3 Sharing"
  const multiMatch = clean.match(/^([\d,\s]+)\s*sharing$/i);
  if (multiMatch) {
    return `${multiMatch[1].trim()} ${t('sharing_unit')}`;
  }
  // "1 Sharing" or "2 Sharing"
  const singleMatch = clean.match(/^(\d+)\s*sharing$/i);
  if (singleMatch) {
    return `${singleMatch[1]} ${t('sharing_unit')}`;
  }
  return clean;
}

export function localizePlanBadge(badge: string | undefined | null, t: TranslateFn): string {
  if (!badge) return '';
  const lower = badge.trim().toLowerCase();
  if (lower === 'premium') return t('badge_premium');
  if (lower === 'spacious') return t('badge_spacious');
  if (lower === 'popular') return t('badge_popular');
  if (lower === 'budget') return t('badge_budget');
  return badge;
}

export function localizeFloorText(
  raw: string | number | undefined | null,
  t: TranslateFn
): string {
  const clean = String(raw ?? '').trim();
  if (!clean || clean === 'N/A') return t('not_available');
  const numMatch = clean.match(/^(?:floor\s*)?(\d+)$/i);
  if (numMatch) {
    return `${t('floor')} ${numMatch[1]}`;
  }
  return clean;
}

export function localizeRoomText(
  raw: string | number | undefined | null,
  t: TranslateFn
): string {
  const clean = String(raw ?? '').trim();
  if (!clean || clean === 'N/A') return t('not_available');
  const roomWithSharing = clean.match(/^room\s+(\S+)\s*\((\d+)\s*sharing\)$/i);
  if (roomWithSharing) {
    return `${t('room')} ${roomWithSharing[1]} (${roomWithSharing[2]} ${t('sharing_unit')})`;
  }
  const roomMatch = clean.match(/^(?:room\s*)?([A-Za-z0-9-]+)$/i);
  if (roomMatch) {
    return `${t('room')} ${roomMatch[1]}`;
  }
  return clean.replace(/^room\s+/i, `${t('room')} `);
}

const BED_POSITION_KEYS: Record<string, string> = {
  window: 'bed_window',
  center: 'bed_center',
  door: 'bed_door',
  corner: 'bed_corner',
  balcony: 'bed_balcony',
  desk: 'bed_desk',
};

export function localizeBedText(raw: string | undefined | null, t: TranslateFn): string {
  const clean = String(raw ?? '').trim();
  if (!clean || clean === 'N/A') return t('not_available');
  const fullMatch = clean.match(/^bed\s+([A-Za-z0-9]+)(?:\s*\(([^)]+)\))?$/i);
  if (fullMatch) {
    const idPart = fullMatch[1];
    const posRaw = fullMatch[2]?.trim().toLowerCase();
    const posKey = posRaw ? BED_POSITION_KEYS[posRaw] : undefined;
    const posText = posKey ? ` (${t(posKey)})` : fullMatch[2] ? ` (${fullMatch[2]})` : '';
    return `${t('bed')} ${idPart}${posText}`;
  }
  return `${t('bed')} ${clean}`;
}

export function localizeBedStatusText(raw: string | undefined | null, t: TranslateFn): string {
  const lower = String(raw || '').trim().toLowerCase();
  if (lower === 'available') return t('available');
  if (lower === 'occupied') return t('occupied');
  if (lower.includes('your bed')) return t('your_bed_allocated');
  return String(raw || '');
}

export function localizePriceDisplay(rawPrice: string | undefined | null, t: TranslateFn): string {
  const clean = String(rawPrice || '').trim();
  if (!clean || /rent on request/i.test(clean)) {
    return t('rent_on_request');
  }
  return clean.replace(/\/\s*month\b/i, t('per_month')).replace(/\/\s*mo\b/i, t('per_mo'));
}

export function localizeDistanceDisplay(
  rawDist: string | undefined | null,
  t: TranslateFn
): string {
  const clean = String(rawDist || '').trim();
  if (!clean) return '';
  const match = clean.match(/^(.+?)\s+away$/i);
  if (match) {
    return t('km_away', { distance: match[1].trim() });
  }
  return clean;
}

export function localizeOwnerDisplay(rawOwner: string | undefined | null, t: TranslateFn): string {
  const clean = String(rawOwner || '').trim();
  if (!clean || clean === 'Property Owner' || clean === 'Owned by Property Owner') {
    return t('owned_by', { name: t('property_owner') });
  }
  const ownedByMatch = clean.match(/^owned by\s+(.+)$/i);
  const name = ownedByMatch ? ownedByMatch[1].trim() : clean;
  if (name === 'Property Owner') {
    return t('owned_by', { name: t('property_owner') });
  }
  return t('owned_by', { name });
}

export function localizeDayLabel(day: string, t: TranslateFn): string {
  const lower = day.trim().toLowerCase();
  if (lower === 'today') return t('today');
  if (lower === 'tomorrow') return t('tomorrow');
  if (lower === 'this saturday') return t('this_saturday');
  if (lower === 'this sunday') return t('this_sunday');
  if (lower === 'this weekend') return t('this_weekend');
  return day;
}

export function localizeSlotTitle(slotTitleOrId: string, t: TranslateFn): string {
  const lower = slotTitleOrId.trim().toLowerCase();
  if (lower.includes('morning')) return lower.includes('slot') ? t('morning_slot') : t('morning_short');
  if (lower.includes('afternoon')) return lower.includes('slot') ? t('afternoon_slot') : t('afternoon_short');
  if (lower.includes('evening')) return lower.includes('slot') ? t('evening_slot') : t('evening_short');
  return slotTitleOrId;
}

export function localizeAllotmentStatusText(
  paymentStatus: string | undefined,
  category: string | undefined,
  t: TranslateFn
): string {
  const isExisting = String(category || '').trim().toLowerCase().includes('existing');
  if (isExisting || paymentStatus === 'Fully Paid') return `${t('resident_active_status')} ✅`;
  if (paymentStatus === 'Advance Paid') return t('advance_paid_balance_due');
  return t('move_in_payment_pending');
}

export function localizeDistanceOption(dist: string, t: TranslateFn): string {
  const match = String(dist || '').trim().match(/^(\d+(?:\.\d+)?)\s*km$/i);
  if (match) {
    return `${match[1]} ${t('km_unit')}`;
  }
  return dist;
}

export function localizeSortOption(sortOpt: string, t: TranslateFn): string {
  switch (sortOpt) {
    case 'Price: Low to High':
      return t('sort_price_low_high');
    case 'Price: High to Low':
      return t('sort_price_high_low');
    case 'Nearest First':
      return t('sort_nearest_first');
    case 'Recommended':
    default:
      return t('sort_recommended');
  }
}

export function localizeBudgetPreset(value: number, t: TranslateFn): string {
  switch (value) {
    case 5000:
      return t('budget_under_5k');
    case 7000:
      return t('budget_under_7k');
    case 10000:
      return t('budget_under_10k');
    case 15000:
      return t('budget_under_15k');
    case 20000:
      return t('budget_under_20k');
    case 50000:
      return t('budget_under_50k');
    default:
      return t('budget_any');
  }
}

const ISSUE_CATEGORY_KEYS: Record<string, string> = {
  water: 'issue_cat_water',
  bed: 'issue_cat_bed',
  plumbing: 'issue_cat_plumbing',
  electrical: 'issue_cat_electrical',
  appliance: 'issue_cat_appliance',
  carpentry: 'issue_cat_carpentry',
  cleaning: 'issue_cat_cleaning',
  wifi: 'fac_wifi',
  'wi-fi': 'fac_wifi',
  other: 'issue_cat_other',
  maintenance: 'issue_cat_maintenance',
};

export function localizeIssueCategory(raw: string | undefined | null, t: TranslateFn): string {
  const key = String(raw || '').trim().toLowerCase();
  const dictKey = ISSUE_CATEGORY_KEYS[key];
  return dictKey ? t(dictKey) : String(raw || '');
}

export function localizeIssueSeverity(raw: string | undefined | null, t: TranslateFn): string {
  const lower = String(raw || '').trim().toLowerCase();
  if (lower === 'high') return t('sev_high');
  if (lower === 'medium') return t('sev_medium');
  if (lower === 'low') return t('sev_low');
  return String(raw || '');
}

