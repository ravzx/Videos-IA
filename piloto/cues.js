// Narração dividida em legendas. *palavra* = destaque dourado. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 10, lines: [
    ['c_como', 'Como fingir ser *piloto de avião*?'],
    ['c_facil', '*Fácil.*'],
    ['c_farda', 'Você compra uma *farda*, | coloca o *quepe*,'],
    ['c_entra', 'entra no aeroporto andando com *confiança* | e *ninguém te pergunta nada*.'],
  ]},
  { id: 's2', start: 10, end: 22, lines: [
    ['c_piada', 'Parece piada.'],
    ['c_frank', 'Mas um americano chamado *Frank Abagnale* | dizia ter feito exatamente isso.'],
    ['c_livro', 'A história dele virou *livro em 1980*'],
    ['c_filme', 'e depois um *filme famoso de Hollywood*, | o *Prenda-me Se For Capaz*.'],
  ]},
  { id: 's3', start: 22, end: 42, lines: [
    ['c_segundo', 'Segundo o Frank, dos *16 aos 21 anos*'],
    ['c_piloto', 'ele fingiu ser *piloto* de uma grande companhia aérea | pra *viajar de graça* pelo mundo.'],
    ['c_medico', 'Também fingiu ser *médico*, *advogado* | e *professor de faculdade*.'],
    ['c_cheques', 'E disse que passou *2,5 milhões de dólares* | em *cheques falsos*.'],
  ]},
  { id: 's4', start: 42, end: 56, lines: [
    ['c_palestrante', 'Com essa história, ele virou *palestrante*, | *consultor de segurança*'],
    ['c_famoso', 'e um dos *golpistas mais famosos* do mundo.'],
    ['c_decadas', 'Durante *décadas*, | *todo mundo acreditou*.'],
  ]},
  { id: 's5', start: 56, end: 74, lines: [
    ['c_2020', 'Só que, em *2020*, | um escritor chamado *Alan Logan*'],
    ['c_registros', 'foi atrás de *registros públicos*, | *documentos de prisão* e *jornais da época*.'],
    ['c_descobriu', 'E descobriu que, durante boa parte dos anos | em que o Frank dizia estar aplicando golpes pelo mundo,'],
    ['c_preso', 'ele estava *preso*.'],
  ]},
  { id: 's6', start: 74, end: 92, lines: [
    ['c_menor', 'A parte verdadeira é *bem menor*.'],
    ['c_1970', 'Em *1970*, com *22 anos*, | ele se vestiu de piloto por uns *três meses*'],
    ['c_faculdades', 'e visitou faculdades dizendo que estava | *recrutando comissárias de bordo*,'],
    ['c_passava', 'enquanto passava *cheques falsos*.'],
    ['c_federal', 'O caso federal ligado à companhia aérea | envolvia *10 cheques*,'],
    ['c_menos', 'somando *menos de 1.500 dólares*.'],
  ]},
  { id: 's7', start: 92, end: 100, lines: [
    ['c_ouseja', 'Ou seja: o maior golpe dele | não foi fingir ser piloto.'],
    ['c_fingiu', 'Foi *fingir que fingiu*.'],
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
