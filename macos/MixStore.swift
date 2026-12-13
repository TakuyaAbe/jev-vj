import Darwin
import WebKit

private struct MixError: LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

// Keep disk access and parsing off the main thread while Program is running.
actor MixRepository {
    private static let limit = 1_048_576
    private let bundle: URL
    private let preference: String
    private var root: URL?

    init(bundle: URL = Bundle.main.bundleURL, preference: String = "MacVJ.MixRepository") {
        self.bundle = bundle
        self.preference = preference
    }

    // Match src/macvj/mix-file.ts. Refuse unknown fields to avoid silently
    // discarding data from a newer editor when saving this version.
    private func validate(_ data: Data) throws {
        typealias Object = [String: Any]
        func integer(_ value: Any?) -> Int? {
            guard let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() else { return nil }
            return number as? Int
        }
        guard data.count <= Self.limit else { throw MixError("mixes.json exceeds 1 MB.") }
        let invalid = MixError("Invalid mixes.json. Check the file and reload.")
        guard let doc = try? JSONSerialization.jsonObject(with: data) as? Object, doc.count == 2,
              integer(doc["version"]) == 1, let mixes = doc["mixes"] as? [Object], mixes.count <= 64 else {
            throw invalid
        }
        var ids = Set<String>()
        let pattern = #"\A(preset-([0-4]|1[0-2]|24)|user-[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12})\z"#
        for mix in mixes {
            guard mix.count == 3, let id = mix["id"] as? String, ids.insert(id).inserted,
                  id.range(of: pattern, options: .regularExpression) != nil,
                  let name = mix["name"] as? String, name.utf16.count <= 80,
                  !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  !name.utf8.contains(where: { $0 < 32 }),
                  let clips = mix["clips"] as? [Object], (1...256).contains(clips.count) else { throw invalid }
            for clip in clips {
                guard clip.count == 2, let beats = integer(clip["beats"]), (1...1024).contains(beats),
                      let source = clip["source"] as? String,
                      source.range(of: #"\A(app|stage|reel):[0-9]{1,2}:[0-9]{1,3}\z"#, options: .regularExpression) != nil
                else { throw invalid }
            }
        }
    }

    private func isRepository(_ url: URL) -> Bool {
        func type(_ name: String) -> FileAttributeType? {
            let path = url.appendingPathComponent(name).path
            return (try? FileManager.default.attributesOfItem(atPath: path))?[.type] as? FileAttributeType
        }
        let git = type(".git")
        return (git == .typeDirectory || git == .typeRegular) &&
            type("macvj.html") == .typeRegular && type("macos") == .typeDirectory &&
            type("macos/build.sh") == .typeRegular
    }

    private func discover() -> URL? {
        var folder = bundle.resolvingSymlinksInPath().deletingLastPathComponent()
        while folder.path != "/" {
            if isRepository(folder) { return folder }
            folder.deleteLastPathComponent()
        }
        return UserDefaults.standard.url(forKey: preference)
    }

    private func directory(_ folder: URL?) throws -> Int32 {
        guard let folder, folder.isFileURL, folder.resolvingSymlinksInPath().path == folder.path,
              isRepository(folder) else { throw MixError("Choose the jev-vj repository folder.") }
        let fd = open(folder.path, O_RDONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC)
        guard fd >= 0 else { throw MixError("Cannot open the repository folder.") }
        return fd
    }

    // Open only a regular file relative to the pinned repository directory.
    private func read(_ dir: Int32) throws -> String {
        let fd = openat(dir, "mixes.json", O_RDONLY | O_NOFOLLOW | O_NONBLOCK | O_CLOEXEC)
        guard fd >= 0 else { throw MixError("Cannot open mixes.json in this repository.") }
        let file = FileHandle(fileDescriptor: fd, closeOnDealloc: true)
        defer { try? file.close() }
        var info = stat()
        guard fstat(fd, &info) == 0, info.st_mode & S_IFMT == S_IFREG, info.st_size <= Self.limit,
              let data = try file.read(upToCount: Self.limit + 1), data.count == info.st_size,
              let text = String(data: data, encoding: .utf8) else {
            throw MixError("Expected a UTF-8 mixes.json file up to 1 MB.")
        }
        try validate(data)
        return text
    }

    func load(choosing folder: URL? = nil) throws -> String {
        let candidate = folder?.resolvingSymlinksInPath() ?? root ?? discover()
        let dir = try directory(candidate)
        defer { close(dir) }
        let text = try read(dir)
        root = candidate
        if folder != nil { UserDefaults.standard.set(candidate, forKey: preference) }
        return text
    }

    func save(previous: String, text: String) throws -> String {
        let data = Data(text.utf8)
        try validate(data)
        let dir = try directory(root)
        defer { close(dir) }
        // Vite uses the same exclusive temporary file. Recheck the original
        // bytes under the lock, then replace the complete document in one step.
        let temp = ".mixes.json.tmp"
        let fd = openat(dir, temp, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW | O_CLOEXEC, 0o600)
        guard fd >= 0 else {
            if errno == EEXIST { throw MixError("Another save is in progress. Try again.") }
            throw MixError("Cannot write to the repository folder.")
        }
        let file = FileHandle(fileDescriptor: fd, closeOnDealloc: true)
        do {
            try file.write(contentsOf: data)
            try file.close()
            guard try read(dir).utf8.elementsEqual(previous.utf8) else {
                throw MixError("mixes.json changed on disk. Reload before saving.")
            }
            guard renameat(dir, temp, dir, "mixes.json") == 0 else {
                throw MixError("Cannot replace mixes.json.")
            }
            return text
        } catch {
            unlinkat(dir, temp, 0)
            throw error
        }
    }
}

@MainActor
final class MixStore: NSObject, WKScriptMessageHandlerWithReply {
    private let document: URL
    private let repository = MixRepository()
    private let testing: Bool

    init(document: URL, testing: Bool) {
        self.document = document.standardizedFileURL
        self.testing = testing
    }

    func userContentController(_ controller: WKUserContentController,
                               didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.name == "mixStore", message.frameInfo.isMainFrame,
              let view = message.webView, view.url?.standardizedFileURL == document,
              message.frameInfo.request.url?.standardizedFileURL == document,
              let request = message.body as? [String: String], let action = request["action"] else {
            return (nil, "Invalid mix request.")
        }
        if testing {
            // The built-in rendering checks exercise the factory mixes, even in an edited checkout.
            return action == "load" ? (#"{"version":1,"mixes":[]}"#, nil) : (nil, "Read-only test.")
        }
        do {
            switch action {
            case "load":
                return (try await repository.load(), nil)
            case "choose":
                guard let window = view.window else { return (nil, "No active window.") }
                let panel = NSOpenPanel()
                panel.canChooseDirectories = true
                panel.canChooseFiles = false
                panel.canCreateDirectories = false
                panel.message = "Choose the jev-vj repository containing mixes.json."
                guard await panel.beginSheetModal(for: window) == .OK, let folder = panel.url else {
                    return (nil, "Folder selection cancelled.")
                }
                return (try await repository.load(choosing: folder), nil)
            case "save":
                if let previous = request["previous"], let text = request["text"] {
                    return (try await repository.save(previous: previous, text: text), nil)
                }
                fallthrough
            default:
                return (nil, "Invalid mix request.")
            }
        } catch { return (nil, error.localizedDescription) }
    }
}
