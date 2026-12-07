// Encodes a video with alpha (e.g. ProRes 4444) to HEVC with alpha via AVFoundation.
// Usage: hevc-alpha <in.mov> <out.mov> [quality 0-1] [alphaQuality 0-1]
// HEVC with alpha must go in a QuickTime (.mov) container. Used by
// render-web.mjs (compiled once to out/.bin/hevc-alpha). macOS only.
// ffmpeg's hevc_videotoolbox alpha output does not decode in AVFoundation
// (error -12713), so this uses AVAssetWriter, the encoder Safari expects.
// Colour tags are left at AVFoundation's defaults: decoded on a Mac, the
// result then matches the H.264 renders (checked pixel by pixel).
import AVFoundation
import VideoToolbox
setvbuf(stdout, nil, _IONBF, 0)
let a = CommandLine.arguments
let inURL = URL(fileURLWithPath: a[1]), outURL = URL(fileURLWithPath: a[2])
let quality = Double(a.count > 3 ? a[3] : "0.6") ?? 0.6
let alphaQ = Double(a.count > 4 ? a[4] : "0.8") ?? 0.8
try? FileManager.default.removeItem(at: outURL)
let asset = AVURLAsset(url: inURL)
let track = asset.tracks(withMediaType: .video)[0]
let size = track.naturalSize
let reader = try! AVAssetReader(asset: asset)
let rOut = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
rOut.alwaysCopiesSampleData = false
reader.add(rOut)
let writer = try! AVAssetWriter(outputURL: outURL, fileType: outURL.pathExtension == "mov" ? .mov : .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.hevcWithAlpha,
  AVVideoWidthKey: Int(size.width), AVVideoHeightKey: Int(size.height),
  AVVideoCompressionPropertiesKey: [
    AVVideoQualityKey: quality,
    kVTCompressionPropertyKey_TargetQualityForAlpha as String: alphaQ,
    AVVideoExpectedSourceFrameRateKey: track.nominalFrameRate,
  ] as [String: Any],
])
input.expectsMediaDataInRealTime = false
input.transform = track.preferredTransform
writer.add(input)
writer.shouldOptimizeForNetworkUse = true
reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let q = DispatchQueue(label: "enc")
var n = 0
input.requestMediaDataWhenReady(on: q) {
  while input.isReadyForMoreMediaData {
    if let sb = rOut.copyNextSampleBuffer() { input.append(sb); n += 1 }
    else {
      input.markAsFinished()
      writer.finishWriting {
        if writer.status != .completed { print("failed:", writer.error as Any); exit(1) }
        let bytes = (try? FileManager.default.attributesOfItem(atPath: outURL.path)[.size] as? Int) ?? 0
        print("wrote \(n) frames, \(String(format: "%.2f", Double(bytes)/1048576)) MB → \(outURL.path)")
        exit(0)
      }
      return
    }
  }
}
dispatchMain()
