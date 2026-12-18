import { CategoryType, FilterState, PropertyItem } from '../types';
import { CITIES, getAreasForCity } from './filter.data';

export const INITIAL_FILTERS: FilterState = {
  state: '',
  city: '',
  area: '',
  distance: null,
  category: 'All',
  facilities: [],
  maxPrice: 100000,
  sortBy: 'Recommended',
};

export const normalizeFacilityKey = (val: string): string =>
  val.toLowerCase().replace(/[^a-z0-9]/g, '');

export const FACILITY_ALIASES: Record<string, string[]> = {
  ac: ['ac', 'airconditioning', 'airconditioner'],
  wifi: ['wifi', 'internet'],
  cctv: ['cctv', 'cctvcamera', 'surveillance'],
  elevator: ['elevator', 'lift'],
  powerbackup: ['powerbackup', 'generator', 'inverter'],
  security: ['security', '247security', 'guard'],
  parking: ['parking', 'bikeparking', 'carparking'],
  laundry: ['laundry', 'washingmachine'],
  gym: ['gym', 'fitness'],
};

export const propertyHasFacility = (
  propertyFacilities: string[] | undefined,
  requiredFacility: string
): boolean => {
  if (!Array.isArray(propertyFacilities) || propertyFacilities.length === 0) return false;
  const reqNorm = normalizeFacilityKey(requiredFacility);
  const aliases = FACILITY_ALIASES[reqNorm] || [reqNorm];
  return propertyFacilities.some((fac) => {
    const facNorm = normalizeFacilityKey(String(fac || ''));
    if (!facNorm) return false;
    return aliases.some(
      (alias) => facNorm === alias || facNorm.includes(alias) || alias.includes(facNorm)
    );
  });
};

export const getSearchableLocationText = (item: PropertyItem): string => {
  const raw = item.raw || {};
  const rawAddr = raw.address && typeof raw.address === 'object' ? raw.address : {};
  return [
    item.address,
    raw.locationName,
    raw.location_name,
    typeof raw.location === 'string' ? raw.location : '',
    typeof raw.address === 'string' ? raw.address : '',
    rawAddr.addressLine1,
    rawAddr.addressLine2,
    rawAddr.area,
    rawAddr.locality,
    rawAddr.city,
    rawAddr.state,
    raw.area,
    raw.locality,
    raw.city,
    raw.state,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
};

export const STATE_ALIASES: Record<string, string[]> = {
  Telangana: ['telangana', 'tg', 'ts'],
  'Andhra Pradesh': ['andhra pradesh', 'andhra', 'ap'],
  Karnataka: ['karnataka', 'ka'],
  'Tamil Nadu': ['tamil nadu', 'tamilnadu', 'tn'],
  Maharashtra: ['maharashtra', 'mh'],
  'Delhi NCR': ['delhi ncr', 'delhi', 'new delhi', 'ncr', 'dl'],
};

export const CITY_ALIASES: Record<string, string[]> = {
  Bengaluru: ['bengaluru', 'bangalore', 'blr'],
  Hyderabad: ['hyderabad', 'hyd', 'secunderabad', 'cyberabad'],
  Secunderabad: ['secunderabad', 'hyderabad'],
  Visakhapatnam: ['visakhapatnam', 'vizag'],
  Mumbai: ['mumbai', 'bombay'],
  Chennai: ['chennai', 'madras'],
  'New Delhi': ['new delhi', 'delhi', 'ncr'],
  Gurugram: ['gurugram', 'gurgaon'],
};

export const AREA_ALIASES: Record<string, string[]> = {
  Madhapur: ['madhapur', 'ayyappa', 'swamy ayyappa', 'ayyappa society', 'kavuri hills', 'c9xr+jp2'],
  'Hitec City': ['hitec city', 'hitech city', 'hiteccity', 'hitech', 'cyber towers', 'mindspace'],
  Gachibowli: ['gachibowli', 'financial district', 'gowlidoddy', 'wipro circle'],
  Kondapur: ['kondapur', 'kothaguda', 'silpa gram', 'raghavendra colony'],
  Kukatpally: ['kukatpally', 'kphb', 'kphb colony'],
  'KPHB Colony': ['kphb', 'kphb colony', 'kukatpally housing board', 'kukatpally'],
  'SR Nagar': ['sr nagar', 's.r. nagar', 's r nagar', 'sanjeeva reddy nagar'],
  Ameerpet: ['ameerpet', 'mythrivanam'],
  'Banjara Hills': ['banjara hills', 'banjarahills'],
  'Jubilee Hills': ['jubilee hills', 'jubileehills'],
  Miyapur: ['miyapur', 'allwyn colony'],
  Manikonda: ['manikonda', 'puppalguda', 'puppu laguda'],
  Whitefield: ['whitefield', 'itpl'],
  Koramangala: ['koramangala'],
  Indiranagar: ['indiranagar', 'indira nagar'],
  'HSR Layout': ['hsr layout', 'hsr'],
  'BTM Layout': ['btm layout', 'btm'],
  Marathahalli: ['marathahalli', 'marathalli'],
};

export const textMatchesAlias = (text: string, alias: string): boolean => {
  const cleanAlias = alias.trim().toLowerCase();
  if (!cleanAlias) return false;
  if (cleanAlias.length <= 2) {
    const escaped = cleanAlias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    return regex.test(text);
  }
  return text.includes(cleanAlias);
};

export const textMatchesState = (locationText: string, targetState: string): boolean => {
  if (!targetState || !locationText) return false;
  const targetLower = targetState.trim().toLowerCase();
  if (locationText.includes(targetLower)) return true;

  const aliases = STATE_ALIASES[targetState] || [];
  for (const alias of aliases) {
    if (textMatchesAlias(locationText, alias)) return true;
  }
  return false;
};

export const textMatchesCity = (locationText: string, targetCity: string): boolean => {
  if (!targetCity || !locationText) return false;
  const targetLower = targetCity.trim().toLowerCase();
  if (locationText.includes(targetLower)) return true;

  const aliases = CITY_ALIASES[targetCity] || [];
  for (const alias of aliases) {
    if (textMatchesAlias(locationText, alias)) return true;
  }
  return false;
};

export const textMatchesArea = (locationText: string, targetArea: string): boolean => {
  if (!targetArea || !locationText) return false;
  const targetLower = targetArea.trim().toLowerCase();
  if (locationText.includes(targetLower)) return true;

  // Normalized alphanumeric match (ignores spaces, periods, dashes, commas)
  const normLocation = locationText.replace(/[^a-z0-9]/g, '');
  const normTarget = targetLower.replace(/[^a-z0-9]/g, '');
  if (normTarget.length >= 3 && normLocation.includes(normTarget)) {
    return true;
  }

  // Check aliases
  const aliases = AREA_ALIASES[targetArea] || [];
  for (const alias of aliases) {
    const aliasLower = alias.toLowerCase();
    if (locationText.includes(aliasLower)) return true;
    const normAlias = aliasLower.replace(/[^a-z0-9]/g, '');
    if (normAlias.length >= 3 && normLocation.includes(normAlias)) return true;
  }

  return false;
};

export const propertyMatchesLocation = (
  item: PropertyItem,
  state?: string | null,
  city?: string | null,
  area?: string | null
): boolean => {
  const locationText = getSearchableLocationText(item);
  const raw = item.raw || {};
  const rawAddr = raw.address && typeof raw.address === 'object' ? raw.address : {};

  // 1. State filter
  if (state && state.trim()) {
    const rawStateStr = [raw.state, rawAddr.state].filter(Boolean).join(' ').toLowerCase();
    const stateMatches =
      textMatchesState(locationText, state) ||
      (Boolean(rawStateStr) && textMatchesState(rawStateStr, state));

    const stateCities = CITIES[state] || [];
    const cityInStateMatches = stateCities.some((c) => textMatchesCity(locationText, c));
    const areaInStateMatches = stateCities.some((c) => {
      const cityAreas = getAreasForCity(c);
      return cityAreas.some((a) => textMatchesArea(locationText, a));
    });

    if (!stateMatches && !cityInStateMatches && !areaInStateMatches) {
      return false;
    }
  }

  // 2. City filter
  if (city && city.trim()) {
    const rawCityStr = [raw.city, rawAddr.city].filter(Boolean).join(' ').toLowerCase();
    const cityMatches =
      textMatchesCity(locationText, city) ||
      (Boolean(rawCityStr) && textMatchesCity(rawCityStr, city));

    const cityAreas = getAreasForCity(city);
    const areaInCityMatches = cityAreas.some((a) => textMatchesArea(locationText, a));

    if (!cityMatches && !areaInCityMatches) {
      return false;
    }
  }

  // 3. Area filter
  if (area && area.trim()) {
    const rawAreaStr = [raw.area, rawAddr.area, raw.locality, rawAddr.locality]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const areaMatches =
      textMatchesArea(locationText, area) ||
      (Boolean(rawAreaStr) && textMatchesArea(rawAreaStr, area));

    if (!areaMatches) {
      return false;
    }
  }

  return true;
};

export const doesPropertyMatchSharing = (
  propertySharings: string[] | undefined,
  targetSharing: string | null | undefined
): boolean => {
  if (!targetSharing) return true;
  if (!Array.isArray(propertySharings) || propertySharings.length === 0) return false;

  const targetLower = targetSharing.toLowerCase();
  const targetMatch = targetSharing.match(/\d+/);
  const targetNum = targetMatch ? targetMatch[0] : null;

  return propertySharings.some((sh) => {
    const shLower = String(sh || '').toLowerCase();
    if (shLower === targetLower) return true;
    const shMatch = shLower.match(/\d+/);
    const shNum = shMatch ? shMatch[0] : null;
    if (targetNum && shNum && targetNum === shNum) return true;
    if (
      targetNum === '1' &&
      (shLower.includes('single') ||
        shLower.includes('private') ||
        shLower.includes('1 sharing') ||
        shLower.includes('1-sharing'))
    ) {
      return true;
    }
    if (
      targetNum === '2' &&
      (shLower.includes('double') ||
        shLower.includes('twin') ||
        shLower.includes('2 sharing') ||
        shLower.includes('2-sharing'))
    ) {
      return true;
    }
    if (
      targetNum === '3' &&
      (shLower.includes('triple') ||
        shLower.includes('3 sharing') ||
        shLower.includes('3-sharing'))
    ) {
      return true;
    }
    if (
      targetNum === '4' &&
      (shLower.includes('four') ||
        shLower.includes('4 sharing') ||
        shLower.includes('4-sharing'))
    ) {
      return true;
    }
    return false;
  });
};

export const parseDistanceKm = (dist?: string | null): number | null => {
  if (!dist) return null;
  const match = String(dist).match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
};

export function filterAndSortProperties(
  properties: PropertyItem[],
  selectedCategory: CategoryType,
  searchQuery: string,
  filters: FilterState
): PropertyItem[] {
  const activeCategory = filters.category !== 'All' ? filters.category : selectedCategory;
  const maxDistanceKm = parseDistanceKm(filters.distance);
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const list = properties.filter((item) => {
    if (activeCategory !== 'All' && item.category !== activeCategory) return false;

    if (filters.maxPrice && filters.maxPrice < 100000 && item.priceValue > filters.maxPrice) {
      return false;
    }

    if (!propertyMatchesLocation(item, filters.state, filters.city, filters.area)) {
      return false;
    }

    if (maxDistanceKm !== null) {
      const itemKm = parseDistanceKm(item.distance);
      if (itemKm !== null && itemKm > maxDistanceKm) return false;
    }

    if (filters.facilities.length > 0) {
      const hasAllFacilities = filters.facilities.every((reqFac) =>
        propertyHasFacility(item.facilities, reqFac)
      );
      if (!hasAllFacilities) return false;
    }

    if (!trimmedQuery) return true;

    const locationText = getSearchableLocationText(item);
    return (
      item.title.toLowerCase().includes(trimmedQuery) ||
      locationText.includes(trimmedQuery) ||
      item.type.toLowerCase().includes(trimmedQuery) ||
      item.category.toLowerCase().includes(trimmedQuery)
    );
  });

  if (filters.sortBy === 'Price: Low to High') {
    list.sort((a, b) => a.priceValue - b.priceValue);
  } else if (filters.sortBy === 'Price: High to Low') {
    list.sort((a, b) => b.priceValue - a.priceValue);
  } else if (filters.sortBy === 'Nearest First') {
    list.sort((a, b) => {
      const dA = parseDistanceKm(a.distance) ?? Number.MAX_SAFE_INTEGER;
      const dB = parseDistanceKm(b.distance) ?? Number.MAX_SAFE_INTEGER;
      return dA - dB;
    });
  }

  return list;
}

export function countActiveFilters(filters: FilterState, selectedCategory: CategoryType): number {
  let count = 0;
  if (filters.state) count++;
  if (filters.city) count++;
  if (filters.area) count++;
  if (filters.distance) count++;
  if (filters.category !== 'All') count++;
  if (filters.facilities.length > 0) count += filters.facilities.length;
  if (filters.maxPrice < 100000) count++;
  if (filters.sortBy && filters.sortBy !== 'Recommended') count++;
  if (selectedCategory !== 'All' && filters.category === 'All') count++;
  return count;
}
