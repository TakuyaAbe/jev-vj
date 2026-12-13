// swiftc -swift-version 6 macos/AudioInput.swift macos/PlaybackInput.swift video/macvj-playback-test.swift -o /tmp/macvj-playback-test
// Offline. Creates no hardware tap, does not play sound or request permission.
import AVFoundation
import CoreAudio

@main
struct PlaybackTest {
    static func main() {
        if #available(macOS 14.2, *) {
            let ids: [AudioObjectID] = [91, 93]
            let app = PlaybackSource(id: "app:player", label: "Player", processes: ids).description()
            let all = PlaybackSource(id: "all", label: "All Apps", processes: [96]).description()
            precondition(!app.isExclusive && Set(app.processes) == Set(ids))
            precondition(all.isExclusive && all.processes == [96])
            precondition(app.isPrivate && all.isPrivate && app.muteBehavior == .unmuted && all.muteBehavior == .unmuted)
            print("Private app selection and explicit all-app exclusion OK")
        }
        for rate in [44100.0, 48000.0] {
            for interleaved in [false, true] {
                let format = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: rate,
                                           channels: 2, interleaved: interleaved)!
                let block = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 511)!
                let bridge = PlaybackBuffer(rate: rate, channels: 2)
                var frames: [[String: Double]] = []
                var offset = 0
                while offset < Int(rate) {
                    let n = min(511, Int(rate) - offset)
                    block.frameLength = AVAudioFrameCount(n)
                    for i in 0..<n {
                        let s = Float(0.6 * sin(2 * Double.pi * 100 * Double(offset + i) / rate))
                        block.floatChannelData![0][i * block.stride] = s
                        block.floatChannelData![1][i * block.stride] = -s
                    }
                    bridge.receive(block.audioBufferList)
                    offset += n
                    if offset % 2 == 0 { bridge.drain { frames.append($0) } }
                }
                bridge.drain { frames.append($0) }
                precondition(frames.count == 50)
                precondition(frames.allSatisfy { $0["bass"]! > 0.7 && $0["energy"]! > 0.8 && $0["high"]! < 0.2 })
                print("\(Int(rate)) Hz · \(interleaved ? "interleaved" : "planar") · 50 frames OK")
            }
        }
    }
}
