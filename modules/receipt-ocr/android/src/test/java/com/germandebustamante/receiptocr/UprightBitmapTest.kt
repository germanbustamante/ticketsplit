package com.germandebustamante.receiptocr

import org.junit.Assert.assertEquals
import org.junit.Test

class UprightBitmapTest {
  @Test
  fun `keeps photos that are already small enough`() {
    assertEquals(1, UprightBitmap.sampleSize(width = 1500, height = 2000, target = 2048))
    assertEquals(1, UprightBitmap.sampleSize(width = 3000, height = 4000, target = 2048))
  }

  @Test
  fun `halves big photos while the long side stays above the target`() {
    assertEquals(2, UprightBitmap.sampleSize(width = 3072, height = 4096, target = 2048))
    assertEquals(4, UprightBitmap.sampleSize(width = 6000, height = 8192, target = 2048))
  }

  @Test
  fun `uses the long side whatever the orientation`() {
    assertEquals(2, UprightBitmap.sampleSize(width = 4096, height = 3072, target = 2048))
  }
}
