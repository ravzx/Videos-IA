// Narração dividida em legendas. *palavra* = destaque verde-água.
// Cada cena tem início/fim fixos (roteiro); as legendas são distribuídas
// dentro da cena proporcionalmente ao tamanho do texto.
const SCENES = [
  { id: 's1', start: 0, end: 7, title: 'O caminho do Pix', lines: [
    ['c_mandou', 'Você mandou *50 reais* pro seu amigo.'],
    ['c_voou', 'Parece que o dinheiro *voou* do seu celular pro dele.'],
    ['c_naovoou', 'Não voou.'],
    ['c_bc', 'Ele passou pelo *Banco Central*, em uns *três segundos*.'],
    ['c_olha', 'Olha o caminho.'],
  ]},
  { id: 's2', start: 7, end: 22, title: '1 · A chave', lines: [
    ['c_digitou', 'Você digitou o *celular* dele.'],
    ['c_naosabe', 'Só que seu banco não sabe de quem é esse número.'],
    ['c_dict', 'Então pergunta pro *DICT*,'],
    ['c_cadastro', 'um cadastro do Banco Central que liga cada *chave Pix* a uma conta.'],
    ['c_volta', 'Na hora volta: *nome, banco, conta*.'],
    ['c_nome', 'É por isso que o *nome do seu amigo* aparece antes de você confirmar.'],
  ]},
  { id: 's3', start: 22, end: 35, title: '2 · Seu banco confere', lines: [
    ['c_senha', 'Você coloca a senha,'],
    ['c_desconfia', 'e agora seu banco *desconfia de você*.'],
    ['c_saldo', 'Tem *saldo*? Tá no *limite*?'],
    ['c_golpe', 'Isso parece *golpe*?'],
    ['c_segura', 'Se algo não bater, ele *segura o Pix* pra analisar.'],
  ]},
  { id: 's4', start: 35, end: 48, title: '3 · A estrada', lines: [
    ['c_liberado', 'Liberado, o pedido sai.'],
    ['c_internet', 'Mas não pela internet que você usa.'],
    ['c_rede', 'Vai por uma *rede fechada* do sistema financeiro,'],
    ['c_cert', 'assinado com *certificado digital*,'],
    ['c_spi', 'até o *SPI*, o sistema do Banco Central'],
    ['c_processa', 'que processa os Pix entre bancos.'],
  ]},
  { id: 's5', start: 48, end: 72, title: '4 · O segredo', lines: [
    ['c_segredo', 'E aqui tá o *segredo*.'],
    ['c_contas', 'Os bancos têm *conta dentro do Banco Central*.'],
    ['c_olhaconta', 'O SPI olha a conta do seu banco: tem dinheiro?'],
    ['c_negativo', 'Lá não pode ficar *negativo* nem um centavo.'],
    ['c_separa', 'Ele *separa os 50 reais*'],
    ['c_avisa', 'e avisa o banco do seu amigo, que responde:'],
    ['c_existe', '*essa conta existe*.'],
    ['c_tira', 'Aí o SPI *tira 50* da conta do seu banco'],
    ['c_poe', 'e *põe* na conta do banco dele.'],
    ['c_definitivo', 'É *definitivo*.'],
  ]},
  { id: 's6', start: 72, end: 84, title: '5 · Chegou', lines: [
    ['c_credita', 'O banco do seu amigo *credita* na conta dele'],
    ['c_notif', 'e dispara a *notificação*.'],
    ['c_prazo', 'E tem *prazo*:'],
    ['c_40', 'se passar de *40 segundos*,'],
    ['c_cancela', 'o próprio sistema *cancela* o Pix.'],
  ]},
  { id: 's7', start: 84, end: 98, title: 'Agora multiplica', lines: [
    ['c_multiplica', 'Agora *multiplica* isso.'],
    ['c_dia', 'No dia *6 de novembro de 2026*'],
    ['c_milhoes', 'foram *319,7 milhões de Pix* num dia só,'],
    ['c_bilhoes', 'mais de *180 bilhões de reais*.'],
    ['c_naofecha', 'E o sistema *não fecha*:'],
    ['c_madrugada', '*madrugada*, *domingo*, *Natal*.'],
  ]},
  { id: 's8', start: 98, end: 110, title: 'E se for o mesmo banco?', lines: [
    ['c_mesmo', 'Ah, e se vocês dois usam o *mesmo banco*?'],
    ['c_nempassa', 'Aí o dinheiro *nem passa* pelo Banco Central.'],
    ['c_proprio', 'O próprio banco tira de uma conta'],
    ['c_outra', 'e põe na outra.'],
  ]},
  { id: 's9', start: 110, end: 115, title: '', lines: [
    ['c_comenta', '*Comenta* o que você quer'],
    ['c_proximo', 'que eu explique no *próximo*.'],
  ]},
];

function buildCues() {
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
