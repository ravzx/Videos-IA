// Lista de efeitos sonoros (tempos no roteiro original) -> sfx/eventos.json (tempo do vídeo final)
const fs = require('fs'); const { CUE } = require('../cues.js'); const { VO } = require('../vo.js');
const lerp = (a, b, u) => a + (b - a) * u;
const warp = tn => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0])); return k[k.length - 1][1]; };
const unwarp = t => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][1] && k[i + 1][1] > k[i][1]) return lerp(k[i][0], k[i + 1][0], (t - k[i][1]) / (k[i + 1][1] - k[i][1])); return k[k.length - 1][0]; };
const T = id => CUE[id].start;
const VOP = (id, p) => { const ps = VO.cues.filter(c => c.id === id); return warp(ps[Math.min(p, ps.length - 1)].start); };
const E = [];
const e = (t, name, db) => E.push([t, name, db]);
// cena 1
e(0.2, 'pop', -10); e(T('c_simples'), 'stamp', -6); e(T('c_caixa') + 0.2, 'clunk', -10); e(VOP('c_caixa', 1), 'sparkle', -10);
e(T('c_pede') - 0.4, 'applause', -14); [0, 2, 4, 6, 8, 10].forEach(i => e(T('c_pede') + 0.7 + i * 0.18, 'cash', -16));
// cena 2
e(10.0, 'tap', -5); e(T('c_theranos') - 0.2, 'whoosh_big', -11); e(T('c_theranos') + 0.2, 'pop', -11);
e(T('c_valer') - 0.3, 'rise', -10); e(VOP('c_valer', 1), 'ding', -8); e(VOP('c_valer', 1) + 0.1, 'sparkle', -12);
// cena 3
e(20.1, 'whoosh', -13); e(T('c_2003') + 0.1, 'pop', -11); e(T('c_2003') + 0.6, 'pop', -12); e(VOP('c_2003', 1), 'ding', -11);
e(T('c_largou') + 0.3, 'steps', -14); e(VOP('c_largou', 1), 'success', -11);
e(T('c_promessa') - 0.2, 'whoosh', -13); e(VOP('c_promessa', 1), 'typing', -14);
e(T('c_picada') + 0.9, 'drip', -7); e(T('c_picada') + 1.4, 'check', -10); e(VOP('c_picada', 1) + 0.5, 'error', -9);
// cena 4
e(38.05, 'whoosh', -13); e(T('c_edison') + 0.1, 'clunk', -9); e(VOP('c_edison', 1), 'sparkle', -10);
e(T('c_700'), 'cash', -9); e(T('c_700') + 0.3, 'counter', -11); e(T('c_700') + 1.6, 'ding', -10);
e(T('c_forbes') - 0.2, 'whoosh', -12); e(T('c_forbes') + 0.1, 'paper', -9); e(T('c_jovem'), 'cash', -11); e(T('c_jovem') + 0.2, 'applause', -16);
// cena 5
e(54.05, 'whoosh', -13); e(VOP('c_naofunc', 1), 'error', -8); e(VOP('c_naofunc', 1) + 0.1, 'stamp', -9);
e(T('c_paredes') - 0.2, 'whoosh_big', -11); e(T('c_paredes') + 0.3, 'hum', -14); e(T('c_comuns') + 0.1, 'pop', -11);
e(T('c_errados') + 0.1, 'paper', -10); e(VOP('c_errados', 1), 'warning', -9);
// cena 6
e(72.05, 'whoosh', -13); e(T('c_ex') + 0.2, 'pop', -12); e(VOP('c_ex', 1), 'typing', -13);
e(T('c_publicou') - 0.3, 'whoosh_big', -10); e(T('c_publicou') + 0.3, 'paper', -7);
e(T('c_zero') + 0.2, 'crash', -8); e(VOP('c_zero', 1), 'error', -9); e(T('c_fechou') + 0.1, 'stamp', -7);
e(VOP('c_2022', 1) - 0.1, 'gavel', -5); e(T('c_2022') + 0.2, 'pop', -11); e(T('c_prisao') + 0.1, 'gavel', -5);
// cena 7
e(90.05, 'whoosh_big', -12); e(91.25, 'lock', -6); e(T('c_ouseja') + 0.2, 'pop', -11); e(VOP('c_ouseja', 1), 'error', -11);
e(T('c_comenta'), 'pop', -7); e(T('c_comenta') + 0.5, 'typing', -11);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
