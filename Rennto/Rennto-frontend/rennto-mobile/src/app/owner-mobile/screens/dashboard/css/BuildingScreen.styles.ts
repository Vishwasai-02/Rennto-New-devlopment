import { StyleSheet } from 'react-native';
import { BUILDING_COLORS } from '../domain/building.constants';

export const screenStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BUILDING_COLORS.screenBg,
  },
  container: {
    flex: 1,
    backgroundColor: BUILDING_COLORS.screenBg,
  },
  scrollContent: {
    paddingBottom: 90,
  },
});
