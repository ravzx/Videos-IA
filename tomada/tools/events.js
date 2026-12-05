// Lista de efeitos sonoros (tempos no roteiro original, iguais aos da animação) -> sfx/eventos.json (tempo do vídeo final)
const fs = require('fs'); const { CUE } = require('../cues.js'); const { VO } = require('../vo.js');
const lerp = (a, b, u) => a + (b - a) * u;
const warp = tn => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0])); return k[k.length - 1][1]; };
const unwarp = t => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][1] && k[i + 1][1] > k[i][1]) return lerp(k[i][0], k[i + 1][0], (t - k[i][1]) / (k[i + 1][1] - k[i][1])); return k[k.length - 1][0]; };
const T = id => CUE[id].start;
const VOP = (id, p) => { const ps = VO.cues.filter(c => c.id === id); return warp(ps[Math.min(p, ps.length - 1)].start); };
const E = [];
const e = (t, name, db) => E.push([t, name, db]);
// cena 1
e(0.05, 'whoosh', -14); [0.6, 0.75, 0.9].forEach(t => e(t, 'pop', -12)); e(2.35, 'whoosh_big', -10); e(2.9, 'globe', -14);
for (let i = 0; i < 13; i += 3) e(3.4 + i * 0.12, 'pop', -16);
// cena 2
for (let i = 0; i < 8; i += 2) e(6.2 + i * 0.12, 'clunk', -12);
e(T('c_80') + 0.6, 'counter', -14); e(T('c_80') + 2.6, 'counter', -14);
for (let i = 0; i < 8; i += 2) e(T('c_casa') + i * 0.28, 'pop', -16);
e(T('c_benj') - 0.1, 'whoosh', -12);
for (let i = 0; i < 7; i++) e(T('c_benj') + 0.7 + i * 0.36, 'plug_in', -10);
e(T('c_benj') + 1.4, 'pop', -14);
// cena 3
e(20.1, 'buzz', -16); e(23.0, 'buzz', -16); e(T('c_frouxo') + 0.1, 'pop', -14);
e(T('c_choque') - 0.4, 'spark', -9); e(T('c_choque') + 1.5, 'spark', -11); e(VOP('c_choque', 0) + 0.2, 'zap', -7); e(VOP('c_choque', 0) + 0.9, 'fire', -8);
// cena 4
e(32.05, 'paper', -10); e(T('c_comissao') + 0.3, 'pen', -12); e(T('c_comissao') + 2.4, 'pen', -13);
e(T('c_mundo') + 0.15, 'stamp', -3); e(T('c_recusa') - 0.2, 'whoosh', -12);
for (let i = 0; i < 6; i++) e(T('c_recusa') + 0.9 + i * 0.42, 'error', -11);
e(T('c_papel') + 0.1, 'paper', -12);
// cena 5
e(48.0, 'whoosh', -10); e(49.3, 'sparkle', -11); e(49.5, 'success', -11); e(50.2, 'pop', -12);
e(T('c_2010') - 0.2, 'whoosh', -15); e(T('c_2010') + 0.1, 'ding', -11); e(T('c_2011') + 0.1, 'ding', -11);
// cena 6
e(65.0, 'whoosh', -12); e(T('c_afundada') + 0.55, 'plug_in', -5); e(VOP('c_afundada', 1) + 0.1, 'check', -9);
e(T('c_terra') + 0.05, 'current', -14); e(T('c_defeito') + 0.05, 'zap', -8); e(VOP('c_defeito', 1) - 0.3, 'current', -11); e(VOP('c_defeito', 1) + 0.6, 'ground', -6);
e(VOP('c_defeito', 2), 'check', -9);
// cena 7
e(82.15, 'xray', -11); e(VOP('c_buraco', 1) - 0.2, 'error', -9); e(T('c_naoexiste') + 0.8, 'clunk', -8); e(VOP('c_naoexiste', 1), 'warning', -9);
// cena 8
e(91.7, 'whoosh_big', -10); e(VOP('c_fim', 1) - 0.4, 'success', -9); e(T('c_comenta'), 'pop', -7); e(T('c_comenta') + 0.5, 'typing', -11);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
