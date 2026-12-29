#!/usr/bin/env bash
# Optional low-sample pose reviews only. No texture bakes.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p docs/proofs
export PROOFS=1
if [[ "${1:-both}" != npc ]]; then
  bash scripts/blender.sh auto
  montage .generated/auto-{0..5}.png -background '#dad7d1' -tile 3x2 -geometry 550x550+2+2 -quality 91 docs/proofs/turntable.jpg
fi
if [[ "${1:-both}" != auto ]]; then
  bash scripts/blender.sh npc
  for pose in walk wave; do
    convert ".generated/$pose.png" -quality 93 "docs/proofs/$pose.jpg"
  done
fi
