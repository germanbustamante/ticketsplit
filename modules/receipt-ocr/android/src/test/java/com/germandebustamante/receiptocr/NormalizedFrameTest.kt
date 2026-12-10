package com.germandebustamante.receiptocr

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class NormalizedFrameTest {
  @Test
  fun `normalizes a box inside the image`() {
    val frame = NormalizedFrame.of(left = 100, top = 50, right = 300, bottom = 100, imageWidth = 1000, imageHeight = 500)

    assertEquals(NormalizedFrame(x = 0.1, y = 0.1, width = 0.2, height = 0.1), frame)
  }

  @Test
  fun `clips a box that spills over the edges`() {
    val frame = NormalizedFrame.of(left = -20, top = 480, right = 1100, bottom = 520, imageWidth = 1000, imageHeight = 500)

    assertEquals(NormalizedFrame(x = 0.0, y = 0.96, width = 1.0, height = 0.04), frame)
  }

  @Test
  fun `drops a box with nothing inside the image`() {
    assertNull(NormalizedFrame.of(left = 1200, top = 10, right = 1300, bottom = 20, imageWidth = 1000, imageHeight = 500))
    assertNull(NormalizedFrame.of(left = 10, top = 10, right = 10, bottom = 20, imageWidth = 1000, imageHeight = 500))
  }

  @Test
  fun `drops everything for an empty image`() {
    assertNull(NormalizedFrame.of(left = 0, top = 0, right = 10, bottom = 10, imageWidth = 0, imageHeight = 0))
  }
}
