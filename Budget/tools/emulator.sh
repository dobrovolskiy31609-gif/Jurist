#!/usr/bin/env bash
# Run only on a fresh CI runner. This AVD has no account or external data.
set -euo pipefail
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_EMULATOR_HOME="$ANDROID_USER_HOME"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
image='system-images;android-34;google_apis;x86_64'
sdkmanager --install 'emulator' "$image" >/dev/null
echo 'no' | avdmanager create avd --name budget-ci --package "$image" --device pixel_6 --force --path "$ANDROID_AVD_HOME/budget-ci.avd"
test -f "$ANDROID_AVD_HOME/budget-ci.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-34\n' "$ANDROID_AVD_HOME/budget-ci.avd" > "$ANDROID_AVD_HOME/budget-ci.ini"
emulator -list-avds
if [[ -c /dev/kvm && ! -w /dev/kvm ]]; then
  sudo setfacl -m "u:$(id -un):rw" /dev/kvm
fi
adb start-server
emulator -avd budget-ci -no-window -no-snapshot -no-boot-anim -no-audio -gpu swiftshader_indirect -camera-back none -camera-front none -cores 2 -memory 3072 >/tmp/budget-emulator.log 2>&1 &
emu=$!
trap 'adb emu kill || true' EXIT
for i in {1..100}; do
  if ! kill -0 "$emu" 2>/dev/null; then tail -40 /tmp/budget-emulator.log; exit 1; fi
  if [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; then break; fi
  sleep 3
done
adb shell getprop sys.boot_completed | grep 1 || { tail -40 /tmp/budget-emulator.log; exit 1; }
adb shell input keyevent 82
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb install /tmp/budget-test.apk
adb shell am start -W -n ru.budunov.budget/.MainActivity
python3 Budget/tests/mobile.py
