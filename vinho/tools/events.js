// Lista de efeitos sonoros (tempos no roteiro original) -> sfx/eventos.json (tempo do vídeo final)
const fs = require('fs'); const { CUE } = require('../cues.js'); const { VO } = require('../vo.js');
const lerp = (a, b, u) => a + (b - a) * u;
const warp = tn => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0])); return k[k.length - 1][1]; };
const unwarp = t => { const k = VO.knots; for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][1] && k[i + 1][1] > k[i][1]) return lerp(k[i][0], k[i + 1][0], (t - k[i][1]) / (k[i + 1][1] - k[i][1])); return k[k.length - 1][0]; };
const T = id => CUE[id].start;
const VOP = (id, p) => { const ps = VO.cues.filter(c => c.id === id); return warp(ps[Math.min(p, ps.length - 1)].start); };
const E = [];
const e = (t, name, db) => E.push([t, name, db]);
// cena 1: tutorial
e(0.2, 'pop', -10); e(VOP('c_como', 1) - 0.1, 'ding', -11); e(T('c_facil'), 'stamp', -6); e(T('c_facil') + 0.1, 'sparkle', -12);
e(T('c_caixa'), 'pop', -10); e(T('c_caixa') + 0.6, 'whoosh', -14); e(T('c_caixa') + 1.6, 'oil_flow', -12);
e(VOP('c_garrafa', 1) - 0.4, 'whoosh', -14); e(VOP('c_garrafa', 1) + 0.4, 'paper', -8);
// cena 2: congela e leilão
e(12.0, 'tap', -5); e(T('c_homem') - 0.2, 'whoosh_big', -11);
for (let i = 0; i < 5; i++) e(VOP('c_homem', 0) + 1.0 + i * 1.3, 'pop', -14);
e(VOP('c_milhoes', 0) + 0.2, 'counter', -14); e(VOP('c_milhoes', 1) + 0.3, 'clunk', -10); e(T('c_nome') + 0.1, 'ding', -9);
// cena 3: jantar
e(22.4, 'whoosh', -13); e(23.1, 'ding', -8); e(23.25, 'ding', -12); e(T('c_anos'), 'pop', -12);
for (let i = 0; i < 5; i++) e(VOP('c_jantares', 1) - 0.3 + i * 0.45, 'pop', -11);
e(VOP('c_gole', 0) + 0.3, 'bubbles', -16); e(VOP('c_gole', 1) - 0.1, 'check', -9);
// cena 4: cozinha
e(36.05, 'whoosh', -13); e(T('c_misturava') + 0.5, 'oil_flow', -12); e(T('c_sabor') + 0.2, 'oil_flow', -15); e(VOP('c_sabor', 1) - 0.2, 'sparkle', -13);
e(T('c_vazias') + 0.4, 'oil_flow', -12); [0, 1, 2].forEach(i => e(T('c_rolha') + 0.35 + i * 0.25, 'tap', -9));
[0, 1, 2].forEach(i => e(VOP('c_rolha', 1) + 0.25 + i * 0.25, 'paper', -11)); e(VOP('c_rolha', 1) + 0.2, 'warning', -14);
e(T('c_leilao') - 0.2, 'whoosh', -12); e(T('c_leilao') + 0.3, 'clunk', -10); e(T('c_leilao') + 0.6, 'pop', -10);
// cena 5: o erro
e(56.05, 'paper', -9); e(T('c_2008') + 0.3, 'pen', -12); e(T('c_safras') - 0.1, 'pop', -11); e(T('c_safras') + 0.3, 'pop', -12);
e(T('c_problema') - 0.3, 'whoosh', -12); e(VOP('c_problema', 1) - 0.1, 'counter', -14); e(VOP('c_problema', 1) + 0.7, 'error', -6); e(VOP('c_problema', 1) + 1.1, 'error', -9);
e(T('c_dono') - 0.2, 'whoosh_big', -8); e(T('c_dono') + 1.3, 'pop', -12); e(T('c_aviao') - 0.1, 'typing', -16);
e(VOP('c_aviao', 1) + 0.3, 'error', -8); e(VOP('c_aviao', 1) + 0.5, 'warning', -11);
// cena 6: a queda
e(76.05, 'paper', -9); e(VOP('c_fbi', 1) + 0.15, 'stamp', -3);
e(T('c_condenada') + 0.4, 'stamp', -4); e(VOP('c_condenada', 1), 'stamp', -6); e(VOP('c_condenada', 2), 'stamp', -6);
e(T('c_pena') + 0.2, 'counter', -11); e(T('c_pena') + 1.4, 'clunk', -8); e(VOP('c_pena', 2) - 0.2, 'counter', -11); e(VOP('c_pena', 2) + 1.2, 'clunk', -7);
// cena 7: fechamento
e(92.0, 'whoosh_big', -11); e(T('c_data') - 0.1, 'pen', -9); e(T('c_data') + 0.2, 'error', -8); e(T('c_comenta'), 'pop', -7); e(T('c_comenta') + 0.5, 'typing', -11);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
