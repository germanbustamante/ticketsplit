// swift-tools-version:5.9
// Runs the platform-independent core of the iOS module (Vision + ImageIO, no UIKit or Expo) with
// `swift test` on a Mac, against the fixture photos. CocoaPods builds the app; this is only tests.
import PackageDescription

let package = Package(
  name: "ReceiptOcrCore",
  platforms: [.macOS(.v13), .iOS(.v16)],
  targets: [
    .target(name: "ReceiptOcrCore", path: "ios/Core"),
    .testTarget(name: "ReceiptOcrCoreTests", dependencies: ["ReceiptOcrCore"], path: "ios/Tests"),
  ]
)
