import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/navigation.types';
import { OwnerDashboardScreen } from '../dashboard/OwnerDashboardScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerProperties'>;

export function OwnerPropertiesScreen(props: Props) {
  return <OwnerDashboardScreen {...(props as any)} />;
}

export default OwnerPropertiesScreen;
