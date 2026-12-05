# Como roubar a Mona Lisa?

Vídeo vertical 1080x1920, 30 fps, 1:34, 8 cenas, ritmo enxuto (sem pausas longas), narração com a voz Liam (ElevenLabs) e efeitos sonoros.

- `mona-lisa.mp4`: versão com legenda
- `mona-lisa-sem-legenda.mp4`: versão sem legenda
- `roteiro-narracao.md` / `legendas.srt`: texto da narração com a minutagem
- `index.html`: player no navegador (`?nocap`, `?t=30`)

Mesmo motor do `pix/` e do `tomada/`: `cues.js` (roteiro), `tools/voice.py` (voz), `tools/build_vo.js` (encaixe da fala),
`tools/build_anim.sh` (junta `anim_base.js`, `anim_scenes.js`...), `tools/render.js` (quadros),
`tools/events.js` + `tools/mix.py` (efeitos e mixagem, -14 LUFS).
