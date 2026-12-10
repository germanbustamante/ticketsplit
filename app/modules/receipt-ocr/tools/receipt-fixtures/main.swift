// Builds the receipt fixtures of app/src/domain/__fixtures__/receipts with Vision, the engine the
// iOS app runs, so what the parser is measured on is real OCR output, noise included.
//
//   swift run receipt-fixtures capture <photo.jpg> <fixture.json>
//       Reads a real receipt photo into a new fixture. Fill in its "expected" by hand, from the paper.
//   swift run receipt-fixtures synthesize <fixture.json>...
//       Renders each synthetic fixture's "render" rows as a photo-like image and stores what Vision
//       reads of it in "ocr". "expected" is never touched: it is the truth, written by a person.
import AppKit
import Foundation
import ReceiptOcrCore

func fail(_ message: String) -> Never {
  FileHandle.standardError.write(Data((message + "\n").utf8))
  exit(1)
}

func ocrJSON(_ lines: [RecognizedLine]) -> [[String: Any]] {
  // Four decimals: a tenth of a pixel on a 2000 px photo; keeps the files diffable.
  func round4(_ value: Double) -> Double { (value * 10_000).rounded() / 10_000 }
  return lines.map {
    [
      "text": $0.text, "x": round4($0.frame.x), "y": round4($0.frame.y),
      "width": round4($0.frame.width), "height": round4($0.frame.height),
    ]
  }
}

func readJSON(_ path: String) -> [String: Any] {
  guard let data = FileManager.default.contents(atPath: path),
    let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
  else { fail("Can't read \(path)") }
  return object
}

func writeJSON(_ object: [String: Any], _ path: String) {
  let data = try! JSONSerialization.data(
    withJSONObject: object, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes])
  try! (data + Data("\n".utf8)).write(to: URL(fileURLWithPath: path))
}

func recognize(_ image: CGImage) -> [RecognizedLine] {
  let done = DispatchSemaphore(value: 0)
  var result: Result<[RecognizedLine], Error>!
  Task {
    do { result = .success(try await TextRecognizer.recognize(image)) } catch { result = .failure(error) }
    done.signal()
  }
  done.wait()
  switch result! {
  case .success(let lines): return lines
  case .failure(let error): fail("Vision failed: \(error)")
  }
}

/// Draws the rows as a thermal receipt: monospaced, the price column flush right, on white paper
/// that sits tilted on a grey table when `rotationDegrees` is set, as in a hand-held photo.
func render(_ spec: [String: Any]) -> CGImage {
  guard let rows = spec["rows"] as? [[String]] else { fail("render.rows missing") }
  let width = spec["width"] as? Int ?? 900
  let fontSize = CGFloat(spec["fontSize"] as? Double ?? 30)
  let lineHeight = Int(fontSize * 1.85)
  let margin = 60
  let rotation = CGFloat(spec["rotationDegrees"] as? Double ?? 0) * .pi / 180
  let font = NSFont(name: spec["font"] as? String ?? "Menlo", size: fontSize)!
  let attrs: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: NSColor.black]

  let height = margin * 2 + rows.count * lineHeight
  let paper = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
    samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
    bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: paper)
  NSColor.white.setFill()
  NSRect(x: 0, y: 0, width: width, height: height).fill()
  for (i, row) in rows.enumerated() {
    let y = CGFloat(height - margin - (i + 1) * lineHeight)
    if let left = row.first { (left as NSString).draw(at: NSPoint(x: CGFloat(margin), y: y), withAttributes: attrs) }
    if row.count > 1 {
      let right = row[1] as NSString
      let x = CGFloat(width - margin) - right.size(withAttributes: attrs).width
      right.draw(at: NSPoint(x: x, y: y), withAttributes: attrs)
    }
  }
  NSGraphicsContext.restoreGraphicsState()
  let upright = paper.cgImage!
  guard rotation != 0 else { return upright }

  // The tilted paper on a grey background big enough to hold it.
  let w = CGFloat(width), h = CGFloat(height)
  let canvasW = Int(abs(w * cos(rotation)) + abs(h * sin(rotation))) + 2 * margin
  let canvasH = Int(abs(w * sin(rotation)) + abs(h * cos(rotation))) + 2 * margin
  let ctx = CGContext(
    data: nil, width: canvasW, height: canvasH, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.setFillColor(gray: 0.55, alpha: 1)
  ctx.fill(CGRect(x: 0, y: 0, width: canvasW, height: canvasH))
  ctx.translateBy(x: CGFloat(canvasW) / 2, y: CGFloat(canvasH) / 2)
  ctx.rotate(by: rotation)
  ctx.draw(upright, in: CGRect(x: -w / 2, y: -h / 2, width: w, height: h))
  return ctx.makeImage()!
}

let args = Array(CommandLine.arguments.dropFirst())
switch args.first {
case "capture":
  guard args.count == 3 else { fail("usage: receipt-fixtures capture <photo> <fixture.json>") }
  guard let image = UprightImage.load(args[1]) else { fail("Can't read an image at \(args[1])") }
  writeJSON(
    [
      "source": "real", "engine": "vision",
      "note": "Where it is from (kind of place, city, printer). Personal data removed.",
      "expected": ["printedTotalCents": NSNull(), "lines": [] as [Any]],
      "ocr": ocrJSON(recognize(image)),
    ], args[2])
  print("Wrote \(args[2]): fill in \"expected\" from the paper receipt.")
case "synthesize":
  guard args.count > 1 else { fail("usage: receipt-fixtures synthesize <fixture.json>...") }
  for path in args.dropFirst() {
    var fixture = readJSON(path)
    guard let spec = fixture["render"] as? [String: Any] else { fail("\(path) has no \"render\"") }
    fixture["ocr"] = ocrJSON(recognize(render(spec)))
    writeJSON(fixture, path)
    print("Read \((fixture["ocr"] as! [Any]).count) lines into \(path)")
  }
default:
  fail("usage: receipt-fixtures capture <photo> <fixture.json> | synthesize <fixture.json>...")
}
