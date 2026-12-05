// Narração dividida em legendas. *palavra* = destaque laranja. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 6, lines: [
    ['c_q1', 'Como tiram *petróleo* | do *pré-sal*?'],
  ]},
  { id: 's2', start: 6, end: 22, lines: [
    ['c_onde', 'Primeiro, *onde ele fica*.'],
    ['c_sudeste', 'O pré-sal está no *fundo do mar*, | no litoral do *Sudeste*.'],
    ['c_agua', 'Só de água são uns *2 mil metros*.'],
    ['c_camadas', 'Depois vêm camadas de *rocha* | e uma camada grossa de *sal*.'],
    ['c_embaixo', 'O petróleo fica *embaixo de tudo isso*, | a até *7 mil metros* da superfície.'],
  ]},
  { id: 's3', start: 22, end: 36, lines: [
    ['c_porque', 'E por que tem *sal* ali?'],
    ['c_100m', 'Há mais de *100 milhões de anos*, | quando a *América do Sul* se separou da *África*,'],
    ['c_evapora', 'a água do mar *evaporou* | e deixou o *sal*.'],
    ['c_tampa', 'Essa camada virou uma *tampa* | que *prendeu o petróleo* lá embaixo.'],
  ]},
  { id: 's4', start: 36, end: 52, lines: [
    ['c_sonda', 'Pra chegar lá, um *navio-sonda* | fura o fundo do mar.'],
    ['c_broca', 'A *broca* atravessa a *rocha*, | atravessa o *sal* | e chega no *petróleo*.'],
    ['c_poco', 'Esse buraco é o *poço*.'],
  ]},
  { id: 's5', start: 52, end: 68, lines: [
    ['c_pressao', 'Lá embaixo, o petróleo está | sob *muita pressão*.'],
    ['c_sobe', 'Quando o poço abre, ele *sobe sozinho*'],
    ['c_tubos', 'por *tubos* que vão do fundo do mar | até a *superfície*.'],
  ]},
  { id: 's6', start: 68, end: 84, lines: [
    ['c_fpso', 'Lá em cima, quem recebe é um *navio-plataforma* | chamado *FPSO*.'],
    ['c_separa', 'Ele *separa* o petróleo | do *gás* e da *água*,'],
    ['c_casco', 'guarda o petróleo *no casco*'],
    ['c_navios', 'e depois passa pra *outros navios*, | que levam até o *continente*.'],
  ]},
  { id: 's7', start: 84, end: 94, lines: [
    ['c_pouco', 'E isso *não é pouca coisa*.'],
    ['c_805', 'Em *maio de 2026*, o pré-sal foi responsável | por *80,5%* de todo o petróleo e gás | produzidos no Brasil.'],
  ]},
  { id: 's8', start: 94, end: 100, lines: [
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
