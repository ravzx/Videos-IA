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
e(0.2, 'pop', -10); e(T('c_simples'), 'stamp', -6); e(T('c_simples') + 0.1, 'sparkle', -12);
e(T('c_entra') - 0.4, 'door', -10); e(T('c_entra'), 'steps', -13); e(VOP('c_entra', 1) + 0.1, 'whoosh', -13);
e(T('c_braco') + 0.4, 'whistle', -10); e(VOP('c_braco', 1) + 0.6, 'door', -11);
// cena 2
e(10.0, 'tap', -5); e(T('c_1911') - 0.3, 'whoosh_big', -10); e(T('c_1911') + 0.4, 'paper', -7);
[0, 1, 2].forEach(i => e(VOP('c_sem', 0) + i * 0.55, 'error', -10));
// cena 3
e(20.1, 'whoosh', -13); e(T('c_nome') + 0.1, 'ding', -9); e(VOP('c_louvre', 1) - 0.1, 'pop', -11);
e(T('c_vidro') + 0.3, 'steps', -16); e(VOP('c_vidro', 1) + 0.3, 'glass', -8); e(VOP('c_vidro', 1) + 0.5, 'sparkle', -13);
// cena 4
e(34.05, 'whoosh', -13); e(T('c_segunda'), 'pop', -11); e(VOP('c_segunda', 1), 'stamp', -8);
e(T('c_porta') - 0.3, 'door', -10); e(T('c_porta') + 0.2, 'steps', -14); e(T('c_porta') + 2.6, 'steps', -15);
e(T('c_estranhou'), 'pop', -12); e(T('c_moldura') + 0.3, 'whoosh', -13); e(VOP('c_moldura', 1), 'paper', -10);
e(VOP('c_moldura', 2) - 0.4, 'steps', -14); e(VOP('c_moldura', 2) + 0.6, 'door', -10);
// cena 5
e(54.05, 'crowd', -26); e(54.2, 'steps', -14); e(T('c_vazia') + 0.5, 'pop', -12);
e(T('c_seguinte') - 0.2, 'clock', -9); e(VOP('c_seguinte', 1) + 0.3, 'alarm', -9);
// cena 6
e(66.05, 'whoosh', -12); e(66.6, 'clunk', -9); e(T('c_1913') - 0.2, 'whoosh', -12); e(T('c_1913') + 0.1, 'train', -9); e(T('c_florenca'), 'train', -12);
e(T('c_florenca') + 0.6, 'whoosh', -13); e(T('c_policia') + 0.4, 'check', -9); e(VOP('c_policia', 1) - 0.2, 'phone', -9);
// cena 7
e(82.05, 'whoosh', -13); e(VOP('c_nem', 1) - 0.2, 'pop', -12); e(T('c_sumico'), 'paper', -9); e(T('c_sumico') + 0.4, 'crowd', -14);
e(T('c_famoso') - 0.2, 'whoosh_big', -11); e(T('c_famoso') + 0.3, 'shutter', -10); e(VOP('c_famoso', 1), 'sparkle', -12);
// cena 8
e(94.0, 'whoosh_big', -12); e(VOP('c_ouseja', 1), 'ding', -10); e(T('c_comenta'), 'pop', -7); e(T('c_comenta') + 0.5, 'typing', -11);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
