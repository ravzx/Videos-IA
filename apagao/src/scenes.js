// ===== cenários e cenas (t = tempo do roteiro, em segundos) =====
const BUF = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
let DEPTH = 0;
function offscreen(fn) { const c = BUF[DEPTH++], sv = ctx; ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; fn(); ctx = sv; DEPTH--; return c; }
function xfade(k, fa, fb) { if (k <= 0) return fa(); if (k >= 1) return fb(); fa(); const c = offscreen(fb); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(c, 0, 0); ctx.restore(); }
function setCam(k) { CAM = { x: k[0], y: k[1], z: k[2], r: k[3] || 0 }; }
function screenFix(fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(); ctx.restore(); }
function addGlow(fn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(); ctx.restore(); }
// converte um ponto do mundo para as coordenadas de um personagem (para mirar mãos)
const G2L = (wx, wy, gx, gy, s) => [(wx - gx) / s, (wy - gy) / s];
// poeira no ar (tela inteira, parallax leve)
function airDust(t, n, col, a, seed = 0) {
  screenFix(() => addGlow(() => { for (let i = 0; i < n; i++) { const k = hs(i * 1.7 + seed), x = ((hs(i + seed) * 1300 + t * (12 + k * 30) - CAM.x * .15 * k) % 1300 + 1300) % 1300 - 110, y = ((hs(i * 7.3 + seed) * 2100 + Math.sin(t * .4 + i) * 40 - CAM.y * .1 * k) % 2100 + 2100) % 2100 - 90;
    ctx.globalAlpha = a * (.3 + .7 * k) * (.6 + .4 * Math.sin(t * 1.1 + i)); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 1.2 + k * 3.2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }));
}
function shaft(x0, y0, x1, y1, w0, w1, col, a) {        // facho de luz
  addGlow(() => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g;
    const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, c = Math.cos(ang), s = Math.sin(ang);
    ctx.beginPath(); ctx.moveTo(x0 - c * w0, y0 - s * w0); ctx.lineTo(x0 + c * w0, y0 + s * w0); ctx.lineTo(x1 + c * w1, y1 + s * w1); ctx.lineTo(x1 - c * w1, y1 - s * w1); ctx.fill(); });
}
// ---------- carro genérico (lateral, virado para a direita) ----------
function car(x, y, s, col, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const body = new Path2D();
  body.moveTo(-225, -36); body.quadraticCurveTo(-230, -74, -200, -80); body.lineTo(-140, -84); body.quadraticCurveTo(-104, -132, -55, -134);
  body.lineTo(50, -134); body.quadraticCurveTo(92, -132, 130, -88); body.lineTo(200, -80); body.quadraticCurveTo(228, -74, 228, -40); body.lineTo(224, -20); body.lineTo(-222, -20); body.closePath();
  sh(body, col);
  const win = poly([[-128, -90], [-98, -122], [-8, -124], [-8, -90]]), win2 = poly([[2, -124], [70, -122], [112, -90], [2, -90]]);
  for (const w of [win, win2]) { sh(w, o.win || '#2e3438', { sk: .15, rk: .3 }); ctx.save(); ctx.clip(w); ctx.fillStyle = rgba('#ffffff', .12); ctx.beginPath(); ctx.moveTo(-110, -90); ctx.lineTo(-80, -125); ctx.lineTo(-66, -125); ctx.lineTo(-96, -90); ctx.fill(); ctx.restore(); }
  if (o.inside) { ctx.save(); ctx.clip(win); o.inside(); ctx.restore(); }
  ctx.strokeStyle = rgba(OL, .5); ctx.lineWidth = px(1.8); ctx.beginPath(); ctx.moveTo(-4, -88); ctx.lineTo(-4, -26); ctx.moveTo(-222, -54); ctx.lineTo(224, -54); ctx.stroke();
  if (o.rust) { ctx.save(); ctx.clip(body); ctx.fillStyle = rgba('#7a3f1e', .55 * o.rust); for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse(-210 + hs(i * 3 + (o.seed || 0)) * 420, -120 + hs(i * 7 + (o.seed || 0)) * 100, 6 + hs(i) * 18, 4 + hs(i * 2) * 9, hs(i * 5), 0, TAU); ctx.fill(); }
    ctx.fillStyle = rgba('#5a4a38', .35 * o.rust); ctx.fillRect(-240, -140, 480, 130); ctx.restore(); }
  sh(R(200, -72, 24, 11, 4), o.lights ? '#fff2c8' : '#d6d0c4', { sk: .1 }); sh(R(-228, -72, 14, 11, 4), o.blink ? '#ffb347' : '#8a2a22', { sk: .1 });
  if (o.lights) addGlow(() => glow(240, -66, 160, '#fff1c2', .5 * o.lights));
  if (o.blink) addGlow(() => { glow(-222, -66, 160, '#ffb347', .7 * o.blink); glow(212, -66, 160, '#ffb347', .7 * o.blink); });
  for (const wx of [-145, 140]) { sh(C(wx, -20, 36), '#1b1b1e', { rk: .2 }); sh(C(wx, -20, 20), o.rust ? '#6a625a' : '#a6a9ae', { sk: .3 }); sh(C(wx, -20, 6), '#4a4a4e', { sk: 0 }); }
  ctx.restore();
}
function building(x, w, h, col, seed, lit, o = {}) {
  sh(R(x, -h, w, h), col, { so: 8, lw: o.lw || 2.6 });
  const cols = Math.max(2, Math.floor(w / 64)), rows = Math.floor((h - 50) / 80);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = lit && lit(i, j, hs(seed + i * 7 + j * 13));
    const wx = x + 18 + i * (w - 36) / cols, wy = -h + 34 + j * 80, ww = (w - 36) / cols - 16;
    ctx.fillStyle = on ? '#ffc977' : mix(col, '#0c0c12', .38); ctx.fillRect(wx, wy, ww, 44);
    if (on && o.glow !== false) addGlow(() => glow(wx + ww / 2, wy + 22, 50, '#ffb64a', .14));
  }
}

// ------------------------------------------------------------ CENAS 1–2: o poste, a cidade e o apagão (0–26 s)
const STREET = 700, POLE = 0;
const offAt = d => 19.2 + d * .42;                                                     // cascata: quarteirões apagando
function cityWorld(t, o) {
  const dusk = o.dusk || 0, au = o.aurora || 0;
  setLight({ x: -.75, y: -.6, rim: lerp(0, 1, dusk) > .5 ? '#ffb070' : '#ffe2b8', rk: .5, shade: '#2a2228', sk: .4, so: 7, ro: 3 });
  bg([[0, mix('#7f9db0', '#2b2a3f', dusk)], [.55, mix('#cfc4ad', '#8a5a48', dusk)], [1, mix('#d9c6a2', '#4a3434', dusk)]]);
  // aurora verde e vermelha
  if (au > 0) screenFix(() => addGlow(() => {
    for (let b = 0; b < 3; b++) {
      ctx.globalAlpha = Math.min(1, au * (1.1 - b * .2));
      for (let i = 0; i < 70; i++) { const u = i / 70, x = -100 + u * 1300, y = 220 + b * 150 + Math.sin(u * 7 + t * .7 + b * 2) * 80 + Math.sin(u * 17 - t * 1.3) * 25;
        const g = ctx.createLinearGradient(x, y - 260, x, y + 40); const c = b === 1 ? '255,70,80' : '90,255,150';
        g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.75, `rgba(${c},.22)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x, y - 260, 20, 300); }
    }
    ctx.globalAlpha = 1;
  }));
  const lit = (d) => o.lights && t < offAt(d);
  layer(.25, () => { ctx.save(); ctx.translate(0, 380); for (let i = 0; i < 22; i++) { const d = Math.abs(i - 11) * .3 + 3; building(-2600 + i * 250, 230, 260 + hs(i * 3) * 300, mix('#5c6068', '#24222e', dusk), i * 3, (a, b, r) => lit(d) && r > .55, { glow: false, lw: 2 }); } ctx.restore(); });
  layer(.55, () => { ctx.save(); ctx.translate(0, 520); for (let i = 0; i < 14; i++) { const d = Math.abs(i - 7) * .3 + 1.5; building(-2400 + i * 360, 330, 360 + hs(i * 5) * 330, mix('#6e665c', '#2e2a32', dusk), 50 + i * 7, (a, b, r) => lit(d) && r > .45); } ctx.restore(); });
  // pássaros (só antes)
  if (!o.lights && dusk < .3) layer(.5, () => { ctx.strokeStyle = rgba('#2a2a2a', .8); ctx.lineWidth = px(3); for (let i = 0; i < 6; i++) { const x = -900 + ((t * 90 + i * 260) % 2200), y = -1200 + i * 40 + Math.sin(t * 2 + i) * 20, f = Math.sin(t * 12 + i) * 10; ctx.beginPath(); ctx.moveTo(x - 16, y + f); ctx.lineTo(x, y + 6); ctx.lineTo(x + 16, y + f); ctx.stroke(); } });
  layer(1, () => {
    // prédios do outro lado da rua
    for (let i = 0; i < 9; i++) { const x = -1900 + i * 430, h = 420 + hs(i * 9) * 360, d = Math.abs(i - 4) * .35; building(x, 400, h, mix(['#7a6a58', '#6a6e70', '#7e705e'][i % 3], '#302a2e', dusk), 90 + i * 5, (a, b, r) => lit(d) && r > .4); }
    ctx.save(); ctx.translate(0, STREET - 140); // calçada do fundo
    sh(R(-3000, 0, 6000, 40), mix('#8a8274', '#3e3634', dusk), { sk: .2 }); ctx.restore();
    sh(R(-3000, STREET - 100, 6000, 900), mix('#57544f', '#25232a', dusk), { flat: true });       // rua
    ctx.fillStyle = rgba('#e8dcae', .45); for (let i = 0; i < 30; i++) ctx.fillRect(-3000 + i * 240, STREET + 150, 120, 12);
    // carros andando e depois parados
    for (let i = 0; i < 8; i++) {
      const lane = i % 2, dir = lane ? -1 : 1, v = 320 + hs(i) * 140, ts = o.stopT || 999;
      const tt = Math.min(t, ts) + (t > ts ? (1 - Math.exp(-(t - ts) * 2.2)) / 2.2 : 0);
      const x = ((hs(i * 3.3) * 5200 + dir * v * tt) % 5200 + 5200) % 5200 - 2600;
      car(x, STREET + (lane ? 60 : 240), lane ? .8 : .95, ['#8a8f94', '#6e5a48', '#4e5a66', '#9a8a70'][i % 4], { flip: dir < 0, lights: o.lights ? (t < ts ? 1 : 0) : 0, seed: i });
    }
    // poste com fios e transformador
    sh(R(POLE - 17, -680, 34, STREET + 680), '#6b5440', { rim: '#ffc890' });
    for (let j = 0; j < 7; j++) sh(R(j % 2 ? POLE + 14 : POLE - 34, -300 + j * 90, 20, 8, 2), '#4a4a4e', { sk: .1 });
    sh(R(POLE - 240, -615, 480, 22, 4), '#5c4636');
    for (const ix of [-200, -80, 80, 200]) sh(R(POLE + ix - 7, -640, 14, 26, 4), '#c8c4b8', { sk: .2 });
    ctx.strokeStyle = '#1c1a1a'; ctx.lineWidth = px(3);
    for (const ix of [-200, -80, 80, 200]) { ctx.beginPath(); ctx.moveTo(-3000, -560 + ix * .05); ctx.quadraticCurveTo((POLE + ix - 3000) / 2, -520, POLE + ix, -640); ctx.quadraticCurveTo((POLE + ix + 3000) / 2, -520, 3000, -560 - ix * .05); ctx.stroke(); }
    sh(R(POLE - 98, -520, 66, 110, 14), '#8a8c8e', { rim: '#ffffff' }); sh(R(POLE - 104, -528, 78, 18, 6), '#6e7072');
    // faísca no transformador
    const sp = seg(t, o.sparkT || 999, (o.sparkT || 999) + .9);
    if (sp > 0 && sp < 1) addGlow(() => { glow(POLE - 65, -470, 420 * (1 - sp * .6), '#cfe8ff', 1 - sp); for (let i = 0; i < 18; i++) { const a = hs(i * 4) * TAU, r = 30 + sp * (200 + hs(i) * 200); ctx.fillStyle = rgba('#fff4c0', 1 - sp); ctx.beginPath(); ctx.arc(POLE - 65 + Math.cos(a) * r, -470 + Math.sin(a) * r * .8 + sp * sp * 260, 5 * (1 - sp) + 1.5, 0, TAU); ctx.fill(); } });
    if (o.smoke) addGlow(() => {});
    // Gabriel no poste
    const gx = POLE + 34, gy = -330, gs = 2.8;
    const wire = G2L(POLE + 86, -612, gx, gy, gs), pole = G2L(POLE - 12, -470, gx, gy, gs);
    const g = o.gab || {};
    gabriel(gx, gy, gs, t, { wear: 0, armL: g.armL || pole, armR: g.armR || [wire[0] + Math.sin(t * 2.6) * 1.2, wire[1] + Math.cos(t * 3.1) * 1], turn: -.35, look: [.6, -.9], ...g,
      itemR: () => { ctx.save(); ctx.rotate(-.6); sh(R(-1, -9, 2, 9, .8), '#b8bcc0'); sh(R(-1.6, -1, 3.2, 6, 1), '#c23a2a'); ctx.restore(); } });
    ctx.strokeStyle = '#2a2420'; ctx.lineWidth = px(5); ctx.beginPath(); ctx.ellipse(POLE + 12, gy - 50 * gs, 34, 10, 0, 0, TAU); ctx.stroke();       // cinto de segurança
  });
  airDust(t, 40, '#ffe3b8', .18 + dusk * .1, 1);
}
function s1(t) {
  setCam(kf(t, [[0, 0, 300, .78], [3.4, 0, 380, .86], [7.5, 40, -400, 1.3], [12.4, 40, -440, 1.48]]));
  cityWorld(t, { dusk: 0 });
}
function s2(t) {
  const lt = t - 12;
  let c = kf(lt, [[0, 40, -440, 1.48], [5.6, 20, -470, 1.62], [6.6, 0, -380, 1.35], [10, 0, -60, .6], [14.4, 0, -40, .56]]);
  const sp = seg(t, 18.2, 18.6); if (sp > 0 && sp < 1) c = [c[0] + Math.sin(sp * 70) * 14 * (1 - sp), c[1] + Math.cos(sp * 60) * 10 * (1 - sp), c[2]];
  setCam(c);
  const startle = eo(seg(t, 18.2, 18.5)) * (1 - eio(seg(t, 19.5, 21)));
  cityWorld(t, { dusk: eio(seg(t, 12, 15.5)) * .85, aurora: eio(seg(t, 12.6, 15.5)), lights: true, stopT: 19.6, sparkT: 18.2,
    gab: { look: lt < 6 ? [.2, -1] : [lerp(.2, -.8, eio(seg(t, 19, 20.5))), lerp(-1, .3, eio(seg(t, 19, 20.5)))], brow: { up: .6 + startle * .4, sad: .3 * seg(t, 20, 22) }, wide: startle > .2 || lt < 6, turn: lerp(-.35, -.6, startle), tilt: -startle * .08 } });
}

// ------------------------------------------------------------ CENA 3: o mercado (26–40 s)
function market(t) {
  setLight({ x: -.6, y: -.75, rim: '#ffab66', rk: .5, shade: '#24181a', sk: .42, so: 8, ro: 3 });
  bg([[0, '#6a5a50'], [.5, '#a0705a'], [1, '#5a4540']]);
  layer(.22, () => { for (let i = 0; i < 3; i++) blob([[-900 + i * 900, -900, 120], [-860 + i * 900, -1050, 150], [-820 + i * 900, -1240, 190], [-760 + i * 900, -1450, 220], [-700 + i * 900, -1700, 260]].map(([x, y, r]) => [x + Math.sin(t * .3 + i + y * .01) * 30, y - (t * 6) % 30, r]), '#4a3e3a', { sk: .15, rim: '#ff9a5a', rk: .3, lw: 2 }); });
  layer(.45, () => { ctx.save(); ctx.translate(0, 300); for (let i = 0; i < 12; i++) building(-2000 + i * 350, 320, 700 + hs(i * 4) * 600, '#5c5048', i * 4, null, { lw: 2 }); ctx.restore(); });
  layer(1, () => {
    const G = 600;
    sh(R(-2200, G, 4400, 1400), '#4e4640', { flat: true });
    sh(R(-1100, -700, 1800, G + 700), '#857868');                                          // mercado
    sh(R(-1100, -760, 1800, 70, 4), '#5a5048');
    sh(R(-360, -690, 420, 130, 10), '#3e3a36');                                             // placa com ícone de carrinho (sem nome)
    ctx.strokeStyle = '#d8cfbf'; ctx.lineWidth = px(9); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-250, -660); ctx.lineTo(-220, -660); ctx.lineTo(-190, -600); ctx.lineTo(-80, -600); ctx.lineTo(-60, -640); ctx.lineTo(-210, -640); ctx.stroke();
    ctx.fillStyle = '#d8cfbf'; ctx.beginPath(); ctx.arc(-180, -585, 10, 0, TAU); ctx.arc(-95, -585, 10, 0, TAU); ctx.fill();
    for (const [x, w] of [[-1040, 520], [-460, 520], [120, 520]]) {                         // vitrines quebradas com prateleiras vazias
      sh(R(x, -480, w, 460), '#1c1816', { rim: false, sk: 0 });
      ctx.save(); ctx.clip(R(x, -480, w, 460));
      for (let j = 0; j < 4; j++) { sh(R(x + 30, -400 + j * 100, w - 60, 10, 2), '#5a524a', { sk: .1, lw: 2 }); if (hs(x + j) > .7) sh(R(x + 60 + hs(j) * 200, -428 + j * 100, 28, 28, 3), '#8a6a4a', { sk: .2, lw: 1.8 }); }
      ctx.fillStyle = rgba('#c8d8d8', .22); ctx.beginPath(); ctx.moveTo(x, -480); ctx.lineTo(x + w * .3, -480); ctx.lineTo(x + w * .18, -330); ctx.lineTo(x + w * .35, -250); ctx.lineTo(x, -150); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + w, -20); ctx.lineTo(x + w * .7, -20); ctx.lineTo(x + w * .8, -130); ctx.lineTo(x + w, -210); ctx.fill();
      ctx.restore();
      sh(R(x - 10, -490, w + 20, 20, 3), '#3a3632'); sh(R(x - 10, -30, w + 20, 20, 3), '#3a3632');
    }
    // cacos e papéis na calçada
    for (let i = 0; i < 40; i++) { const x = -1100 + hs(i * 3) * 1800, y = G - 10 + hs(i * 5) * 200; ctx.fillStyle = i % 3 ? rgba('#cfe0e0', .5) : rgba('#d8ccb0', .7); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14 + hs(i) * 20, y + 4); ctx.lineTo(x + 6, y + 10); ctx.fill(); }
    // carro com alarme piscando (vai morrendo)
    const al = t < 27 ? 0 : (Math.sin((t - 27) * 9) > 0 ? 1 : 0) * (1 - seg(t, 29, 37));
    car(650, G + 160, .9, '#6a6e72', { blink: al, rust: .2, seed: 4 });
    // pessoas correndo com sacolas
    for (let i = 0; i < 5; i++) { const dir = i % 2 ? -1 : 1, x = ((hs(i * 2) * 3000 + dir * t * (260 + i * 30)) % 3000 + 3000) % 3000 - 1500;
      ctx.save(); if (dir < 0) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); } runner(x, G + 60 + i * 26, 3.4 + i * .1, t, i * 2, ['#4a3e38', '#3e4248', '#5a4636'][i % 3], i % 2 ? '#d8d0c0' : '#c8b890'); ctx.restore(); }
  });
  layer(1.3, () => {                                                                     // primeiro plano: Gabriel escondido atrás de um carro
    const gx = 90, gy = 1120, gs = 4.0;
    gabriel(gx, gy, gs, t, { wear: .15, kneel: true, turn: -.75, look: [-1, -.2], brow: { sad: .35, up: .2 }, armL: G2L(20, 1020, gx, gy, gs), armR: G2L(150, 1025, gx, gy, gs), down: 0, tilt: -.05 });
    car(-40, 1240, 1.6, '#6e6256', { rust: .45, seed: 9 });
  });
  airDust(t, 60, '#ffcf9a', .25, 3);
}
function s3(t) { setCam(kf(t, [[25.6, -260, 120, .72], [33, -100, 420, .86], [40.4, 60, 760, 1.1]])); market(t); }

// ------------------------------------------------------------ CENAS 4–5: em casa (26–70 s)
const CANS = t => Math.round(lerp(9, 3, seg(t, 45.2, 49.4)));
function room(t, o) {
  const night = o.night || 0;
  setLight({ x: .8, y: -.5, rim: night ? '#ffc070' : '#ffb070', rk: .5, shade: '#20161a', sk: .45, so: 8, ro: 3 });
  bg([[0, mix('#6e6254', '#1c1816', night)], [1, mix('#4a4038', '#100c0c', night)]]);
  layer(.85, () => {
    sh(R(-1600, -1500, 3200, 1950), mix('#8a7c6a', '#2a2420', night * .85), { flat: true });
    ctx.strokeStyle = rgba('#3a3028', .35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-700, -900); ctx.lineTo(-640, -760); ctx.lineTo(-690, -620); ctx.moveTo(300, -1100); ctx.lineTo(360, -980); ctx.stroke();
    // janela com tábuas
    sh(R(560, -880, 380, 480, 6), night ? '#1a2234' : '#e8a868', { sk: 0, rim: false });
    for (let i = 0; i < 4; i++) sh(R(540, -850 + i * 120 + (i % 2) * 20, 420, 46, 4), '#5a4532', { sk: .2 });
    // riscos dos dias, de carvão
    const n = o.marks || 0;
    ctx.strokeStyle = rgba('#1a1614', .85); ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const gI = Math.floor(i / 5), k = i % 5, bx = -600 + gI * 95, row = 0;
      const part = i === n - 1 ? (o.lastMark ?? 1) : 1; if (part <= 0) continue;
      ctx.beginPath(); if (k < 4) { ctx.moveTo(bx + k * 16, 40 + row); ctx.lineTo(bx + k * 16 + 2, 40 + row + 70 * part); } else { ctx.moveTo(bx - 8, 50); ctx.lineTo(bx - 8 + 80 * part, 50 + 56 * part); } ctx.stroke(); }
    // prateleira com latas
    sh(R(150, -460, 420, 18, 3), '#5a4532'); sh(R(150, -240, 420, 18, 3), '#5a4532');
    const cans = o.cans ?? 0;
    for (let i = 0; i < cans; i++) { const row = i < 5 ? 0 : 1, k = row ? i - 5 : i; const x = 175 + k * 80, y = row ? -240 : -460;
      sh(R(x, y - 78, 56, 78, 6), ['#a8a090', '#8a7a62', '#9a8e7c'][i % 3], { rim: '#ffd0a0' }); sh(R(x, y - 60, 56, 30, 2), ['#7a4a32', '#5a6a48', '#6a5a7a'][i % 3], { sk: .2, lw: 2 }); }
    if (o.rice !== false && (o.cans ?? 0) > 4) sh(R(470, -332, 90, 92, 8), '#d9ccb0', { sk: .2 });
    sh(R(-1600, 440, 3200, 1400), mix('#4a3e34', '#14100e', night), { flat: true });
    if (o.draw) o.draw();
  });
  if (!night) shaft(760, -640, 100, 700, 120, 420, '#ffb070', .16);
  else addGlow(() => glow(750, -640, 400, '#4a6a9a', .1));
  airDust(t, 50, night ? '#ffd090' : '#ffcf9a', night ? .12 : .3, 7);
}
function jug(x, y, s, fill = .45, cap = 1, r = 0) {        // galão de água
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s);
  const p = R(-14, -36, 28, 36, 6); sh(p, '#a8c0c8', { rim: '#ffffff', sk: .2 });
  ctx.save(); ctx.clip(p); ctx.fillStyle = rgba('#4a7a9a', .55); ctx.fillRect(-14, -36 * fill, 28, 36); ctx.restore();
  sh(R(-5, -42, 10, 7, 2), '#a8c0c8'); if (cap) sh(R(-6, -46 + (1 - cap) * -6, 12, 5, 2), '#3a6a9a');
  sh(R(-12, -32, 6, 14, 3), rgba('#ffffff', .25), { ol: false, flat: true });
  ctx.restore();
}
function s4(t) {
  const lt = t - 40, phase2 = t > 49.3;
  setCam(kf(t, [[39.6, -260, -180, 1.2], [44.8, -230, -200, 1.32], [47.2, 340, -120, 1.25], [49.4, 300, -60, 1.18], [54.4, 260, -100, 1.34]]));
  const mark = eio(seg(t, 41.4, 43.2));
  room(t, { marks: 12, lastMark: mark, cans: CANS(t), draw: () => {
    if (!phase2) {
      const gx = -330, gy = 470, gs = 5, tgt = G2L(-600 + 2 * 95 + 16 + 1, 40 + 70 * mark, gx, gy, gs);
      gabriel(gx, gy, gs, t, { wear: .35, back: true, armR: lt < 3.8 ? tgt : 'down', armL: 'down', turn: .3 * seg(t, 44, 45),
        itemR: () => { sh(R(-1.4, -3, 2.8, 5, 1), '#1a1614'); } });
    } else {
      const gx = 330, gy = 470, gs = 5, drink = eio(seg(t, 49.6, 50.4)) * (1 - eio(seg(t, 51.8, 52.6))), capK = seg(t, 52.6, 53.4);
      gabriel(gx, gy, gs, t, { wear: .38, turn: -.2, look: [0, drink > .5 ? -.6 : .6], down: drink > .5 ? -.3 : .2, tilt: drink * -.18, brow: { sad: .4 },
        armR: [lerp(10, 4, drink), lerp(-52, -82, drink)], armL: drink > .1 ? 'down' : [lerp(-6, -3, capK), -60 + Math.sin(capK * 20) * 1.2],
        itemR: () => jug(-1, 4, .62, .35, capK > .5 || drink < .05 && t > 52.6 ? 1 : (t < 49.6 ? 1 : 0), lerp(0, 2.2, drink)) });
    }
    if (!phase2) jug(250, 420, 3.2, .4);
  } });
}
function s5(t) {
  const lt = t - 54;
  setCam(kf(t, [[53.6, 300, -120, 1.3], [56.6, 150, 0, 1.15], [59.4, -60, 120, 1.7], [61.5, 20, 60, 1.6], [64.5, -20, 60, 2.2], [70.4, -10, 50, 2.45]]));
  const conn = eio(seg(t, 58.4, 59.6)), spark = seg(t, 59.6, 60.1), on = seg(t, 60.4, 61), lean = eio(seg(t, 62.2, 63.6));
  room(t, { night: 1, marks: 30, cans: 0, rice: false, draw: () => {
    addGlow(() => glow(-420, 60, 520, '#ffb04a', .3 + .04 * Math.sin(t * 13)));                 // vela
    const gx = -60 + lean * 40, gy = 470 + lean * 90, gs = 5.6;
    const T1 = [-285, 92], T2 = [-195, 92];
    gabriel(gx, gy, gs, t, { wear: .6, turn: lean ? .5 : 0, tilt: lean * .32, look: lean ? [.4, .2] : [-.4, .9], down: lean ? 0 : .5, wide: lean > .5, brow: { up: lean * .7, sad: .3 }, open: lean > .6 ? .5 : 0,
      armL: lean ? 'down' : G2L(lerp(-350, T1[0], conn), lerp(140, T1[1], conn), gx, gy, gs), armR: lean ? G2L(140, 120, gx, gy, gs) : G2L(lerp(-130, T2[0], conn), lerp(150, T2[1], conn), gx, gy, gs) });
    // mesa, bateria e rádio
    sh(R(-560, 200, 1120, 40, 4), '#5a4532'); sh(R(-520, 240, 40, 300), '#4a3828'); sh(R(480, 240, 40, 300), '#4a3828');
    sh(R(-330, 92, 170, 108, 8), '#1d1e22', { rim: '#ffb04a' }); sh(R(-298, 80, 26, 14, 3), '#2a2a2e'); sh(R(-208, 80, 26, 14, 3), '#2a2a2e');
    ctx.fillStyle = '#d8d0c0'; ctx.fillRect(-320, 140, 150, 18);
    const R1 = [40, 120], R2 = [64, 140];
    ctx.lineWidth = px(6); ctx.lineCap = 'round';
    for (const [tt, rr, col] of [[T1, R1, '#1a1a1a'], [T2, R2, '#b0302a']]) {
      const sx = lean ? tt[0] : lerp(tt[0] - (col === '#1a1a1a' ? 60 : -60), tt[0], conn), sy = lean ? tt[1] : lerp(tt[1] + 50, tt[1], conn);
      ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(rr[0], rr[1]); ctx.quadraticCurveTo((sx + rr[0]) / 2, 240, sx, sy); ctx.stroke();
      sh(R(sx - 9, sy - 6, 18, 14, 3), col === '#1a1a1a' ? '#3a3a3a' : '#c8402e', { sk: .1 });
    }
    if (spark > 0 && spark < 1) addGlow(() => { glow(-195, 92, 260, '#bfe0ff', (1 - spark)); for (let i = 0; i < 14; i++) { const a = -Math.PI * hs(i * 2), r = 20 + spark * 160 * hs(i * 5 + 1); ctx.fillStyle = rgba('#fff2b0', 1 - spark); ctx.beginPath(); ctx.arc(-195 + Math.cos(a) * r, 92 + Math.sin(a) * r + spark * spark * 80, 4, 0, TAU); ctx.fill(); } });
    // rádio velho
    sh(R(30, 40, 280, 160, 14), '#6a5440', { rim: '#ffb04a' });
    ctx.save(); ctx.clip(R(52, 62, 120, 116, 8)); ctx.fillStyle = '#2a2420'; ctx.fillRect(52, 62, 120, 116); ctx.fillStyle = '#4a3e34'; for (let i = 0; i < 9; i++) ctx.fillRect(52, 66 + i * 13, 120, 5); ctx.restore();
    sh(R(190, 70, 100, 44, 6), on ? '#ffcf7a' : '#3a3228', { sk: .1 }); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = px(2); ctx.beginPath(); ctx.moveTo(214 + Math.sin(t * .8) * 6, 74); ctx.lineTo(214 + Math.sin(t * .8) * 6, 110); ctx.stroke();
    sh(C(215, 155, 18), '#3a2e24'); sh(C(268, 155, 18), '#3a2e24');
    ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = px(3); ctx.beginPath(); ctx.moveTo(290, 40); ctx.lineTo(380, -160); ctx.stroke();
    if (on) addGlow(() => { glow(240, 92, 380, '#ffb04a', .5 * on); });
  } });
}

// ------------------------------------------------------------ CENA 6: a estrada (70–84 s)
const HZ = -230, FOC = 900;
function roadWorld(t, o = {}) {
  setLight({ x: -.4, y: -.9, rim: '#ff9a4a', rk: .55, shade: '#1e1418', sk: .45, so: 6, ro: 3 });
  bg([[0, '#3c3242'], [.32, '#a0583a'], [.44, '#e0884a'], [.5, '#c06a40'], [1, '#2a2020']]);
  layer(.15, () => { addGlow(() => glow(-180, HZ - 60, 900, '#ffb060', .45)); sh(C(-180, HZ - 70, 110), '#ffd8a0', { sk: 0, rim: false, ol: false }); });
  layer(.3, () => { ctx.fillStyle = '#5a3a3a'; ctx.beginPath(); ctx.moveTo(-2400, HZ + 10); for (let i = 0; i <= 40; i++) ctx.lineTo(-2400 + i * 120, HZ - 60 - Math.abs(Math.sin(i * .7)) * 120 - hs(i) * 40); ctx.lineTo(2400, HZ + 10); ctx.fill(); });
  layer(1, () => {
    sh(R(-3000, HZ, 6000, 3000), '#5a4438', { flat: true, ol: false });
    const road = poly([[-14, HZ], [14, HZ], [1100, 1300], [-1100, 1300]]); sh(road, '#3c3836', { flat: true });
    ctx.save(); ctx.clip(road);
    const off = (o.walk || 0) * 40;
    for (let i = 0; i < 40; i++) { const z = ((i * 1.0 - off * .02) % 40 + 40) % 40 + .4; const y0 = HZ + FOC * .55 / z, y1 = HZ + FOC * .55 / (z + .45); ctx.fillStyle = rgba('#d8c890', .5); ctx.fillRect(-6 * 12 / z, y1, 12 * 12 / z, y0 - y1); }
    ctx.fillStyle = rgba('#000000', .25); for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse((hs(i) - .5) * 900, HZ + 200 + hs(i * 3) * 900, 120, 10, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    // postes de luz mortos e carros enferrujados dos dois lados, em perspectiva
    const items = [];
    for (let i = 0; i < 14; i++) { const z = ((i * 1.6 - (o.walk || 0) * .9) % 22 + 22) % 22 + 1.1; items.push([z, i]); }
    items.sort((a, b) => b[0] - a[0]);
    for (const [z, i] of items) {
      const sd = i % 2 ? 1 : -1, sc = 1 / z, x = sd * (700 + hs(i) * 300) * sc, y = HZ + FOC * .55 * sc;
      if (i % 3 === 0) { sh(R(x + sd * 300 * sc - 6 * sc, y - 900 * sc, 12 * sc + .5, 900 * sc), '#2a2220', { rk: .4 }); continue; }
      car(x, y, .9 * sc, ['#6a4a38', '#5a5a58', '#7a5a42', '#4e4a44'][i % 4], { flip: sd > 0, rust: .9, seed: i * 3 });
    }
    if (o.after) o.after();
  });
  airDust(t, 80, '#ffc890', .3, 11);
}
function s6(t) {
  const c = kf(t, [[69.6, 0, -60, 1.25], [76, 0, -110, 1.05], [84.4, 0, -150, .96]]); setCam(c);
  const wk = (t - 70) * 4.4;
  roadWorld(t, { walk: (t - 70) * .55, after: () => { ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(10, 262, 40, 6, 0, 0, TAU); ctx.fill(); gabriel(10, 260, 1.45, t, { wear: .75, back: true, walk: wk }); } });
}

// ------------------------------------------------------------ CENA 7: a menina (84–100 s)
const CARX = 300, GRD = 560;
function s7(t) {
  setCam(kf(t, [[83.6, -120, 120, .82], [88.6, 20, 160, .95], [91, 60, 230, 1.2], [96, 40, 240, 1.28], [100.4, 40, 240, 1.34]]));
  setLight({ x: -.5, y: -.8, rim: '#ff9a5a', rk: .55, shade: '#1c1418', sk: .45, so: 7, ro: 3 });
  bg([[0, '#3a3040'], [.4, '#a05a40'], [.55, '#c87048'], [1, '#2a2020']]);
  layer(.3, () => { ctx.fillStyle = '#4e3434'; ctx.beginPath(); ctx.moveTo(-2400, 0); for (let i = 0; i <= 40; i++) ctx.lineTo(-2400 + i * 120, -100 - Math.abs(Math.sin(i * .6)) * 140); ctx.lineTo(2400, 0); ctx.fill(); addGlow(() => glow(-900, -100, 800, '#ffa050', .3)); });
  const walkEnd = 88.8, kneelK = seg(t, 89, 89.6), door = eio(seg(t, 88.6, 89.6));
  layer(1, () => {
    sh(R(-3000, GRD - 120, 6000, 2000), '#4e3e36', { flat: true, ol: false });
    sh(R(-3000, GRD - 40, 6000, 1000), '#3a3634', { flat: true });
    // carro abandonado; a Sofia aparece pela janela antes da porta abrir
    car(CARX, GRD, 1.5, '#6a5040', { rust: .8, seed: 2, flip: true, inside: door < 1 ? () => { sofia(30, -80, 2.2, t, { look: [-.8, 0], sad: 1 }); } : null });
    if (door > 0) {                                                                     // porta de trás aberta: a Sofia sentada na beirada
      ctx.save(); ctx.globalAlpha = door; sh(R(CARX - 120, GRD - 190, 190, 160, 8), '#1e1a18', { sk: 0, rim: false });
      sofia(CARX - 30, GRD - 70, 3.4, t, { pose: 'sit', look: [-.7, t > 95 ? -.2 : .1], sad: 1 }); ctx.restore();
      sh(poly([[CARX - 120, GRD - 195], [CARX - 120 - 120 * door, GRD - 230], [CARX - 120 - 120 * door, GRD - 10], [CARX - 120, GRD - 30]]), '#5e4636', { sk: .2 });
    }
    // Gabriel se aproxima devagar e depois se ajoelha
    const wx = lerp(-820, CARX - 360, eo(seg(t, 84, walkEnd)) * .7 + seg(t, 84, walkEnd) * .3);
    const look = t < 94.6 ? [.7, .6] : t < 96.8 ? [-1, -.1] : [.7, .5], turn = t < 94.6 ? .55 : t < 96.8 ? lerp(.55, -.6, eio(seg(t, 94.6, 95.2))) : lerp(-.6, .55, eio(seg(t, 96.8, 97.4)));
    const ga = { wear: .85, turn, look, brow: { sad: .5, up: .25 }, walk: t < walkEnd ? (t - 84) * 3.2 : null };
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(wx, GRD + 4, 80, 12, 0, 0, TAU); ctx.fill();
    xfade(kneelK, () => gabriel(wx, GRD, 3.4, t, ga), () => gabriel(wx, GRD, 3.4, t, { ...ga, walk: null, kneel: true, armR: G2L(CARX - 30 + 5.5 * 3.4 - 20, GRD - 70 + 16 * 3.4, wx, GRD, 3.4) }));
  });
  airDust(t, 50, '#ffc890', .22, 13);
}

// ------------------------------------------------------------ CENAS 8–9: a escolha (100–120 s)
function panelRoad(t, carry) {
  bg([[0, '#3c3242'], [.4, '#b0603e'], [.5, '#d07a48'], [1, '#2a2020']]);
  setLight({ x: -.4, y: -.9, rim: '#ff9a4a', rk: .55, shade: '#1e1418', sk: .45, so: 6, ro: 3 });
  ctx.save(); ctx.translate(0, -60);
  addGlow(() => glow(0, -230, 600, '#ffb060', .35));
  sh(R(-800, -230, 1600, 1600), '#5a4438', { flat: true, ol: false });
  sh(poly([[-10, -230], [10, -230], [700, 1200], [-700, 1200]]), '#3c3836', { flat: true });
  if (!carry) { const k = 1 / (3 + (t - 100) * .9); car(40 * k * 6, -230 + 500 * k, 1.1 * k, '#6a5040', { rust: .8, seed: 2, flip: true }); }       // carro ficando pequeno
  const wk = t * 4.2;
  ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(0, 520, 90, 12, 0, 0, TAU); ctx.fill();
  gabriel(0, 520, 4.4, t, carry ? { wear: .88, walk: wk, carry: true, armL: [-19, -46], armR: [19, -46], look: [0, .1], brow: { sad: .3, ang: .3 } }
    : { wear: .88, walk: wk, turn: -.85, look: [-1, -.2], brow: { sad: .7, up: .2 } });
  ctx.restore();
}
const NUMY = 400;
function s8(t) {
  const lt = t - 100, split = eio(seg(t, 99.8, 101));
  bg([[0, '#0c0a0c'], [1, '#050405']]);
  const gap = 12, half = (W - gap) / 2;
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? 0 : half + gap, cx = x0 + half / 2;
    screenFix(() => { ctx.beginPath(); ctx.rect(x0 + (sd < 0 ? -1 : 1) * (1 - split) * half * .3, 0, half, H); ctx.clip(); ctx.globalAlpha = split;
      ctx.translate(cx + (sd < 0 ? -1 : 1) * (1 - split) * 120, 1000); ctx.scale(.95, .95); panelRoad(t, sd < 0); });
  }
  airDust(t, 40, '#ffc890', .18, 17);
}
// por cima da correção de cor: números, texto final e botão (cenas 8–9)
function ui8(t) {
  if (t < 100.8) return;
  const nk = back(seg(t, 100.8, 101.4)), half = (W - 12) / 2;
  for (const [s, x, ph, tt] of [['1', half / 2, 0, 102], ['2', half + 12 + half / 2, .4, 106]]) {
    const hi = t > tt && t < tt + 3.6 ? 1.12 : 1, pp = t > 110 ? 1 + .1 * Math.max(0, Math.sin((t - 110 - ph) * TAU * 1.1)) : 1;
    screenFix(() => { ctx.translate(x, NUMY); const k = nk * pp * hi; ctx.scale(k, k);
      ctx.font = `900 250px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.lineWidth = 14; ctx.strokeStyle = '#140e0c'; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0);
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#f2e8d8'; ctx.fillText(s, 0, 0); });
  }
  // escurece no fim para o texto final
  const dk = eio(seg(t, 115.4, 116.2));
  if (dk > 0) screenFix(() => { ctx.fillStyle = `rgba(8,6,6,${.62 * dk})`; ctx.fillRect(0, 600, W, H); });
  const tk = back(seg(t, 111.2, 111.7));
  if (tk > 0) screenFix(() => {
    ctx.translate(540, 700); ctx.scale(tk, tk);
    const p = new Path2D(); p.roundRect(-400, -96, 800, 192, 30);
    ctx.fillStyle = 'rgba(12,9,8,.88)'; ctx.fill(p); ctx.lineWidth = 4; ctx.strokeStyle = '#f2e8d8'; ctx.stroke(p);
    txt('COMENTA 1 OU 2', 0, -34, 70, '#f2e8d8', { w: 900 });
    txt('ME SEGUE PRA VER A PARTE 2', 0, 44, 42, '#4fd1c5', { w: 800 });
  });
  // CTA padrão: + SEGUIR → ✓ SEGUINDO
  const bk = seg(t, 116.1, 116.45);
  if (bk > 0) screenFix(() => {
    const TAP = 116.95, on = t >= TAP, pr = seg(t, TAP - .18, TAP) * (1 - seg(t, TAP, TAP + .15));
    ctx.translate(540, 1110); const kk = back(bk) * (1 - .07 * pr); ctx.scale(kk, kk);
    const p = new Path2D(); p.roundRect(-200, -62, 400, 124, 62);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = on ? '#0d1a1c' : '#4fd1c5'; ctx.fill(p); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 5; ctx.strokeStyle = '#4fd1c5'; ctx.stroke(p);
    if (on) { ctx.strokeStyle = '#4fd1c5'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-136, 14); ctx.lineTo(-110, -16); ctx.stroke(); txt('SEGUINDO', 25, 3, 46, '#4fd1c5', { w: 900 }); }
    else { ctx.fillStyle = '#0d1a1c'; ctx.fillRect(-148, -6, 44, 12); ctx.fillRect(-132, -22, 12, 44); txt('SEGUIR', 30, 3, 52, '#0d1a1c', { w: 900 }); }
    const hm = 1 - eo(seg(t, 116.4, TAP - .2)), ha = seg(t, 116.35, 116.6) * (1 - seg(t, TAP + .5, TAP + .8));
    if (ha > 0) { ctx.globalAlpha = ha; const hx = 110 + 90 * hm, hy = 22 + 120 * hm - 10 * pr; limb([[hx + 40, hy + 160], [hx + 10, hy + 70]], 64, GAB.skin, { shade: false }); limb([[hx, hy + 60], [hx - 8, hy]], 24, GAB.skin, { shade: false }); ctx.globalAlpha = 1; }
    const sp = seg(t, TAP, TAP + .7);
    if (sp > 0 && sp < 1) addGlow(() => { for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + .3, r = 210 + sp * 90; ctx.globalAlpha = 1 - sp; ctx.fillStyle = i % 2 ? '#4fd1c5' : '#ffffff'; ctx.beginPath(); ctx.arc(Math.cos(an) * r, Math.sin(an) * r * .5, 7 * (1 - sp) + 2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
  });
}
