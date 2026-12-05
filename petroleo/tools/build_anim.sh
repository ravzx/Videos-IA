#!/bin/bash
# junta as partes em anim.js
cd "$(dirname "$0")/.." && cat anim_base.js geo.js anim_scenes.js anim_cap.js anim_render.js > anim.js
