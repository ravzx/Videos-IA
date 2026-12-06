#!/bin/sh
# junta os arquivos de src/ em anim.js
cd "$(dirname "$0")/.." && cat src/base.js src/lucas.js src/props.js src/scenes.js src/cap.js src/main.js > anim.js
