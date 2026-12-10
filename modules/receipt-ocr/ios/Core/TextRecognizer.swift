import CoreGraphics
import Foundation
import Vision

/// A line of text and where it sits in the upright image.
public struct RecognizedLine: Equatable {
  public let text: String
  public let frame: NormalizedFrame
}

public enum TextRecognizer {
  /// Reads the text lines of an upright image with Vision on the device, off the calling thread.
  public static func recognize(_ image: CGImage) async throws -> [RecognizedLine] {
    try await withCheckedThrowingContinuation { continuation in
      DispatchQueue.global(qos: .userInitiated).async {
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.recognitionLanguages = ["es-ES", "en-US"]
        // Language correction helps the dish names more than it hurts the prices.
        request.usesLanguageCorrection = true
        do {
          try VNImageRequestHandler(cgImage: image, orientation: .up).perform([request])
          let lines = (request.results ?? []).compactMap { observation -> RecognizedLine? in
            guard
              let text = observation.topCandidates(1).first?.string,
              let frame = NormalizedFrame.fromVision(observation.boundingBox)
            else { return nil }
            return RecognizedLine(text: text, frame: frame)
          }
          continuation.resume(returning: lines)
        } catch {
          continuation.resume(throwing: error)
        }
      }
    }
  }
}
