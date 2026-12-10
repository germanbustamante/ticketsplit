package com.germandebustamante.receiptocr

import expo.modules.kotlin.exception.CodedException

internal class ImageUnreadableException(uri: String) :
  CodedException("ERR_IMAGE_UNREADABLE", "Couldn't read an image at $uri", null)

internal class RecognitionFailedException(cause: Throwable) :
  CodedException("ERR_RECOGNITION_FAILED", "Text recognition failed: ${cause.message}", cause)
