#!/bin/sh
# Build an offline app beside MacVJ.html. Optional argument: another asset directory.
set -eu

src=$(cd "$(dirname "$0")" && pwd)
out=$(cd "${1:-$src/../video/out/macvj}" && pwd)
if [ ! -s "$out/MacVJ.html" ]; then
  echo "Missing $out/MacVJ.html" >&2
  exit 1
fi

dest="$out/MacVJ.app"
id=me.sayuno.MacVJ
if [ -e "$dest" ] && [ "$(plutil -extract CFBundleIdentifier raw "$dest/Contents/Info.plist")" != "$id" ]; then
  echo "Refusing to replace a different app: $dest" >&2
  exit 1
fi

stage=$(mktemp -d "$out/.macvj.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
app="$stage/MacVJ.app"
res="$app/Contents/Resources"
bin="$app/Contents/MacOS"
plist="$app/Contents/Info.plist"
mkdir -p "$bin" "$res"
cp -X "$out/MacVJ.html" "$res/MacVJ.html"

cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>MacVJ</string>
  <key>CFBundleIdentifier</key><string>$id</string>
  <key>CFBundleExecutable</key><string>MacVJ</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleDevelopmentRegion</key><string>en</string>
  <key>CFBundleShortVersionString</key><string>1.7</string>
  <key>CFBundleVersion</key><string>10</string>
  <key>NSAudioCaptureUsageDescription</key><string>Use playback from the selected app or all apps to animate visuals to the beat. No audio is saved.</string>
  <key>NSCameraUseContinuityCameraDeviceType</key><true/>
  <key>NSCameraUsageDescription</key><string>Show live video in Lightroom. Capture and Record save photos and silent movies in Pictures/MacVJ.</string>
  <key>NSMicrophoneUsageDescription</key><string>Use the selected audio input to animate graphics to the beat. Audio is not saved.</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict>
</plist>
PLIST

if [ -f "$src/MacVJ.png" ]; then
  icons="$stage/MacVJ.iconset"
  mkdir "$icons"
  for n in 16 32 128 256 512; do
    sips -z "$n" "$n" "$src/MacVJ.png" --out "$icons/icon_${n}x${n}.png" >/dev/null
    sips -z "$((n*2))" "$((n*2))" "$src/MacVJ.png" --out "$icons/icon_${n}x${n}@2x.png" >/dev/null
  done
  iconutil -c icns -o "$res/MacVJ.icns" "$icons"
  plutil -insert CFBundleIconFile -string MacVJ.icns "$plist"
fi
plutil -lint "$plist"

for arch in arm64 x86_64; do
  xcrun swiftc -swift-version 6 -O -module-cache-path "$stage/cache" \
    -target "$arch-apple-macosx12.0" "$src/main.swift" "$src/AudioInput.swift" "$src/PlaybackInput.swift" \
    "$src/CameraInput.swift" "$src/SyphonOutput.swift" "$src/MixStore.swift" -o "$stage/$arch"
done
xcrun lipo -create "$stage/arm64" "$stage/x86_64" -output "$bin/MacVJ"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict "$app"

# Stage on the destination volume. Only replace the prior app after verification.
if [ -e "$dest" ]; then mv "$dest" "$stage/prior.app"; fi
if ! mv "$app" "$dest"; then
  if [ -e "$stage/prior.app" ]; then mv "$stage/prior.app" "$dest"; fi
  exit 1
fi
echo "$dest"
