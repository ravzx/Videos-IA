#!/bin/sh
# junta os arquivos de src/ em anim.js
cd "$(dirname "$0")/.." && cat src/base.js src/gabriel.js src/scenes.js src/world.js src/stub.js src/cap.js src/main.js > anim.js
