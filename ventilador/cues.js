// Narração dividida em legendas. *palavra* = destaque verde-água. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 6, lines: [
    ['c_porque', 'Por que o ventilador dá *sensação de frio*, | se ele *não esfria o ar*?'],
  ]},
  { id: 's2', start: 6, end: 20, lines: [
    ['c_mesmo', 'Isso mesmo: o ventilador | *não deixa o ar mais gelado*.'],
    ['c_termo', 'Se você colocar um *termômetro* na frente dele, | a temperatura *continua a mesma*.'],
    ['c_empurra', 'O ventilador só *empurra o ar quente* | de um lugar pro outro.'],
  ]},
  { id: 's3', start: 20, end: 36, lines: [
    ['c_corpo', 'Quem esfria você | é o seu *próprio corpo*.'],
    ['c_sua', 'Quando está calor, | você *sua*.'],
    ['c_evapora', 'E quando o suor *evapora* da pele, | ele *leva calor* do seu corpo junto.'],
    ['c_assim', 'É assim que o corpo | *se resfria*.'],
  ]},
  { id: 's4', start: 36, end: 54, lines: [
    ['c_parado', 'O problema é que, com o *ar parado*, | o suor evapora *devagar*.'],
    ['c_camada', 'Em volta da sua pele se forma | uma *camada fina de ar quente e úmido*,'],
    ['c_cobertor', 'como se fosse um *cobertor invisível*.'],
  ]},
  { id: 's5', start: 54, end: 72, lines: [
    ['c_vento', 'O vento do ventilador | *tira esse cobertor* do caminho.'],
    ['c_empurra2', 'Ele empurra a camada de ar quente pra longe | e faz o suor *evaporar bem mais rápido*.'],
    ['c_quanto', 'Quanto mais rápido o suor evapora, | *mais calor sai* do seu corpo,'],
    ['c_frio', 'e *mais frio* você sente.'],
  ]},
  { id: 's6', start: 72, end: 84, lines: [
    ['c_vazio', 'E é por isso que deixar o ventilador ligado | num *quarto vazio* não adianta nada.'],
    ['c_ninguem', 'Sem ninguém lá, | *não tem suor* pra evaporar.'],
    ['c_gasta', 'O ventilador só *gasta energia*.'],
  ]},
  { id: 's7', start: 84, end: 96, lines: [
    ['c_ouseja', 'Ou seja: o ventilador | *não esfria o quarto*.'],
    ['c_voce', 'Ele *esfria você*.'],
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
