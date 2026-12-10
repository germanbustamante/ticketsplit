import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { TextLine } from './ReceiptOcr.types';

declare class ReceiptOcrModule extends NativeModule {
  recognize(uri: string): Promise<TextLine[]>;
}

// Optional: absent in Expo Go and on platforms the module doesn't cover yet, where scanning is
// offered as unavailable instead of crashing at import.
export default requireOptionalNativeModule<ReceiptOcrModule>('ReceiptOcr');
