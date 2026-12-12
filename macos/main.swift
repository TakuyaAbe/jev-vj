import AppKit
import WebKit
import UniformTypeIdentifiers

@MainActor
final class Player: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    let testing = CommandLine.arguments.contains("--smoke-test")
    private let document = Bundle.main.url(forResource: "MacVJ", withExtension: "html")
    private var window: NSWindow!
    private var view: WKWebView!
    private let camera = CameraInput()

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let document else { fail("MacVJ.html がありません"); return }
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "fullscreen")
        config.userContentController.add(camera, name: "cameraInput")
        config.userContentController.add(AudioInput(), name: "audioInput")
        config.userContentController.add(SyphonOutput(), name: "syphon")
        if #available(macOS 14, *) {
            // Keep drawing when the operator switches to the DJ application.
            config.preferences.inactiveSchedulingPolicy = .none
        }
        view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        view.uiDelegate = self
        let available = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1280, height: 800)
        let width = min(1440, available.width * 0.94, available.height * 1.5)
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: width, height: width * 9 / 16),
                          styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        window.title = "MacVJ"
        window.isReleasedWhenClosed = false
        window.contentMinSize = NSSize(width: 640, height: 360)
        window.backgroundColor = .black
        window.collectionBehavior = [.fullScreenPrimary]
        window.contentView = view
        window.center()
        if testing {
            DispatchQueue.main.asyncAfter(deadline: .now() + 75) { [self] in
                fail("MacVJ の描画テストが時間内に完了しませんでした")
            }
        } else {
            installMenus()
            window.makeKeyAndOrderFront(nil)
            window.makeFirstResponder(view)
            if #available(macOS 14, *) { NSApp.activate() }
            else { NSApp.activate(ignoringOtherApps: true) }
        }
        view.loadFileURL(document, allowingReadAccessTo: document)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        camera.shutdown { NSApp.reply(toApplicationShouldTerminate: true) }
        return .terminateLater
    }

    private func installMenus() {
        let bar = NSMenu()
        func submenu(_ title: String) -> NSMenu {
            let menu = NSMenu(title: title)
            bar.addItem(withTitle: title, action: nil, keyEquivalent: "").submenu = menu
            return menu
        }
        let app = submenu("MacVJ")
        app.addItem(withTitle: "MacVJ を隠す", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(.separator())
        app.addItem(withTitle: "MacVJ を終了", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let file = submenu("ファイル")
        file.addItem(withTitle: "閉じる", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        let edit = submenu("編集")
        edit.addItem(withTitle: "カット", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "コピー", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "ペースト", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "すべてを選択", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let display = submenu("表示")
        for (title, key, factor) in [("拡大", "+", 1), ("縮小", "-", -1), ("実際のサイズ", "0", 0)] {
            let item = display.addItem(withTitle: title, action: #selector(zoom(_:)), keyEquivalent: key)
            item.tag = factor
            item.target = self
        }
        display.addItem(.separator())
        let fullscreen = display.addItem(withTitle: "フルスクリーン", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fullscreen.keyEquivalentModifierMask = [.command, .control]
        let windows = submenu("ウインドウ")
        windows.addItem(withTitle: "しまう", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windows.addItem(withTitle: "拡大／縮小", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        NSApp.mainMenu = bar
        NSApp.windowsMenu = windows
    }

    @objc private func zoom(_ sender: NSMenuItem) {
        view.pageZoom = sender.tag == 0 ? 1 : min(3, max(0.5, view.pageZoom + CGFloat(sender.tag) * 0.1))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "fullscreen", message.frameInfo.isMainFrame, !testing {
            window.toggleFullScreen(nil)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard action.targetFrame?.isMainFrame == true,
              let url = action.request.url, url.isFileURL,
              url.standardizedFileURL.path == document?.standardizedFileURL.path else { return .cancel }
        return .allow
    }

    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin,
                 initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        .deny
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo) async -> [URL]? {
        guard !testing && frame.isMainFrame else { return nil }
        let panel = NSOpenPanel()
        let picker = try? await webView.evaluateJavaScript("document.body.dataset.picker")
        panel.allowedContentTypes = picker as? String == "image" ? [.image] : [.audio]
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        let response = await panel.beginSheetModal(for: window)
        window.makeFirstResponder(view)
        return response == .OK ? panel.urls : nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if testing { checkReady(); return }
        if CommandLine.arguments.contains("--syphon") {
            webView.evaluateJavaScript("document.getElementById('out').click()")
        }
        if CommandLine.arguments.contains("--showreel") {
            webView.evaluateJavaScript("document.querySelectorAll('#banks button')[12].click();document.getElementById('club').click()")
        }
    }

    private func checkReady() {
        view.evaluateJavaScript("window.macvjReady === true") { [self] result, error in
            if let error { fail(error.localizedDescription); return }
            if result as? Bool == true {
                checkArtwork(0)
                return
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [self] in checkReady() }
        }
    }

    // A background web view has no reliable animation frame clock. Step it
    // explicitly and read a pixel so both Canvas and WebGL have to paint.
    private func checkArtwork(_ index: Int) {
        if index == 72 {
            print("MacVJ WKWebView ready, 72 documents rendered")
            exit(0)
        }
        let bank = index < 60 ? index / 5 : index - 60
        let slot = index < 60 ? index % 5 : 5
        let script = """
        (() => {
          const buttons = document.querySelectorAll('#banks button')
          buttons[\(bank)].click()
          document.querySelectorAll('#cues button')[\(slot)].click()
          if (\(index) === 0) document.querySelector('#fx [data-key=U]').click()
          window.macvjTick()
          const p = document.getElementById('program')
          return p.dataset.cue === '\(bank + 1)-\(slot == 5 ? 11 : slot + 1)' &&
            p.getContext('2d').getImageData(800,450,1,1).data[3] === 255
        })()
        """
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.045) { [self] in
            view.evaluateJavaScript(script) { [self] result, error in
                if let error { fail(error.localizedDescription); return }
                guard result as? Bool == true else { fail("描画エラー \(index)"); return }
                checkArtwork(index + 1)
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fail(error.localizedDescription)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        fail(error.localizedDescription)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        fail("WebKit が停止しました")
    }

    private func fail(_ reason: String) {
        if testing {
            FileHandle.standardError.write(Data(("MacVJ: " + reason + "\n").utf8))
            exit(1)
        }
        let alert = NSAlert()
        alert.messageText = "MacVJ を表示できません"
        alert.informativeText = reason
        alert.runModal()
        NSApp.terminate(nil)
    }
}

let app = NSApplication.shared
let player = Player()
app.setActivationPolicy(player.testing ? .accessory : .regular)
app.delegate = player
app.run()
