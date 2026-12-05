// Narração dividida em legendas. *palavra* = destaque verde-água.
// Cada cena tem início/fim fixos (roteiro); as legendas são distribuídas
// dentro da cena proporcionalmente ao tamanho do texto.
const SCENES = [
  { id: 's1', start: 0, end: 7, title: 'O caminho do Pix', lines: [
    ['c_mandou', 'Você mandou *50 reais* de Pix pro seu amigo.'],
    ['c_voou', 'Parece que o dinheiro *voou* do seu celular pro dele.'],
    ['c_naovoou', 'Não voou.'],
    ['c_bc', 'Ele passou pelo *Banco Central*, | em uns *três segundos*.'],
    ['c_olha', 'Olha o caminho.'],
  ]},
  { id: 's2', start: 7, end: 22, title: '1 · A chave', lines: [
    ['c_digitou', 'Você digitou o número de *celular* do seu amigo.'],
    ['c_naosabe', 'Só que o seu banco não sabe | de quem é esse número.'],
    ['c_dict', 'Então o seu banco pergunta pro *DICT*,'],
    ['c_cadastro', 'um cadastro do Banco Central | que liga cada *chave Pix* à conta do dono dela.'],
    ['c_volta', 'Na hora, volta pro seu banco uma ficha | com *nome, banco e conta* de quem vai receber.'],
    ['c_nome', 'Por isso o *nome do seu amigo* aparece na tela | antes de você confirmar.'],
  ]},
  { id: 's3', start: 22, end: 35, title: '2 · Seu banco confere', lines: [
    ['c_senha', 'Você coloca a sua senha,'],
    ['c_desconfia', 'e agora é o seu banco que *desconfia de você*.'],
    ['c_saldo', 'Você tem *saldo*? | Esse valor cabe no seu *limite*?'],
    ['c_golpe', 'Esse Pix tem cara de *golpe*?'],
    ['c_segura', 'Se algo não bater, o seu banco *segura o Pix* | pra analisar antes de mandar.'],
  ]},
  { id: 's4', start: 35, end: 48, title: '3 · A estrada', lines: [
    ['c_liberado', 'Tudo certo? O seu banco manda o pedido.'],
    ['c_internet', 'Mas não pela internet que você usa.'],
    ['c_rede', 'Vai por uma *rede fechada*, | só dos bancos e do Banco Central,'],
    ['c_cert', 'assinado com *certificado digital*, | que prova que veio do seu banco,'],
    ['c_spi', 'até o *SPI*, o sistema do Banco Central'],
    ['c_processa', 'que processa os Pix entre bancos diferentes.'],
  ]},
  { id: 's5', start: 48, end: 72, title: '4 · O segredo', lines: [
    ['c_segredo', 'E aqui tá o *segredo*.'],
    ['c_contas', 'Cada banco tem uma *conta dentro do Banco Central*.'],
    ['c_olhaconta', 'O SPI olha a conta do seu banco: | tem dinheiro pra esse Pix?'],
    ['c_negativo', 'Essa conta não pode ficar *negativa* | nem um centavo.'],
    ['c_separa', 'Então o SPI *separa os 50 reais*'],
    ['c_avisa', 'e avisa o banco do seu amigo, que responde:'],
    ['c_existe', '*essa conta existe*.'],
    ['c_tira', 'Aí o SPI *tira os 50 reais* da conta do seu banco'],
    ['c_poe', 'e *põe* na conta do banco do seu amigo.'],
    ['c_definitivo', 'É *definitivo*.'],
  ]},
  { id: 's6', start: 72, end: 84, title: '5 · Chegou', lines: [
    ['c_credita', 'O banco do seu amigo *coloca os 50 reais* | na conta dele'],
    ['c_notif', 'e manda a *notificação* pro celular dele.'],
    ['c_prazo', 'E tem *prazo*:'],
    ['c_40', 'se tudo isso passar de *40 segundos*,'],
    ['c_cancela', 'o próprio sistema *cancela* o Pix.'],
  ]},
  { id: 's7', start: 84, end: 98, title: 'Agora multiplica', lines: [
    ['c_multiplica', 'Agora *multiplica* isso.'],
    ['c_dia', 'No dia *6 de novembro de 2026*'],
    ['c_milhoes', 'foram feitos *319,7 milhões de Pix* | num dia só,'],
    ['c_bilhoes', 'somando mais de *180 bilhões de reais*.'],
    ['c_naofecha', 'E esse sistema *nunca fecha*:'],
    ['c_madrugada', 'funciona de *madrugada*, no *domingo* | e até no *Natal*.'],
  ]},
  { id: 's8', start: 98, end: 110, title: 'E se for o mesmo banco?', lines: [
    ['c_mesmo', 'Ah, e se você e o seu amigo | têm conta no *mesmo banco*?'],
    ['c_nempassa', 'Aí o dinheiro *nem passa* pelo Banco Central.'],
    ['c_proprio', 'O próprio banco tira os 50 reais da sua conta'],
    ['c_outra', 'e põe na conta do seu amigo.'],
  ]},
  { id: 's9', start: 110, end: 115, title: '', lines: [
    ['c_comenta', '*Comenta* o que você quer'],
    ['c_proximo', 'que eu explique no *próximo* vídeo.'],
  ]},
];

// Tempos de cada fala no roteiro ORIGINAL: as animações foram desenhadas sobre eles
// e ficam fixos mesmo quando o texto da fala muda (a narração real é remapeada por vo.js).
const ORIG = {"c_mandou": [0.15, 1.55], "c_voou": [1.55, 3.48], "c_naovoou": [3.48, 4.04], "c_bc": [4.04, 6], "c_olha": [6, 6.75], "c_digitou": [7.15, 8.82], "c_naosabe": [8.82, 11.43], "c_dict": [11.43, 12.92], "c_cadastro": [12.92, 16.31], "c_volta": [16.31, 18.26], "c_nome": [18.26, 21.75], "c_senha": [22.15, 24.04], "c_desconfia": [24.04, 27], "c_saldo": [27, 29.16], "c_golpe": [29.16, 30.91], "c_segura": [30.91, 34.75], "c_liberado": [35.15, 36.68], "c_internet": [36.68, 38.79], "c_rede": [38.79, 41.5], "c_cert": [41.5, 43.52], "c_spi": [43.52, 45.73], "c_processa": [45.73, 47.75], "c_segredo": [48.15, 49.82], "c_contas": [49.82, 52.93], "c_olhaconta": [52.93, 56.16], "c_negativo": [56.16, 59.14], "c_separa": [59.14, 60.94], "c_avisa": [60.94, 63.98], "c_existe": [63.98, 65.54], "c_tira": [65.54, 68.28], "c_poe": [68.28, 70.5], "c_definitivo": [70.5, 71.75], "c_credita": [72.15, 75.46], "c_notif": [75.46, 77.59], "c_prazo": [77.59, 78.91], "c_40": [78.91, 81.1], "c_cancela": [81.1, 83.75], "c_multiplica": [84.15, 86.07], "c_dia": [86.07, 88.36], "c_milhoes": [88.36, 91.3], "c_bilhoes": [91.3, 93.66], "c_naofecha": [93.66, 95.58], "c_madrugada": [95.58, 97.75], "c_mesmo": [98.15, 101.52], "c_nempassa": [101.52, 105.17], "c_proprio": [105.17, 108.1], "c_outra": [108.1, 109.75], "c_comenta": [110.15, 112.31], "c_proximo": [112.31, 114.75]};
function buildCues() {
  if (typeof ORIG !== 'undefined') return SCENES.flatMap(s => s.lines.map(([id, txt]) =>
    ({ id, scene: s.id, text: txt, start: ORIG[id][0], end: ORIG[id][1] })));
  const cues = [];
  for (const s of SCENES) {
    const pad0 = 0.15, pad1 = 0.25;
    const span = s.end - s.start - pad0 - pad1;
    const weights = s.lines.map(([, txt]) => txt.replace(/\*/g, '').length + 8);
    const total = weights.reduce((a, b) => a + b, 0);
    let t = s.start + pad0;
    s.lines.forEach(([id, txt], i) => {
      const d = span * weights[i] / total;
      cues.push({ id, scene: s.id, text: txt, start: +t.toFixed(2), end: +(t + d).toFixed(2) });
      t += d;
    });
  }
  return cues;
}
const CUES = buildCues();
const CUE = Object.fromEntries(CUES.map(c => [c.id, c]));
if (typeof module !== 'undefined') module.exports = { SCENES, CUES, CUE };
