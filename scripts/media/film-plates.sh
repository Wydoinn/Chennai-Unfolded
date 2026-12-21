#!/bin/sh
# Build dialled-down versions for standard density screens and phones.
set -eu
cd public/scenes/cinema
for shot in light central ripon; do
  cwebp -quiet -resize 1440 0 -m 6 -q 87 "$shot.webp" -o "$shot-screen.webp"
  if [ "$shot" != ripon ]; then
    ffmpeg -v error -y -i "$shot-mask.png" -vf 'scale=1440:-1:flags=area' -frames:v 1 "$shot-screen-mask.png"
  fi
done
