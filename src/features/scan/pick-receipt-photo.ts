import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'library';

export type PickResult =
  | { kind: 'picked'; uri: string }
  | { kind: 'cancelled' }
  /** Camera access refused; `canAskAgain` false means only Settings can grant it now. */
  | { kind: 'denied'; canAskAgain: boolean }
  /** No camera (a simulator, some tablets). */
  | { kind: 'unavailable' };

/**
 * Gets a photo of the receipt through the system camera or photo picker: native UI we don't
 * maintain, and the library picker needs no photos permission on either platform.
 */
export async function pickReceiptPhoto(source: PhotoSource): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    // The recognizer wants every pixel of small print; the file stays in the app's cache.
    quality: 1,
    exif: false,
  };

  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: 'denied', canAskAgain: permission.canAskAgain };
    try {
      result = await ImagePicker.launchCameraAsync(options);
    } catch {
      return { kind: 'unavailable' };
    }
  } else {
    result = await ImagePicker.launchImageLibraryAsync(options);
  }

  const uri = result.canceled ? undefined : result.assets[0]?.uri;
  return uri ? { kind: 'picked', uri } : { kind: 'cancelled' };
}
