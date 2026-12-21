#!/usr/bin/env bash
set -eu
work=$1
out=$2
mkdir -p "$out"
mux () {
  ffmpeg -nostdin -v error -y -i "$work/$1-silent.mp4" -i "$work/trailer-mix.wav" \
    -map 0:v -map 1:a -c:v copy -c:a aac -ar 48000 -b:a 192k -metadata title="Jambaloop | Game night starts here" \
    -metadata artist="Rookie Quest Games" -movflags +faststart "$2"
}
mux 720 public/videos/game-night-trailer.mp4
mux 1080 "$out/Jambaloop-Game-Night-1080p.mp4"
cp "$work/frames/poster.jpg" "$out/Jambaloop-Game-Night-poster.jpg"
ffmpeg -nostdin -v error -y -i "$work/frames/poster.jpg" -vf scale=1280:720 -q:v 3 public/videos/game-night-trailer.jpg
cp public/videos/game-night-trailer.vtt "$out/Jambaloop-Game-Night-1080p.vtt"
