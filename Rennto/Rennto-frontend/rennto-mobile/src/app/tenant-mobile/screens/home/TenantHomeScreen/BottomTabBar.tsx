import React from 'react';
import { TenantBottomNav, TenantTabType } from '../../../../../presentation/components/common/TenantBottomNav';
import { TabType } from '../types';

export interface BottomTabBarProps {
  bottomInset?: number;
  activeTab: TabType;
  onTabPress: (tab: TabType) => void;
}

export function BottomTabBar({
  activeTab,
  onTabPress,
}: BottomTabBarProps) {
  return (
    <TenantBottomNav
      activeTab={activeTab as TenantTabType}
      onTabPress={onTabPress as (tab: TenantTabType) => void}
    />
  );
}

export default BottomTabBar;
