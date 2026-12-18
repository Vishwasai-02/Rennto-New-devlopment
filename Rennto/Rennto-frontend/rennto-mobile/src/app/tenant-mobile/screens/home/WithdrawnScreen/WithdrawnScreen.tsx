import React from 'react';
import {
  HostelDetailsScreen,
  HostelDetailsScreenProps,
} from '../HostelDetailsScreen';

export interface WithdrawnScreenProps extends Partial<HostelDetailsScreenProps> {
  onBack?: () => void;
  navigation?: any;
}

export function WithdrawnScreen({
  property,
  onBack = () => {},
  navigation,
  ...rest
}: WithdrawnScreenProps) {
  return (
    <HostelDetailsScreen
      property={property}
      onBack={onBack}
      navigation={navigation}
      initialShowWithdrawModal={true}
      {...rest}
    />
  );
}

export default WithdrawnScreen;
