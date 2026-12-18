import React from 'react';
import { Image as ExpoImage, ImageProps as ExpoImageProps } from 'expo-image';

/**
 * High-performance disk+memory cached image component powered by expo-image.
 * Drop-in replacement for React Native Image to eliminate flicker and re-downloads.
 */
export const AppImage: React.FC<ExpoImageProps> = ({
  cachePolicy = 'memory-disk',
  transition = 150,
  contentFit = 'cover',
  ...props
}) => {
  return (
    <ExpoImage
      cachePolicy={cachePolicy}
      transition={transition}
      contentFit={contentFit}
      {...props}
    />
  );
};

export default AppImage;
