import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { BillSummary } from '@/data/bill-repository';
import { useBillRepository } from '@/data/data-provider';

/** The saved bills, read again every time the screen comes into focus (after editing one). */
export function useBillSummaries() {
  const repository = useBillRepository();
  const [bills, setBills] = useState<BillSummary[] | null>(null);

  const reload = useCallback(async () => {
    setBills(await repository.list());
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { bills, reload };
}
