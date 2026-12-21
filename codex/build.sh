#!/bin/bash
set -eu
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-"$HOME/Android/Sdk"}
bt="$sdk/build-tools/${BUILD_TOOLS:-35.0.0}"
jar="$sdk/platforms/android-35/android.jar"
export JAVA_HOME=${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}
export PATH="$JAVA_HOME/bin:$bt:$PATH"
mkdir -p .work
export TMPDIR="$PWD/.work"
export JAVA_TOOL_OPTIONS="-Djava.io.tmpdir=$TMPDIR -Duser.home=$TMPDIR -XX:-UsePerfData"
out=Trener4110.apk
w=$(mktemp -d "$TMPDIR/apk.XXXXXX")
mkdir -p "$w"/{classes,assets}
cp index.html panel.css solid.js plus.js profiles.js geometry.js machine.js examples.js din.js grading.js drawing.js training.js exchange.js panel.js files.js "$w/assets/"
cp android/AndroidManifest.xml "$w/"
if [ "${1:-}" = test ]; then
  out=.work/test.apk
  sed -i 's/package="pl.trener.tokarka4110"/package="pl.trener.tokarka4110.test"/;s/Trener 4110/Trener Test/' "$w/AndroidManifest.xml"
  cp test/ui.js "$w/assets"
  sed -i 's|</body>|<script src="ui.js"></script></body>|' "$w/assets/index.html"
fi
javac --release 8 -classpath "$jar" -d "$w/classes" android/Main.java
d8 --min-api 26 --lib "$jar" --output "$w" "$w"/classes/pl/trener/tokarka4110/*.class
aapt package -f -M "$w/AndroidManifest.xml" -S android/res -A "$w/assets" -I "$jar" -F "$w/base.apk"
(cd "$w" && zip -q base.apk classes.dex)
zipalign -f 4 "$w/base.apk" "$w/aligned.apk"
if ! test -f .work/trainer.jks; then
  keytool -genkeypair -alias trainer -dname "CN=Trener Lokalny" -keyalg RSA -keysize 2048 -validity 8000 -keystore .work/trainer.jks -storepass android -keypass android
fi
apksigner sign --ks .work/trainer.jks --ks-pass pass:android --out "$out" "$w/aligned.apk"
apksigner verify "$out"
aapt dump permissions "$out"
rm -r "$w"
