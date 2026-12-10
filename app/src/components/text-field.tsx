import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { minTouchTarget, textStyles, useColors } from '@/theme';

export type TextFieldRef = ComponentRef<typeof TextInput>;

/** A plain text input in the type ramp's body style, for use inside grouped rows. */
export function TextField({ ref, style, ...props }: TextInputProps & { ref?: Ref<TextFieldRef> }) {
  const colors = useColors();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.placeholder}
      selectionColor={colors.tint}
      style={[textStyles.body, styles.input, { color: colors.label }, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  // Padding comes from the row; the input fills it so the whole row is the tap target.
  // Android's EditText pads its text; zero it so typed text lines up with the row's other text.
  input: { flex: 1, minHeight: minTouchTarget - 16, paddingVertical: 0, paddingHorizontal: 0 },
});
