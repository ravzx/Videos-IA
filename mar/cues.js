// Narração dividida em legendas. *palavra* = destaque verde-água. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 6, lines: [
    ['c_porque', 'Por que o *mar* é *salgado* | e o *rio* não?'],
  ]},
  { id: 's2', start: 6, end: 20, lines: [
    ['c_comeca', 'Tudo começa na *chuva*.'],
    ['c_cai', 'Quando a chuva cai, ela se mistura | com o *gás carbônico* do ar,'],
    ['c_gas', 'que é o mesmo gás | que a gente solta quando *respira*.'],
    ['c_acida', 'Com isso, a água da chuva | fica *levemente ácida*.'],
    ['c_pouco', 'É bem pouquinho, | nada que faça *mal pra você*.'],
  ]},
  { id: 's3', start: 20, end: 36, lines: [
    ['c_rochas', 'Essa chuva cai nas *rochas* e, aos poucos, | vai *desmanchando pedacinhos* delas.'],
    ['c_sal', 'Junto saem o *sal* e outros *minerais* | que estavam presos dentro da pedra.'],
    ['c_escorre', 'A água da chuva escorre pelo chão | e leva esse sal até os *rios*.'],
  ]},
  { id: 's4', start: 36, end: 52, lines: [
    ['c_tambem', 'Então a água do rio | *também tem sal*.'],
    ['c_pouco2', 'Só que é *muito pouco*,'],
    ['c_doce', 'e a chuva fica jogando *água doce* | no rio o tempo todo.'],
    ['c_continua', 'Por isso a água do rio | *continua doce*.'],
  ]},
  { id: 's5', start: 52, end: 70, lines: [
    ['c_desagua', 'O rio deságua no *mar* | e leva o sal junto.'],
    ['c_importante', 'E no mar acontece | a *parte importante*:'],
    ['c_sol', 'o *sol* esquenta a água, | a água *evapora* e vira *nuvem*.'],
    ['c_naoevapora', 'Mas o *sal não evapora*.'],
    ['c_fica', 'O sal *fica no mar*.'],
  ]},
  { id: 's6', start: 70, end: 84, lines: [
    ['c_milhoes', 'Isso vem acontecendo | há *milhões de anos*.'],
    ['c_vai', 'A água vai e volta, | mas o sal só *chega* e *nunca sai*.'],
    ['c_acumulando', 'Por isso o sal foi se *acumulando* | até o mar ficar *salgado*.'],
  ]},
  { id: 's7', start: 84, end: 96, lines: [
    ['c_muito', 'E é *muito sal*.'],
    ['c_tirar', 'Se desse pra tirar todo o sal do mar | e espalhar por cima dos *continentes*,'],
    ['c_camada', 'ia formar uma camada | de *mais de 150 metros* de altura.'],
    ['c_predio', 'Mais ou menos a altura | de um *prédio de 40 andares*.'],
  ]},
  { id: 's8', start: 96, end: 104, lines: [
    ['c_ouseja', 'Ou seja: o rio é só o *caminhão* | que leva o sal pro mar.'],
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
