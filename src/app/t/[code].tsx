import { Stack, useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';
import { GuestScreen } from '@/screens/guest';

/** `/t/<code>`: what the table's QR opens, in the guest's browser. */
export default function GuestRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t.appName }} />
      <GuestScreen code={code} />
    </>
  );
}
