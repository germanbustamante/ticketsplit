import { useLocalSearchParams } from 'expo-router';

import { BillEditorScope } from '@/features/bill-editor/context';
import { LineSheet } from '@/screens/line';

export default function LineRoute() {
  const { id, lineId } = useLocalSearchParams<{ id: string; lineId?: string }>();
  return (
    <BillEditorScope billId={id}>
      <LineSheet lineId={lineId} />
    </BillEditorScope>
  );
}
