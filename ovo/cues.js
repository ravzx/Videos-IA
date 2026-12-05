// Narração dividida em legendas. *palavra* = destaque laranja-gema. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 6, lines: [
    ['c_porque', 'Por que tem *ovo branco* | e *ovo vermelho*?'],
  ]},
  { id: 's2', start: 6, end: 18, lines: [
    ['c_acha', 'Muita gente acha que o vermelho | é *mais saudável*,'],
    ['c_caipira', 'ou que é *ovo caipira*.'],
    ['c_nada', 'Mas não é nada disso.'],
    ['c_raca', 'Quem decide a cor do ovo | é a *raça da galinha*.'],
  ]},
  { id: 's3', start: 18, end: 36, lines: [
    ['c_dentro', 'Dentro da galinha, o ovo leva | *mais ou menos um dia* pra ficar pronto.'],
    ['c_gema', 'Primeiro vem a *gema*, | depois a *clara*, e por último a *casca*.'],
    ['c_branca', 'E todo ovo começa | com a *casca branca*.'],
  ]},
  { id: 's4', start: 36, end: 52, lines: [
    ['c_final', 'No final, nas galinhas de raças | que botam *ovo vermelho*,'],
    ['c_pigmento', 'o corpo passa uma *camada de pigmento* | por cima da casca, como se fosse uma *tinta*.'],
    ['c_branco', 'Nas raças que botam *ovo branco*, isso não acontece, | e a casca *continua branca*.'],
  ]},
  { id: 's5', start: 52, end: 66, lines: [
    ['c_prova', 'E a prova de que é *só tinta*:'],
    ['c_quebrar', 'se você quebrar os dois, | por dentro eles são *iguais*.'],
    ['c_nutri', 'A clara, a gema e os nutrientes | são *praticamente os mesmos*.'],
  ]},
  { id: 's6', start: 66, end: 82, lines: [
    ['c_caro', 'Então por que o ovo vermelho | é *mais caro*?'],
    ['c_maiores', 'Porque as galinhas que botam ovo vermelho | são *maiores* e *comem mais ração*'],
    ['c_que', 'que as galinhas que botam ovo branco.'],
    ['c_paga', 'Você paga pela *comida da galinha*, | não pela *cor do ovo*.'],
  ]},
  { id: 's7', start: 82, end: 90, lines: [
    ['c_ouseja', 'Ou seja: o ovo vermelho | é só um *ovo branco pintado*.'],
    ['c_comenta', 'Me *segue aqui* | se quiser ver *mais histórias como essa*.'],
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
