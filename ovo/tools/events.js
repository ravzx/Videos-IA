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
e(0.3, 'pop', -10); e(VOP('c_porque', 1) - 0.1, 'pop', -10); e(2.0, 'ding', -12);
// cena 2
e(6.05, 'whoosh', -13); e(VOP('c_acha', 1), 'pop', -11); e(T('c_caipira') - 0.4, 'error', -10); e(T('c_caipira') + 0.1, 'pop', -11); e(T('c_nada'), 'error', -10);
e(T('c_raca') + 0.1, 'cluck', -9); e(VOP('c_raca', 1) - 0.1, 'ding', -10);
// cena 3
e(18.05, 'whoosh', -13); e(VOP('c_dentro', 1) - 0.2, 'counter', -12); e(T('c_gema') - 0.1, 'pop', -10);
e(VOP('c_gema', 1) - 0.1, 'pop', -11); e(VOP('c_gema', 1) + 0.9, 'pop', -10); e(VOP('c_branca', 1) - 0.1, 'sparkle', -11);
// cena 4
e(36.05, 'whoosh', -13); e(T('c_final') + 0.2, 'pop', -12); e(T('c_pigmento') + 0.2, 'poof', -12); e(T('c_pigmento') + 0.4, 'rise', -13);
e(VOP('c_pigmento', 1), 'pop', -11); e(T('c_branco') + 0.1, 'pop', -12); e(VOP('c_branco', 1), 'check', -9);
// cena 5
e(52.05, 'whoosh', -13); e(T('c_prova') + 0.1, 'pop', -11); e(T('c_quebrar') + 0.1, 'eggcrack', -6);
e(T('c_quebrar') + 1.0, 'sizzle', -12); e(VOP('c_quebrar', 1), 'ding', -11); e(VOP('c_nutri', 1) - 0.1, 'stamp', -8);
// cena 6
e(66.05, 'whoosh', -13); e(T('c_caro') + 0.3, 'tap', -10); e(VOP('c_caro', 1), 'pop', -11);
e(T('c_maiores') - 0.2, 'whoosh', -13); e(T('c_maiores') + 0.3, 'cluck', -10); e(VOP('c_maiores', 1), 'paper', -10);
e(T('c_que'), 'cluck', -13); e(T('c_paga') + 0.2, 'whoosh', -13); e(VOP('c_paga', 1), 'ding', -9);
// cena 7
e(82.05, 'whoosh_big', -12); e(VOP('c_ouseja', 1), 'sparkle', -10);
e(T('c_comenta'), 'pop', -9); e(VOP('c_comenta', 1) - 0.1, 'tap', -6); e(VOP('c_comenta', 1), 'success', -10);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
