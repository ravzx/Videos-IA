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
e(0.3, 'pop', -11); e(0.5, 'splash', -12); e(VOP('c_porque', 1) - 0.1, 'pop', -10);
// cena 2: a chuva
e(6.05, 'whoosh', -13); e(6.1, 'rain', -16); e(T('c_cai') + 0.3, 'bubbles', -12); e(T('c_cai') + 1.2, 'bubbles', -14);
e(VOP('c_gas', 1) - 0.1, 'pop', -11); e(T('c_gas') + 0.4, 'bubbles', -14); e(T('c_acida') - 0.2, 'whoosh', -13); e(T('c_acida'), 'splash', -9);
e(VOP('c_acida', 1) - 0.1, 'pop', -11); e(T('c_pouco'), 'pop', -12); e(VOP('c_pouco', 1), 'check', -9);
// cena 3: as rochas
e(20.05, 'whoosh', -13); e(20.1, 'rain', -17); e(VOP('c_rochas', 1) - 0.2, 'crumble', -9); e(T('c_sal') + 0.1, 'sparkle', -11); e(T('c_sal') + 0.3, 'pop', -12);
e(T('c_escorre'), 'stream', -12); e(VOP('c_escorre', 1) - 0.1, 'ding', -11);
// cena 4: o rio
e(36.05, 'whoosh', -13); e(36.1, 'stream', -17); e(VOP('c_tambem', 1) - 0.1, 'sparkle', -11); e(T('c_pouco2') - 0.1, 'pop', -11);
e(T('c_doce') - 0.2, 'rain', -15); e(VOP('c_doce', 1), 'splash', -12); e(VOP('c_continua', 1) - 0.2, 'pop', -11); e(VOP('c_continua', 1) + 0.1, 'check', -9);
// cena 5: o mar
e(52.05, 'whoosh', -13); e(52.2, 'stream', -16); e(VOP('c_desagua', 1) - 0.1, 'pop', -12); e(T('c_importante') - 0.2, 'whoosh', -14);
e(T('c_sol') - 0.1, 'rise', -13); e(VOP('c_sol', 1) - 0.4, 'steam', -11); e(VOP('c_sol', 1) + 0.6, 'pop', -12);
e(T('c_naoevapora') + 0.1, 'error', -10); e(T('c_fica'), 'sparkle', -10);
// cena 6: milhões de anos
e(70.05, 'whoosh_big', -13); e(T('c_milhoes') - 0.1, 'counter', -12); e(VOP('c_milhoes', 1) - 0.1, 'ding', -9);
e(T('c_vai'), 'pop', -12); e(VOP('c_vai', 1), 'error', -11); e(T('c_acumulando') + 0.2, 'rise', -13); e(VOP('c_acumulando', 1), 'sparkle', -10);
// cena 7: quanto sal
e(84.05, 'whoosh', -13); e(T('c_muito'), 'poof', -12); e(T('c_tirar') - 0.1, 'whoosh', -13); e(T('c_tirar') + 0.3, 'sparkle', -13);
e(T('c_camada'), 'rise', -12); e(VOP('c_camada', 1), 'ding', -10); e(T('c_predio') - 0.1, 'rise', -13); e(VOP('c_predio', 1), 'check', -9);
// cena 8: o caminhão + chamada
e(96.05, 'whoosh_big', -12); e(96.2, 'conveyor', -15); e(T('c_ouseja') + 0.6, 'pop', -11);
e(T('c_comenta'), 'pop', -9); e(VOP('c_comenta', 1) - 0.1, 'tap', -6); e(VOP('c_comenta', 1), 'success', -10);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
