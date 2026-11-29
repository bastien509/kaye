#!/bin/bash
# Records one Android take while driving the real Kaye app over adb.  usage: phone.sh <take>
export MSYS_NO_PATHCONV=1
A="$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe"; D="-s R5CWC3TLZEF"
OUT="$(dirname "$0")/raw"; mkdir -p "$OUT"
bnd() { "$A" $D shell uiautomator dump /sdcard/u.xml >/dev/null; "$A" $D shell cat /sdcard/u.xml | tr '>' '\n' | grep "$1" | grep -o 'bounds="[^"]*"' | sed -E 's/.*\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\].*/\1 \2 \3 \4/' | awk '{print int(($1+$3)/2)" "int(($2+$4)/2)}'; }
tap() { local p; p=$(bnd "$1" | ${2:-head} -1); [ -n "$p" ] && "$A" $D shell input tap $p; }
swipe() { "$A" $D shell input swipe 720 $1 720 $2 ${3:-900}; }
tab() { case "$1" in today) x=132;; snap) x=426;; note) x=720;; owed) x=1014;; month) x=1307;; esac; "$A" $D shell input tap $x 2850; }
rec_start() { "$A" $D shell "screenrecord --bit-rate 20000000 --time-limit 170 /sdcard/take.mp4" & REC=$!; sleep 1.5; }
rec_stop() { "$A" $D shell pkill -INT screenrecord; wait $REC 2>/dev/null; sleep 1.5; "$A" $D pull /sdcard/take.mp4 "$OUT/$1.mp4" >/dev/null && echo "saved $1 $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$1.mp4")s"; }

"$A" $D shell input keyevent KEYCODE_WAKEUP
"$A" $D shell am start -n com.petiht.kaye/.MainActivity >/dev/null 2>&1; sleep 2
case "$1" in
  a_today)
    tab today; sleep 2; swipe 900 2200 400; swipe 900 2200 400; sleep 1
    rec_start; sleep 3; swipe 2300 1300 2500; sleep 2.5; swipe 2300 1300 2500; sleep 2.5; rec_stop a_today ;;
  a_snap)
    tab snap; sleep 2; swipe 900 2200 400; sleep 1
    rec_start; sleep 2
    tap 'text="Page with a mistake"'; sleep 2.5
    tap 'text="Read this page"'; sleep 4
    tap 'text="Send this photo"'; sleep 8
    swipe 2300 1100 1600; sleep 4
    swipe 2300 1300 1600; sleep 3
    rec_stop a_snap ;;
  a_note)
    tab note; sleep 2; swipe 900 2200 400; sleep 1
    rec_start; sleep 2
    tap 'text="HT · jounen mache"'; sleep 2.5
    tap 'text="Turn into lines"'; sleep 8
    swipe 2300 1000 1600; sleep 3.5
    swipe 2300 1200 1600; sleep 3
    rec_stop a_note ;;
esac
