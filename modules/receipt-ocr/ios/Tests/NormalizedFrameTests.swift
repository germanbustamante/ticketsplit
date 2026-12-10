import CoreGraphics
import XCTest

@testable import ReceiptOcrCore

final class NormalizedFrameTests: XCTestCase {
  func testFlipsVisionsBottomLeftOriginToTopLeft() {
    let frame = NormalizedFrame.fromVision(CGRect(x: 0.1, y: 0.7, width: 0.5, height: 0.1))

    XCTAssertEqual(frame!.x, 0.1, accuracy: 1e-9)
    XCTAssertEqual(frame!.y, 0.2, accuracy: 1e-9)
    XCTAssertEqual(frame!.width, 0.5, accuracy: 1e-9)
    XCTAssertEqual(frame!.height, 0.1, accuracy: 1e-9)
  }

  func testClipsABoxThatSpillsOverTheEdges() {
    let frame = NormalizedFrame.fromVision(CGRect(x: -0.1, y: 0.95, width: 1.3, height: 0.1))

    XCTAssertEqual(frame!.x, 0, accuracy: 1e-9)
    XCTAssertEqual(frame!.y, 0, accuracy: 1e-9)
    XCTAssertEqual(frame!.width, 1, accuracy: 1e-9)
    XCTAssertEqual(frame!.height, 0.05, accuracy: 1e-9)
  }

  func testDropsABoxOutsideTheImage() {
    XCTAssertNil(NormalizedFrame.fromVision(CGRect(x: 1.2, y: 0.5, width: 0.1, height: 0.1)))
    XCTAssertNil(NormalizedFrame.fromVision(CGRect(x: 0.2, y: 0.5, width: 0, height: 0.1)))
  }
}
