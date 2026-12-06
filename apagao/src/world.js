// ===== mundo em perspectiva: a câmera fica DENTRO do lugar (metros; X direita, Y para baixo, Z para a frente) =====
let C3 = { x: 0, y: -1.6, z: 0, f: 1000, hy: 960, ox: 0 };
let FOG = { col: '#8a6a58', d: 80, a: .6 };
function cam3(k) { C3 = { x: k[0], y: k[1], z: k[2], hy: k[3] ?? 960, f: k[4] || 1000, ox: C3.ox || 0 }; CAM = { x: 0, y: 0, z: 1, r: 0 }; }
function pj(X, Y, Z) { const dz = Math.max(.06, Z - C3.z), k = C3.f / dz; return [540 + C3.ox + (X - C3.x) * k, C3.hy + (Y - C3.y) * k, k]; }
const P2 = (X, Y, Z) => pj(X, Y, Z).slice(0, 2);
function fogc(col, Z) { return mix(col, FOG.col, clamp((Z - C3.z) / FOG.d, 0, 1) * FOG.a); }
function lwz(Z) { return clamp(C3.f / Math.max(.3, Z - C3.z) / 90, .5, 2.8); }
// face plana em 3D (lista de pontos); sombreado leve e contorno que afina com a distância
function face(pts, col, o = {}) {
  const zm = Math.min(...pts.map(p => p[2])); if (zm - C3.z < .07) return;
  const p = poly(pts.map(q => P2(...q))); const c = o.nofog ? col : fogc(col, pts.reduce((s, q) => s + q[2], 0) / pts.length);
  sh(p, c, { flat: true, lw: o.lw ?? lwz(zm), ol: o.ol, olc: o.olc });
  return p;
}
// recorte (personagem, carro…) em pé num ponto do mundo; u = metros por unidade do desenho
function bill(X, Y, Z, u, fn) { const [sx, sy, k] = pj(X, Y, Z); if (Z - C3.z < .1) return; ctx.save(); ctx.translate(sx, sy); ctx.scale(k * u, k * u); fn(k); ctx.restore(); }
const GU = 1.8 / 100, CU = .01;                                    // Gabriel/Sofia: 100 unidades = 1,80 m · carro: 1 unidade = 1 cm
// ponto do mundo -> coordenadas locais de um personagem (para mirar mãos)
function L3(Xw, Yw, Zw, gX, gY, gZ, u = GU) { const a = pj(Xw, Yw, Zw), b = pj(gX, gY, gZ); return [(a[0] - b[0]) / (b[2] * u), (a[1] - b[1]) / (b[2] * u)]; }
function shadow3(X, Z, r = .45, a = .35) { const [x, y, k] = pj(X, 0, Z); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, r * k, r * k * .22, 0, 0, TAU); ctx.fill(); }
function blurred(px_, fn) { ctx.save(); ctx.filter = `blur(${px_}px)`; fn(); ctx.restore(); }
function line3(a, b, col, w, sag = 0, n = 10) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const u = i / n, X = lerp(a[0], b[0], u), Y = lerp(a[1], b[1], u) + sag * 4 * u * (1 - u), Z = lerp(a[2], b[2], u); if (Z - C3.z < .1) continue; const [x, y] = pj(X, Y, Z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
}
// caixa simples (só as faces que a câmera vê)
function box3(x0, x1, y0, y1, z0, z1, col, o = {}) {
  const top = y0 < y1 ? y0 : y1, bot = y0 < y1 ? y1 : y0;
  if (C3.y < top) face([[x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1]], mix(col, '#ffffff', .08), o);      // tampa
  if (C3.y > bot) face([[x0, bot, z0], [x1, bot, z0], [x1, bot, z1], [x0, bot, z1]], mix(col, '#000000', .25), o);     // fundo
  if (C3.x < x0) face([[x0, top, z0], [x0, top, z1], [x0, bot, z1], [x0, bot, z0]], mix(col, '#000000', .18), o);
  if (C3.x > x1) face([[x1, top, z0], [x1, top, z1], [x1, bot, z1], [x1, bot, z0]], mix(col, '#000000', .18), o);
  face([[x0, top, z0], [x1, top, z0], [x1, bot, z0], [x0, bot, z0]], col, o);                                             // frente
}
// carro visto de trás / de frente (1 unidade = 1 cm; origem no chão, no meio)
function carEnd(col, o = {}) {
  const front = !!o.front;
  sh(R(-88, -34, 30, 34, 6), '#151517', { sk: 0 }); sh(R(58, -34, 30, 34, 6), '#151517', { sk: 0 });
  const body = new Path2D(); body.roundRect(-92, -112, 184, 84, 16); sh(body, col);
  const cab = poly([[-74, -110], [-58, -158], [58, -158], [74, -110]]); sh(cab, col);
  sh(poly([[-64, -114], [-52, -152], [52, -152], [64, -114]]), o.rust ? '#2a2826' : '#2e3438', { sk: .1, rk: .3 });
  if (o.inside) { ctx.save(); ctx.clip(poly([[-64, -114], [-52, -152], [52, -152], [64, -114]])); o.inside(); ctx.restore(); }
  sh(R(-94, -46, 188, 16, 5), mix(col, '#000000', .35));
  const lc = front ? (o.lights ? '#fff2c8' : '#d8d2c4') : (o.blink ? '#ffb347' : '#8a2a22');
  sh(R(-86, -96, 34, 16, 5), lc, { sk: .1 }); sh(R(52, -96, 34, 16, 5), lc, { sk: .1 });
  sh(R(-22, -72, 44, 16, 2), front ? '#3a3a3c' : '#d8d2c0', { sk: .1 });                         // placa sem nada escrito / grade
  if (o.rust) { ctx.save(); ctx.clip(body); ctx.fillStyle = rgba('#7a3f1e', .5 * o.rust); for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(-90 + hs(i * 3 + (o.seed || 0)) * 180, -110 + hs(i * 7 + (o.seed || 0)) * 80, 6 + hs(i) * 14, 4 + hs(i * 2) * 8, hs(i * 5), 0, TAU); ctx.fill(); } ctx.restore(); }
  if (front && o.lights) addGlow(() => { glow(-69, -88, 120, '#fff1c2', .55 * o.lights); glow(69, -88, 120, '#fff1c2', .55 * o.lights); });
  if (!front && o.lights) addGlow(() => { glow(-69, -88, 70, '#ff4a3a', .35 * o.lights); glow(69, -88, 70, '#ff4a3a', .35 * o.lights); });
  if (o.blink) addGlow(() => { glow(-69, -88, 220, '#ffb347', .8 * o.blink); glow(69, -88, 220, '#ffb347', .8 * o.blink); });
}
function sky(stops) { bg(stops); }
function sun(x, y, r, a = 1) { addGlow(() => { glow(x, y, r * 7, '#ffb060', .45 * a); glow(x, y, r * 2.2, '#ffd8a0', .5 * a); }); ctx.fillStyle = rgba('#ffe2b0', a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function mountains(hy, col, amp, seed, par = 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-100, hy + 4); for (let i = 0; i <= 26; i++) { const x = -100 + i * 50 - par; ctx.lineTo(x, hy - amp * (.35 + .65 * Math.abs(Math.sin(i * .55 + seed))) - hs(i + seed) * amp * .25); } ctx.lineTo(1300, hy + 4); ctx.fill(); }

// ------------------------------------------------------------ CENAS 1–2: a rua vista do alto do poste (0–26 s)
const SW = 7.5;                                                                          // meia-largura da rua até as fachadas
const BLD = (() => { const a = []; for (const sd of [-1, 1]) { let z = -8, i = 0; while (z < 150) { const len = 8 + hs(i * 3 + sd) * 10, h = 11 + hs(i * 7 + sd * 2) * 20;
  a.push({ sd, z0: z, z1: z + len, h, col: ['#7a6a58', '#6a6e70', '#7e705e', '#6e625a', '#5e6266', '#86705a'][(i + (sd > 0 ? 3 : 0)) % 6], i, sb: hs(i * 5 + sd) > .75 ? 1.4 : 0 });
  z += len + (hs(i * 11 + sd) > .78 ? 3.5 : 0); i++; } } return a.sort((p, q) => q.z0 - p.z0); })();
const offAt3 = z => 19.3 + clamp((120 - z) / 120, 0, 1) * 1.9;                              // as luzes apagam de longe para perto
function cityStreet(t, o) {
  const dusk = o.dusk || 0, au = o.aurora || 0, lights = o.lights;
  FOG = { col: mix('#c9b79c', '#4a3a40', dusk), d: 130, a: .75 };
  setLight({ x: -.6, y: -.7, rim: dusk > .5 ? '#ffb070' : '#ffe2b8', rk: .45, shade: '#2a2228', sk: .4, so: 6, ro: 3 });
  sky([[0, mix('#7f9db4', '#262438', dusk)], [.45, mix('#c4c6bb', '#6a4a4a', dusk)], [.62, mix('#e2cfa6', '#a0604a', dusk)], [1, mix('#cdb89a', '#3a2a2e', dusk)]]);
  const ay = (C3.hy - 960) * .5;
  if (au > 0) addGlow(() => { for (let b = 0; b < 3; b++) { ctx.globalAlpha = Math.min(1, au * (1.1 - b * .2));
    for (let i = 0; i < 70; i++) { const u = i / 70, x = -100 + u * 1300, y = 160 + ay + b * 140 + Math.sin(u * 7 + t * .7 + b * 2) * 80 + Math.sin(u * 17 - t * 1.3) * 25;
      const g = ctx.createLinearGradient(x, y - 280, x, y + 40), c = b === 1 ? '255,70,80' : '90,255,150';
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.75, `rgba(${c},.24)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x, y - 280, 20, 320); } } ctx.globalAlpha = 1; });
  if (!lights && dusk < .3) { ctx.strokeStyle = rgba('#2a2a2a', .7); ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const x = -100 + ((t * 70 + i * 230) % 1300), y = 260 + ay + i * 36 + Math.sin(t * 2 + i) * 18, f = Math.sin(t * 12 + i) * 9; ctx.beginPath(); ctx.moveTo(x - 14, y + f); ctx.lineTo(x, y + 5); ctx.lineTo(x + 14, y + f); ctx.stroke(); } }
  // chão: rua, calçadas, faixas
  const zn = C3.z + .3;
  face([[-5, 0, zn], [5, 0, zn], [5, 0, 160], [-5, 0, 160]], mix('#5a5650', '#26242a', dusk), { ol: false });
  for (const sd of [-1, 1]) { face([[sd * 5, -.15, zn], [sd * SW, -.15, zn], [sd * SW, -.15, 160], [sd * 5, -.15, 160]], mix('#8a8274', '#3c3634', dusk), { ol: false });
    face([[sd * 5, 0, zn], [sd * 5, -.15, zn], [sd * 5, -.15, 160], [sd * 5, 0, 160]], mix('#6a645a', '#2a2628', dusk), { ol: false }); }
  for (let z = Math.ceil(zn / 7) * 7; z < 150; z += 7) face([[-.08, 0, z], [.08, 0, z], [.08, 0, z + 3.2], [-.08, 0, z + 3.2]], rgba('#e8dcae', 1), { ol: false });
  // prédios dos dois lados, do fundo para a frente
  for (const b of BLD) {
    if (b.z1 < C3.z + .4) continue;
    const X = b.sd * (SW + b.sb), z0 = Math.max(b.z0, C3.z + .4), on = lights && t < offAt3(b.z0);
    face([[X, 0, b.z0], [X + b.sd * 14, 0, b.z0], [X + b.sd * 14, -b.h, b.z0], [X, -b.h, b.z0]], mix(b.col, '#000000', .12));
    const wall = face([[X, 0, z0], [X, -b.h, z0], [X, -b.h, b.z1], [X, 0, b.z1]], mix(b.col, '#1a1418', dusk * .6));
    if (!wall) continue;
    face([[X - b.sd * .02, -b.h, z0], [X - b.sd * .35, -b.h, z0], [X - b.sd * .35, -b.h - .5, b.z1], [X - b.sd * .02, -b.h - .5, b.z1]].map(q => [q[0], q[1] + .5 * (q[2] === z0 ? 1 : 0), q[2]]), mix(b.col, '#000000', .3), { ol: false });
    const Xw = X - b.sd * .03, dz = 2.6;
    for (let zz = b.z0 + 1; zz < b.z1 - 1.2; zz += dz) { if (zz < C3.z + .5) continue;
      for (let y = -4.2, j = 0; y > -b.h + 1.6; y -= 3.1, j++) {
        const r = hs(b.i * 17 + zz * 3.1 + j * 7 + b.sd), lit = on && r > .42, c = lit ? (r > .8 ? '#ffd28a' : '#f0b86a') : mix(b.col, '#141018', .45 + dusk * .25);
        const q = face([[Xw, y, zz], [Xw, y - 1.7, zz], [Xw, y - 1.7, zz + 1.3], [Xw, y, zz + 1.3]], c, { ol: false, nofog: lit });
        if (lit && q && zz - C3.z < 60) { const [x, yy, k] = pj(Xw, y - .85, zz + .65); addGlow(() => glow(x, yy, 1.8 * k, '#ffb64a', .12)); }
      }
      if (zz - C3.z < 70) face([[Xw, -.2, zz], [Xw, -2.8, zz], [Xw, -2.8, zz + 1.8], [Xw, -.2, zz + 1.8]], mix('#2a2420', '#0c0a0c', dusk), { ol: false });    // vitrines do térreo
    }
  }
  // postes com fios, do fundo para a frente, misturados com os carros
  const items = [];
  for (let n = 0; n < 7; n++) items.push({ z: 3 + n * 24, f: () => pole3(3 + n * 24, n === 0 ? o : null, t) });
  for (let i = 0; i < 12; i++) {
    const lane = i % 2, dir = lane ? -1 : 1, v = 7 + hs(i) * 3, ts = o.stopT || 999;
    const tt = Math.min(t, ts) + (t > ts ? (1 - Math.exp(-(t - ts) * 1.6)) / 1.6 : 0);
    const z = ((hs(i * 3.3) * 140 + dir * v * tt) % 140 + 140) % 140 + C3.z + 2.5, X = lane ? 2.3 : -2.3;
    items.push({ z, f: () => bill(X, 0, z, CU, () => carEnd(['#8a8f94', '#6e5a48', '#4e5a66', '#9a8a70', '#5a4a44', '#7a7e80'][i % 6], { front: !!lane, lights: lights && t < ts + 1.5 ? 1 : 0, seed: i })) });
  }
  for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, z = ((hs(i * 5.1) * 120 + (i % 3 ? 1 : -1) * 1.3 * Math.min(t, o.stopT || 999)) % 120 + 120) % 120 + C3.z + 3, X = sd * (5.8 + hs(i) * 1.2);
    items.push({ z, f: () => bill(X, -.15, z, GU * .95, () => runner(0, 0, 1, t * (t > (o.stopT || 999) ? .2 : .45), i * 2, ['#4a3e38', '#3e4248', '#5a4636', '#4e3a3a'][i % 4], i % 3 ? null : '#d8d0c0')) }); }
  items.sort((a, b) => b.z - a.z).forEach(it => it.f());
}
// poste: madeira, cruzeta, isoladores, fios até o próximo poste; o primeiro tem o transformador e o Gabriel
function pole3(z, g, t) {
  const X = 6.1, top = -9.2, arm = -8.7;
  if (z - C3.z < .3) return;
  face([[X - .15, 0, z], [X + .15, 0, z], [X + .12, top, z], [X - .12, top, z]], '#6b5440');
  face([[X - 1.3, arm, z], [X + 1.2, arm, z], [X + 1.2, arm + .16, z], [X - 1.3, arm + .16, z]], '#5c4636');
  for (const ix of [-1.1, -.4, .45, 1.05]) face([[X + ix - .05, arm - .22, z], [X + ix + .05, arm - .22, z], [X + ix + .05, arm, z], [X + ix - .05, arm, z]], '#c8c4b8');
  ctx.lineCap = 'round';
  for (const ix of [-1.1, -.4, .45, 1.05]) line3([X + ix, arm - .2, z], [X + ix, arm - .2, z + 24], '#1c1a1a', clamp(C3.f / (z - C3.z) * .03, .8, 4), .55);
  for (let j = 0; j < 7; j++) { const y = -1 - j * .9; face([[X + (j % 2 ? .12 : -.38), y, z - .02], [X + (j % 2 ? .38 : -.12), y, z - .02], [X + (j % 2 ? .38 : -.12), y + .1, z - .02], [X + (j % 2 ? .12 : -.38), y + .1, z - .02]], '#4a4a4e'); }
  if (!g) return;
  // transformador
  box3(X - .95, X - .25, -8.1, -7.0, z - .55, z - .1, '#8a8c8e');
  const sp = seg(t, g.sparkT || 999, (g.sparkT || 999) + 1.0);
  if (sp > 0 && sp < 1) addGlow(() => { const [x, y, k] = pj(X - .6, -7.6, z - .6); glow(x, y, 4.5 * k * (1 - sp * .5), '#cfe8ff', 1 - sp); for (let i = 0; i < 22; i++) { const a = hs(i * 4) * TAU, r = (.2 + sp * (1.5 + hs(i) * 2)) * k; ctx.fillStyle = rgba('#fff4c0', 1 - sp); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .8 + sp * sp * 3 * k, (.05 * (1 - sp) + .02) * k, 0, TAU); ctx.fill(); } });
  // Gabriel em pé no degrau, de cinto preso no poste, mexendo nos fios
  const gX = X - .4, gY = -6.55, gZ = z - .35, gg = g.gab || {};
  const wire = L3(X - 1.1 + Math.sin(t * 2.6) * .03, arm - .2, z, gX, gY, gZ), polep = L3(X + .02, -7.35, z, gX, gY, gZ);
  bill(gX, gY, gZ, GU, () => gabriel(0, 0, 1, t, { wear: g.wear || 0, armL: wire, armR: polep, turn: -.3, look: [-.6, -.9], ...gg,
    itemL: () => { ctx.save(); ctx.rotate(-.6); sh(R(-1, -9, 2, 9, .8), '#b8bcc0'); sh(R(-1.6, -1, 3.2, 6, 1), '#c23a2a'); ctx.restore(); } }));
  const a = pj(gX - .18, gY - .95, gZ), b = pj(X, -7.4, z); ctx.strokeStyle = '#2a2420'; ctx.lineWidth = Math.max(2, .05 * a[2]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, a[1] + .2 * a[2], b[0], b[1]); ctx.stroke();
}
function s1(t) {
  cam3(kf(t, [[0, 5.75, -8.15, 1.35], [3.4, 5.6, -8.0, .75], [7.5, 4.8, -7.6, -1.6], [12.4, 3.9, -7.1, -4.2]]));
  cityStreet(t, { dusk: 0, gab: { wear: 0 } });
  airDust(t, 40, '#ffe3b8', .16, 1);
}
function s2(t) {
  let k = kf(t, [[11.6, 3.9, -7.1, -4.2, 960], [13.2, 4.5, -7.6, -1.6, 1180], [15.6, 4.9, -7.9, -.4, 1400], [17.9, 5.0, -7.9, .3, 1300], [18.6, 4.8, -7.8, -.6, 1150], [21.4, 2.6, -9.2, -9, 1000], [26.4, 1.6, -10.5, -16, 960]]);
  const sp = seg(t, 18.2, 18.7); if (sp > 0 && sp < 1) k = [k[0] + Math.sin(sp * 70) * .06 * (1 - sp), k[1] + Math.cos(sp * 60) * .05 * (1 - sp), k[2], k[3]];
  cam3(k);
  const startle = eo(seg(t, 18.2, 18.5)) * (1 - eio(seg(t, 19.5, 21)));
  cityStreet(t, { dusk: eio(seg(t, 12, 15.5)) * .85, aurora: eio(seg(t, 12.6, 15.5)), lights: true, stopT: 19.6, sparkT: 18.2,
    wear: .05, gab: { wear: .05, look: t < 18.2 ? [-.2, -1] : [lerp(-.2, .8, eio(seg(t, 19, 20.5))), lerp(-1, .5, eio(seg(t, 19, 20.5)))], brow: { up: .6 + startle * .4, sad: .3 * seg(t, 20, 22) }, wide: startle > .2 || t < 18, open: t > 13.5 && t < 18 ? .3 : 0, turn: lerp(-.3, .1, startle), tilt: startle * .08 } });
  airDust(t, 40, '#ffe3b8', .12, 1);
}
