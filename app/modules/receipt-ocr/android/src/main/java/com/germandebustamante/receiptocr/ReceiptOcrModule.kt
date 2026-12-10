package com.germandebustamante.receiptocr

import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

/**
 * Reads the text of a receipt photo on the device with ML Kit. The image never leaves the phone.
 *
 * `recognize(uri)` returns one entry per text line ML Kit finds, with its frame normalized to 0..1
 * over the upright image (top-left origin), the shape the JS receipt parser groups into rows.
 */
class ReceiptOcrModule : Module() {
  private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

  override fun definition() = ModuleDefinition {
    Name("ReceiptOcr")

    AsyncFunction("recognize") Coroutine { uri: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val bitmap = withContext(Dispatchers.IO) { UprightBitmap.load(context, uri) }
        ?: throw ImageUnreadableException(uri)
      try {
        val text = try {
          recognizer.process(InputImage.fromBitmap(bitmap, 0)).await()
        } catch (cause: Exception) {
          throw RecognitionFailedException(cause)
        }
        text.textBlocks.flatMap { it.lines }.mapNotNull { line ->
          val box = line.boundingBox ?: return@mapNotNull null
          NormalizedFrame.of(box.left, box.top, box.right, box.bottom, bitmap.width, bitmap.height)
            ?.let { TextLine.of(line.text, it) }
        }
      } finally {
        bitmap.recycle()
      }
    }

    OnDestroy {
      recognizer.close()
    }
  }
}
