import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { DataProvider } from '@/data/data-provider';
import { useColors } from '@/theme';

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = useColors();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <DataProvider>
        <Stack
          screenOptions={{
            headerLargeTitle: true,
            headerShadowVisible: false,
            headerLargeTitleShadowVisible: false,
            headerTintColor: colors.tint as string,
            headerStyle: {
              backgroundColor: colors.groupedBackground as string,
            },
            contentStyle: { backgroundColor: colors.groupedBackground },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'TicketSplit' }} />
        </Stack>
      </DataProvider>
    </ThemeProvider>
  );
}
