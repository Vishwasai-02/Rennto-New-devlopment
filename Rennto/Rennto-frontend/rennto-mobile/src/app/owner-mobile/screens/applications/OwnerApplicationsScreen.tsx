import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/navigation.types';
import { OwnerPaymentsScreen } from '../payments/OwnerPaymentsScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerApplications'>;

export function OwnerApplicationsScreen(_props?: Props): React.ReactElement {
  return <OwnerPaymentsScreen />;
}

export { OwnerPaymentsScreen };
export default OwnerApplicationsScreen;

