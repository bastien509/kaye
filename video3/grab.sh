#!/bin/bash
# usage: grab.sh <id> — waits for the newest complete Adam clip from today in Downloads and moves it to voice/<id>.mp3
D=/c/Users/admin/Downloads; V="$(dirname "$0")/voice"; mkdir -p "$V"
for i in $(seq 1 40); do
  f=$(ls -t "$D"/ElevenLabs_2026-11-26T*Adam*.mp3 2>/dev/null | head -1)
  if [ -n "$f" ]; then
    s1=$(stat -c %s "$f"); sleep 1; s2=$(stat -c %s "$f")
    if [ "$s1" -gt 1000 ] && [ "$s1" = "$s2" ]; then mv "$f" "$V/$1.mp3"; printf "%s %ss\n" "$1" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V/$1.mp3")"; exit 0; fi
  fi
  sleep 1
done
echo "no new clip for $1"; exit 1
