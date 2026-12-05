// Narração dividida em legendas. *palavra* = destaque vermelho. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 10, lines: [
    ['c_como', 'Como fazer uma empresa valer *bilhões* | sem ter *produto*?'],
    ['c_simples', '*Simples.*'],
    ['c_caixa', 'Você pega uma *caixa vazia*, | diz que ela vai *mudar o mundo*'],
    ['c_pede', 'e pede *dinheiro* pros *investidores*.'],
  ]},
  { id: 's2', start: 10, end: 20, lines: [
    ['c_piada', 'Parece piada.'],
    ['c_theranos', 'Mas uma empresa americana chamada *Theranos* | fez quase isso'],
    ['c_valer', 'e chegou a valer | *9 bilhões de dólares*.'],
  ]},
  { id: 's3', start: 20, end: 38, lines: [
    ['c_2003', 'Em *2003*, uma estudante de *19 anos* | chamada *Elizabeth Holmes*'],
    ['c_largou', 'largou a faculdade de *Stanford* | e fundou a *Theranos*.'],
    ['c_promessa', 'A promessa era fazer | *centenas de exames de sangue*'],
    ['c_picada', 'com só uma *picadinha no dedo*, | em vez de tirar sangue com *agulha no braço*.'],
  ]},
  { id: 's4', start: 38, end: 54, lines: [
    ['c_edison', 'A máquina que ia fazer esses exames | se chamava *Edison*.'],
    ['c_700', 'A empresa levantou mais de *700 milhões de dólares* | com investidores,'],
    ['c_forbes', 'e em *2015* a revista *Forbes* | chamou a Elizabeth'],
    ['c_jovem', 'de a *bilionária mais jovem* dos Estados Unidos | que fez fortuna sozinha.'],
  ]},
  { id: 's5', start: 54, end: 72, lines: [
    ['c_naofunc', 'Só que a máquina | *não funcionava direito*.'],
    ['c_paredes', 'Por trás das paredes, | a maioria dos exames era feita'],
    ['c_comuns', 'em *máquinas comuns* | compradas de outras empresas.'],
    ['c_errados', 'E muitos resultados | saíam *errados*.'],
  ]},
  { id: 's6', start: 72, end: 90, lines: [
    ['c_ex', 'Em *2015*, *ex-funcionários* contaram tudo | pra um jornalista do *Wall Street Journal*,'],
    ['c_publicou', 'que publicou a história.'],
    ['c_zero', 'A Forbes revisou a fortuna dela | pra *zero*.'],
    ['c_fechou', 'A empresa *fechou em 2018*.'],
    ['c_2022', 'E em *2022*, a Elizabeth foi *condenada* | por enganar investidores'],
    ['c_prisao', 'e pegou *11 anos e 3 meses* de prisão.'],
  ]},
  { id: 's7', start: 90, end: 98, lines: [
    ['c_ouseja', 'Ou seja: ela vendeu *bilhões em promessa*, | mas nunca entregou o *produto*.'],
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
