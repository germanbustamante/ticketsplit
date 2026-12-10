import CoreGraphics

/// A frame as fractions (0..1) of the upright image's width and height, origin top-left: the
/// convention the JS side and the Android module use.
public struct NormalizedFrame: Equatable {
  public let x: Double
  public let y: Double
  public let width: Double
  public let height: Double

  public init(x: Double, y: Double, width: Double, height: Double) {
    self.x = x
    self.y = y
    self.width = width
    self.height = height
  }

  /// Converts a Vision bounding box (normalized, origin bottom-left), clipped to the image; a box
  /// with nothing left inside the image yields nil.
  public static func fromVision(_ box: CGRect) -> NormalizedFrame? {
    let clipped = box.standardized.intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
    guard !clipped.isNull, clipped.width > 0, clipped.height > 0 else { return nil }
    return NormalizedFrame(
      x: Double(clipped.minX),
      y: Double(1 - clipped.maxY),
      width: Double(clipped.width),
      height: Double(clipped.height)
    )
  }
}
