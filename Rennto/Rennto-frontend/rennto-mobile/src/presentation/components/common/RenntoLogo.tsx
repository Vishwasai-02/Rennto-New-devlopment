import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import { ASSET_REGISTRY } from '../../../infrastructure/assets/assetRegistry';

export interface RenntoLogoProps {
  variant?: 'mark' | 'full';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
  testID?: string;
}

const SIZE_MAP = {
  sm: { width: 44, height: 44 },
  md: { width: 72, height: 72 },
  lg: { width: 110, height: 110 },
  xl: { width: 140, height: 140 },
};

const FULL_SIZE_MAP = {
  sm: { width: 90, height: 44 },
  md: { width: 140, height: 72 },
  lg: { width: 190, height: 100 },
  xl: { width: 230, height: 120 },
};

export const RenntoLogo: React.FC<RenntoLogoProps> = ({
  variant = 'mark',
  size = 'md',
  style,
  testID = 'rennto-logo',
}) => {
  const dimensions = variant === 'mark' ? SIZE_MAP[size] : FULL_SIZE_MAP[size];
  const source = variant === 'mark' ? ASSET_REGISTRY.rennto_icon : ASSET_REGISTRY.rennto_logo;

  return (
    <View
      style={[styles.container, style]}
      accessibilityRole="image"
      accessibilityLabel="Rennto Logo"
      testID={testID}
    >
      <Image
        source={source}
        style={[styles.image, dimensions]}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    alignSelf: 'center',
  },
});
