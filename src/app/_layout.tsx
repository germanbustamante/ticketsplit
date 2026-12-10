import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  type ErrorBoundaryProps,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { analytics } from '@/features/analytics';
import { AppError } from '@/screens/app-error';

/** A screen that throws while rendering ends here: reported (TSA-25), with a way back. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => analytics.captureError(error, 'render'), [error]);
  return <AppError onRetry={() => void retry()} />;
}

/**
 * Two worlds share this root: the app (`(app)`, the host's bills on this phone) and the guest page
 * (`t/[code]`, a friend's browser). Each brings what it needs in its own layout or screen.
 */
export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="t/[code]" />
      </Stack>
    </ThemeProvider>
  );
}
