// Narração dividida em legendas. *palavra* = destaque verde. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 10, lines: [
    ['c_como', 'Como tirar *160 milhões de reais* | do *Banco Central*?'],
    ['c_facil', '*Fácil.*'],
    ['c_aluga', 'Você *aluga uma casa* perto, | abre uma loja de *grama sintética*'],
    ['c_cavar', 'e começa a *cavar*.'],
  ]},
  { id: 's2', start: 10, end: 20, lines: [
    ['c_piada', 'Parece piada.'],
    ['c_fortaleza', 'Mas isso aconteceu de verdade em *Fortaleza*, | em *agosto de 2005*.'],
    ['c_maior', 'Foi o *maior furto a banco* | da história do Brasil.'],
  ]},
  { id: 's3', start: 20, end: 36, lines: [
    ['c_meses', 'Uns *três meses antes*, a quadrilha alugou uma casa | a *um quarteirão* do Banco Central'],
    ['c_empresa', 'e montou uma *empresa falsa* de grama sintética, | com *placa na frente*.'],
    ['c_sacos', 'Assim, ninguém estranhava | o entra e sai de *sacos de terra*.'],
  ]},
  { id: 's4', start: 36, end: 52, lines: [
    ['c_dentro', 'Enquanto isso, lá dentro, | eles cavavam um *túnel*'],
    ['c_medidas', 'de uns *80 metros* de comprimento | e *70 centímetros* de largura,'],
    ['c_cofre', 'que saía da casa e ia direto | até *embaixo do cofre*.'],
  ]},
  { id: 's5', start: 52, end: 70, lines: [
    ['c_fds', 'Eles entraram num *fim de semana*, | com o *banco fechado*.'],
    ['c_notas', 'Escolheram só *notas de 50 reais* | que já estavam *em circulação*,'],
    ['c_rastrear', 'porque essas *não têm a numeração registrada* | e não dá pra *rastrear*.'],
    ['c_toneladas', 'Foram mais de *3 toneladas de dinheiro* | puxadas pelo túnel.'],
  ]},
  { id: 's6', start: 70, end: 82, lines: [
    ['c_segunda', 'O furto só foi descoberto | na *segunda-feira de manhã*,'],
    ['c_voltaram', 'quando os funcionários voltaram ao trabalho.'],
    ['c_total', 'No total, o Banco Central perdeu | *164,7 milhões de reais*.'],
  ]},
  { id: 's7', start: 82, end: 94, lines: [
    ['c_gastar', 'Só que *gastar o dinheiro* | foi mais difícil que roubar.'],
    ['c_carros', 'Um dos envolvidos comprou *10 carros de uma vez*'],
    ['c_preso', 'e foi preso com *6 milhões* | escondidos num deles.'],
    ['c_pf', 'A *Polícia Federal* passou *anos* prendendo gente,'],
    ['c_parte', 'e só *uma parte* do dinheiro foi recuperada.'],
  ]},
  { id: 's8', start: 94, end: 102, lines: [
    ['c_ouseja', 'Ou seja: cavaram *80 metros de túnel* | e foram pegos *comprando carro*.'],
    ['c_comenta', '*Comenta* o que você quer | que eu explique no *próximo*.'],
  ]},
];
function buildCues() {
  const cues = [];
  for (const s of SCENES) {
    const pad0 = 0.15, pad1 = 0.25, span = s.end - s.start - pad0 - pad1;
    const clean = x => x.replace(/\*/g, '').replace(/ \| /g, ' ');
    const w = s.lines.map(([, x]) => clean(x).length + 8), tot = w.reduce((a, b) => a + b, 0);
    let t = s.start + pad0;
    s.lines.forEach(([id, x], i) => { const d = span * w[i] / tot; cues.push({ id, scene: s.id, text: x, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
  }
  return cues;
}
const CUES = buildCues();
const CUE = Object.fromEntries(CUES.map(c => [c.id, c]));
if (typeof module !== 'undefined') module.exports = { SCENES, CUES, CUE };
