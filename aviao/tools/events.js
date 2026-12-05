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
e(0.1, 'jet', -15); e(0.8, 'pop', -12); e(VOP('c_risco', 1) + 0.1, 'pop', -11);
// cena 2: não é fumaça
e(6.05, 'whoosh', -13); e(6.1, 'engine', -17); e(6.5, 'error', -10); e(VOP('c_motor', 1) - 0.1, 'pop', -12);
e(T('c_frio'), 'pop', -12); e(VOP('c_frio', 1) - 0.3, 'drop', -10); e(VOP('c_frio', 1) + 0.5, 'ding', -12);
e(T('c_congela') + 0.2, 'freeze', -9); e(VOP('c_congela', 1), 'sparkle', -11);
e(T('c_nuvem') + 0.1, 'error', -11); e(VOP('c_nuvem', 1) - 0.1, 'sparkle', -10);
// cena 3: Carla
e(24.05, 'whoosh', -13); e(24.1, 'cabin', -18); e(T('c_carla') + 0.2, 'pop', -11); e(T('c_voo') - 0.1, 'pop', -12);
e(VOP('c_tudo', 1) - 0.05, 'alert', -8);
// cena 4: o aviso
e(36.05, 'alert', -13); e(VOP('c_umido', 1), 'pop', -11); e(T('c_sumir') - 0.3, 'whoosh', -13); e(T('c_sumir'), 'jet', -16);
e(VOP('c_sumir', 1), 'pop', -12); e(T('c_horas') + 0.2, 'counter', -14); e(VOP('c_horas', 1), 'rise', -12);
// cena 5: o problema
e(56.05, 'whoosh_big', -13); e(T('c_problema') + 0.3, 'pop', -12); e(T('c_cobertor') + 0.2, 'sparkle', -12);
e(T('c_calor'), 'rise', -12); e(T('c_onu') - 0.1, 'pop', -11); e(T('c_terco') + 0.1, 'ding', -10);
// cena 6: a saída
e(76.05, 'whoosh', -13); e(T('c_saida') + 0.1, 'ding', -11); e(T('c_mudar') + 0.2, 'rise', -13); e(VOP('c_mudar', 1) + 0.4, 'sparkle', -11);
e(T('c_comb') - 0.2, 'pop', -12); e(T('c_comb') + 0.2, 'counter', -14); e(T('c_gasto') + 0.6, 'cash', -10); e(VOP('c_gasto', 1), 'error', -11);
// cena 7: a escolha
e(94.05, 'whoosh', -13); e(T('c_minutos'), 'tick', -12); e(T('c_op1') - 0.2, 'pop', -10); e(T('c_op1') + 0.3, 'rise', -14);
e(T('c_op2') - 0.2, 'pop', -10); e(T('c_op2') + 0.3, 'whoosh', -14);
// cena 8: comenta 1 ou 2 + chamada
e(106.05, 'whoosh_big', -12); e(VOP('c_agora', 1) - 0.1, 'pop', -9); e(VOP('c_agora', 1) + 0.15, 'pop', -10); e(VOP('c_parte2', 1) - 0.1, 'ding', -10);
e(T('c_comenta'), 'pop', -9); e(VOP('c_comenta', 1) - 0.1, 'tap', -6); e(VOP('c_comenta', 1), 'success', -10);
fs.writeFileSync(__dirname + '/../sfx/eventos.json', JSON.stringify(E.map(([t, n, d]) => [+unwarp(t).toFixed(3), n, d])));
console.log(E.length, 'efeitos');
