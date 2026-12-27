import AppKit
import Foundation

let size: CGFloat = 1024
let outputPath = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icon_1024.png"

let image = NSImage(size: NSSize(width: size, height: size))
image.lockFocus()

guard let ctx = NSGraphicsContext.current?.cgContext else {
    fatalError("Failed to get graphics context")
}

// Rounded squircle clip
let inset: CGFloat = 72
let rect = CGRect(x: inset, y: inset, width: size - inset * 2, height: size - inset * 2)
let radius: CGFloat = 200
let path = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
ctx.saveGState()
ctx.addPath(path)
ctx.clip()

let cs = CGColorSpaceCreateDeviceRGB()

// Pastel sky gradient
let skyColors = [
    NSColor(calibratedRed: 0.99, green: 0.85, blue: 0.92, alpha: 1).cgColor,
    NSColor(calibratedRed: 0.82, green: 0.77, blue: 0.95, alpha: 1).cgColor,
    NSColor(calibratedRed: 0.71, green: 0.87, blue: 0.96, alpha: 1).cgColor,
] as CFArray
if let grad = CGGradient(colorsSpace: cs, colors: skyColors, locations: [0.0, 0.55, 1.0]) {
    ctx.drawLinearGradient(grad, start: CGPoint(x: size * 0.1, y: size), end: CGPoint(x: size * 0.9, y: 0), options: [])
}

// Glowing sun halo
let sunCenter = CGPoint(x: size * 0.68, y: size * 0.66)
let haloColors = [
    NSColor(calibratedRed: 1.0, green: 0.97, blue: 0.86, alpha: 0.98).cgColor,
    NSColor(calibratedRed: 1.0, green: 0.82, blue: 0.74, alpha: 0.45).cgColor,
    NSColor(calibratedRed: 1.0, green: 0.82, blue: 0.74, alpha: 0.0).cgColor,
] as CFArray
if let halo = CGGradient(colorsSpace: cs, colors: haloColors, locations: [0.0, 0.42, 1.0]) {
    ctx.drawRadialGradient(halo, startCenter: sunCenter, startRadius: 10, endCenter: sunCenter, endRadius: 280, options: [])
}
ctx.setFillColor(NSColor(calibratedRed: 1.0, green: 0.97, blue: 0.85, alpha: 0.96).cgColor)
ctx.fillEllipse(in: CGRect(x: sunCenter.x - 86, y: sunCenter.y - 86, width: 172, height: 172))

// Distant lavender mountain ridge
let m1 = CGMutablePath()
m1.move(to: CGPoint(x: 0, y: 0))
m1.addLine(to: CGPoint(x: 0, y: size * 0.36))
m1.addQuadCurve(to: CGPoint(x: size * 0.42, y: size * 0.44), control: CGPoint(x: size * 0.22, y: size * 0.56))
m1.addQuadCurve(to: CGPoint(x: size, y: size * 0.42), control: CGPoint(x: size * 0.72, y: size * 0.62))
m1.addLine(to: CGPoint(x: size, y: 0))
m1.closeSubpath()
ctx.addPath(m1)
ctx.setFillColor(NSColor(calibratedRed: 0.78, green: 0.72, blue: 0.91, alpha: 0.9).cgColor)
ctx.fillPath()

// Mid blush ridge
let m2 = CGMutablePath()
m2.move(to: CGPoint(x: 0, y: 0))
m2.addLine(to: CGPoint(x: 0, y: size * 0.31))
m2.addQuadCurve(to: CGPoint(x: size * 0.56, y: size * 0.35), control: CGPoint(x: size * 0.3, y: size * 0.46))
m2.addQuadCurve(to: CGPoint(x: size, y: size * 0.32), control: CGPoint(x: size * 0.78, y: size * 0.26))
m2.addLine(to: CGPoint(x: size, y: 0))
m2.closeSubpath()
ctx.addPath(m2)
ctx.setFillColor(NSColor(calibratedRed: 0.91, green: 0.73, blue: 0.83, alpha: 0.92).cgColor)
ctx.fillPath()

// Foreground mint hill
let m3 = CGMutablePath()
m3.move(to: CGPoint(x: 0, y: 0))
m3.addLine(to: CGPoint(x: 0, y: size * 0.25))
m3.addQuadCurve(to: CGPoint(x: size * 0.5, y: size * 0.22), control: CGPoint(x: size * 0.24, y: size * 0.34))
m3.addQuadCurve(to: CGPoint(x: size, y: size * 0.27), control: CGPoint(x: size * 0.78, y: size * 0.14))
m3.addLine(to: CGPoint(x: size, y: 0))
m3.closeSubpath()
ctx.addPath(m3)
ctx.setFillColor(NSColor(calibratedRed: 0.56, green: 0.79, blue: 0.72, alpha: 0.98).cgColor)
ctx.fillPath()

// Subtle "B" monogram in serif
let bAttrs: [NSAttributedString.Key: Any] = [
    .font: NSFont(name: "Georgia-Bold", size: 320) ?? NSFont.boldSystemFont(ofSize: 320),
    .foregroundColor: NSColor(calibratedRed: 0.26, green: 0.19, blue: 0.31, alpha: 0.88),
]
let bStr = NSAttributedString(string: "B", attributes: bAttrs)
let bSize = bStr.size()
bStr.draw(at: CGPoint(x: size * 0.22, y: size * 0.48 - bSize.height * 0.08))

// "2027" clean white subtitle
let yAttrs: [NSAttributedString.Key: Any] = [
    .font: NSFont.systemFont(ofSize: 78, weight: .bold),
    .foregroundColor: NSColor.white.withAlphaComponent(0.95),
    .kern: 12,
]
let yStr = NSAttributedString(string: "2027", attributes: yAttrs)
let ySize = yStr.size()
yStr.draw(at: CGPoint(x: (size - ySize.width) / 2, y: size * 0.11))

ctx.restoreGState()

// Soft white border stroke
ctx.addPath(path)
ctx.setStrokeColor(NSColor.white.withAlphaComponent(0.65).cgColor)
ctx.setLineWidth(14)
ctx.strokePath()

image.unlockFocus()

guard
    let tiff = image.tiffRepresentation,
    let rep = NSBitmapImageRep(data: tiff),
    let png = rep.representation(using: .png, properties: [:])
else {
    fatalError("Failed to encode PNG")
}
try png.write(to: URL(fileURLWithPath: outputPath))
print("Generated icon at \(outputPath)")
