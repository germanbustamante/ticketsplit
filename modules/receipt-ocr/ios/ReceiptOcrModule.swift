import ExpoModulesCore

/// Reads the text of a receipt photo on the device with Vision. The image never leaves the phone.
///
/// `recognize(uri)` returns one entry per text line Vision finds, with its frame normalized to 0..1
/// over the upright image (top-left origin): the same contract as the Android module.
public final class ReceiptOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReceiptOcr")

    AsyncFunction("recognize") { (uri: String) async throws -> [TextLine] in
      guard let image = UprightImage.load(uri) else {
        throw ImageUnreadableException(uri)
      }
      let lines: [RecognizedLine]
      do {
        lines = try await TextRecognizer.recognize(image)
      } catch {
        throw RecognitionFailedException(error.localizedDescription).causedBy(error)
      }
      return lines.map(TextLine.init)
    }
  }
}

struct TextLine: Record {
  @Field var text: String = ""
  @Field var x: Double = 0
  @Field var y: Double = 0
  @Field var width: Double = 0
  @Field var height: Double = 0

  init() {}

  init(_ line: RecognizedLine) {
    text = line.text
    x = line.frame.x
    y = line.frame.y
    width = line.frame.width
    height = line.frame.height
  }
}

final class ImageUnreadableException: GenericException<String> {
  override var code: String { "ERR_IMAGE_UNREADABLE" }
  override var reason: String { "Couldn't read an image at \(param)" }
}

final class RecognitionFailedException: GenericException<String> {
  override var code: String { "ERR_RECOGNITION_FAILED" }
  override var reason: String { "Text recognition failed: \(param)" }
}
