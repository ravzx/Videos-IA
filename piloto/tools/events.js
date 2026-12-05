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
e(0.2, 'pop', -10); e(T('c_facil'), 'stamp', -6); e(T('c_farda') + 0.2, 'poof', -8); e(VOP('c_farda', 1) + 0.45, 'pop', -12);
e(T('c_entra') - 0.4, 'whoosh', -12); e(T('c_entra'), 'airport', -15); e(T('c_entra') + 0.1, 'steps', -13); e(VOP('c_entra', 1), 'stamp', -8);
// cena 2
e(10.0, 'tap', -5); e(T('c_frank') - 0.2, 'whoosh_big', -11); e(T('c_frank') + 0.1, 'pop', -11); e(VOP('c_frank', 1), 'stamp', -9);
e(T('c_livro') - 0.2, 'pop', -10); e(T('c_filme') - 0.1, 'pageflip', -8); e(VOP('c_filme', 1) - 0.1, 'clap', -6); e(VOP('c_filme', 1), 'sparkle', -12);
// cena 3
e(22.1, 'whoosh', -13); e(T('c_segundo') + 0.2, 'pop', -11); e(T('c_piloto') - 0.1, 'poof', -9); e(VOP('c_piloto', 1) - 0.2, 'plane', -10);
e(T('c_medico') + 0.5, 'poof', -9); e(T('c_medico') * 0.28 + VOP('c_medico', 1) * 0.72 - 0.1, 'poof', -9); e(VOP('c_medico', 1) + 0.05, 'poof', -9);
e(T('c_cheques'), 'paper', -9); e(T('c_cheques') + 0.3, 'counter', -11); e(VOP('c_cheques', 1) + 0.8, 'ding', -9);
// cena 4
e(42.05, 'whoosh', -13); e(T('c_palestrante'), 'applause', -12); e(T('c_palestrante') + 0.1, 'pop', -12); e(VOP('c_palestrante', 1), 'pop', -12);
e(T('c_famoso') + 0.1, 'pop', -12); e(T('c_decadas') + 0.1, 'success', -9); e(VOP('c_decadas', 1), 'sparkle', -11); e(VOP('c_decadas', 1), 'applause', -15);
// cena 5
e(56.05, 'whoosh', -13); e(T('c_2020') + 0.1, 'pop', -11); e(VOP('c_2020', 1), 'ding', -11);
e(T('c_registros'), 'paper', -9); e(T('c_registros') + 0.2, 'check', -11); e(VOP('c_registros', 1), 'check', -11); e(VOP('c_registros', 1) + 0.8, 'check', -11);
e(T('c_descobriu') - 0.3, 'whoosh', -12); [0, 1, 2, 3].forEach(i => e(T('c_descobriu') + 0.2 + i * 0.25, 'pop', -14));
e(VOP('c_descobriu', 1) + 0.2, 'rise', -12); e(T('c_preso') - 0.05, 'cell', -6); e(T('c_preso') + 0.1, 'stamp', -9);
// cena 6
e(74.05, 'whoosh', -13); e(T('c_menor') + 0.6, 'pop', -11); e(T('c_1970') - 0.3, 'whoosh', -12); e(T('c_1970') + 0.1, 'pop', -11); e(T('c_1970') + 0.8, 'pop', -12); e(VOP('c_1970', 1), 'pop', -12);
e(T('c_faculdades'), 'steps', -14); e(VOP('c_faculdades', 1), 'ding', -11); e(T('c_passava') + 0.1, 'paper', -10);
e(T('c_federal') - 0.3, 'whoosh', -12); [0, 2, 4, 6, 8].forEach(i => e(VOP('c_federal', 1) - 0.1 + i * 0.08, 'tap', -14));
e(T('c_menos') - 0.2, 'crash', -8); e(T('c_menos') + 1.0, 'crack', -6);
// cena 7
e(92.05, 'whoosh', -13); e(92.9, 'drop', -6); e(VOP('c_ouseja', 1) - 0.1, 'pop', -11); e(T('c_fingiu'), 'ding', -8);
e(T('c_comenta'), 'pop', -9); e(VOP('c_comenta', 1) - 0.1, 'tap', -6); e(VOP('c_comenta', 1), 'success', -10);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
