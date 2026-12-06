// Lê voz/timing.json e gera vo.js: cada frase começa no momento visual dela (âncora no tempo do roteiro),
// emendada na anterior com pausa curta; a animação é comprimida entre as âncoras (no máximo MAXR x mais rápida).
const fs = require('fs');
const tm = JSON.parse(fs.readFileSync(__dirname + '/../voz/timing.json'));
const GAP = 0.12, PRE = 0.05, TAIL = 0.1, SCENE_TAIL = 0.3, MAXR = 1.8, END_TAIL = 1.2;
const knots = [[0, 0]], segs = [], cues = [];
let cursor = 0.25;
const last = () => knots[knots.length - 1];
for (const sc of tm) {
  for (const l of sc.lines) {
    const k = last(), V = Math.max(cursor, k[0] + (l.anchor - k[1]) / MAXR);
    const dur = l.end - l.start;
    knots.push([V, l.anchor]);
    segs.push({ file: sc.id, from: +Math.max(0, l.start - PRE).toFixed(3), to: +(l.end + TAIL).toFixed(3), at: +(V - PRE).toFixed(3) });
    // legenda: quebra nos ' | ' com tempo proporcional ao número de letras
    const parts = l.text.split(' | '), tot = parts.reduce((s, p) => s + p.length, 0); let acc = 0;
    parts.forEach(p => { const a = V + dur * acc / tot; acc += p.length; cues.push({ id: l.id, text: p, start: +a.toFixed(3), end: +(V + dur * acc / tot + .15).toFixed(3) }); });
    cursor = V + dur + GAP;
  }
  const k = last(), isLast = sc === tm[tm.length - 1];
  const Ve = Math.max(cursor - GAP + (isLast ? END_TAIL : SCENE_TAIL), k[0] + (sc.end - k[1]) / MAXR);
  if (sc.end > k[1]) knots.push([Ve, sc.end]);
  cursor = Math.max(cursor, Ve);
}
for (let i = 0; i < cues.length - 1; i++) cues[i].end = Math.min(cues[i].end, cues[i + 1].start);
// curva suave e monótona (PCHIP) pelos nós: a velocidade da animação muda aos poucos, sem tranco
const X = knots.map(k => k[0]), Y = knots.map(k => k[1]), n = X.length, d = [], m = [];
for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
for (let i = 0; i < n; i++) {
  if (i === 0) m.push(d[0]); else if (i === n - 1) m.push(d[n - 2]);
  else if (d[i - 1] * d[i] <= 0) m.push(0);
  else { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m.push((w1 + w2) / (w1 / d[i - 1] + w2 / d[i])); }
}
function warp(x) {
  let i = 0; while (i < n - 2 && x > X[i + 1]) i++;
  const h = X[i + 1] - X[i], u = Math.min(1, Math.max(0, (x - X[i]) / h)), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1];
}
const total = last()[0], FR = 30, table = [];
for (let f = 0; f <= Math.ceil(total * FR); f++) table.push(+warp(f / FR).toFixed(4));
const VO = { total: +total.toFixed(3), fps: FR, table, knots: knots.map(k => [+k[0].toFixed(3), +k[1].toFixed(3)]), segs, cues };
fs.writeFileSync(__dirname + '/../vo.js', '// gerado por tools/build_vo.js\nconst VO = ' + JSON.stringify(VO) + ';\nif (typeof module !== "undefined") module.exports = { VO };\n');
console.log('total', VO.total);
for (let i = 1; i < knots.length; i++) console.log(knots[i][0].toFixed(2), '->', knots[i][1], 'vel', ((knots[i][1] - knots[i - 1][1]) / (knots[i][0] - knots[i - 1][0])).toFixed(2));
