package com.germandebustamante.receiptocr

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/** A recognized line as JS receives it: `{ text, x, y, width, height }`. */
class TextLine : Record {
  @Field var text: String = ""
  @Field var x: Double = 0.0
  @Field var y: Double = 0.0
  @Field var width: Double = 0.0
  @Field var height: Double = 0.0

  companion object {
    fun of(text: String, frame: NormalizedFrame) = TextLine().apply {
      this.text = text
      x = frame.x
      y = frame.y
      width = frame.width
      height = frame.height
    }
  }
}
