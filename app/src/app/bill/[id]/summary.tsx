import { Stack, useLocalSearchParams } from 'expo-router';

import { BillEditorScope } from '@/features/bill-editor/context';
import { t } from '@/i18n';
import { Summary } from '@/screens/summary';

export default function SummaryRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <BillEditorScope billId={id}>
      <Stack.Screen options={{ title: t.summary.title }} />
      <Summary />
    </BillEditorScope>
  );
}
