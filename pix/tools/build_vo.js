// Lê voz/timing.json e gera vo.js: novos tempos de cena/legenda + mapa de tempo (novo -> roteiro original)
const fs = require('fs'); const { SCENES, CUE } = require('../cues.js');
const tm = JSON.parse(fs.readFileSync(__dirname + '/../voz/timing.json'));
const LEAD = 0.2, TAIL = 0.3, MIN = { s9: 3.4 };
let t = 0; const knots = [[0, 0]], cues = [], scenes = [];
for (const sc of SCENES) {
  const m = tm.find(x => x.id === sc.id);
  const len = Math.max(m.speech_end + LEAD + TAIL, MIN[sc.id] || 0);
  scenes.push({ id: sc.id, start: +t.toFixed(3), voice: +(t + LEAD).toFixed(3), end: +(t + len).toFixed(3) });
  if (knots[knots.length - 1][1] !== sc.start) knots.push([t, sc.start]);
  for (const c of m.cues) {
    const ns = t + LEAD + c.start, ne = t + LEAD + c.end;
    if (!c.part) knots.push([ns, CUE[c.id].start]);
    cues.push({ id: c.id, scene: sc.id, text: c.text ?? CUE[c.id].text, start: +ns.toFixed(3), end: +(ne + 0.25).toFixed(3) });
  }
  t += len;
}
knots.push([t, SCENES[SCENES.length - 1].end]);
// legenda não sobrepõe a próxima
for (let i = 0; i < cues.length - 1; i++) cues[i].end = Math.min(cues[i].end, cues[i + 1].start);
const VO = { total: +t.toFixed(3), knots: knots.map(k => [+k[0].toFixed(3), k[1]]), cues, scenes };
fs.writeFileSync(__dirname + '/../vo.js', '// gerado por tools/build_vo.js\nconst VO = ' + JSON.stringify(VO) + ';\nif (typeof module !== "undefined") module.exports = { VO };\n');
console.log('total', VO.total); console.log(scenes.map(s => `${s.id} ${s.start}-${s.end}`).join('\n'));
