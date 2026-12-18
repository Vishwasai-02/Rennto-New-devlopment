import { StyleSheet } from 'react-native';
import { BUILDING_COLORS } from '../domain/building.constants';

export const statsStyles = StyleSheet.create({
  premiumStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 16,
    zIndex: 200,
  },
  statsCardPremium: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 6,
    marginHorizontal: 4,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  statsCardActive: {
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  statsIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  statsNumber: {
    fontSize: 20,
    fontWeight: '900',
    color: BUILDING_COLORS.darkText,
    lineHeight: 24,
  },
  statsLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BUILDING_COLORS.grayText,
    marginTop: 2,
    textAlign: 'center',
  },

  // Centered Capsule Segmented Control
  segmentedControlCenterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginVertical: 14,
  },
  toggleContainerCentered: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: BUILDING_COLORS.primary,
    padding: 3,
    shadowColor: BUILDING_COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  toggleBtnMinimal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 25,
  },
  toggleBtnDivider: {
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  toggleBtnMinimalActive: {
    backgroundColor: '#F3E8FF',
  },
  toggleTextMinimal: {
    fontSize: 13,
    fontWeight: '800',
    color: BUILDING_COLORS.primary,
  },
});
