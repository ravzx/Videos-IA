# O carro do leilão (Lucas)

Animação 2D cartoon, vertical 1080x1920, 30 fps, 1:59. Narração do Lucas em primeira pessoa (ElevenLabs, voz Liam, speed 1.1), ambientes e efeitos (ElevenLabs sound-generation), sem música, mixados em -14 LUFS.
Duas versões: `o-carro-do-leilao.mp4` (com legenda) e `o-carro-do-leilao-sem-legenda.mp4`.

- `roteiro.json` → falas; cada frase tem uma âncora (segundo do roteiro em que a imagem acontece)
- `tools/voice.py` → gera `voz/` com timestamps; `tools/build_vo.js` → `vo.js` (time warp suave: cada frase começa na sua imagem)
- `src/cap.js` → legendas (palavras-chave em verde-água); final com o botão + SEGUIR → ✓ SEGUINDO

- `src/` → código da animação (`tools/build.sh` junta tudo em `anim.js`)
  - `base.js`: câmera com parallax (`layer(d, ...)`), estilo (contorno fino, cor chapada, sombra suave, luz de recorte, granulação)
  - `lucas.js`: **o Lucas é desenhado por uma única função `lucas()`** em todas as cenas (respira, pisca, emoção pelos olhos e sobrancelhas, boca fechada); `auctioneer()` = leiloeiro
  - `props.js`: chave, notas, maços em plástico filme, celular, sedã (lado e traseira), lanchonete, galpão, quarto, posto, prédio da PF
  - `scenes.js`: as 9 cenas; trocas sempre contínuas (pilha some revelando a rua, câmera entra pela porta do galpão, o sedã segue para a rua, parede passa na frente, câmera entra na tela, a onda vira a borda do colchão, a foto vira o cenário, o vidro do carro se divide)
- `sfx/biblioteca.json` → prompts dos sons; `tools/sfx_gen.py` gera os que faltam
- `tools/mix.py` → linha do tempo dos sons + loudnorm
- Render: `python3 tools/voice.py && node tools/build_vo.js && ./tools/build.sh && NODE_PATH=$(npm root -g) node tools/render.js mudo.mp4 6 && python3 tools/mix.py mudo.mp4 o-carro-do-leilao.mp4` (sem legenda: `NOCAP=1` no render)`

| Tempo | Cena | Sons |
|---|---|---|
| 0:00–0:06 | Chave gira, vira notas de 100 que empilham | chave tilintando, notas caindo |
| 0:06–0:26 | Lanchonete fechada → rua (parallax) → galpão do Detran → plaquinha → martelo | rua à noite, eco de galpão, martelo (0:24) |
| 0:26–0:46 | Sedã até a garagem, lâmpada balançando, porta-malas, carpete, 4 parafusos, tampa, dinheiro e celular | carro, garagem, porta-malas, carpete, parafusadeira, tampa, plástico |
| 0:46–1:06 | Pacotes em arco até a cama, contando notas, celular liga, "34 chamadas perdidas", vibra | quarto/vento, notas, celular ligando, vibração |
| 1:06–1:18 | Dentro da tela: onda sonora branca | chiado de ligação, bip de encerrada (1:17) |
| 1:18–1:35 | Linha vira o colchão; conta mais rápido, trava, olha para a câmera | notas aceleradas, depois silêncio |
| 1:35–1:46 | Celular vibra, chega a foto, a foto vira o banco de trás do carro | vibração, motor em marcha lenta |
| 1:46–1:55 | Tela dividida: 1 = posto de dia, 2 = Polícia Federal à noite | drone tenso |
| 1:55–2:00 | Números pulsam, Lucas aponta, "COMENTA 1 OU 2" | impacto (1:56) |
