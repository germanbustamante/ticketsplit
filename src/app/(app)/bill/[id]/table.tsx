import { Stack, useLocalSearchParams } from 'expo-router';

import { BillEditorScope } from '@/features/bill-editor/context';
import { t } from '@/i18n';
import { TableScreen } from '@/screens/table';

export default function TableRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <BillEditorScope billId={id}>
      <Stack.Screen options={{ title: t.table.title }} />
      <TableScreen />
    </BillEditorScope>
  );
}
