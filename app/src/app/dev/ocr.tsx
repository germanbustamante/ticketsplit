import { Redirect, Stack, useLocalSearchParams } from 'expo-router';

import { OcrProbe } from '@/screens/dev/ocr-probe';

/**
 * Development only: runs the receipt-ocr module on an image already on the device and shows what
 * the parser makes of it. Open with `ticketsplit:///dev/ocr?uri=file:///…`.
 */
export default function OcrProbeRoute() {
  const { uri } = useLocalSearchParams<{ uri?: string }>();
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <>
      <Stack.Screen options={{ title: 'OCR probe', headerLargeTitle: false }} />
      <OcrProbe key={uri} uri={uri} />
    </>
  );
}
