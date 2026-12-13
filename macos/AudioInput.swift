import AVFoundation
import WebKit

// Four Butterworth band passes in parallel. Each channel gets its own filter
// history so balanced or opposite-phase inputs never cancel in a mono sum.
struct InputMeter {
    private typealias Bands = SIMD4<Double>
    private struct Filter {
        let gain, a1, a2: Bands
        let sign: Double
        var one = Bands.zero, two = Bands.zero

        init(_ frequencies: Bands, rate: Double, highPass: Bool) {
            var k = Bands.zero
            for i in 0..<4 { k[i] = tan(.pi * min(frequencies[i] / rate, 0.46)) }
            let norm = 1 / (1 + sqrt(2.0) * k + k * k)
            gain = highPass ? norm : k * k * norm
            sign = highPass ? -2 : 2
            a1 = 2 * (k * k - 1) * norm
            a2 = (1 - sqrt(2.0) * k + k * k) * norm
        }

        mutating func apply(_ input: Bands) -> Bands {
            let now = input - a1 * one - a2 * two
            let result = gain * (now + sign * one + two)
            two = one
            one = now
            return result
        }
    }

    let rate: Double
    private let length: Int
    private var count = 0
    private var low, high: [Filter]
    private var power: [Bands]
    private var energy: [Double]
    var channels: Int { energy.count }

    init(rate: Double, channels: Int) {
        self.rate = rate
        length = max(1, Int((rate / 50).rounded()))
        low = Array(repeating: Filter([60, 250, 4000, 16000], rate: rate, highPass: false), count: channels)
        high = Array(repeating: Filter([20, 60, 250, 4000], rate: rate, highPass: true), count: channels)
        power = Array(repeating: .zero, count: channels)
        energy = Array(repeating: 0, count: channels)
    }

    // Count samples, not callbacks. A 20 ms frame can span several USB packets.
    mutating func consume(_ samples: UnsafeBufferPointer<Float>, emit: ([String: Double]) -> Void) {
        let n = channels
        for frame in stride(from: 0, to: samples.count, by: n) {
            for ch in 0..<n {
                let s = samples[frame + ch]
                let x = s.isFinite ? Double(s) : 0
                let band = low[ch].apply(high[ch].apply(Bands(repeating: x)))
                power[ch] += band * band
                energy[ch] += x * x
            }
            count += 1
            if count == length {
                var peak = Bands.zero, loudest = 0.0
                for ch in 0..<n {
                    for i in 0..<4 { peak[i] = max(peak[i], power[ch][i]) }
                    loudest = max(loudest, energy[ch])
                    power[ch] = .zero
                    energy[ch] = 0
                }
                func level(_ sum: Double) -> Double {
                    let dB = 10 * log10(max(1e-12, sum / Double(length)))
                    return min(1, max(0, (dB + 55) / 52))
                }
                emit(["energy": level(loudest), "sub": level(peak[0]), "bass": level(peak[1]),
                      "mid": level(peak[2]), "high": level(peak[3])])
                count = 0
            }
        }
    }
}

enum InputEvent: Sendable {
    case started(String), frame([String: Double]), error(String)
}

protocol AudioSource: Sendable {
    func cancel()
    func close()
}

// Session setup, sample delivery and teardown run on the same serial queue.
// No preview output or playback connection. Only the five levels leave it.
private final class Capture: NSObject, AVCaptureAudioDataOutputSampleBufferDelegate, AudioSource, @unchecked Sendable {
    private let queue: DispatchQueue
    private let send: @Sendable (InputEvent) -> Void
    private let session = AVCaptureSession()
    private let output = AVCaptureAudioDataOutput()
    private var observers: [NSObjectProtocol] = []
    private var meter: InputMeter?
    private var samples: [Float] = []
    private var closed = false

    init(queue: DispatchQueue, send: @escaping @Sendable (InputEvent) -> Void) {
        self.queue = queue
        self.send = send
    }

    private func watch(_ name: Notification.Name, object: AnyObject, _ message: String) {
        observers.append(NotificationCenter.default.addObserver(forName: name, object: object, queue: nil) {
            [weak self] notification in
            let reason = (notification.userInfo?[AVCaptureSessionErrorKey] as? NSError)?.localizedDescription ?? message
            self?.queue.async { [weak self] in self?.fail(reason) }
        })
    }

    func start(_ id: String) {
        dispatchPrecondition(condition: .onQueue(queue))
        let selected = id.isEmpty || id == "default" ? AVCaptureDevice.default(for: .audio) : AVCaptureDevice(uniqueID: id)
        guard let device = selected, device.isConnected, device.hasMediaType(.audio) else {
            fail("Audio device disconnected.")
            return
        }
        do {
            let source = try AVCaptureDeviceInput(device: device)
            guard session.canAddInput(source) else { fail("Input unavailable."); return }
            session.addInput(source)
            output.audioSettings = [
                AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32,
                AVLinearPCMIsFloatKey: true, AVLinearPCMIsBigEndianKey: false,
                AVLinearPCMIsNonInterleaved: false
            ]
            guard session.canAddOutput(output) else { fail("Audio analysis unavailable."); return }
            session.addOutput(output)
            output.setSampleBufferDelegate(self, queue: queue)
            watch(AVCaptureSession.runtimeErrorNotification, object: session, "No audio data.")
            watch(AVCaptureSession.wasInterruptedNotification, object: session, "Audio input interrupted.")
            watch(AVCaptureDevice.wasDisconnectedNotification, object: device, "Audio input disconnected.")
            session.startRunning()
            guard session.isRunning else { fail("Could not start audio input."); return }
            send(.started(device.localizedName))
        } catch { fail(error.localizedDescription) }
    }

    func cancel() {}

    func close() {
        dispatchPrecondition(condition: .onQueue(queue))
        guard !closed else { return }
        closed = true
        observers.forEach { NotificationCenter.default.removeObserver($0) }
        observers.removeAll()
        output.setSampleBufferDelegate(nil, queue: nil)
        if session.isRunning { session.stopRunning() }
    }

    private func fail(_ message: String) {
        if closed { return }
        close()
        send(.error(message))
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput buffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard !closed else { return }
        guard let description = CMSampleBufferGetFormatDescription(buffer),
              let format = CMAudioFormatDescriptionGetStreamBasicDescription(description)?.pointee,
              format.mFormatID == kAudioFormatLinearPCM,
              format.mFormatFlags & kAudioFormatFlagIsFloat != 0,
              format.mFormatFlags & (kAudioFormatFlagIsBigEndian | kAudioFormatFlagIsNonInterleaved) == 0,
              format.mBitsPerChannel == 32, format.mChannelsPerFrame > 0,
              format.mBytesPerFrame == format.mChannelsPerFrame * 4, format.mSampleRate > 0,
              let data = CMSampleBufferGetDataBuffer(buffer) else {
            fail("Unsupported audio format.")
            return
        }
        let channels = Int(format.mChannelsPerFrame)
        let length = CMSampleBufferGetNumSamples(buffer) * channels
        guard length > 0 else { return }
        if meter?.rate != format.mSampleRate || meter?.channels != channels {
            meter = InputMeter(rate: format.mSampleRate, channels: channels)
        }
        if samples.count < length { samples = Array(repeating: 0, count: length) }
        let status = samples.withUnsafeMutableBytes { raw in
            CMBlockBufferCopyDataBytes(data, atOffset: 0, dataLength: length * 4, destination: raw.baseAddress!)
        }
        guard status == noErr else { fail("入力音声の読み込みに失敗しました。"); return }
        samples.withUnsafeBufferPointer { pcm in
            meter?.consume(UnsafeBufferPointer(rebasing: pcm.prefix(length))) { send(.frame($0)) }
        }
    }
}

@MainActor
final class AudioInput: NSObject, WKScriptMessageHandler {
    private let queue = DispatchQueue(label: "me.sayuno.MacVJ.audio", qos: .userInitiated)
    private weak var view: WKWebView?
    private var capture: (any AudioSource)?
    private var generation = 0

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "audioInput", message.frameInfo.isMainFrame,
              let webView = message.webView, webView.url?.isFileURL == true,
              let command = message.body as? String else { return }
        view = webView
        if command == "list" {
            queue.async { [weak self] in
                if #available(macOS 14.2, *) {
                    let apps = PlaybackSource.available().map { ["id": $0.id, "label": $0.label] }
                    DispatchQueue.main.async { [weak self] in self?.post("apps", apps) }
                }
                let types: [AVCaptureDevice.DeviceType]
                if #available(macOS 14, *) { types = [.microphone, .external] }
                else { types = [.builtInMicrophone, .externalUnknown] }
                let devices = AVCaptureDevice.DiscoverySession(deviceTypes: types, mediaType: .audio, position: .unspecified).devices
                let preferred = AVCaptureDevice.default(for: .audio)?.uniqueID
                let list = devices.sorted { $0.uniqueID == preferred && $1.uniqueID != preferred }
                    .map { ["id": $0.uniqueID, "label": $0.localizedName] }
                DispatchQueue.main.async { [weak self] in self?.post("devices", list) }
            }
        } else if command == "stop" {
            stop()
            post("stopped", "")
        } else if (command.hasPrefix("tap:") || command.hasPrefix("start:")),
                  !CommandLine.arguments.contains("--smoke-test") {
            stop()
            let ticket = generation
            let send: @Sendable (InputEvent) -> Void = { [weak self] event in
                DispatchQueue.main.async { [weak self] in
                    guard let self, self.generation == ticket else { return }
                    switch event {
                    case .started(let label): self.post("started", label)
                    case .frame(let levels): self.post("frame", levels)
                    case .error(let message): self.stop(); self.post("error", message)
                    }
                }
            }
            if command.hasPrefix("tap:") {
                guard #available(macOS 14.2, *) else {
                    post("error", "Mac Audio requires macOS 14.2 or later.")
                    return
                }
                let source = PlaybackInput(queue: queue, send: send)
                let id = String(command.dropFirst(4))
                capture = source
                queue.async { source.start(id) }
                return
            }
            let id = String(command.dropFirst(6))
            Task { [weak self] in
                let allowed = await AVCaptureDevice.requestAccess(for: .audio)
                guard let self, self.generation == ticket else { return }
                guard allowed else {
                    self.post("error", "Allow MacVJ in System Settings → Privacy & Security → Microphone.")
                    return
                }
                let source = Capture(queue: queue, send: send)
                self.capture = source
                self.queue.async { source.start(id) }
            }
        }
    }

    func stop() {
        generation += 1
        if let previous = capture {
            previous.cancel()
            queue.async { previous.close() }
        }
        capture = nil
    }

    private func post(_ kind: String, _ payload: Any) {
        guard let data = try? JSONSerialization.data(withJSONObject: [kind, payload]) else { return }
        let args = String(decoding: data, as: UTF8.self)
        view?.evaluateJavaScript("window.macvjInput?.(...\(args))", completionHandler: nil)
    }
}
