import XCTest

@testable import ReceiptOcrCore

/// Runs Vision on the fixture photos in `fixtures/` (drawn by `render-receipt.swift`).
final class TextRecognizerTests: XCTestCase {
  private func fixture(_ name: String) -> String {
    URL(fileURLWithPath: #filePath)
      .deletingLastPathComponent()  // Tests
      .deletingLastPathComponent()  // ios
      .deletingLastPathComponent()  // receipt-ocr
      .appendingPathComponent("fixtures/\(name)")
      .path
  }

  private func read(_ name: String) async throws -> [RecognizedLine] {
    let image = try XCTUnwrap(UprightImage.load("file://" + fixture(name)))
    return try await TextRecognizer.recognize(image)
  }

  func testReadsThePricesAndTheTotal() async throws {
    let texts = try await read("bar-la-esquina.jpg").map(\.text).joined(separator: "\n")

    for expected in ["CAÑAS", "SALMOREJO", "3,00", "9,80", "TOTAL", "28,80"] {
      XCTAssertTrue(texts.contains(expected), "\(expected) not in:\n\(texts)")
    }
  }

  func testFramesAreTopLeftNormalized() async throws {
    let lines = try await read("bar-la-esquina.jpg")
    let header = try XCTUnwrap(lines.first { $0.text.contains("BAR LA ESQUINA") })
    let total = try XCTUnwrap(lines.first { $0.text.contains("28,80") })

    XCTAssertLessThan(header.frame.y, total.frame.y, "the header is above the total")
    XCTAssertGreaterThan(total.frame.x, 0.5, "the total's amount is on the right")
    for line in lines {
      XCTAssertTrue((0...1).contains(line.frame.x) && (0...1).contains(line.frame.y))
      XCTAssertLessThanOrEqual(line.frame.x + line.frame.width, 1 + 1e-9)
      XCTAssertLessThanOrEqual(line.frame.y + line.frame.height, 1 + 1e-9)
    }
  }

  func testAppliesTheExifOrientation() async throws {
    let upright = try await read("bar-la-esquina.jpg")
    let rotated = try await read("bar-la-esquina-exif-rotated.jpg")
    let header = try XCTUnwrap(rotated.first { $0.text.contains("BAR LA ESQUINA") })
    let total = try XCTUnwrap(rotated.first { $0.text.contains("28,80") })

    XCTAssertLessThan(header.frame.y, total.frame.y)
    XCTAssertEqual(rotated.count, upright.count)
  }

  func testRejectsWhatIsNotAReadableFile() {
    XCTAssertNil(UprightImage.load("file:///nonexistent/receipt.jpg"))
    XCTAssertNil(UprightImage.load("https://example.com/receipt.jpg"))
  }
}
