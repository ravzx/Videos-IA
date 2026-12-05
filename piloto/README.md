# Como fingir ser piloto de avião?

Vídeo vertical 1080x1920, 30 fps, 1:43, 7 cenas, ritmo enxuto, narração com a voz Liam (ElevenLabs) e efeitos sonoros.
Fundo azul-marinho com destaque dourado, bonecos genéricos sem rosto, livro, claquete e aeroporto genéricos, sem logo de companhia aérea nem imagem do filme.

- `piloto-fingir.mp4`: versão com legenda
- `piloto-fingir-sem-legenda.mp4`: versão sem legenda
- `roteiro-narracao.md` / `legendas.srt`: texto da narração com a minutagem
- `index.html`: player no navegador (`?nocap`, `?t=30`)

Mesmo motor do `theranos/`: `cues.js` (roteiro), `tools/voice.py` (voz; "quepe" é enviado como "qué-pi" pra sair certo),
`tools/build_vo.js`, `tools/build_anim.sh`, `tools/render.js`, `tools/events.js` + `tools/mix.py` (efeitos e mixagem, -14 LUFS).
