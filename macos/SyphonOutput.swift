import CoreImage
import Metal
import WebKit

// The copy shipped with VDMX6 has no headers. Bind only the public Objective-C
// interface (https://github.com/Syphon/Syphon-Framework/blob/main/SyphonMetalServer.h)
// when requested, so a missing framework does not prevent offline playback.
@objc private protocol MacVJSyphonServer {
    @objc(initWithName:device:options:)
    init?(name: String, device: MTLDevice, options: NSDictionary?)
    var hasClients: Bool { get }
    @objc(publishFrameTexture:onCommandBuffer:imageRegion:flipped:)
    func publish(_ texture: MTLTexture, on buffer: MTLCommandBuffer, region: CGRect, flipped: Bool)
    func stop()
}

private func loadSyphon() -> MacVJSyphonServer.Type? {
    let bundled = Bundle.main.privateFrameworksURL?.appendingPathComponent("Syphon.framework")
    let installed = URL(fileURLWithPath: "/Applications/VDMX6.app/Contents/Frameworks/Syphon.framework")
    for url in [bundled, installed].compactMap({ $0 }) {
        guard let framework = Bundle(url: url), framework.isLoaded || framework.load(),
              let type: AnyClass = NSClassFromString("SyphonMetalServer") else { continue }
        let methods = [NSSelectorFromString("initWithName:device:options:"),
                       #selector(getter: MacVJSyphonServer.hasClients),
                       #selector(MacVJSyphonServer.publish(_:on:region:flipped:)),
                       #selector(MacVJSyphonServer.stop)]
        guard methods.allSatisfy({ class_getInstanceMethod(type, $0) != nil }) else { continue }
        // An external Objective-C class cannot declare conformance to our local
        // protocol. Both metatypes are Class pointers and use objc_msgSend.
        return unsafeBitCast(type, to: MacVJSyphonServer.Type.self)
    }
    return nil
}

// All JPEG decode and Metal work runs here. One in-flight frame means one
// reusable texture, including on a slow GPU or when a receiver disconnects.
private actor SyphonPublisher {
    private var server: MacVJSyphonServer?
    private var queue: MTLCommandQueue?
    private var context: CIContext?
    private var texture: MTLTexture?
    private let color = CGColorSpace(name: CGColorSpace.sRGB)

    func open() -> Bool {
        guard let factory = loadSyphon(), let device = MTLCreateSystemDefaultDevice(),
              let queue = device.makeCommandQueue(),
              let server = factory.init(name: "MacVJ", device: device, options: nil) else { return false }
        self.queue = queue
        self.server = server
        return true
    }

    var connected: Bool { server?.hasClients == true }

    func stop() {
        server?.stop()
        server = nil
        texture = nil
        context = nil
        queue = nil
    }

    func publish(_ base64: String, flipVertically: Bool) -> Bool {
        guard let server, server.hasClients else { return true }
        return autoreleasepool {
            guard base64.utf8.count <= 16 * 1024 * 1024, let data = Data(base64Encoded: base64),
                  data.starts(with: [0xff, 0xd8]), let image = CIImage(data: data),
                  image.extent.width > 0, image.extent.height > 0,
                  image.extent.width <= 4096, image.extent.height <= 4096,
                  let queue, let buffer = queue.makeCommandBuffer() else { return false }
            let w = Int(image.extent.width), h = Int(image.extent.height)
            if texture?.width != w || texture?.height != h {
                let descriptor = MTLTextureDescriptor.texture2DDescriptor(
                    pixelFormat: .bgra8Unorm, width: w, height: h, mipmapped: false)
                descriptor.storageMode = .private
                descriptor.usage = [.shaderRead, .shaderWrite, .renderTarget]
                texture = queue.device.makeTexture(descriptor: descriptor)
            }
            if context == nil {
                context = CIContext(mtlCommandQueue: queue, options: [.cacheIntermediates: false])
            }
            guard let texture, let context, let color else { return false }
            // VDMX6 displays row zero at the bottom. Keep Core Image's row
            // order by default. Top-first receivers can opt in to a single flip.
            let frame = flipVertically ? image.oriented(.downMirrored) : image
            context.render(frame, to: texture, commandBuffer: buffer, bounds: image.extent, colorSpace: color)
            server.publish(texture, on: buffer, region: image.extent, flipped: false)
            buffer.commit()
            buffer.waitUntilCompleted()
            return buffer.status == .completed
        }
    }
}

@MainActor
final class SyphonOutput: NSObject, WKScriptMessageHandler {
    var flipVertically = false
    private enum Status: String { case off, waiting, ready, error }
    private weak var view: WKWebView?
    private var session: SyphonPublisher?
    private var monitor: Task<Void, Never>?
    private var clock: Task<Void, Never>?
    private var activity: NSObjectProtocol?
    private var state = Status.off
    private var busy = false
    private var latest: String?

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "syphon", message.frameInfo.isMainFrame, let body = message.body as? String else { return }
        view = message.webView
        switch body {
        case "start": start()
        case "stop": stop()
        default:
            guard let session, state == .ready else { return }
            // A cut can arrive while the previous Metal command is in flight.
            // Keep only the newest waiting frame so the cut isn't discarded.
            latest = body
            guard !busy else { return }
            busy = true
            Task {
                guard self.session === session else { return }
                while let frame = latest {
                    latest = nil
                    let ok = await session.publish(frame, flipVertically: flipVertically)
                    guard self.session === session else { return }
                    if !ok { finish(.error); return }
                }
                busy = false
            }
        }
    }

    private func update(_ status: Status) {
        guard state != status else { return }
        state = status
        view?.evaluateJavaScript("window.macvjSink?.('\(status.rawValue)')", completionHandler: nil)
        if status == .ready {
            startClock()
        } else {
            latest = nil
            clock?.cancel()
            clock = nil
            if let activity { ProcessInfo.processInfo.endActivity(activity) }
            activity = nil
        }
    }

    // A full-screen VDMX window can suspend WebKit's display link even with
    // inactive scheduling disabled. Keep a clock only while we have a client.
    private func startClock() {
        activity = ProcessInfo.processInfo.beginActivity(options: .userInitiatedAllowingIdleSystemSleep,
                                                          reason: "Live Syphon output")
        clock = Task { [weak self] in
            while !Task.isCancelled {
                let start = DispatchTime.now().uptimeNanoseconds
                guard let view = self?.view else { break }
                if view.window?.occlusionState.contains(.visible) != true {
                    // Await one draw so slow frames never cause a queue of ticks.
                    _ = try? await view.evaluateJavaScript("window.macvjTick?.()")
                }
                let elapsed = DispatchTime.now().uptimeNanoseconds - start
                try? await Task.sleep(nanoseconds: 33_333_333 - min(32_333_333, elapsed))
            }
        }
    }

    private func start() {
        guard session == nil else { return }
        let publisher = SyphonPublisher()
        session = publisher
        update(.waiting)
        monitor = Task { [weak self] in
            guard await publisher.open() else {
                if self?.session === publisher { self?.finish(.error) }
                return
            }
            while !Task.isCancelled {
                let connected = await publisher.connected
                guard self?.session === publisher else { break }
                self?.update(connected ? .ready : .waiting)
                try? await Task.sleep(nanoseconds: 200_000_000)
            }
            await publisher.stop()
        }
    }

    private func finish(_ status: Status) {
        monitor?.cancel()
        monitor = nil
        busy = false
        session = nil
        update(status)
    }

    func stop() { finish(.off) }
}
