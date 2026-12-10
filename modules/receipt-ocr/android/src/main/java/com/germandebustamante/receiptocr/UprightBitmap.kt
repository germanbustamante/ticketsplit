package com.germandebustamante.receiptocr

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import java.io.File
import java.io.InputStream

/**
 * Decodes a photo as the user sees it: EXIF rotation applied (cameras store most photos sideways
 * and only flag it), and downsampled when it is far bigger than recognition needs.
 */
internal object UprightBitmap {
  /** ML Kit wants characters of 16+ px; a receipt fills the photo, so ~2000 px is plenty. */
  const val TARGET_LONG_SIDE = 2048

  fun load(context: Context, uri: String): Bitmap? {
    val open: () -> InputStream? = { open(context, uri) }

    // A bounds-only decode returns null by design; the size lands in the options.
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    (open() ?: return null).use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

    val options = BitmapFactory.Options().apply {
      inSampleSize = sampleSize(bounds.outWidth, bounds.outHeight, TARGET_LONG_SIDE)
    }
    val decoded = open()?.use { BitmapFactory.decodeStream(it, null, options) } ?: return null
    val degrees = open()?.use { ExifInterface(it).rotationDegrees } ?: 0
    if (degrees == 0) return decoded

    val matrix = Matrix().apply { postRotate(degrees.toFloat()) }
    val rotated = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    if (rotated !== decoded) decoded.recycle()
    return rotated
  }

  /**
   * The largest power of two that keeps the long side at or above [target]: BitmapFactory only
   * downsamples by powers of two, and going under the target would lose small print.
   */
  fun sampleSize(width: Int, height: Int, target: Int): Int {
    val longSide = maxOf(width, height)
    var sample = 1
    while (longSide / (sample * 2) >= target) sample *= 2
    return sample
  }

  private fun open(context: Context, uri: String): InputStream? =
    if (uri.startsWith("/")) {
      File(uri).takeIf { it.canRead() }?.inputStream()
    } else {
      // Handles both file:// (camera and picker caches) and content:// (gallery) URIs.
      runCatching { context.contentResolver.openInputStream(Uri.parse(uri)) }.getOrNull()
    }
}
