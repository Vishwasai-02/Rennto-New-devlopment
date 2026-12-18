import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

/**
 * Automatically compresses an image URI down to approximately 100KB or less
 * and returns a portable base64 data URI (data:image/jpeg;base64,...) so that
 * the image can be transferred across backend APIs and rendered on any device.
 */
export async function compressImageTo100KB(uri: string): Promise<string> {
  try {
    const pass1 = await manipulateAsync(
      uri,
      [{ resize: { width: 850 } }],
      { compress: 0.55, format: SaveFormat.JPEG, base64: true }
    );

    if (pass1.base64) {
      const approxBytes = (pass1.base64.length * 3) / 4;
      if (approxBytes > 120 * 1024) {
        const pass2 = await manipulateAsync(
          pass1.uri,
          [{ resize: { width: 680 } }],
          { compress: 0.4, format: SaveFormat.JPEG, base64: true }
        );
        if (pass2.base64) {
          return `data:image/jpeg;base64,${pass2.base64}`;
        }
      }
      return `data:image/jpeg;base64,${pass1.base64}`;
    }

    return pass1.uri;
  } catch (error) {
    console.warn('[imageCompressor] Could not compress image, fallback to original:', error);
    return uri;
  }
}
