import { useLocalSearchParams } from 'expo-router';

import { BillEditorScope } from '@/features/bill-editor/context';
import { BillEditor } from '@/screens/bill';

export default function BillRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <BillEditorScope billId={id}>
      <BillEditor />
    </BillEditorScope>
  );
}
