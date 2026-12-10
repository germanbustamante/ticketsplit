import { Redirect, useLocalSearchParams } from 'expo-router';

import { ScanReview } from '@/screens/scan';

/** `/scan?uri=file:///…`: the photo just taken or picked, read and reviewed before the split. */
export default function ScanRoute() {
  const { uri } = useLocalSearchParams<{ uri?: string }>();
  if (!uri) return <Redirect href="/" />;
  // Keyed by the photo, so a new one never shows the previous reading.
  return <ScanReview key={uri} uri={uri} />;
}
