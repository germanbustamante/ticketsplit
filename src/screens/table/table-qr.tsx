import { StyleSheet, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { t } from '@/i18n';
import { qrColors, radius, spacing } from '@/theme';

/** As large as the screen allows, up to where a phone across the table still reads it easily. */
const MAX_SIZE = 280;

/** The table's link as a QR code, black on white whatever the theme. */
export function TableQr({ link }: { link: string }) {
  const { width } = useWindowDimensions();
  const size = Math.min(MAX_SIZE, width - spacing.xxl * 2);
  return (
    <View
      style={styles.ground}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.table.qrLabel}
      testID="table-qr"
    >
      {/* M: 15 % of the code can be scratched or glared and it still reads; the link is short. */}
      <QRCode
        value={link}
        size={size}
        ecl="M"
        color={qrColors.modules}
        backgroundColor={qrColors.ground}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ground: {
    alignSelf: 'center',
    // The quiet zone scanners need around the code.
    padding: spacing.md,
    backgroundColor: qrColors.ground,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
});
