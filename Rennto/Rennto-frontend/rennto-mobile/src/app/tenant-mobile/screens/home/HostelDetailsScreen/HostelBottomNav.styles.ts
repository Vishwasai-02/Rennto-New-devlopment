import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  bottomNavBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingBottom: 16,
  },
  bottomNavItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
  },
  bottomNavLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
  },
});

export default styles;
