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

import { DataProvider } from '@/data/data-provider';
import { analytics } from '@/features/analytics';
import { BillEditorsProvider } from '@/features/bill-editor/context';
import { t } from '@/i18n';
import { AppError } from '@/screens/app-error';
import { useColors } from '@/theme';

/** A screen that throws while rendering ends here: reported (TSA-25), with a way back. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => analytics.captureError(error, 'render'), [error]);
  return <AppError onRetry={() => void retry()} />;
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = useColors();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <DataProvider>
        <BillEditorsProvider>
          <Stack
            screenOptions={{
              headerLargeTitle: true,
              headerShadowVisible: false,
              headerLargeTitleShadowVisible: false,
              headerTintColor: colors.tint as string,
              headerTitleStyle: { color: colors.label as string },
              headerLargeTitleStyle: { color: colors.label as string },
              headerStyle: {
                backgroundColor: colors.groupedBackground as string,
              },
              contentStyle: { backgroundColor: colors.groupedBackground },
            }}
          >
            <Stack.Screen name="index" options={{ title: t.appName }} />
            <Stack.Screen name="scan" options={{ title: t.scan.title, headerLargeTitle: false }} />
            <Stack.Screen name="bill/[id]/index" options={{ title: '', headerLargeTitle: false }} />
            <Stack.Screen name="bill/[id]/assign" options={{ headerLargeTitle: false }} />
            <Stack.Screen name="bill/[id]/summary" options={{ headerLargeTitle: false }} />
            <Stack.Screen name="bill/[id]/table" options={{ headerLargeTitle: false }} />
            <Stack.Screen
              name="bill/[id]/line"
              options={{
                presentation: 'formSheet',
                sheetAllowedDetents: 'fitToContents',
                sheetGrabberVisible: true,
                headerShown: false,
              }}
            />
          </Stack>
        </BillEditorsProvider>
      </DataProvider>
    </ThemeProvider>
  );
}
