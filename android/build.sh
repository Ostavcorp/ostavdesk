#!/usr/bin/env bash
# Builds android/build/OstavDesk.apk on Linux (used by GitHub Actions). Needs ANDROID_HOME and a JDK.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
sdk="${ANDROID_HOME:?ANDROID_HOME is not set}"
tools="$sdk/build-tools/$(ls "$sdk/build-tools" | sort -V | tail -1)"
platform="$sdk/platforms/android-35"
[ -d "$platform" ] || platform="$sdk/platforms/$(ls "$sdk/platforms" | sort -V | tail -1)"
android="$platform/android.jar"
key="${OSTAVDESK_KEYSTORE:-$here/ci-demo-signing.p12}"
build="$here/build"
manifest="$here/AndroidManifest.xml"
if [ -n "${GITHUB_RUN_NUMBER:-}" ]; then
  manifest="${RUNNER_TEMP:-/tmp}/ostavdesk-manifest.xml"
  sed -E "s/android:versionCode=\"[0-9]+\"/android:versionCode=\"$GITHUB_RUN_NUMBER\"/" "$here/AndroidManifest.xml" > "$manifest"
fi
rm -rf "$build" && mkdir -p "$build/res/drawable-nodpi" "$build/classes" "$build/dex"
python3 "$here/embed.py" "$build/EmbeddedPage.java"
cp "$here/../web/dist/icon-192.png" "$build/res/drawable-nodpi/app_icon.png"
"$tools/aapt2" compile --dir "$build/res" -o "$build/compiled.zip"
"$tools/aapt2" link -o "$build/unsigned.apk" -I "$android" --manifest "$manifest" "$build/compiled.zip"
javac -encoding UTF-8 --release 8 -classpath "$android" -d "$build/classes" "$here/MainActivity.java" "$build/EmbeddedPage.java"
"$tools/d8" --lib "$android" --min-api 26 --output "$build/dex" $(find "$build/classes" -name '*.class')
(cd "$build/dex" && zip -q "$build/unsigned.apk" classes.dex)
"$tools/zipalign" -f -P 16 4 "$build/unsigned.apk" "$build/aligned.apk"
"$tools/apksigner" sign --ks "$key" --ks-key-alias ostavdesk --ks-pass pass:android --key-pass pass:android --v4-signing-enabled false --out "$build/OstavDesk.apk" "$build/aligned.apk"
"$tools/apksigner" verify "$build/OstavDesk.apk"
echo "Built $build/OstavDesk.apk"
