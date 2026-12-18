import { SOUTH_AREAS } from './areas.south.data';
import { NORTH_WEST_AREAS } from './areas.north_west.data';

export const AREAS: Record<string, string[]> = {
  ...SOUTH_AREAS,
  ...NORTH_WEST_AREAS,
};

/**
 * Returns the list of areas for a given city in a robust, case-insensitive way.
 */
export function getAreasForCity(city?: string): string[] {
  if (!city || typeof city !== 'string') return [];
  const trimmed = city.trim();
  if (AREAS[trimmed]) {
    return AREAS[trimmed];
  }
  const lower = trimmed.toLowerCase();
  for (const [key, areas] of Object.entries(AREAS)) {
    if (key.toLowerCase() === lower) {
      return areas;
    }
  }
  return [];
}
