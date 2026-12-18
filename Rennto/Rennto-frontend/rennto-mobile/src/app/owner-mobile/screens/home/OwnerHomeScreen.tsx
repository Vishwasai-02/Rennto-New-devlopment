import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/navigation.types';
import { OwnerDashboardScreen } from '../dashboard/OwnerDashboardScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerDashboard'>;

/**
 * OwnerHomeScreen
 * Renders the Property Details & Floor/Room Management dashboard.
 * The legacy home cards and separate property navigation have been removed.
 */
export function OwnerHomeScreen(props: Props) {
  return <OwnerDashboardScreen {...props} />;
}

export { OwnerDashboardScreen };
export default OwnerHomeScreen;
