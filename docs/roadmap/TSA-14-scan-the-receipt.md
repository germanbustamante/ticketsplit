# TSA-14: Scan the receipt

The receipt is read on the device by our own Expo module (`app/modules/receipt-ocr`): ML Kit Text
Recognition on Android (`TSA-15`), Vision on iOS (`TSA-16`), returning text blocks with their frames,
which `groupIntoRows` and `parseReceipt` (`TSA-4`) turn into lines. `TSA-17` is the camera and the
review of what was read; `TSA-18` a test set of real Spanish receipts. Images never leave the phone.
