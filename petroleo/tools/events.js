// Lista de efeitos sonoros (tempos no roteiro original, iguais aos da animação) -> sfx/eventos.json (tempo do vídeo final)
const fs = require('fs'); const { CUE } = require('../cues.js'); const { VO } = require('../vo.js');
const lerp = (a, b, u) => a + (b - a) * u;
const warp = tn => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0])); return k[k.length - 1][1]; };
const unwarp = t => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][1] && k[i + 1][1] > k[i][1]) return lerp(k[i][0], k[i + 1][0], (t - k[i][1]) / (k[i + 1][1] - k[i][1])); return k[k.length - 1][0]; };
const T = id => CUE[id].start;
const VOP = (id, p) => { const ps = VO.cues.filter(c => c.id === id); return warp(ps[Math.min(p, ps.length - 1)].start); };
const E = [];
const e = (t, name, db) => E.push([t, name, db]);
// cena 1: mar, plataforma, mergulho
e(0.05, 'ocean', -16); e(0.3, 'machinery', -22); e(2.6, 'dive', -8); e(3.6, 'bubbles', -14); e(5.2, 'whoosh', -14);
// cena 2: mapa e camadas
e(6.1, 'whoosh', -12); e(VOP('c_sudeste', 0) + 0.4, 'sparkle', -12); e(VOP('c_sudeste', 1), 'pop', -12);
e(T('c_agua') - 0.5, 'whoosh_big', -12); e(T('c_agua') + 0.2, 'bubbles', -14);
e(VOP('c_camadas', 0) + 0.3, 'clunk', -10); e(VOP('c_camadas', 1) + 0.3, 'clunk', -9);
e(T('c_embaixo') + 0.3, 'pop', -12); e(VOP('c_embaixo', 1) - 0.3, 'counter', -15); e(VOP('c_embaixo', 1) + 1.2, 'ding', -11);
// cena 3: continentes, evaporação, tampa
e(22.1, 'whoosh', -12); e(T('c_100m'), 'pop', -12); e(VOP('c_100m', 1) - 0.2, 'rumble', -8);
e(VOP('c_evapora', 0) - 0.35, 'whoosh', -13); e(VOP('c_evapora', 0) + 0.2, 'steam', -10); e(VOP('c_evapora', 1) + 0.9, 'sparkle', -14);
e(T('c_tampa') + 0.1, 'clunk', -7); e(T('c_tampa') + 0.6, 'bubbles', -15);
// cena 4: navio-sonda e broca
e(36.05, 'ocean', -18); e(T('c_sonda') + 0.3, 'horn', -12); e(T('c_sonda') + 0.8, 'drill', -12);
e(VOP('c_broca', 0) + 0.3, 'drill', -10); e(VOP('c_broca', 1) + 0.1, 'drill', -10); e(VOP('c_broca', 2) + 0.1, 'drill', -11);
e(VOP('c_broca', 2) + 1.3, 'clunk', -9); e(T('c_poco'), 'success', -11);
// cena 5: pressão e subida
e(52.1, 'whoosh', -13); e(VOP('c_pressao', 1) - 0.2, 'pressure', -9); e(T('c_sobe') + 0.2, 'tap', -8);
e(T('c_sobe') + 0.6, 'oil_flow', -9); e(VOP('c_tubos', 0) + 0.4, 'oil_flow', -11); e(VOP('c_tubos', 1) + 0.9, 'ding', -11);
// cena 6: FPSO
e(68.05, 'ocean', -16); e(T('c_fpso') + 0.2, 'machinery', -14); e(T('c_fpso') + 0.3, 'pop', -12);
e(T('c_separa') + 0.1, 'whoosh', -14); [0, 1, 2].forEach(i => e(VOP('c_separa', 1) + i * 0.27, 'pop', -12));
e(T('c_casco') + 0.2, 'oil_flow', -13); e(T('c_navios') - 0.1, 'horn', -10); e(T('c_navios') + 1.5, 'clunk', -10);
e(T('c_navios') + 1.7, 'oil_flow', -13); e(VOP('c_navios', 1) + 0.3, 'whoosh_big', -13);
// cena 7: 80,5%
e(84.05, 'whoosh', -12); e(VOP('c_805', 0) + 0.1, 'pop', -11); e(VOP('c_805', 1) - 0.4, 'counter', -13); e(VOP('c_805', 1) + 0.9, 'success', -9);
// cena 8: sobe de volta
e(93.8, 'bubbles', -13); e(94.4, 'whoosh_big', -11); e(96.8, 'ocean', -18); e(T('c_comenta'), 'pop', -7); e(T('c_comenta') + 0.5, 'typing', -11);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
