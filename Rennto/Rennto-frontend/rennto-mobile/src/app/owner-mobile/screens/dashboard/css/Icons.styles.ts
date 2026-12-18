import { StyleSheet } from 'react-native';

/**
 * Micro-icons and vector graphics canvas styles
 */
export const iconStyles = StyleSheet.create({
  // Location Pin Icon
  pinIconWrap: { width: 14, height: 16, alignItems: 'center' },
  pinHead: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: '#FFFFFF' },
  pinTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderTopWidth: 4,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFFFFF',
    marginTop: -1,
  },

  // Notification Bell Icon
  bellIconWrap: { width: 16, height: 18, alignItems: 'center', justifyContent: 'center' },
  bellDome: {
    width: 12,
    height: 10,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderBottomWidth: 0,
  },
  bellRim: { width: 16, height: 2, backgroundColor: '#FFFFFF', borderRadius: 1 },
  bellClapper: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#FFFFFF', marginTop: 1 },

  // Avatar House Logo
  avatarHouseWrap: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  avatarRoof: {
    width: 20,
    height: 12,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopColor: '#7C3AED',
    borderLeftColor: '#7C3AED',
    transform: [{ rotate: '45deg' }],
    position: 'absolute',
    top: 5,
  },
  avatarChimney: { width: 3, height: 5, backgroundColor: '#7C3AED', position: 'absolute', top: 3, right: 6 },
  avatarBody: {
    width: 14,
    height: 10,
    borderWidth: 2,
    borderColor: '#7C3AED',
    borderBottomWidth: 0,
    position: 'absolute',
    bottom: 3,
    alignItems: 'center',
  },
  avatarDoor: {
    width: 4,
    height: 5,
    backgroundColor: '#7C3AED',
    position: 'absolute',
    bottom: 0,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },

  // Grid 3x3 Dots Icon
  gridBox: { width: 16, height: 16, justifyContent: 'space-between' },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between' },
  gridDot: { width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: '#7C3AED' },

  // Occupied Users Dual-Avatar Icon
  occupiedUsersWrap: { width: 20, height: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  occupiedSingleUser: { alignItems: 'center' },
  occupiedUserHead: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  occupiedUserBody: {
    width: 10,
    height: 6,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    backgroundColor: '#10B981',
    marginTop: 1,
  },

  // Vacant House Badge Icon
  vacantHouseWrap: { width: 18, height: 18, alignItems: 'center' },
  vacantRoof: {
    width: 12,
    height: 12,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: '#EF4444',
    transform: [{ rotate: '45deg' }],
    marginTop: 2,
  },
  vacantBase: {
    width: 14,
    height: 8,
    backgroundColor: '#EF4444',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    position: 'absolute',
    bottom: 1,
    alignItems: 'center',
  },
  vacantDoor: {
    width: 4,
    height: 5,
    backgroundColor: '#FEE2E2',
    position: 'absolute',
    bottom: 0,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },

  // Building Architecture Icon
  buildingIconWrap: { width: 16, height: 16, flexDirection: 'row', alignItems: 'flex-end' },
  buildingTower: {
    width: 10,
    height: 15,
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    borderRadius: 2,
    padding: 1,
    justifyContent: 'space-around',
  },
  buildingRow: { flexDirection: 'row', justifyContent: 'space-around' },
  buildingWindow: { width: 2, height: 2, backgroundColor: '#7C3AED' },
  buildingWing: { width: 5, height: 10, borderWidth: 1.5, borderColor: '#7C3AED', borderLeftWidth: 0, borderRadius: 1 },

  // List View Lines Icon
  listIconWrap: { width: 16, height: 13, justifyContent: 'space-between' },
  listIconRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  listBullet: { width: 2.5, height: 2.5, borderRadius: 1.5, backgroundColor: '#7C3AED' },
  listLine: { flex: 1, height: 2, borderRadius: 1, backgroundColor: '#7C3AED' },

  // Stacked Floor Layers Icon
  layersIconWrap: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  layerSlice: {
    position: 'absolute',
    width: 14,
    height: 4,
    borderRadius: 1,
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    transform: [{ scaleX: 1.1 }],
  },

  // Empty State Dual Illustration
  emptyTenantsWrap: { width: 48, height: 38, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  emptyUserCol: { alignItems: 'center' },
  emptyHead: { width: 16, height: 16, borderRadius: 8, borderWidth: 2.5, borderColor: '#94A3B8', backgroundColor: '#FFFFFF' },
  emptyBody: {
    width: 26,
    height: 14,
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    borderWidth: 2.5,
    borderColor: '#94A3B8',
    borderBottomWidth: 0,
    backgroundColor: '#FFFFFF',
    marginTop: 1,
  },
  emptyHeadSmall: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#CBD5E1' },
  emptyBodySmall: { width: 22, height: 12, borderTopLeftRadius: 11, borderTopRightRadius: 11, borderWidth: 2, borderColor: '#CBD5E1' },

  // Bottom Navigation Bar Icons
  navIconBox: { width: 24, height: 22, alignItems: 'center', justifyContent: 'center' },
  navHomeRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 7,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  navHomeBase: { width: 12, height: 9, borderWidth: 1.5, borderTopWidth: 0, alignItems: 'center' },
  navHomeDoor: { width: 4, height: 5, position: 'absolute', bottom: 0, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  navToolCross: { position: 'absolute', width: 14, height: 3, borderRadius: 1.5 },
  navCardOutline: { width: 18, height: 13, borderRadius: 2, borderWidth: 1.5, justifyContent: 'flex-start', paddingTop: 2 },
  navCardStripe: { width: '100%', height: 2.5 },
  navAccHead: { width: 7, height: 7, borderRadius: 3.5 },
  navAccBody: { width: 13, height: 6, borderTopLeftRadius: 6, borderTopRightRadius: 6, marginTop: 1 },

  // Edit Pencil & Chevron Dropdown Icons
  pencilWrap: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  pencilTip: {
    width: 4,
    height: 4,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: '#7C3AED',
    transform: [{ rotate: '45deg' }],
  },
  pencilBody: {
    width: 8,
    height: 2,
    backgroundColor: '#7C3AED',
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
  },
  chevronWrap: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  chevronDown: {
    width: 5,
    height: 5,
    borderBottomWidth: 1.6,
    borderRightWidth: 1.6,
    borderColor: '#7C3AED',
    transform: [{ rotate: '45deg' }],
    marginTop: -2,
  },
  chevronUp: {
    width: 5,
    height: 5,
    borderTopWidth: 1.6,
    borderLeftWidth: 1.6,
    borderColor: '#7C3AED',
    transform: [{ rotate: '45deg' }],
    marginTop: 2,
  },
});
