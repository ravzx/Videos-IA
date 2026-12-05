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
e(0.05, 'fan', -17); e(0.5, 'pop', -12); e(VOP('c_porque', 1), 'pop', -11);
// cena 2
e(6.05, 'whoosh', -13); e(VOP('c_mesmo', 1) - 0.1, 'pop', -11); e(T('c_termo'), 'click', -8); e(T('c_termo') + 0.1, 'pop', -13);
e(VOP('c_termo', 1) - 0.4, 'click', -8); e(VOP('c_termo', 1) - 0.3, 'fan', -17); e(VOP('c_termo', 1), 'ding', -10);
e(T('c_empurra'), 'whoosh', -13); e(VOP('c_empurra', 1), 'pop', -12);
// cena 3
e(20.05, 'whoosh_big', -13); e(T('c_corpo') + 0.3, 'pop', -12); e(VOP('c_sua', 1) - 0.2, 'drip', -9); e(VOP('c_sua', 1), 'drip', -11);
e(T('c_evapora') + 0.2, 'sizzle', -12); e(VOP('c_evapora', 1), 'rise', -13); e(VOP('c_assim', 1), 'sparkle', -11);
// cena 4
e(36.05, 'whoosh', -13); e(T('c_parado') + 0.1, 'pop', -12); e(VOP('c_parado', 1), 'drip', -12); e(T('c_camada') + 0.2, 'rise', -14);
e(VOP('c_camada', 1), 'pop', -12); e(T('c_cobertor') + 0.1, 'ding', -11);
// cena 5
e(54.05, 'click', -8); e(54.2, 'fan', -16); e(VOP('c_vento', 1) - 0.3, 'whoosh_big', -12); e(T('c_empurra2') + 0.3, 'sizzle', -12);
e(VOP('c_empurra2', 1), 'pop', -12); e(VOP('c_quanto', 1), 'rise', -13); e(T('c_frio'), 'sigh', -10); e(T('c_frio') + 0.2, 'sparkle', -11);
// cena 6
e(72.05, 'whoosh', -13); e(72.1, 'fan', -17); e(72.5, 'meter', -14); e(VOP('c_vazio', 1), 'pop', -12); e(VOP('c_ninguem', 1), 'error', -10);
e(T('c_gasta') + 0.1, 'meter', -12); e(T('c_gasta') + 0.6, 'ding', -11);
// cena 7
e(84.05, 'whoosh', -13); e(84.1, 'fan', -18); e(VOP('c_ouseja', 1), 'pop', -12); e(T('c_voce'), 'sparkle', -10);
e(T('c_comenta'), 'pop', -9); e(VOP('c_comenta', 1) - 0.1, 'tap', -6); e(VOP('c_comenta', 1), 'success', -10);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
