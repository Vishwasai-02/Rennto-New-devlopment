import { StyleSheet, Platform } from 'react-native';

export const styles = StyleSheet.create({
  propertyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  propertyImageContainer: {
    position: 'relative',
    width: '100%',
    height: 172,
    backgroundColor: '#F1F5F9',
  },
  propertyBannerImage: {
    width: '100%',
    height: '100%',
  },
  propertyCardContent: {
    paddingHorizontal: 11,
    paddingTop: 6,
    paddingBottom: 6,
  },
  propertyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  propertyTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
    lineHeight: 17,
  },
  propertyAddress: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
    lineHeight: 14,
    fontWeight: '500',
  },
  propertySharingsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
    marginBottom: 1,
  },
  sharingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sharingPillMatch: {
    backgroundColor: '#F5F3FF',
    borderColor: '#DDD6FE',
  },
  sharingPillText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#64748B',
  },
  sharingPillTextMatch: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  propertyPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2.5,
  },
  propertyPrice: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: -0.2,
  },
  propertyDistance: {
    fontSize: 10.5,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});
