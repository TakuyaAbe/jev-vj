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
        guard let document else { fail("Missing MacVJ.html"); return }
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
        window.title = "MacVJ 1.1"
        window.isReleasedWhenClosed = false
        window.contentMinSize = NSSize(width: 640, height: 360)
        window.backgroundColor = .black
        window.collectionBehavior = [.fullScreenPrimary]
        window.contentView = view
        window.center()
        if testing {
            DispatchQueue.main.asyncAfter(deadline: .now() + 120) { [self] in
                fail("Artwork test timed out")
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
        app.addItem(withTitle: "Hide MacVJ", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(.separator())
        app.addItem(withTitle: "Quit MacVJ", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let file = submenu("File")
        file.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        let edit = submenu("Edit")
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let display = submenu("View")
        for (title, key, factor) in [("Zoom In", "+", 1), ("Zoom Out", "-", -1), ("Actual Size", "0", 0)] {
            let item = display.addItem(withTitle: title, action: #selector(zoom(_:)), keyEquivalent: key)
            item.tag = factor
            item.target = self
        }
        display.addItem(.separator())
        let fullscreen = display.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fullscreen.keyEquivalentModifierMask = [.command, .control]
        let windows = submenu("Window")
        windows.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windows.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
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
        if CommandLine.arguments.contains("--type") {
            webView.evaluateJavaScript("document.querySelectorAll('#banks button')[9].click();document.getElementById('hide').click()")
        }
        if CommandLine.arguments.contains("--showreel") {
            webView.evaluateJavaScript("document.querySelectorAll('#banks button')[12].click();document.getElementById('club').click()")
        }
        if CommandLine.arguments.contains("--after-hours") {
            webView.evaluateJavaScript("document.getElementById('hour').click()")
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
        if index == 218 {
            print("MacVJ WKWebView ready, 98 original documents and 120 After Hours editions rendered")
            checkCamera()
            return
        }
        let bank = index >= 98 ? (index - 98) / 10 :
            index >= 96 ? 2 + index - 96 : index < 60 ? index / 5 : (index - 60) % 12
        let slot = index < 60 ? index % 5 : 5 + (index - 60) / 12
        let expected = index >= 98 ? 15 + (index - 98) % 10 :
            index >= 96 ? 14 : slot >= 5 ? slot + 6 : slot + 1
        let script = """
        (() => {
          const buttons = document.querySelectorAll('#banks button')
          buttons[\(bank)].click()
          if (\(index) >= 98) document.querySelectorAll('#editions button')[1 + (\(index) - 98) % 10].click()
          else if (\(index) >= 96) document.querySelector('#tools button:last-child').click()
          else document.querySelectorAll('#cues button')[\(slot)].click()
          if (\(index) === 0) document.querySelector('#fx [data-key=U]').click()
          window.macvjTick()
          const p = document.getElementById('program')
          return p.dataset.cue === '\(bank + 1)-\(expected)' &&
            p.getContext('2d').getImageData(800,450,1,1).data[3] === 255
        })()
        """
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.045) { [self] in
            view.evaluateJavaScript(script) { [self] result, error in
                if let error { fail(error.localizedDescription); return }
                guard result as? Bool == true else { fail("Render failed \(index)"); return }
                checkArtwork(index + 1)
            }
        }
    }

    private func checkCamera() {
        let script = """
        document.querySelectorAll('#banks button')[11].click()
        document.querySelector('#fx [data-key=U].on')?.click()
        document.getElementById('webcam').click()
        for (let i = 0; i < 50 && document.getElementById('shutter').disabled; i++)
          await new Promise(r => setTimeout(r, 60))
        await new Promise(r => setTimeout(r, 60))
        window.macvjTick()
        const rgb = document.getElementById('program').getContext('2d').getImageData(740,350,1,1).data
        if (document.getElementById('shutter').disabled || rgb[0] < rgb[1]+60 || rgb[0] < rgb[2]+60)
          return document.getElementById('camera').innerText + ' RGB ' + rgb.join(',')
        document.getElementById('webcam').click()
        return 'ok'
        """
        view.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { [self] result in
            switch result {
            case .failure(let error): fail(error.localizedDescription)
            case .success(let value):
                guard value as? String == "ok" else { fail("Camera: \(String(describing: value))"); return }
                print("Camera button → native JPEG → Lightroom pixel verified (simulated)")
                exit(0)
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
        fail("WebKit stopped")
    }

    private func fail(_ reason: String) {
        if testing {
            FileHandle.standardError.write(Data(("MacVJ: " + reason + "\n").utf8))
            exit(1)
        }
        let alert = NSAlert()
        alert.messageText = "Cannot open MacVJ"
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
