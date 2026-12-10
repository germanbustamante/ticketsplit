package com.germandebustamante.receiptocr

/** A frame as fractions (0..1) of the image's width and height, origin top-left. */
data class NormalizedFrame(val x: Double, val y: Double, val width: Double, val height: Double) {
  companion object {
    /**
     * Normalizes a pixel box over an image of [imageWidth] x [imageHeight]. ML Kit can report boxes
     * slightly outside the image, so the box is clipped to it first; a box with nothing left
     * inside the image yields null.
     */
    fun of(left: Int, top: Int, right: Int, bottom: Int, imageWidth: Int, imageHeight: Int): NormalizedFrame? {
      if (imageWidth <= 0 || imageHeight <= 0) return null
      val l = left.coerceIn(0, imageWidth)
      val t = top.coerceIn(0, imageHeight)
      val r = right.coerceIn(0, imageWidth)
      val b = bottom.coerceIn(0, imageHeight)
      if (r <= l || b <= t) return null
      val w = imageWidth.toDouble()
      val h = imageHeight.toDouble()
      return NormalizedFrame(l / w, t / h, (r - l) / w, (b - t) / h)
    }
  }
}
