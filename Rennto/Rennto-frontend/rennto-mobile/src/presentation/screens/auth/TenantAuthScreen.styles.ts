import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  shieldWrapper: {
    alignItems: 'center',
    marginBottom: 10,
  },
  shieldBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  inputBoxVerified: {
    backgroundColor: '#FEF9C3', // Exact light yellow tint from Screenshot 3
    borderColor: '#E2E8F0',
    justifyContent: 'space-between',
  },
  nameInputBox: {
    borderColor: '#C4B5FD', // Exact light purple outline from Screenshots 1 & 3
    backgroundColor: '#FFFFFF',
    marginTop: 2,
    marginBottom: 14,
  },
  inputLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  fieldIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '500',
  },
  verifiedPhoneText: {
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '600',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifiedLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#16A34A',
  },
  editPhoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6D28D9',
  },
  ctaButtonWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 6,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 6,
  },
  gradientCta: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
