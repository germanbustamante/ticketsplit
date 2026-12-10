import { Redirect, Stack, useLocalSearchParams } from 'expo-router';

import { OcrProbe } from '@/screens/dev/ocr-probe';

/**
 * Development only: runs the receipt-ocr module on an image already on the device and shows what
 * the parser makes of it; copies it as a receipt fixture (`src/domain/__fixtures__/receipts`). Open
 * with `ticketsplit:///dev/ocr`, then pick a photo, or pass `?uri=file:///…`.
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
