#!/usr/bin/env bash
set -eu
mkdir -p .generated
export BLENDER_USER_CONFIG="$PWD/.generated/blender-config"
export BLENDER_USER_EXTENSIONS="$PWD/.generated/blender-extensions"
export XDG_CACHE_HOME="$PWD/.generated/cache"
blender -b --factory-startup -t 4 --python-exit-code 1 -P "scripts/blender/build_$1.py" > ".generated/$1.log" 2>&1 || { tail -40 ".generated/$1.log"; exit 1; }
tail -6 ".generated/$1.log"
