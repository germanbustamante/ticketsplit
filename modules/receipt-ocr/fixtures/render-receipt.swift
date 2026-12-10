// Regenerate: swift modules/receipt-ocr/fixtures/render-receipt.swift modules/receipt-ocr/fixtures
// Renders a synthetic Spanish bar receipt as a JPEG, upright and stored sideways with EXIF orientation 6.
import AppKit
import ImageIO
import UniformTypeIdentifiers

let out = CommandLine.arguments[1]
let rows: [(String, String)] = [
  ("BAR LA ESQUINA", ""), ("C/ Feria 12, Sevilla", ""), ("Mesa 4      10/12/2026 21:40", ""), ("", ""),
  ("2 CAÑAS", "3,00"), ("1 TINTO DE VERANO", "2,50"), ("1 SALMOREJO", "6,50"),
  ("2 PAVIAS DE BACALAO", "7,00"), ("1 SOLOMILLO AL WHISKY", "9,80"), ("", ""),
  ("TOTAL", "28,80"), ("IVA 10% INCLUIDO", ""), ("GRACIAS POR SU VISITA", ""),
]
let width = 900, lineHeight = 56, margin = 60
let height = margin * 2 + rows.count * lineHeight
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
  samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor.white.setFill(); NSRect(x: 0, y: 0, width: width, height: height).fill()
let attrs: [NSAttributedString.Key: Any] = [.font: NSFont(name: "Menlo", size: 30)!, .foregroundColor: NSColor.black]
for (i, row) in rows.enumerated() {
  let y = CGFloat(height - margin - (i + 1) * lineHeight)
  (row.0 as NSString).draw(at: NSPoint(x: CGFloat(margin), y: y), withAttributes: attrs)
  let price = row.1 as NSString
  price.draw(at: NSPoint(x: CGFloat(width - margin) - price.size(withAttributes: attrs).width, y: y), withAttributes: attrs)
}
NSGraphicsContext.restoreGraphicsState()
let upright = rep.cgImage!

func write(_ image: CGImage, _ name: String, orientation: Int) {
  let url = URL(fileURLWithPath: out).appendingPathComponent(name) as CFURL
  let dest = CGImageDestinationCreateWithURL(url, UTType.jpeg.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, image, [kCGImagePropertyOrientation: orientation, kCGImagePropertyTIFFDictionary: [kCGImagePropertyTIFFOrientation: orientation], kCGImageDestinationLossyCompressionQuality: 0.9] as CFDictionary)
  CGImageDestinationFinalize(dest)
}
write(upright, "bar-la-esquina.jpg", orientation: 1)

// Sideways pixels (rotated 90° counter-clockwise); orientation 6 tells viewers to turn it back.
let ctx = CGContext(data: nil, width: height, height: width, bitsPerComponent: 8, bytesPerRow: 0,
  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.translateBy(x: CGFloat(height), y: 0)
ctx.rotate(by: .pi / 2)
ctx.draw(upright, in: CGRect(x: 0, y: 0, width: width, height: height))
write(ctx.makeImage()!, "bar-la-esquina-exif-rotated.jpg", orientation: 6)
