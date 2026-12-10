import { StyleSheet, View } from 'react-native';

import { avatarPalette, radius } from '@/theme';

import { ThemedText } from './themed-text';

/** "Ana María" → "AM", "luis" → "L". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0]!.toLocaleUpperCase('es-ES'))
    .join('');
}

const SIZES = { sm: 28, md: 40 } as const;

export type AvatarProps = {
  name: string;
  /** The person's position in the bill, so their colour is the same on every screen. */
  colorIndex: number;
  size?: keyof typeof SIZES;
};

export function Avatar({ name, colorIndex, size = 'md' }: AvatarProps) {
  const side = SIZES[size];
  const backgroundColor = avatarPalette[Math.abs(colorIndex) % avatarPalette.length];
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: side, height: side, backgroundColor }]}
    >
      <ThemedText
        variant={size === 'sm' ? 'caption' : 'headline'}
        style={styles.initials}
        maxFontSizeMultiplier={1.2}
      >
        {initials(name)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  // Fixed white: every avatar colour is chosen to carry it above 4.5:1.
  initials: { color: '#ffffff', fontWeight: '600' },
});
