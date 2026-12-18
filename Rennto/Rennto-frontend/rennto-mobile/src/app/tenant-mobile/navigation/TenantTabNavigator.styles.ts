import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  bottomTabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    elevation: 16,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    justifyContent: 'center',
  },
  tabBarInner: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    gap: 3,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#6B7280',
  },
  tabLabelActive: {
    color: '#6D28D9',
    fontWeight: '700',
  },
});

export default styles;
