// Developer tool, never reached in release builds: its copy stays out of src/i18n on purpose.
import { recognize, type TextLine } from '@modules/receipt-ocr';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { formatCents } from '@ticketsplit/split-core';
import { groupIntoRows, parseReceipt, type ParsedReceipt } from '@/domain/receipt-parser';
import { pickReceiptPhoto } from '@/features/scan/pick-receipt-photo';
import { spacing } from '@/theme';

type State =
  | { kind: 'idle' }
  | { kind: 'reading' }
  | { kind: 'done'; lines: TextLine[]; rows: string[]; receipt: ParsedReceipt; ms: number }
  | { kind: 'failed'; message: string };

const money = (cents: number | null) => (cents == null ? '—' : formatCents(cents));

/**
 * A new entry for src/domain/__fixtures__/receipts: this engine's OCR output, and the parser's
 * reading as a draft of "expected", to be corrected against the paper receipt before committing.
 */
function asFixture(lines: TextLine[], receipt: ParsedReceipt): string {
  const fixture = {
    engine: Platform.OS === 'ios' ? 'vision' : 'mlkit',
    expected: {
      lines: receipt.lines.map(({ description, quantity, totalCents }) => ({
        description,
        quantity,
        totalCents,
      })),
      printedTotalCents: receipt.printedTotalCents,
    },
    note: 'Where it is from (kind of place, city, printer). Personal data removed.',
    ocr: lines,
    source: 'real',
  };
  return `${JSON.stringify(fixture, null, 2)}\n`;
}

export function OcrProbe({ uri }: { uri?: string }) {
  // Keyed by uri in the route, so a new image starts a fresh probe.
  const [state, setState] = useState<State>(uri ? { kind: 'reading' } : { kind: 'idle' });

  useEffect(() => {
    if (!uri) return;
    let cancelled = false;
    const started = Date.now();
    recognize(uri).then(
      (lines) => {
        if (cancelled) return;
        const rows = groupIntoRows(lines);
        setState({
          kind: 'done',
          lines,
          rows,
          receipt: parseReceipt(rows),
          ms: Date.now() - started,
        });
      },
      (error: { code?: string; message?: string }) => {
        if (!cancelled) setState({ kind: 'failed', message: `${error.code}: ${error.message}` });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [uri]);

  return (
    <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
      <ThemedText variant="caption" selectable>
        {uri ?? 'Pick a photo, or pass ?uri=file:///… to read an image'}
      </ThemedText>
      <Button
        title="Pick a photo"
        variant="secondary"
        size="sm"
        onPress={async () => {
          const result = await pickReceiptPhoto('library');
          if (result.kind === 'picked') router.setParams({ uri: result.uri });
        }}
      />
      {state.kind === 'reading' && <ThemedText testID="ocr-status">Reading…</ThemedText>}
      {state.kind === 'failed' && <ThemedText testID="ocr-status">{state.message}</ThemedText>}
      {state.kind === 'done' && (
        <>
          <ThemedText testID="ocr-status">
            {`Read ${state.lines.length} text lines in ${state.ms} ms`}
          </ThemedText>
          <Button
            title="Copy as fixture"
            variant="secondary"
            size="sm"
            testID="ocr-copy-fixture"
            onPress={() => Clipboard.setStringAsync(asFixture(state.lines, state.receipt))}
          />
          <View style={styles.section}>
            <ThemedText variant="headline">Parsed lines</ThemedText>
            {state.receipt.lines.map((line, i) => (
              <ThemedText key={i} testID={`ocr-line-${i}`}>
                {`${line.quantity} × ${line.description}  ${money(line.totalCents)}`}
              </ThemedText>
            ))}
            <ThemedText testID="ocr-total">{`Printed total ${money(state.receipt.printedTotalCents)}`}</ThemedText>
            <ThemedText testID="ocr-mismatch">{`Mismatch ${money(state.receipt.mismatchCents)}`}</ThemedText>
          </View>
          <View style={styles.section}>
            <ThemedText variant="headline">Rows</ThemedText>
            {state.rows.map((row, i) => (
              <ThemedText key={i} variant="subhead">
                {row}
              </ThemedText>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md },
  section: { gap: spacing.xs },
});
