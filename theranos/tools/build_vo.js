// Lê voz/timing.json e gera vo.js — ritmo enxuto (Reels/TikTok):
// cada frase é recortada sem o silêncio do fim e emendada na anterior com uma pausa curta;
// a cena dura só o tempo da fala (+ uma sobra mínima) e a animação é comprimida pra caber (time warp).
const fs = require('fs'); const { SCENES, CUE } = require('../cues.js');
const tm = JSON.parse(fs.readFileSync(__dirname + '/../voz/timing.json'));
const GAP = 0.12, PRE = 0.05, TAIL = 0.1, LEAD = 0.15, SCENE_TAIL = 0.25;
const knots = [[0, 0]], cues = [], segs = [], scenes = [];
let t = 0;
for (const sc of SCENES) {
  const m = tm.find(x => x.id === sc.id);
  const firsts = m.cues.filter(c => !c.part);
  let cursor = t + (sc === SCENES[0] ? 0.25 : LEAD);
  firsts.forEach((c, i) => {
    const parts = m.cues.filter(x => x.id === c.id), lastEnd = parts[parts.length - 1].end;
    const from = Math.max(0, c.start - PRE);
    const nextStart = i + 1 < firsts.length ? firsts[i + 1].start - PRE : m.speech_end + 0.15;
    const to = Math.max(from + 0.2, Math.min(nextStart, lastEnd + TAIL));
    const at = cursor;
    segs.push({ file: sc.id, from: +from.toFixed(3), to: +to.toFixed(3), at: +at.toFixed(3) });
    const off = at - from;
    knots.push([at + PRE, CUE[c.id].start]);
    for (const p of parts) cues.push({ id: c.id, scene: sc.id, text: p.text, start: +(p.start + off).toFixed(3), end: +(p.end + off + 0.2).toFixed(3) });
    cursor = at + (to - from) + GAP;
  });
  const len = cursor - GAP + SCENE_TAIL - t;
  scenes.push({ id: sc.id, start: +t.toFixed(3), end: +(t + len).toFixed(3) });
  t += len;
  knots.push([t, sc.end]);
}
for (let i = 0; i < cues.length - 1; i++) cues[i].end = Math.min(cues[i].end, cues[i + 1].start);
const K = knots.filter((k, i) => i === 0 || (k[0] > knots[i - 1][0] && k[1] >= knots[i - 1][1]));
const VO = { total: +(t + 0.6).toFixed(3), knots: K.map(k => [+k[0].toFixed(3), k[1]]), cues, scenes, segs };
VO.knots.push([VO.total, SCENES[SCENES.length - 1].end + 0.6]);
fs.writeFileSync(__dirname + '/../vo.js', '// gerado por tools/build_vo.js\nconst VO = ' + JSON.stringify(VO) + ';\nif (typeof module !== "undefined") module.exports = { VO };\n');
console.log('total', VO.total);
console.log(VO.scenes.map(s => s.id + ' ' + (s.end - s.start).toFixed(1) + 's').join(' | '));
