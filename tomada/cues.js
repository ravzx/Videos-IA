// Narração dividida em legendas. *palavra* = destaque amarelo. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 6, lines: [
    ['c_q1', 'Por que o Brasil usa uma *tomada de 3 pinos* | que quase nenhum país adotou?'],
  ]},
  { id: 's2', start: 6, end: 20, lines: [
    ['c_80', 'Nos *anos 80*, o Brasil tinha uns *12 tipos de plugue* | e *8 tipos de tomada*.'],
    ['c_casa', 'Cada casa tinha uma *diferente*.'],
    ['c_benj', 'Pra ligar qualquer coisa, | você precisava de um *benjamim*.'],
  ]},
  { id: 's3', start: 20, end: 32, lines: [
    ['c_perigo', 'Isso era *perigoso*.'],
    ['c_frouxo', 'O plugue ficava *frouxo*, | com o *metal pra fora*.'],
    ['c_choque', 'Dava *choque* e até *incêndio*.'],
  ]},
  { id: 's4', start: 32, end: 48, lines: [
    ['c_comissao', 'Enquanto isso, uma *comissão internacional* | desenhou uma tomada'],
    ['c_mundo', 'pra ser o *padrão do mundo inteiro*.'],
    ['c_recusa', 'Mas os outros países *não quiseram trocar* | as tomadas deles.'],
    ['c_papel', 'A ideia ficou *no papel*.'],
  ]},
  { id: 's5', start: 48, end: 65, lines: [
    ['c_pegou', 'O Brasil pegou esse desenho | e transformou no *padrão brasileiro*.'],
    ['c_2010', 'Desde *2010*, as fábricas só podem fazer aparelho | com o *plugue novo*.'],
    ['c_2011', 'E desde *2011*, as lojas | *não vendem mais o antigo*.'],
  ]},
  { id: 's6', start: 65, end: 82, lines: [
    ['c_formato', 'E ela tem esse formato por *segurança*.'],
    ['c_afundada', 'A tomada é *afundada*, | então você não encosta no metal.'],
    ['c_terra', 'E o pino do meio é o *fio-terra*:'],
    ['c_defeito', 'se o aparelho der defeito, | a eletricidade vai *pro chão*, | não pro seu corpo.'],
  ]},
  { id: 's7', start: 82, end: 92, lines: [
    ['c_buraco', 'Mas em muita casa, o buraco do meio | *não tem fio nenhum* ligado atrás.'],
    ['c_naoexiste', 'O pino entra, | mas o *fio-terra não existe*.'],
  ]},
  { id: 's8', start: 92, end: 100, lines: [
    ['c_fim', 'No fim, a tomada feita pro mundo inteiro | virou *quase só nossa*.'],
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
