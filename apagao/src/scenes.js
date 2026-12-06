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

function jug(x, y, s, fill = .45, cap = 1, r = 0) {        // galão de água
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s);
  const p = R(-14, -36, 28, 36, 6); sh(p, '#a8c0c8', { rim: '#ffffff', sk: .2 });
  ctx.save(); ctx.clip(p); ctx.fillStyle = rgba('#4a7a9a', .55); ctx.fillRect(-14, -36 * fill, 28, 36); ctx.restore();
  sh(R(-5, -42, 10, 7, 2), '#a8c0c8'); if (cap) sh(R(-6, -46 + (1 - cap) * -6, 12, 5, 2), '#3a6a9a');
  sh(R(-12, -32, 6, 14, 3), rgba('#ffffff', .25), { ol: false, flat: true });
  ctx.restore();
}
const NUMY = 400;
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
