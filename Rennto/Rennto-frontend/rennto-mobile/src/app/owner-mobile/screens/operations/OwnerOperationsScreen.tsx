import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/navigation.types';
import { OwnerIssuesScreen } from '../issues/OwnerIssuesScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerOperations'>;

export function OwnerOperationsScreen(props: Props) {
  return <OwnerIssuesScreen {...props} />;
}

export { OwnerIssuesScreen };
export default OwnerOperationsScreen;
