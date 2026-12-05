# Vídeos IA — preferências do projeto

Vídeos explicativos animados, verticais (1080x1920, 30 fps), para TikTok/Reels, em português do Brasil.
O primeiro projeto está em `pix/` e serve de modelo (motor de animação, narração, efeitos, render).

## Roteiro e narração: diga o óbvio
O público é brasileiro comum, que nunca pensou no assunto. Ao escrever ou adaptar a fala:
- **Nada de frase telegráfica ou lista solta.** Cada frase diz quem faz o quê, o que é a coisa e pra quem.
  - Não: "Na hora volta: nome, banco, conta."
  - Sim: "Na hora, volta direto pro seu banco uma ficha com o nome, o banco e a conta de quem vai receber."
- Nomeie o sujeito e o objeto, mesmo que pareça repetitivo ("o seu banco", "o banco do seu amigo", "o dinheiro").
- Ao citar uma sigla ou sistema, diga logo em seguida o que ele é e o que faz, em palavras simples.
- Evite pronomes vagos ("ele", "isso", "lá") quando não estiver 100% claro a quem se referem.
- Se o roteiro do usuário vier telegráfico, proponha a versão explicada antes de gerar a voz e mostre as mudanças.
- Nunca invente números, estatísticas, porcentagens ou nomes de bancos: use só os do roteiro.

## Chamada final (CTA) padrão
- Todo vídeo termina com a fala: **"Me segue aqui se quiser ver mais histórias como essa."**
  Se o roteiro do usuário trouxer outra CTA (ex.: "Comenta o que você quer que eu explique no próximo"), trocar por essa, a menos que ele peça outra explicitamente.
- Visual da CTA: botão "+ SEGUIR" na cor de destaque, uma mãozinha toca e ele vira "✓ SEGUINDO" com brilho (ver `scene7` em `piloto/anim_scenes.js`); som: pop, toque e "success".

## Formato
- Deixar livres a faixa de baixo (~20%) e a lateral direita (interface do TikTok/Reels).
- Legibilidade primeiro: nenhum texto cortado, coberto ou com caixa por cima.
- Entregar duas versões: com legenda e sem legenda.
- Legenda: centralizada na tela (x=540), ~50px, peso 700, palavras-chave em verde-água chapado, sem neon/brilho nem contorno grosso (só sombra discreta).

## Voz e som
- Narração: ElevenLabs, voz **Liam** (`TX3LPaxmHKxFdv7VOQHJ`), `eleven_multilingual_v2`, speed 1.1.
  A chave já está no ambiente (proxy injeta `xi-api-key`). Plano gratuito: só vozes padrão via API.
- Escrever números e siglas por extenso no texto falado (ex.: "ésse pê í", "trezentos e dezenove vírgula sete milhões").
- Ajustar o tempo das cenas à fala real (não acelerar a voz); total na faixa pedida no roteiro.
- **Ritmo enxuto (Instagram/TikTok):** sem espera. Cortar o silêncio do fim de cada frase, emendar a próxima com pausa curta (~0,1 s) e terminar a cena logo depois da fala; a animação é comprimida pra caber (ver `monalisa/tools/build_vo.js`). Nunca esticar cena pra bater a minutagem do roteiro.
- Efeitos sonoros (ElevenLabs sound-generation) presos aos momentos visuais, abaixando quando a voz fala; áudio final em -14 LUFS.
- Conferir a fala transcrevendo o áudio de volta (speech-to-text) e checar os níveis dos efeitos.
