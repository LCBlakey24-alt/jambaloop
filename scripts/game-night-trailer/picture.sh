#!/usr/bin/env bash
set -eu
cd "$1"
# Rec.709 limited range for TV. Produce a review master and a smaller copy
# for the built-in player. The TV receives H.264 Main profile at 720p.
for size in 720 1080; do
  if [ "$size" = 720 ]; then crf=20; rate=3500k; profile=main; level=3.1
  else crf=17; rate=5200k; profile=high; level=4.1; fi
  ffmpeg -y -nostdin -loglevel error -threads 2 -framerate 24 -i 'frames/%03d.jpg' -an \
    -vf "scale=-2:${size}:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p" \
    -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -threads 2 \
    -preset veryfast -crf "$crf" -maxrate "$rate" -bufsize 7M -profile:v "$profile" -level "$level" -g 48 "${size}-silent.mp4"
done
