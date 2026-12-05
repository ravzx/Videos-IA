# Pix por dentro — vídeo explicativo (9:16)

"O que acontece entre você apertar 'pagar' e o Pix cair" — 1080x1920, 30 fps, 1:55.

| Arquivo | O que é |
|---|---|
| `pix-por-dentro.mp4` | Vídeo final (1:59) com narração (ElevenLabs, voz Liam) e legenda |
| `pix-por-dentro-sem-legenda.mp4` | Mesmo vídeo com narração, sem legenda (`NOCAP=1 node tools/render.js ...` / `index.html?nocap`) |
| `roteiro-narracao.md` | Roteiro da narração com minutagem de cada frase |
| `legendas.srt` | Mesmos tempos em SRT (importa no CapCut) |
| `index.html` | Versão HTML da animação, em tela cheia (pra gravar a tela ou revisar) |
| `cues.js` | Texto da narração/legendas e tempos de cada cena |
| `anim.js` | Motor da animação (canvas, determinístico: `render(t)`) |
| `tools/render.js` | Re-renderiza o MP4 (Playwright + ffmpeg) |

## Abrir o HTML
Abra `index.html` no Chrome → clique → `F` tela cheia. Espaço pausa, ← → pulam 5 s, `R` reinicia. `index.html?t=48` começa em 0:48.

## Re-renderizar
```
npm i -g playwright   # se precisar
node tools/render.js pix-por-dentro.mp4 4
node tools/srt.js     # regenera legendas.srt e roteiro-narracao.md
```
Para mudar texto/tempo de uma fala, edite `cues.js` (as animações acompanham os tempos das falas).

## Narração
`voz/` tem o áudio de cada cena e `voz/timing.json` o tempo de cada fala. `vo.js` (gerado por `tools/build_vo.js`)
remapeia o tempo da animação pra que cada momento visual caia na frase certa.
Refazer tudo: `python3 tools/voice.py <scenes.json> voz` → `node tools/build_vo.js` → `node tools/srt.js` →
`node tools/render.js mudo.mp4` → `python3 tools/mix.py mudo.mp4 pix-por-dentro.mp4`.
`index.html?novo` toca a versão com os tempos do roteiro original.

## Efeitos sonoros
`sfx/biblioteca.json` = efeitos (prompt + duração) gerados na ElevenLabs por `tools/sfx_gen.py`.
`sfx/eventos.json` = `[tempo no roteiro original, efeito, volume em dB]`; `tools/mix.py` remapeia para o tempo do vídeo,
normaliza cada efeito e abaixa os efeitos automaticamente quando a voz fala.
