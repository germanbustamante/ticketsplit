import CoreGraphics
import Foundation
import ImageIO

/// Decodes a photo as the user sees it: EXIF orientation applied (cameras store most photos
/// sideways and only flag it), and scaled down when it is far bigger than recognition needs.
public enum UprightImage {
  /// Vision reads receipt print well at this size; a 12 MP photo (4032 px) passes untouched.
  public static let maxLongSide = 4096

  /// `uri` is a `file://` URL or an absolute path.
  public static func load(_ uri: String) -> CGImage? {
    guard let url = fileURL(uri), let source = CGImageSourceCreateWithURL(url as CFURL, nil) else {
      return nil
    }
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: maxLongSide,
      kCGImageSourceShouldCacheImmediately: true,
    ]
    return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
  }

  static func fileURL(_ uri: String) -> URL? {
    if uri.hasPrefix("/") { return URL(fileURLWithPath: uri) }
    guard let url = URL(string: uri), url.isFileURL else { return nil }
    return url
  }
}
