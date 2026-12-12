import AVFoundation
import CoreImage
import ImageIO
import WebKit

private enum CameraEvent: Sendable {
    case frame(String, @Sendable () -> Void)
    case error(String), saved(String), saveError(String), recording(Bool)
}

private enum CameraFiles {
    static func destination(_ ext: String) throws -> URL {
        let fm = FileManager.default
        let pictures = try fm.url(for: .picturesDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let folder = pictures.appendingPathComponent("MacVJ", isDirectory: true)
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let stamp = Int(Date().timeIntervalSince1970 * 1000)
        return folder.appendingPathComponent("MacVJ-\(stamp)-\(UUID().uuidString.prefix(8)).\(ext)")
    }

    static func save(_ encoded: String, to url: URL) throws -> String {
        guard encoded.utf8.count <= 32 * 1024 * 1024,
              let jpg = Data(base64Encoded: encoded),
              jpg.starts(with: [0xff, 0xd8]), jpg.suffix(2) == Data([0xff, 0xd9]),
              let file = CGImageSourceCreateWithData(jpg as CFData, nil),
              CGImageSourceGetStatus(file) == .statusComplete, CGImageSourceGetCount(file) == 1 else {
            throw CocoaError(.fileReadCorruptFile)
        }
        try jpg.write(to: url, options: .withoutOverwriting)
        return url.lastPathComponent
    }
}

// Append the original video frames independently of WebKit backpressure.
// Only the capture queue appends. After finish(), the writer is retained by
// its completion handler until the container has been finalized.
private final class CameraMovie: @unchecked Sendable {
    private let writer: AVAssetWriter
    private let video: AVAssetWriterInput
    private var started = false
    private var hasFrames = false
    private let send: @Sendable (CameraEvent) -> Void

    init(url: URL, send: @escaping @Sendable (CameraEvent) -> Void) throws {
        self.send = send
        writer = try AVAssetWriter(outputURL: url, fileType: .mov)
        video = AVAssetWriterInput(mediaType: .video, outputSettings: [
            AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1280, AVVideoHeightKey: 720,
            AVVideoScalingModeKey: AVVideoScalingModeResizeAspectFill,
            AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 6_000_000]
        ])
        video.expectsMediaDataInRealTime = true
        guard writer.canAdd(video) else { throw CocoaError(.fileWriteUnknown) }
        writer.add(video)
        guard writer.startWriting() else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
    }

    func append(_ sample: CMSampleBuffer) throws {
        if !started {
            writer.startSession(atSourceTime: CMSampleBufferGetPresentationTimeStamp(sample))
            started = true
        }
        guard writer.status == .writing else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
        guard video.isReadyForMoreMediaData else { return }
        guard video.append(sample) else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
        hasFrames = true
    }

    func finish(in pending: DispatchGroup) {
        guard writer.status == .writing else {
            send(.saveError(writer.error?.localizedDescription ?? "Recording interrupted."))
            return
        }
        guard hasFrames else {
            writer.cancelWriting()
            send(.saveError("No video frames to save."))
            return
        }
        pending.enter()
        video.markAsFinished()
        writer.finishWriting { [self] in
            defer { pending.leave() }
            if writer.status == .completed {
                send(.saved(writer.outputURL.lastPathComponent))
            } else {
                send(.saveError(writer.error?.localizedDescription ?? "Could not save video."))
            }
        }
    }
}

private struct CameraPreview {
    private let context = CIContext(options: [.cacheIntermediates: false])
    private let color = CGColorSpace(name: CGColorSpace.sRGB)!

    func jpeg(_ pixel: CVPixelBuffer) -> Data? {
        let image = CIImage(cvPixelBuffer: pixel)
        let scale = max(1280 / image.extent.width, 720 / image.extent.height)
        let scaled = image.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        let rect = CGRect(x: scaled.extent.midX - 640, y: scaled.extent.midY - 360, width: 1280, height: 720)
        let quality = CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String)
        return context.jpegRepresentation(of: scaled.cropped(to: rect), colorSpace: color, options: [quality: 0.75])
    }
}

private final class CameraStream: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate, @unchecked Sendable {
    private let queue: DispatchQueue
    private let pending: DispatchGroup
    private let send: @Sendable (CameraEvent) -> Void
    private let session = AVCaptureSession()
    private let output = AVCaptureVideoDataOutput()
    private let preview = CameraPreview()
    private var observers: [NSObjectProtocol] = []
    private var closed = false
    private var sending = false
    private var lastVideo = 0.0
    private var deadline = 0.0
    private var movie: CameraMovie?

    init(queue: DispatchQueue, pending: DispatchGroup, send: @escaping @Sendable (CameraEvent) -> Void) {
        self.queue = queue
        self.pending = pending
        self.send = send
    }

    private func watch(_ name: Notification.Name, _ object: AnyObject, _ reason: String) {
        observers.append(NotificationCenter.default.addObserver(forName: name, object: object, queue: nil) {
            [weak self] note in
            let problem = (note.userInfo?[AVCaptureSessionErrorKey] as? NSError)?.localizedDescription ?? reason
            self?.queue.async { [weak self] in self?.fail(problem) }
        })
    }

    func start(_ id: String) {
        dispatchPrecondition(condition: .onQueue(queue))
        let selected = id.isEmpty || id == "default" ? AVCaptureDevice.default(for: .video) : AVCaptureDevice(uniqueID: id)
        guard let device = selected, device.isConnected, device.hasMediaType(.video) else {
            fail("No camera found. Check the connection or select another device.")
            return
        }
        do {
            let input = try AVCaptureDeviceInput(device: device)
            guard session.canAddInput(input) else { fail("Camera unavailable."); return }
            session.addInput(input)
            if session.canSetSessionPreset(.hd1280x720) { session.sessionPreset = .hd1280x720 }
            output.alwaysDiscardsLateVideoFrames = true
            guard session.canAddOutput(output) else { fail("Camera output unavailable."); return }
            session.addOutput(output)
            output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
            output.setSampleBufferDelegate(self, queue: queue)
            watch(AVCaptureSession.runtimeErrorNotification, session, "Camera connection failed.")
            watch(AVCaptureSession.wasInterruptedNotification, session, "Camera interrupted.")
            watch(AVCaptureDevice.wasDisconnectedNotification, device, "Camera disconnected.")
            session.startRunning()
            guard session.isRunning else { fail("Could not start camera."); return }
            lastVideo = ProcessInfo.processInfo.systemUptime
            checkVideo()
        } catch { fail(error.localizedDescription) }
    }

    private func checkVideo() {
        guard !closed else { return }
        guard ProcessInfo.processInfo.systemUptime - lastVideo < 5 else {
            fail("No video frames. Check the camera connection.")
            return
        }
        queue.asyncAfter(deadline: .now() + 1) { [weak self] in self?.checkVideo() }
    }

    func record() {
        guard !closed, session.isRunning else { send(.saveError("Check the camera connection.")); return }
        guard movie == nil else { send(.recording(true)); return }
        do {
            movie = try CameraMovie(url: CameraFiles.destination("mov"), send: send)
            send(.recording(true))
        } catch { send(.saveError(error.localizedDescription)) }
    }

    func finish() {
        guard let take = movie else { return }
        movie = nil
        send(.recording(false))
        take.finish(in: pending)
    }

    func close() {
        dispatchPrecondition(condition: .onQueue(queue))
        guard !closed else { return }
        closed = true
        observers.forEach { NotificationCenter.default.removeObserver($0) }
        observers.removeAll()
        output.setSampleBufferDelegate(nil, queue: nil)
        finish()
        if session.isRunning { session.stopRunning() }
    }

    private func fail(_ message: String) {
        guard !closed else { return }
        close()
        send(.error(message))
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput sample: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard !closed, CMSampleBufferDataIsReady(sample), let pixel = CMSampleBufferGetImageBuffer(sample) else { return }
        let now = ProcessInfo.processInfo.systemUptime
        lastVideo = now
        do { try movie?.append(sample) }
        catch {
            movie = nil
            send(.recording(false))
            send(.saveError(error.localizedDescription))
        }
        guard !sending, now >= deadline else { return }
        deadline = (deadline < now - 0.05 ? now : deadline) + 1.0 / 24
        guard let jpeg = preview.jpeg(pixel) else { fail("Could not convert the camera frame."); return }
        sending = true
        send(.frame(jpeg.base64EncodedString(), { [weak self] in
            self?.queue.async { [weak self] in self?.sending = false }
        }))
    }
}

@MainActor
final class CameraInput: NSObject, WKScriptMessageHandler {
    private let queue = DispatchQueue(label: "me.sayuno.MacVJ.camera", qos: .userInitiated, autoreleaseFrequency: .workItem)
    private weak var view: WKWebView?
    private var stream: CameraStream?
    private var generation = 0
    private let pending = DispatchGroup()
    private var closing = false

    func shutdown(_ done: @escaping @MainActor @Sendable () -> Void) {
        closing = true
        stop()
        // Let every queued close() enter the group before registering.
        // This includes movies from a camera that has already been replaced.
        queue.async { [pending] in
            pending.notify(queue: .main) { MainActor.assumeIsolated { done() } }
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard !closing, message.name == "cameraInput", message.frameInfo.isMainFrame,
              let webView = message.webView, webView.url?.isFileURL == true,
              let command = message.body as? String else { return }
        view = webView
        // Exercise the real bridge and JPEG decoder without opening any device.
        if CommandLine.arguments.contains("--smoke-test") {
            if command.hasPrefix("start:") {
                let card = CIImage(color: CIColor(red: 1, green: 0, blue: 0))
                    .cropped(to: CGRect(x: 0, y: 0, width: 1280, height: 720))
                if let jpeg = CIContext().jpegRepresentation(of: card, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!) {
                    receive(.frame(jpeg.base64EncodedString(), {}), ticket: generation)
                }
            }
            return
        }
        if command == "settings" {
            if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Camera") {
                NSWorkspace.shared.open(url)
            }
        } else if command == "list" {
            // Do not enumerate cameras before the user asks to start one.
            guard AVCaptureDevice.authorizationStatus(for: .video) == .authorized else {
                post("devices", [])
                return
            }
            queue.async { [weak self] in
                let types: [AVCaptureDevice.DeviceType]
                if #available(macOS 14, *) { types = [.builtInWideAngleCamera, .external, .continuityCamera] }
                else { types = [.builtInWideAngleCamera, .externalUnknown] }
                let devices = AVCaptureDevice.DiscoverySession(deviceTypes: types, mediaType: .video, position: .unspecified).devices
                let preferred = AVCaptureDevice.default(for: .video)?.uniqueID
                let list = devices.sorted { $0.uniqueID == preferred && $1.uniqueID != preferred }
                    .map { ["id": $0.uniqueID, "label": $0.localizedName] }
                DispatchQueue.main.async { [weak self] in self?.post("devices", list) }
            }
        } else if command == "stop" {
            stop()
        } else if command.hasPrefix("start:") {
            start(String(command.dropFirst(6)))
        } else if command == "record" {
            guard let stream else { post("saveError", "Start the camera before recording."); return }
            queue.async { stream.record() }
        } else if command == "finish" {
            if let stream { queue.async { stream.finish() } }
        } else if command.hasPrefix("save:") {
            queue.async { [weak self] in
                do {
                    let name = try CameraFiles.save(String(command.dropFirst(5)), to: CameraFiles.destination("jpg"))
                    DispatchQueue.main.async { [weak self] in self?.post("saved", name) }
                } catch {
                    let reason = error.localizedDescription
                    DispatchQueue.main.async { [weak self] in self?.post("saveError", reason) }
                }
            }
        }
    }

    private func start(_ id: String) {
        stop()
        let ticket = generation
        let status = AVCaptureDevice.authorizationStatus(for: .video)
        if status == .notDetermined {
            post("state", "permission")
            view?.window?.makeKeyAndOrderFront(nil)
            if #available(macOS 14, *) { NSApp.activate() }
            else { NSApp.activate(ignoringOtherApps: true) }
        }
        Task { [weak self] in
            guard self?.generation == ticket else { return }
            if status == .notDetermined { _ = await AVCaptureDevice.requestAccess(for: .video) }
            guard let self, generation == ticket else { return }
            switch AVCaptureDevice.authorizationStatus(for: .video) {
            case .authorized: post("state", "connecting")
            case .denied: post("state", "denied"); return
            case .restricted: post("error", "Camera access restricted by macOS."); return
            default: post("error", "No camera permission response. Try again."); return
            }
            let source = CameraStream(queue: queue, pending: pending) { [weak self] event in
                DispatchQueue.main.async { [weak self] in self?.receive(event, ticket: ticket) }
            }
            stream = source
            queue.async { source.start(id) }
        }
    }

    private func receive(_ event: CameraEvent, ticket: Int) {
        // A completed take still belongs to the user after switching cameras.
        switch event {
        case .saved(let name): post("saved", name)
        case .saveError(let reason): post("saveError", reason)
        case _ where ticket != generation: return
        case .frame(let jpeg, let done):
            guard let view else { done(); stop(); return }
            view.callAsyncJavaScript("await window.macvjCamera('frame', jpeg)",
                                     arguments: ["jpeg": jpeg], in: nil, in: .page) { [weak self] result in
                done()
                if case .failure = result {
                    self?.receive(.error("Camera preview unavailable. Restart MacVJ."), ticket: ticket)
                }
            }
        case .recording(let flag): post("recording", flag)
        case .error(let message): stop(); post("error", message)
        }
    }

    private func stop() {
        generation += 1
        if let previous = stream {
            queue.async { previous.close() }
            post("recording", false)
        }
        stream = nil
    }

    private func post(_ type: String, _ value: Any) {
        view?.callAsyncJavaScript("window.macvjCamera?.(type, value)", arguments: ["type": type, "value": value],
                                  in: nil, in: .page, completionHandler: nil)
    }
}
