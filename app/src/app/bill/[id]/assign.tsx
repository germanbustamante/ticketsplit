import { Stack, useLocalSearchParams } from 'expo-router';

import { BillEditorScope } from '@/features/bill-editor/context';
import { t } from '@/i18n';
import { Assign } from '@/screens/assign';

export default function AssignRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <BillEditorScope billId={id}>
      <Stack.Screen options={{ title: t.assign.title }} />
      <Assign />
    </BillEditorScope>
  );
}
