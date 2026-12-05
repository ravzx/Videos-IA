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
e(0.2, 'pop', -10); e(T('c_facil'), 'stamp', -6); e(T('c_facil') + 0.1, 'sparkle', -12);
e(T('c_aluga') - 0.1, 'whoosh', -12); e(VOP('c_aluga', 1), 'hammer', -9); e(T('c_cavar') + 0.1, 'dig', -9);
// cena 2
e(10.0, 'tap', -5); e(T('c_fortaleza') - 0.3, 'whoosh_big', -10); e(T('c_fortaleza') + 0.4, 'paper', -7);
e(T('c_fortaleza') + 0.5, 'pop', -12); e(VOP('c_fortaleza', 1), 'pop', -12); e(VOP('c_maior', 1) - 0.1, 'stamp', -7);
// cena 3
e(20.1, 'whoosh', -13); e(T('c_meses') + 0.1, 'pop', -11); e(VOP('c_meses', 1), 'whoosh', -14);
e(T('c_empresa') + 0.2, 'hammer', -10); e(VOP('c_empresa', 1), 'stamp', -8);
e(T('c_sacos') - 0.2, 'door', -11); [0, 1, 2, 3, 4, 5].forEach(i => e(T('c_sacos') + 0.45 + i * 0.55, 'sack', -13 - (i % 2)));
e(VOP('c_sacos', 1) + 0.2, 'pop', -11); e(VOP('c_sacos', 1) + 0.5, 'sparkle', -13);
// cena 4
e(36.05, 'whoosh', -13); e(T('c_dentro') + 0.2, 'dig', -10); e(T('c_medidas'), 'counter', -12); e(T('c_medidas') + 0.6, 'ding', -10);
e(VOP('c_medidas', 1) - 0.1, 'pop', -10); e(T('c_cofre'), 'dig', -12); e(VOP('c_cofre', 1), 'success', -10);
// cena 5
e(52.05, 'whoosh', -13); e(T('c_fds') + 0.1, 'pop', -11); e(VOP('c_fds', 1), 'stamp', -8);
e(T('c_notas') + 0.3, 'check', -10); e(T('c_notas') + 0.5, 'cash', -11);
e(T('c_rastrear') - 0.1, 'whoosh', -13); e(VOP('c_rastrear', 1), 'error', -9);
e(T('c_toneladas'), 'rope', -9); e(T('c_toneladas') + 0.3, 'counter', -12); e(VOP('c_toneladas', 1), 'rope', -11);
// cena 6
e(70.05, 'whoosh', -13); e(T('c_segunda') + 0.1, 'pop', -11); e(T('c_voltaram'), 'vault', -8); e(T('c_voltaram') + 0.5, 'steps', -14);
e(T('c_voltaram') + 1.8, 'warning', -9); e(T('c_total') + 0.2, 'counter', -10); e(VOP('c_total', 1) + 0.9, 'ding', -9);
// cena 7
e(82.05, 'truck', -10); e(T('c_gastar') + 0.2, 'pop', -12); e(T('c_carros') - 0.5, 'siren', -12);
[0, 2, 4, 6, 8].forEach(i => e(T('c_carros') + 0.2 + i * 0.12, 'tap', -14));
e(T('c_preso') + 0.2, 'car_door', -8); e(T('c_preso') + 0.5, 'cash', -9); e(VOP('c_preso', 1), 'ding', -10);
e(T('c_pf'), 'siren', -13); e(T('c_pf') + 0.1, 'pop', -11); e(T('c_parte'), 'whoosh', -13); e(T('c_parte') + 0.4, 'counter', -13);
// cena 8
e(94.0, 'whoosh_big', -12); e(T('c_ouseja') + 0.1, 'pop', -11); e(VOP('c_ouseja', 1) + 0.2, 'fall', -6); e(VOP('c_ouseja', 1) + 0.1, 'pop', -12);
e(T('c_comenta'), 'pop', -7); e(T('c_comenta') + 0.5, 'typing', -11);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
