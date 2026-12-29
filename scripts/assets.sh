#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .generated public/assets
python3 scripts/paint.py
python3 scripts/materials.py
python3 scripts/market.py
for asset in auto npc bazaar lod; do bash scripts/blender.sh "$asset"; done
node scripts/compress.mjs auto npc_rigged bazaar lod
npm run raster
