// Narração dividida em legendas. *palavra* = destaque dourado. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 12, lines: [
    ['c_como', 'Como vender um vinho | de *10 mil reais*?'],
    ['c_facil', '*Fácil.*'],
    ['c_caixa', 'Você compra um *vinho de caixinha* no mercado,'],
    ['c_garrafa', 'coloca numa *garrafa chique* | e cola um *rótulo antigo*.'],
  ]},
  { id: 's2', start: 12, end: 22, lines: [
    ['c_piada', 'Parece piada.'],
    ['c_homem', 'Mas um homem fez *quase isso*,'],
    ['c_milhoes', 'vendeu *milhões de dólares* em vinho falso | pra *milionários*'],
    ['c_ninguem', 'e quase ninguém percebeu.'],
    ['c_nome', 'O nome dele é *Rudy Kurniawan*.'],
  ]},
  { id: 's3', start: 22, end: 36, lines: [
    ['c_anos', 'Nos *anos 2000*, o Rudy era conhecido | como um dos *maiores colecionadores* | de vinho do mundo.'],
    ['c_jantares', 'Ele dava *jantares caros*, | abria *garrafas raras*'],
    ['c_gole', 'e tinha fama de reconhecer qualquer safra | *só no gole*.'],
  ]},
  { id: 's4', start: 36, end: 56, lines: [
    ['c_misturava', 'Só que, em casa, ele *misturava vinhos mais baratos*'],
    ['c_sabor', 'até o sabor ficar parecido | com o de um *vinho raro*.'],
    ['c_vazias', 'Depois colocava essa mistura | em *garrafas vazias* de vinhos caros,'],
    ['c_rolha', 'fechava com *rolha* | e colava um *rótulo falso*.'],
    ['c_leilao', 'Aí mandava pra *leilão*.'],
  ]},
  { id: 's5', start: 56, end: 76, lines: [
    ['c_2008', 'Até que, em *2008*, ele colocou num leilão | em *Nova York* garrafas de um vinho francês'],
    ['c_safras', 'com safras de *1945 a 1971*.'],
    ['c_problema', 'O problema: a vinícola só começou | a fazer esse vinho em *1982*.'],
    ['c_dono', 'O próprio *dono da vinícola* viu o anúncio,'],
    ['c_aviao', 'pegou um *avião* e foi pessoalmente | mandar *tirar as garrafas* do leilão.'],
  ]},
  { id: 's6', start: 76, end: 92, lines: [
    ['c_fbi', 'O dono da vinícola começou a investigar | junto com o *FBI*.'],
    ['c_condenada', 'O Rudy foi a *primeira pessoa condenada* | num tribunal federal dos Estados Unidos | por falsificar vinho.'],
    ['c_pena', 'Pegou *10 anos de prisão* | e teve que devolver | *28,4 milhões de dólares*.'],
  ]},
  { id: 's7', start: 92, end: 100, lines: [
    ['c_ouseja', 'Ou seja: ele enganou | os *maiores especialistas* do mundo,'],
    ['c_data', 'mas *errou na data*.'],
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
