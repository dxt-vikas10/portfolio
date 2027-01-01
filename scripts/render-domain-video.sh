#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
ffmpeg -hide_banner -loglevel error -y -i public/domain-visual.webp \
  -vf "scale=2560:-1,zoompan=z='1.04+0.12*(1+cos(2*PI*on/419))/2':x='iw*0.57-iw/zoom*0.57':y='ih*0.39-ih/zoom*0.39':d=420:s=1280x720:fps=60" \
  -frames:v 420 -c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p -movflags +faststart -an public/domain-opening-v2.mp4
ffmpeg -hide_banner -loglevel error -y -i public/domain-opening-v2.mp4 \
  -vf 'scale=960:540,fps=30' -c:v libx264 -preset fast -crf 24 -pix_fmt yuv420p -movflags +faststart -an public/domain-opening-lite-v2.mp4
