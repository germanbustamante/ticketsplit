// swift-tools-version:5.9
// Runs the platform-independent core of the iOS module (Vision + ImageIO, no UIKit or Expo) with
// `swift test` on a Mac, against the fixture photos, and builds the parser's receipt fixtures.
// CocoaPods builds the app; nothing here ships in it.
import PackageDescription

let package = Package(
  name: "ReceiptOcrCore",
  platforms: [.macOS(.v13), .iOS(.v16)],
  targets: [
    .target(name: "ReceiptOcrCore", path: "ios/Core"),
    .testTarget(name: "ReceiptOcrCoreTests", dependencies: ["ReceiptOcrCore"], path: "ios/Tests"),
    // macOS-only tool that builds the parser's receipt fixtures with Vision (see its main.swift).
    .executableTarget(
      name: "receipt-fixtures", dependencies: ["ReceiptOcrCore"], path: "tools/receipt-fixtures"),
  ]
)
