import { Color } from 'expo-router';
import { useMemo } from 'react';
import { Platform, useColorScheme, type ColorValue } from 'react-native';

type Scheme = 'light' | 'dark';

type Source = {
  /** Read lazily: on Android `Color.android.dynamic.*` resolves for the scheme current at access. */
  ios: () => ColorValue;
  android: (scheme: Scheme) => ColorValue;
  /** The web (the guest page) has no platform colours: an explicit light/dark pair. */
  web: Record<Scheme, string>;
};

const palette = {
  label: {
    ios: () => Color.ios.label,
    android: () => Color.android.dynamic.onSurface,
    web: { light: '#000000', dark: '#ffffff' },
  },
  secondaryLabel: {
    ios: () => Color.ios.secondaryLabel,
    android: () => Color.android.dynamic.onSurfaceVariant,
    web: { light: '#3c3c4399', dark: '#ebebf599' },
  },
  tertiaryLabel: {
    ios: () => Color.ios.tertiaryLabel,
    android: () => Color.android.dynamic.outline,
    web: { light: '#3c3c434d', dark: '#ebebf54d' },
  },
  placeholder: {
    ios: () => Color.ios.placeholderText,
    android: () => Color.android.dynamic.onSurfaceVariant,
    web: { light: '#3c3c434d', dark: '#ebebf54d' },
  },
  separator: {
    ios: () => Color.ios.separator,
    android: () => Color.android.dynamic.outlineVariant,
    web: { light: '#c6c6c8', dark: '#38383a' },
  },
  background: {
    ios: () => Color.ios.systemBackground,
    android: () => Color.android.dynamic.surface,
    web: { light: '#ffffff', dark: '#000000' },
  },
  groupedBackground: {
    ios: () => Color.ios.systemGroupedBackground,
    android: () => Color.android.dynamic.surfaceContainerLow,
    web: { light: '#f2f2f7', dark: '#000000' },
  },
  cell: {
    ios: () => Color.ios.secondarySystemGroupedBackground,
    android: () => Color.android.dynamic.surfaceContainerHigh,
    web: { light: '#ffffff', dark: '#1c1c1e' },
  },
  fill: {
    ios: () => Color.ios.tertiarySystemFill,
    android: () => Color.android.dynamic.surfaceContainerHighest,
    web: { light: '#7676801f', dark: '#7676803d' },
  },
  /** The accent: indigo on iOS (white text stays above 4.5:1), the dynamic primary on Android. */
  tint: {
    ios: () => Color.ios.systemIndigo,
    android: () => Color.android.dynamic.primary,
    web: { light: '#5856d6', dark: '#5e5ce6' },
  },
  onTint: {
    ios: () => '#ffffff',
    android: () => Color.android.dynamic.onPrimary,
    web: { light: '#ffffff', dark: '#ffffff' },
  },
  tintContainer: {
    ios: () => Color.ios.tertiarySystemFill,
    android: () => Color.android.dynamic.primaryContainer,
    web: { light: '#5856d61f', dark: '#5e5ce63d' },
  },
  onTintContainer: {
    ios: () => Color.ios.systemIndigo,
    android: () => Color.android.dynamic.onPrimaryContainer,
    web: { light: '#5856d6', dark: '#7d7aff' },
  },
  destructive: {
    ios: () => Color.ios.systemRed,
    android: () => Color.android.dynamic.error,
    web: { light: '#ff3b30', dark: '#ff453a' },
  },
  positive: {
    ios: () => Color.ios.systemGreen,
    // Material has no "success" role: a fixed green that keeps 4.5:1 on its surfaces.
    android: (scheme) => (scheme === 'dark' ? '#4ade80' : '#1b873f'),
    web: { light: '#248a3d', dark: '#30d158' },
  },
} as const satisfies Record<string, Source>;

export type ColorToken = keyof typeof palette;
export type Colors = Record<ColorToken, ColorValue>;

export function resolveColors(scheme: Scheme): Colors {
  const resolved = {} as Colors;
  for (const token of Object.keys(palette) as ColorToken[]) {
    const source: Source = palette[token];
    resolved[token] = Platform.select({
      ios: source.ios,
      android: () => source.android(scheme),
      default: () => source.web[scheme],
    })();
  }
  return resolved;
}

/**
 * The semantic colours for the current light/dark scheme. A hook, not a constant: Android's dynamic
 * colours are fixed when read, so they are read again when the scheme changes, and the React
 * Compiler sees the scheme as the dependency.
 */
export function useColors(): Colors {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return useMemo(() => resolveColors(scheme), [scheme]);
}

/**
 * Fixed colours for people's avatars: the same person keeps the same colour on every screen and on
 * both platforms, and each one carries white initials above 4.5:1 in light and dark mode.
 */
export const avatarPalette = [
  '#5856d6',
  '#c2410c',
  '#0f766e',
  '#b91c1c',
  '#1d4ed8',
  '#7e22ce',
  '#a16207',
  '#be185d',
] as const;

/**
 * Deliberately fixed: camera apps read a QR code as dark modules on a light ground, so it stays
 * black on white in dark mode too.
 */
export const qrColors = { modules: '#000000', ground: '#ffffff' } as const;
