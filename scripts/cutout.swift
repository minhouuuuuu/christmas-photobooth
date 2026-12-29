// Cuts out the subject of an image with Vision. usage: cutout input.jpg output.png [x y w h as shares of the image]
import Foundation; import Vision; import CoreImage; import AppKit
let a = CommandLine.arguments, ctx = CIContext()
var im = CIImage(contentsOf: URL(fileURLWithPath: a[1]))!
if a.count > 6 { let v = a[3...6].map { CGFloat(Double($0)!) }, e = im.extent; im = im.cropped(to: CGRect(x: v[0] * e.width, y: (1 - v[1] - v[3]) * e.height, width: v[2] * e.width, height: v[3] * e.height)); im = im.transformed(by: CGAffineTransform(translationX: -im.extent.minX, y: -im.extent.minY)) }
let cg = ctx.createCGImage(im, from: im.extent)!
let q = VNGenerateForegroundInstanceMaskRequest(), h = VNImageRequestHandler(cgImage: cg)
try h.perform([q]); guard let o = q.results?.first else { print("nothing:", a[2]); exit(0) }
print(a[2].split(separator: "/").last!, "instances", o.allInstances.count)
func write(_ s: IndexSet, _ f: String) throws { let b = try o.generateMaskedImage(ofInstances: s, from: h, croppedToInstancesExtent: false); let c = CIImage(cvPixelBuffer: b); try ctx.writePNGRepresentation(of: c, to: URL(fileURLWithPath: f), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!) }
try write(o.allInstances, a[2])
if o.allInstances.count > 1 { for i in o.allInstances { try write(IndexSet(integer: i), a[2].replacingOccurrences(of: ".png", with: "-\(i).png")) } }
