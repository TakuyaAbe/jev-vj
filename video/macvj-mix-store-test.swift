// swiftc -swift-version 6 macos/MixStore.swift video/macvj-mix-store-test.swift -o /tmp/macvj-mix-store-test
// Uses disposable checkout markers and an isolated preference key. No app or Git process is started.
import Foundation

@main
struct MixStoreTest {
    @MainActor
    static func rejects(_ operation: () async throws -> String) async {
        do {
            _ = try await operation()
            fatalError("Unexpectedly accepted an unsafe mix request")
        } catch {}
    }

    @MainActor
    static func main() async throws {
        let fm = FileManager.default
        let key = "MixStoreTest-" + UUID().uuidString
        let temp = fm.temporaryDirectory.appendingPathComponent(key)
        let root = temp.appendingPathComponent("checkout")
        let file = root.appendingPathComponent("mixes.json")
        let lock = root.appendingPathComponent(".mixes.json.tmp")
        let empty = "{\"version\":1,\"mixes\":[]}\n"
        let edited = #"{"version":1,"mixes":[{"id":"preset-0","name":"春","clips":[{"source":"app:0:0","beats":16}]}]}"#
        let app = root.appendingPathComponent("video/out/macvj/1.7/MacVJ.app")
        try fm.createDirectory(at: app, withIntermediateDirectories: true)
        defer {
            try? fm.removeItem(at: temp)
            UserDefaults.standard.removeObject(forKey: key)
        }
        try fm.createDirectory(at: root.appendingPathComponent("macos"), withIntermediateDirectories: true)
        for path in ["macvj.html", "macos/build.sh", ".git"] {
            try Data().write(to: root.appendingPathComponent(path))
        }
        let store = MixRepository(bundle: app, preference: key)
        await rejects { try await store.load() }
        try Data(empty.utf8).write(to: file)
        let original = try await store.load()
        precondition(original == empty)
        let saved = try await store.save(previous: original, text: edited)
        let bytes = try Data(contentsOf: file)
        precondition(saved == edited && bytes == Data(edited.utf8))
        await rejects { try await store.save(previous: original, text: empty) }
        for bad in ["{", "{}", edited.replacingOccurrences(of: "16", with: "0"),
                    edited.replacingOccurrences(of: "16", with: "true"),
                    edited.replacingOccurrences(of: "16", with: "8.5"),
                    edited.replacingOccurrences(of: "16", with: "8,\"extra\":0"),
                    edited.replacingOccurrences(of: "preset-0", with: "preset-5"),
                    edited.replacingOccurrences(of: "app:0:0", with: "../invalid"),
                    edited + String(repeating: " ", count: 1_048_576)] {
            await rejects { try await store.save(previous: edited, text: bad) }
        }
        precondition(!fm.fileExists(atPath: lock.path))
        try Data("busy".utf8).write(to: lock)
        await rejects { try await store.save(previous: edited, text: empty) }
        let lockContents = try Data(contentsOf: lock)
        precondition(lockContents == Data("busy".utf8))
        try fm.removeItem(at: lock)
        let untouched = try Data(contentsOf: file)
        precondition(untouched == bytes)
        print("Checkout discovery, exact bytes, invalid data, stale save and busy file OK")

        let other = temp.appendingPathComponent("other")
        try fm.moveItem(at: file, to: other)
        try fm.createSymbolicLink(at: file, withDestinationURL: other)
        await rejects { try await store.load() }
        await rejects { try await store.save(previous: edited, text: empty) }
        let outside = try Data(contentsOf: other)
        precondition(outside == bytes && !fm.fileExists(atPath: lock.path))
        try fm.removeItem(at: file)
        try fm.moveItem(at: other, to: file)
        let moved = temp.appendingPathComponent("MacVJ.app")
        let detached = MixRepository(bundle: moved, preference: key)
        await rejects { try await detached.load() }
        await rejects { try await detached.load(choosing: temp) }
        let chosen = try await detached.load(choosing: root)
        let reopened = try await MixRepository(bundle: moved, preference: key).load()
        precondition(chosen == edited && reopened == edited)
        print("Symlink rejection, explicit repository choice and reopening a relocated app OK")
    }
}
