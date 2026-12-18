import { ImageSourcePropType } from 'react-native';

/**
 * Type-safe central asset registry for Rennto brand icons and onboarding visuals.
 */
export const ASSET_REGISTRY: Record<string, ImageSourcePropType> = {
  // Clean High-Resolution Onboarding Slide Visuals
  stay_smart: require('../../../assets/onboardingimages/step1_smart.jpg'),
  stay_in_control: require('../../../assets/onboardingimages/step2_control.jpg'),
  stay_connected: require('../../../assets/onboardingimages/step3_connected.jpg'),

  // Rennto 3D Brand Marks
  rennto_icon: require('../../../assets/rennto-icons/rennto_icon.png'),
  rennto_logo: require('../../../assets/rennto-icons/rennto_logo.png'),
  app_adaptive: require('../../../assets/images/rent2.png'),
  auth_background: require('../../../assets/images/Login-background.png'),
  tenant_auth_background: require('../../../assets/images/Tenant-background.jpg'),
  owner_auth_background: require('../../../assets/images/Owner-background.jpg'),
};

/**
 * Helper to safely resolve image assets by key with a fallback.
 */
export function resolveAsset(key: string): ImageSourcePropType {
  const asset = ASSET_REGISTRY[key];
  if (!asset) {
    return ASSET_REGISTRY.stay_smart;
  }
  return asset;
}
