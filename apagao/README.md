# O apagão — Gabriel (parte 1)

História de sobrevivência, vertical 1080x1920, 30 fps, ~1:47, narração em terceira pessoa.

- `o-apagao.mp4` — com legenda · `o-apagao-sem-legenda.mp4` — sem legenda
- `index.html` — a mesma animação rodando sozinha no navegador (clique para começar)
- `narracao_minutagem.txt` — cada frase da narração com o tempo exato no vídeo

## Como foi feito
- Animação em canvas (`src/*.js`, juntados em `anim.js` por `tools/build.sh`); cada cena é desenhada no tempo do roteiro.
- Narração: ElevenLabs, voz **Brian** (grave e calma, de trailer), `tools/voice.py` (só gera cenas que ainda não têm mp3).
  `tools/timing_local.py` remonta `voz/timing.json` pelos silêncios dos mp3, sem gastar crédito.
- `tools/build_vo.js` encaixa as falas e comprime a animação (ritmo enxuto) → `vo.js` (tempo, legendas).
- Trilha original sintetizada em código (`tools/synth.py`): piano solto, cordas tensas, drones graves, tambores lentos e batida de coração.
  Os efeitos que faltavam (vento, pássaros, alarme de carro, vidro quebrando, gritos distantes, zumbido elétrico, estalo, respiração, cães) também.
- `tools/mix.py`: voz + trilha + efeitos, efeitos abaixando quando a voz fala, -14 LUFS.
- Render: `NODE_PATH=$(npm root -g) node tools/render.js saida.mp4 6` (`NOCAP=1` para sem legenda), depois `python3 tools/mix.py`.

## Pendente
As cenas 8 e 9 estão sem voz (acabou o crédito da ElevenLabs). Quando houver crédito:
`python3 tools/voice.py` (gera só a cena 8 e grava o tempo dela), `node tools/build_vo.js`, `./tools/build.sh`, renderizar e mixar de novo.
