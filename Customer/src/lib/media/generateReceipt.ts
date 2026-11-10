// Customer/src/lib/media/generateReceipt.ts
import { Platform } from 'react-native';
import { RefObject } from 'react';
import { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

export const generateReceipt = async (
  ref: RefObject<View>,
  title = 'SwipeKlin Receipt',
): Promise<void> => {
  const uri = await captureRef(ref as any, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
  });

  // expo-sharing works on both iOS and Android.
  // It also requires the file to have a proper extension — captureRef's
  // tmpfile already includes `.png`.
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device');
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    dialogTitle: title,
    UTI: 'public.png', // iOS UTI for PNG
  });
};