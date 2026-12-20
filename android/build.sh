#!/bin/bash
# Budowa APK bez Gradle. Użycie: ./build.sh [debug]   (debug = pozwala na test przez CDP)
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-$HOME/Android/Sdk}; BT=$SDK/build-tools/36.0.0; JAR=$SDK/platforms/android-34/android.jar
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
$BT/aapt2 compile --dir res -o "$W/res.zip"
$BT/aapt2 link ${1:+--debug-mode} -o "$W/a.apk" -I "$JAR" --manifest AndroidManifest.xml -A ../app "$W/res.zip"
mkdir "$W/cls"; javac -nowarn --release 11 -cp "$JAR" -d "$W/cls" $(find src -name '*.java') 2>&1 | grep -v '^Note' || true
$BT/d8 --release --min-api 26 --lib "$JAR" --output "$W" $(find "$W/cls" -name '*.class')
(cd "$W" && zip -q a.apk classes.dex)
$BT/zipalign -f 4 "$W/a.apk" "$W/b.apk"
OUT=${1:+$W/debug.apk}; OUT=${OUT:-../MANUALplus4110.apk}
[ -n "$1" ] && OUT=../MANUALplus4110-debug.apk
$BT/apksigner sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --key-pass pass:android --v4-signing-enabled false --out "$OUT" "$W/b.apk"
echo "Gotowe: $(realpath "$OUT")"
