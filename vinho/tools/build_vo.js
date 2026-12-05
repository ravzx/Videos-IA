// Lê voz/timing.json e gera vo.js.
// Cada frase (cue) é recortada do áudio da cena e encaixada no seu tempo do roteiro
// (nunca antes da frase anterior terminar). Cenas mantêm a duração do roteiro.
const fs = require('fs'); const { SCENES, CUE } = require('../cues.js');
const tm = JSON.parse(fs.readFileSync(__dirname + '/../voz/timing.json'));
const GAP = 0.2, PRE = 0.06, MAXPAUSE = 0.9;
const knots = [[0, 0]], cues = [], segs = [], scenes = [];
let t = 0;
for (const sc of SCENES) {
  const m = tm.find(x => x.id === sc.id);
  const firsts = m.cues.filter(c => !c.part);
  let cursor = t + 0.25;
  firsts.forEach((c, i) => {
    const from = Math.max(0, c.start - PRE);
    const to = i + 1 < firsts.length ? Math.max(from, firsts[i + 1].start - PRE) : m.speech_end + 0.15;
    const at = Math.max(cursor, Math.min(t + (CUE[c.id].start - sc.start), cursor + MAXPAUSE));
    segs.push({ file: sc.id, from: +from.toFixed(3), to: +to.toFixed(3), at: +at.toFixed(3) });
    const off = at - from;
    knots.push([at + PRE, CUE[c.id].start]);
    for (const p of m.cues.filter(x => x.id === c.id))
      cues.push({ id: c.id, scene: sc.id, text: p.text, start: +(p.start + off).toFixed(3), end: +(p.end + off + 0.25).toFixed(3) });
    cursor = at + (to - from) + GAP;
  });
  const len = Math.max(cursor - t, sc.end - sc.start);
  scenes.push({ id: sc.id, start: +t.toFixed(3), end: +(t + len).toFixed(3) });
  t += len;
  knots.push([t, sc.end]);
}
for (let i = 0; i < cues.length - 1; i++) cues[i].end = Math.min(cues[i].end, cues[i + 1].start);
// remove knots duplicados/não crescentes
const K = knots.filter((k, i) => i === 0 || (k[0] > knots[i - 1][0] && k[1] >= knots[i - 1][1]));
const VO = { total: +t.toFixed(3), knots: K.map(k => [+k[0].toFixed(3), k[1]]), cues, scenes, segs };
fs.writeFileSync(__dirname + '/../vo.js', '// gerado por tools/build_vo.js\nconst VO = ' + JSON.stringify(VO) + ';\nif (typeof module !== "undefined") module.exports = { VO };\n');
console.log('total', VO.total);
for (const s of segs) console.log(s.file, s.at.toFixed(2), (s.to - s.from).toFixed(2));
