import AppKit
import CoreAudio

// HAL process object IDs are distinct from Unix PIDs. Resolve the selection
// again at Start so an expired item never expands into a system-wide tap.
@available(macOS 14.2, *)
struct PlaybackSource {
    let id: String
    let label: String
    var processes: [AudioObjectID]

    private static func property<T>(_ id: AudioObjectID, _ selector: AudioObjectPropertySelector,
                                    _ defaultValue: T) -> T {
        var address = AudioObjectPropertyAddress(mSelector: selector, mScope: kAudioObjectPropertyScopeGlobal,
                                                mElement: kAudioObjectPropertyElementMain)
        var value = defaultValue
        var size = UInt32(MemoryLayout<T>.size)
        let result = withUnsafeMutablePointer(to: &value) {
            AudioObjectGetPropertyData(id, &address, 0, nil, &size, $0)
        }
        return result == noErr ? value : defaultValue
    }

    static func format(_ tap: AudioObjectID) -> AudioStreamBasicDescription {
        property(tap, kAudioTapPropertyFormat, AudioStreamBasicDescription())
    }

    private static func processes() -> [AudioObjectID] {
        let system = AudioObjectID(kAudioObjectSystemObject)
        var address = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyProcessObjectList,
                                                mScope: kAudioObjectPropertyScopeGlobal,
                                                mElement: kAudioObjectPropertyElementMain)
        var size: UInt32 = 0
        guard AudioObjectGetPropertyDataSize(system, &address, 0, nil, &size) == noErr, size > 0 else { return [] }
        var list = [AudioObjectID](repeating: 0, count: Int(size) / MemoryLayout<AudioObjectID>.stride)
        let status = list.withUnsafeMutableBytes {
            AudioObjectGetPropertyData(system, &address, 0, nil, &size, $0.baseAddress!)
        }
        guard status == noErr else { return [] }
        return Array(list.prefix(Int(size) / MemoryLayout<AudioObjectID>.stride))
    }

    static func available() -> [PlaybackSource] {
        var sources: [String: PlaybackSource] = [:]
        var own: [AudioObjectID] = []
        for object in processes() {
            let pid = property(object, kAudioProcessPropertyPID, pid_t(-1))
            guard pid > 0 else { continue }
            if pid == getpid() { own.append(object); continue }
            guard property(object, kAudioProcessPropertyIsRunningOutput, UInt32(0)) != 0 else { continue }
            let bundle = property(object, kAudioProcessPropertyBundleID, Optional<Unmanaged<CFString>>.none)
            let identifier = bundle?.takeRetainedValue() as String? ?? ""
            let running = NSRunningApplication(processIdentifier: pid)
            var label = running?.localizedName ?? (identifier.isEmpty ? "Audio" : identifier)
            var key = identifier
            // Chromium renders sound in helpers nested inside the browser app.
            // Group only genuine nested helpers, never unrelated WebKit clients.
            if let path = running?.bundleURL?.path, let end = path.range(of: ".app/"),
               let parent = Bundle(path: String(path[..<end.upperBound])),
               let root = parent.bundleIdentifier, identifier == root || identifier.hasPrefix(root + ".") {
                key = root
                label = parent.bundleURL.deletingPathExtension().lastPathComponent
            }
            if key.isEmpty || key.hasPrefix("com.apple.WebKit.") {
                key = "process:\(pid):\(object)"
                label += " (\(pid))"
            }
            let id = "app:" + key
            sources[id, default: PlaybackSource(id: id, label: label, processes: [])].processes.append(object)
        }
        return [PlaybackSource(id: "all", label: "All Apps", processes: own)] +
            sources.values.sorted { $0.label.localizedStandardCompare($1.label) == .orderedAscending }
    }

    func description() -> CATapDescription {
        let tap = id == "all" ? CATapDescription(stereoGlobalTapButExcludeProcesses: processes)
                             : CATapDescription(stereoMixdownOfProcesses: processes)
        tap.name = "MacVJ · " + label
        tap.isPrivate = true
        tap.muteBehavior = .unmuted
        return tap
    }
}

// The HAL callback only copies float samples to preallocated storage. Metering
// and WebKit delivery run on the audio queue, never on the render thread.
final class PlaybackBuffer: @unchecked Sendable {
    private let lock = NSLock()
    private var write: UnsafeMutableBufferPointer<Float>
    private var read: UnsafeMutableBufferPointer<Float>
    private var used = 0
    private let channels: Int
    private var meter: InputMeter

    init(rate: Double, channels: Int) {
        self.channels = channels
        meter = InputMeter(rate: rate, channels: channels)
        let size = max(Int(rate / 4), 4096) * channels
        write = .allocate(capacity: size)
        read = .allocate(capacity: size)
    }

    deinit {
        read.deallocate()
        write.deallocate()
    }

    func receive(_ input: UnsafePointer<AudioBufferList>) {
        let buffers = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: input))
        guard let first = buffers.first, let data = first.mData, first.mDataByteSize > 0, lock.try() else { return }
        defer { lock.unlock() }
        let count = Int(first.mDataByteSize) / MemoryLayout<Float>.size
        let left = data.assumingMemoryBound(to: Float.self)
        if buffers.count == 1, first.mNumberChannels == channels, count % channels == 0 {
            guard used + count <= write.count else { return }
            write.baseAddress!.advanced(by: used).update(from: left, count: count)
            used += count
        } else if channels == 2, buffers.count == 2, first.mNumberChannels == 1, buffers[1].mNumberChannels == 1,
                  first.mDataByteSize == buffers[1].mDataByteSize, let second = buffers[1].mData,
                  used + count * 2 <= write.count {
            let right = second.assumingMemoryBound(to: Float.self)
            for i in 0..<count {
                write[used + 2*i] = left[i]
                write[used + 2*i + 1] = right[i]
            }
            used += count * 2
        }
    }

    func drain(_ emit: ([String: Double]) -> Void) {
        lock.lock()
        let count = used
        used = 0
        swap(&write, &read)
        lock.unlock()
        guard count > 0 else { return }
        meter.consume(UnsafeBufferPointer(start: read.baseAddress, count: count), emit: emit)
    }
}

@available(macOS 14.2, *)
final class PlaybackInput: AudioSource, @unchecked Sendable {
    private let queue: DispatchQueue
    private let send: @Sendable (InputEvent) -> Void
    private var tap = AudioObjectID(kAudioObjectUnknown)
    private var device = AudioObjectID(kAudioObjectUnknown)
    private var proc: AudioDeviceIOProcID?
    private var reader: DispatchSourceTimer?
    private let cancellation = NSLock()
    private var cancelled = false
    private var isCancelled: Bool { cancellation.withLock { cancelled } }

    init(queue: DispatchQueue, send: @escaping @Sendable (InputEvent) -> Void) {
        self.queue = queue
        self.send = send
    }

    func start(_ id: String) {
        dispatchPrecondition(condition: .onQueue(queue))
        guard !isCancelled else { return }
        guard let selection = PlaybackSource.available().first(where: { $0.id == id }) else {
            send(.error("App is no longer playing. Start playback, then click Refresh."))
            return
        }
        let description = selection.description()
        let help = "Allow MacVJ in System Settings → Privacy & Security → Screen & System Audio Recording."
        let status = AudioHardwareCreateProcessTap(description, &tap)
        guard status == noErr else { fail("\(help) (\(status))"); return }
        let format = PlaybackSource.format(tap)
        guard format.mFormatID == kAudioFormatLinearPCM, format.mFormatFlags & kAudioFormatFlagIsFloat != 0,
              format.mBitsPerChannel == 32, (1...2).contains(format.mChannelsPerFrame),
              (8000...384000).contains(format.mSampleRate) else {
            fail("Unsupported Mac audio format. Check your output device.")
            return
        }
        let config: [String: Any] = [
            kAudioAggregateDeviceNameKey: "MacVJ · Playback",
            kAudioAggregateDeviceUIDKey: UUID().uuidString,
            kAudioAggregateDeviceIsPrivateKey: true,
            kAudioAggregateDeviceTapAutoStartKey: false,
            kAudioAggregateDeviceTapListKey: [[kAudioSubTapUIDKey: description.uuid.uuidString,
                                               kAudioSubTapDriftCompensationKey: true]]
        ]
        let result = AudioHardwareCreateAggregateDevice(config as CFDictionary, &device)
        guard result == noErr else { fail("Mac audio device unavailable (\(result)). \(help)"); return }
        let buffer = PlaybackBuffer(rate: format.mSampleRate, channels: Int(format.mChannelsPerFrame))
        let created = AudioDeviceCreateIOProcIDWithBlock(&proc, device, nil) { _, input, _, _, _ in
            buffer.receive(input)
        }
        guard created == noErr, let proc else { fail("\(help) (\(created))"); return }
        guard !isCancelled else { close(); return }
        let started = AudioDeviceStart(device, proc)
        guard started == noErr else { fail("\(help) (\(started))"); return }
        guard !isCancelled else { close(); return }
        let reader = DispatchSource.makeTimerSource(queue: queue)
        reader.setEventHandler { [send] in buffer.drain { send(.frame($0)) } }
        reader.schedule(deadline: .now(), repeating: .milliseconds(10), leeway: .milliseconds(2))
        self.reader = reader
        send(.started("Mac · " + selection.label))
        reader.resume()
    }

    private func fail(_ message: String) {
        close()
        send(.error(message))
    }

    func cancel() { cancellation.withLock { cancelled = true } }

    func close() {
        dispatchPrecondition(condition: .onQueue(queue))
        reader?.cancel()
        reader = nil
        if let proc {
            AudioDeviceStop(device, proc)
            AudioDeviceDestroyIOProcID(device, proc)
            self.proc = nil
        }
        if device != kAudioObjectUnknown {
            AudioHardwareDestroyAggregateDevice(device)
            device = kAudioObjectUnknown
        }
        if tap != kAudioObjectUnknown {
            AudioHardwareDestroyProcessTap(tap)
            tap = kAudioObjectUnknown
        }
    }
}
