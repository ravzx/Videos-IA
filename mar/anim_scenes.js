
/* ================================================================
   Cenas — "Por que o mar é salgado e o rio não?"
   Isométrico limpo, fundo azul-oceano, destaque branco-sal. Sem marcas.
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);
const PANEL = 'rgba(6,22,44,0.95)';
const SEA = '#1f6fb0', FRESH = '#4fb0e6', LAND = '#3f7a5a', ROCK = '#7d8794', SALT = '#f2f6fa';
const MINS = ['#e0b98f', '#d9a0b0', '#b9a6e0'];

/* ---------- utilitários ---------- */
function check(x, y, s, col, lw) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore(); }
function xmark(x, y, s, col, lw, u = 1) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const a = clamp(u * 2), b = clamp(u * 2 - 1);
  ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x - s + 2 * s * a, y - s + 2 * s * a); ctx.stroke();
  if (b > 0) { ctx.beginPath(); ctx.moveTo(x + s, y - s); ctx.lineTo(x + s - 2 * s * b, y - s + 2 * s * b); ctx.stroke(); }
  ctx.restore();
}
function sparkles(x, y, r, t, a, col = COL.accent) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col;
  for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + t, rr = r * (0.7 + 0.3 * Math.sin(t * 3 + i)), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr, k = 6 + 4 * Math.sin(t * 5 + i);
    ctx.beginPath(); ctx.moveTo(px, py - k); ctx.lineTo(px + k * 0.3, py); ctx.lineTo(px, py + k); ctx.lineTo(px - k * 0.3, py); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function card(x, y, w, h, a, border, draw) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(a); ctx.translate(x, y); const k = eback(clamp(a)); ctx.scale(k, k);
  rrect(-w / 2, -h / 2, w, h, 22); ctx.fillStyle = PANEL; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = border || COL.accent; ctx.stroke();
  draw(); ctx.restore();
}
function arrow(x0, y0, x1, y1, u, col, lw = 8) { if (u <= 0) return; const x = lerp(x0, x1, u), y = lerp(y0, y1, u), an = Math.atan2(y1 - y0, x1 - x0); ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); ctx.translate(x, y); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-20, -14); ctx.lineTo(-20, 14); ctx.closePath(); ctx.fill(); ctx.restore(); }
const lbl = (s, x, y, a, o = {}) => pill(s, x, y, { alpha: a, pop: eback(clamp(a)), size: o.size || 42, tail: false, col: o.col || COL.hl, ...o });

/* ---------- boneco genérico (sem rosto) ---------- */
function puppet(x, yb, s, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return {};
  const body = o.col || '#7d8aa3', skin = o.skin || '#e2d3c3';
  ctx.save(); ctx.globalAlpha *= a;
  const sh = [x - s * 0.2, yb - s * 0.72], sh2 = [x + s * 0.2, yb - s * 0.72];
  const arm = (p, ang) => { const L = s * 0.42, hx = p[0] + Math.sin(ang) * L, hy = p[1] + Math.cos(ang) * L;
    ctx.strokeStyle = shade(body, -0.15); ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, s * 0.06, 0, 7); ctx.fillStyle = skin; ctx.fill(); };
  ctx.fillStyle = o.legs || '#3b4252';
  rrect(x - s * 0.17, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill(); rrect(x + s * 0.03, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill();
  arm(sh, -0.15);
  rrect(x - s * 0.25, yb - s * 0.8, s * 0.5, s * 0.48, s * 0.12);
  const g = ctx.createLinearGradient(x - s * 0.25, 0, x + s * 0.25, 0); g.addColorStop(0, shade(body, 0.12)); g.addColorStop(1, shade(body, -0.2)); ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = skin; ctx.fillRect(x - s * 0.07, yb - s * 0.88, s * 0.14, s * 0.1);
  const hg = ctx.createRadialGradient(x - s * 0.05, yb - s * 1.0, s * 0.02, x, yb - s * 0.96, s * 0.16); hg.addColorStop(0, shade(skin, 0.2)); hg.addColorStop(1, shade(skin, -0.15));
  ctx.beginPath(); ctx.arc(x, yb - s * 0.97, s * 0.14, 0, 7); ctx.fillStyle = hg; ctx.fill();
  ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.ellipse(x, yb - s * 1.06, s * 0.15, s * 0.07, 0, Math.PI, 0); ctx.fill();
  arm(sh2, 0.15);
  ctx.restore();
  return { head: [x, yb - s * 0.97] };
}

/* ---------- elementos da natureza ---------- */
// grão de sal: cubinho isométrico em tela
function grain(x, y, s, a = 1, col = SALT) {
  if (a <= 0.01 || s <= 0.3) return; ctx.save(); ctx.globalAlpha *= a;
  const c = s * C30, h = s * 0.5;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + c, y - h); ctx.lineTo(x, y); ctx.lineTo(x - c, y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(col, -0.18); ctx.beginPath(); ctx.moveTo(x - c, y - h); ctx.lineTo(x, y); ctx.lineTo(x, y + s); ctx.lineTo(x - c, y + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(col, -0.38); ctx.beginPath(); ctx.moveTo(x + c, y - h); ctx.lineTo(x, y); ctx.lineTo(x, y + s); ctx.lineTo(x + c, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function cloud(x, y, s, a = 1, dark = 0) {
  if (a <= 0.01 || s <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createLinearGradient(0, -95, 0, 60); g.addColorStop(0, mix('#f4f8fc', '#a9b8c8', dark)); g.addColorStop(1, mix('#c4d2e0', '#71859c', dark)); ctx.fillStyle = g;
  ctx.beginPath(); for (const [cx, cy, r] of [[-85, 10, 50], [-35, -28, 66], [35, -20, 58], [88, 14, 46]]) { ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, 7); }
  ctx.fill(); rrect(-135, 0, 270, 60, 30); ctx.fill(); ctx.restore();
}
function rain(x0, x1, y0, y1, t, n, a, seed = 1, sp = 1.3) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = 'rgba(165,218,248,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const fx = rnd(i * 3.1 + seed), ph = rnd(i * 7.7 + seed * 2), v = sp * (0.85 + 0.3 * rnd(i + seed * 5)); const u = (t * v + ph) % 1;
    const y = lerp(y0, y1, u), x = lerp(x0, x1, fx); ctx.globalAlpha = a * Math.min(1, (1 - u) * 6, u * 8); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 30); ctx.stroke(); }
  ctx.restore();
}
function dropPath(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.8); ctx.bezierCurveTo(x + r * 0.35, y - r * 1.1, x + r, y - r * 0.5, x + r, y + r * 0.1); ctx.arc(x, y + r * 0.1, r, 0, Math.PI); ctx.bezierCurveTo(x - r, y - r * 0.5, x - r * 0.35, y - r * 1.1, x, y - r * 1.8); ctx.closePath(); }
function co2(x, y, r, a = 1) { if (a <= 0.01 || r <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(190,200,215,0.32)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(225,233,242,0.9)'; ctx.stroke(); if (r > 15) txt('CO₂', x, y + 1, r * 0.6, '#eef4fa', { w: 800 }); ctx.restore(); }
function sun(x, y, r, t, a) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.save(); ctx.rotate(t * 0.4); ctx.fillStyle = '#ffd35a'; for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(r * 1.15, -9); ctx.lineTo(r * 1.5 + 8 * Math.sin(t * 4 + i), 0); ctx.lineTo(r * 1.15, 9); ctx.closePath(); ctx.fill(); } ctx.restore();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, '#fff2b0'); g.addColorStop(1, '#ffbf2e'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore();
}
function vapor(x0, x1, yb, yt, t, n, a, seed = 3) {
  if (a <= 0.01) return; ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 6;
  for (let i = 0; i < n; i++) { const u = (t * 0.45 + rnd(i * 5.3 + seed)) % 1, x = lerp(x0, x1, rnd(i * 2.9 + seed)), y = lerp(yb, yt, u);
    ctx.strokeStyle = `rgba(225,238,250,${0.6 * a * Math.sin(u * Math.PI)})`; ctx.beginPath();
    for (let k = 0; k <= 8; k++) { const yy = y + k * 7, xx = x + Math.sin(yy * 0.05 + t * 3 + i) * 8; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
}
// água em caixa isométrica com brilho correndo (chamar em worldT)
function water(x, y, z, w, d, h, col, t, o = {}) {
  box(x, y, z, w, d, h, col, { top: o.top || shade(col, 0.08), left: shade(col, -0.15), right: shade(col, -0.4), edgeCol: 'rgba(255,255,255,0.3)', alpha: o.alpha });
  face('T', x, y, z + h, () => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, d); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.07; ctx.lineCap = 'round';
    const n = Math.ceil(w * d / 3), A = ctx.globalAlpha;
    for (let i = 0; i < n; i++) { const u = ((rnd(i * 1.7 + x) * (w + 1) + t * (o.flow ?? 0.4)) % (w + 1)) - 0.6, v = rnd(i * 4.1 + y) * d;
      ctx.globalAlpha = A * (o.alpha ?? 1) * (0.5 + 0.5 * Math.sin(t * 2 + i)); ctx.beginPath(); ctx.moveTo(u, v); ctx.lineTo(u + 0.6, v); ctx.stroke(); } ctx.restore(); });
}
function landBox(x, y, z, w, d, h) { box(x, y, z, w, d, h, '#2f6448', { top: LAND, edgeCol: 'rgba(255,255,255,0.15)' }); }
function mountain(cx, cy, k = 1) {
  const L = [[5, 0, 1.3, 0, 0], [3.9, 1.3, 1.3, 0.2, -0.1], [2.8, 2.6, 1.2, 0.1, 0.15], [1.7, 3.8, 1.1, 0.25, 0.05]];
  for (const [s, z, h, dx, dy] of L) box(cx + (-s / 2 + dx) * k, cy + (-s / 2 + dy) * k, z * k, s * k, s * k, h * k, ROCK, { top: shade(ROCK, 0.2), edgeCol: 'rgba(255,255,255,0.18)' });
}
function glass(x, yb, w, h, level, wcol, ng, a = 1, t = 0, o = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, yb); const k = o.pop ?? 1; ctx.scale(k, k);
  const wt = w / 2, wb = w * 0.4;
  const tr = () => { ctx.beginPath(); ctx.moveTo(-wt, -h); ctx.lineTo(wt, -h); ctx.lineTo(wb, 0); ctx.lineTo(-wb, 0); ctx.closePath(); };
  tr(); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
  ctx.save(); tr(); ctx.clip(); const wy = -h * level; ctx.fillStyle = rgba(wcol, 0.8); ctx.fillRect(-wt, wy, w, -wy);
  ctx.fillStyle = rgba(shade(wcol, 0.3), 0.9); ctx.beginPath(); ctx.ellipse(0, wy, wt, 7, 0, 0, 7); ctx.fill();
  for (let i = 0; i < ng; i++) grain(lerp(-wb * 0.75, wb * 0.75, rnd(i * 3.3 + 1)) + Math.sin(t * 1.5 + i) * 3, lerp(wy + 20, -12, rnd(i * 5.7 + 2)), 6);
  ctx.restore();
  tr(); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(235,245,255,0.9)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-wt * 0.7, -h * 0.9, 8, h * 0.75);
  ctx.restore();
}

/* ================= paisagem: rio desaguando no mar (cenas 1 e 5) ================= */
function diorama(t, o = {}) {
  worldT();
  if (o.mount) mountain(1.2, 0.6, 0.5);
  landBox(-1, -1, -1, 7, 4.3, 1);
  water(-1, 3.3, -1, 7, 1.4, 0.8, FRESH, t, { flow: 1.2 });
  landBox(-1, 4.7, -1, 7, 4.3, 1);
  water(6, -2, -1, 7.5, 12, 0.72, o.seaCol || SEA, t, { flow: 0.3 });
  screenT();
}
function scene1(t) {
  camOn(6, 4, -0.5, 1.0, 560);
  diorama(t);
  for (let i = 0; i < 9; i++) { const p = S(7 + rnd(i) * 5, -1 + rnd(i + 9) * 9, -0.25); grain(p[0], p[1] + Math.sin(t * 2 + i) * 2, 6, 0.85); }
  const v1 = VOP('c_porque', 1);
  const gs = eo(seg(t, 0.15, 0.7)), gd = eo(seg(t, v1 - 0.2, v1 + 0.3));
  glass(700, 1075, 150, 165, 0.82, SEA, 14, gs, t, { pop: eback(gs) });
  glass(260, 1075, 150, 165, 0.82, FRESH, 1, gd, t, { pop: eback(gd) });
  lbl('salgado', 700, 885, gs, { size: 40, col: '#fff' });
  lbl('doce', 260, 885, gd, { size: 40, col: '#fff' });
  const pr = S(5.2, 4, -0.2), ps = S(10, 2, -0.28);
  lbl('rio', pr[0], pr[1] - 20, eo(seg(t, v1 - 0.1, v1 + 0.3)), { size: 32, col: COL.hl, tail: true });
  lbl('mar', ps[0], ps[1] - 20, eo(seg(t, 0.4, 0.8)), { size: 32, col: COL.hl, tail: true });
}

/* ================= CENA 2: a chuva ================= */
function scene2(t) {
  const t0 = 6, tc = T('c_cai'), tg = T('c_gas'), gg = VOP('c_gas', 1), ta = T('c_acida'), aa = VOP('c_acida', 1), tp = T('c_pouco'), pp = VOP('c_pouco', 1);
  ctx.fillStyle = '#2f6448'; ctx.fillRect(0, 1050, W, 120); ctx.fillStyle = LAND; ctx.fillRect(0, 1040, W, 14);
  const ca = eo(seg(t, t0, t0 + 0.6)), zoom = eio(seg(t, ta - 0.3, ta + 0.3));
  cloud(470, 390, 1.35 * eback(ca), ca, 0.12);
  rain(200, 740, 470, 1045, t, 38, ca);
  // CO2 do ar entrando nas gotas
  for (let i = 0; i < 10; i++) {
    const st = tc + 0.15 + i * 0.22, u = eio(seg(t, st, st + 1.1)), side = i % 2 ? 1 : -1;
    if (t < st || u >= 1) continue;
    const y0 = 560 + rnd(i * 2.3) * 380, x0 = side < 0 ? -40 : 940, x1 = lerp(320, 640, rnd(i * 4.1));
    co2(lerp(x0, x1, u), y0 - 40 * u + Math.sin(t * 4 + i) * 6, 26 * (1 - seg(u, 0.85, 1) * 0.9), 1 - seg(u, 0.9, 1));
  }
  // boneco soltando o mesmo gás ao respirar
  const pa = eo(seg(t, tg - 0.3, tg + 0.2)) * (1 - seg(t, ta - 0.3, ta));
  const hd = puppet(170, 1045, 250, { alpha: pa }).head;
  if (pa > 0) for (let i = 0; i < 6; i++) { const st = tg + 0.2 + i * 0.3, u = eo(seg(t, st, st + 1.4)); if (t < st || u >= 1) continue;
    co2(lerp(hd[0] + 40, 360 + i * 30, u), lerp(hd[1], 640 - i * 15, u), lerp(8, 24, u), pa * (1 - seg(u, 0.85, 1))); }
  lbl('gás carbônico', 480, 560, eo(seg(t, tc + 0.4, tc + 0.8)) * (1 - seg(t, tg - 0.2, tg)), { col: '#fff' });
  lbl(['o mesmo gás', 'que sai quando a gente respira'], 560, 600, eo(seg(t, gg - 0.1, gg + 0.3)) * (1 - seg(t, ta - 0.3, ta)), { size: 38, subSize: 30, col: COL.hl });
  // gota ampliada
  if (zoom > 0) {
    ctx.save(); ctx.globalAlpha = zoom * 0.55; ctx.fillStyle = '#03101f'; ctx.fillRect(0, 300, W, 800); ctx.restore();
    const r = 120 * eback(zoom), ac = seg(t, aa - 0.2, aa + 0.6);
    ctx.save(); ctx.globalAlpha = zoom; dropPath(480, 820, r);
    const g = ctx.createRadialGradient(440, 760, 10, 480, 820, r * 1.6); g.addColorStop(0, shade(mix(FRESH, '#7fd9b8', ac * 0.6), 0.45)); g.addColorStop(1, mix(FRESH, '#57b98f', ac * 0.6)); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke();
    for (let i = 0; i < 5; i++) co2(480 + Math.cos(i * 1.3 + t) * r * 0.45, 840 + Math.sin(i * 2.1 + t * 1.3) * r * 0.4, 14, 0.9);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(440, 760, 14, 30, -0.4, 0, 7); ctx.fill();
    ctx.restore();
    lbl('levemente ácida', 480, 560, eo(seg(t, aa - 0.1, aa + 0.3)) * (1 - seg(t, tp - 0.2, tp)), { col: COL.hl });
    lbl('bem pouquinho', 480, 560, eo(seg(t, tp, tp + 0.3)) * (1 - seg(t, pp - 0.2, pp)), { col: '#fff' });
    const na = eo(seg(t, pp - 0.1, pp + 0.3));
    lbl('nada que faça mal', 480, 560, na, { col: COL.green });
    if (na > 0) { ctx.save(); ctx.globalAlpha = na; ctx.beginPath(); ctx.arc(640, 700, 42 * eback(na), 0, 7); ctx.fillStyle = COL.green; ctx.fill(); check(640, 702, 18, '#06223a', 8); ctx.restore(); }
  }
}

/* ================= CENA 3: as rochas ================= */
const MC = [0.5, -0.5];
const GR3 = [...Array(14).keys()].map(i => {
  const lvl = i % 3 === 2 ? 1 : 0, left = i % 2 === 0, zr = lvl ? [1.6, 2.4] : [0.35, 1.1];
  const z = lerp(zr[0], zr[1], rnd(i * 2.2));
  const p = left ? [lvl ? lerp(-1, 2.2, rnd(i * 3.7)) : lerp(-1.6, 2.6, rnd(i * 3.7)), lvl ? 1.4 : 2.05, z] : [lvl ? 2.7 : 3.05, lvl ? lerp(-1.8, 1, rnd(i * 5.1)) : lerp(-2.6, 1.6, rnd(i * 5.1)), z];
  const foot = left ? [p[0], 2.6, 0] : [3.5, p[1], 0];
  return { p, foot, riv: [foot[0] + (left ? 0 : 0.4), 4.3, -0.1], col: i % 4 === 3 ? MINS[(i >> 2) % 3] : SALT };
});
function scene3(t) {
  const t0 = 20, tr = T('c_rochas'), rr = VOP('c_rochas', 1), ts = T('c_sal'), te = T('c_escorre'), er = VOP('c_escorre', 1);
  camOn(0.8, 1.2, 1.4, 1.15, 760);
  worldT();
  landBox(-5, -5, -0.6, 11, 8.6, 0.6);
  water(-5, 3.6, -0.6, 11, 1.4, 0.45, FRESH, t, { flow: 1.2 });
  landBox(-5, 5, -0.6, 11, 1.4, 0.6);
  mountain(MC[0], MC[1]);
  // trincas
  const ck = seg(t, rr - 0.3, rr + 0.5);
  if (ck > 0) { ctx.save(); ctx.strokeStyle = 'rgba(30,38,48,0.6)'; ctx.lineWidth = 2.5 / CAM.z;
    for (const [a, b] of [[[0, 2.0, 1.2], [0.4, 2.0, 0.6]], [[1.6, 2.0, 1.1], [1.3, 2.0, 0.4]], [[3.0, 0.2, 1.2], [3.0, -0.3, 0.5]], [[3.0, -1.6, 1.1], [3.0, -1.2, 0.3]], [[1.0, 1.35, 2.5], [1.3, 1.35, 1.9]]]) {
      const p0 = P(...a), p1 = P(...b); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(lerp(p0[0], p1[0], ck), lerp(p0[1], p1[1], ck)); ctx.stroke(); }
    ctx.restore(); }
  screenT();
  // chuva
  const ca = eo(seg(t, t0, t0 + 0.6));
  cloud(290, 390, 1.0, ca, 0.15); rain(170, 420, 450, 900, t, 22, ca, 4);
  // pedacinhos de rocha caindo
  for (let i = 0; i < 9; i++) { const st = tr + 0.3 + i * 0.25, u = seg(t, st, st + 0.8); if (t < st || u >= 1) continue;
    const a = [lerp(-1.4, 2.6, rnd(i * 9.1)), 2.05, 1.25], p = S(a[0], a[1] + 0.4 * u, a[2] * (1 - u * u)); grain(p[0], p[1], 8, 1 - seg(u, 0.8, 1), shade(ROCK, 0.1)); }
  lbl('a chuva desmancha a rocha', 480, 440, eo(seg(t, rr - 0.1, rr + 0.3)) * (1 - seg(t, ts - 0.2, ts)), { size: 36, col: '#fff' });
  // sal e minerais saindo e descendo com a água
  const fl = eio(seg(t, te + 0.2, er + 0.8));
  if (t > te) { ctx.save(); ctx.strokeStyle = 'rgba(120,200,245,0.75)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 7 * CAM.z;
    GR3.forEach((g, i) => { if (i % 3) return; const pts = [g.p, g.foot, g.riv].map(q => S(...q)), u = eio(seg(t, te, te + 0.8));
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); const m = u < 0.5 ? lerp2(pts[0], pts[1], u * 2) : lerp2(pts[1], pts[2], u * 2 - 1);
      if (u < 0.5) ctx.lineTo(m[0], m[1]); else { ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(m[0], m[1]); } ctx.stroke(); });
    ctx.restore(); }
  GR3.forEach((g, i) => { const st = ts + 0.1 + i * 0.08, a = eback(clamp(seg(t, st, st + 0.35))); if (a <= 0) return;
    const d = clamp(fl * 1.4 - (i % 5) * 0.08); let q;
    if (d < 0.5) q = lerp3(g.p, g.foot, eio(d * 2)); else { const r = lerp3(g.foot, g.riv, eio(d * 2 - 1)); q = [r[0] + Math.max(0, d - 0.95) * 0, r[1], r[2]]; }
    const flow = Math.max(0, t - (er + 0.8)) * 0.8; if (d >= 1) q = [g.riv[0] + flow + (i % 4) * 0.1, g.riv[1] + (i % 3 - 1) * 0.3, -0.1];
    const p = S(...q); grain(p[0], p[1] + (d >= 1 ? Math.sin(t * 3 + i) * 2 : 0), 9 * a, 1, g.col); });
  lbl(['sal', 'e outros minerais'], 480, 440, eo(seg(t, ts + 0.2, ts + 0.6)) * (1 - seg(t, te - 0.2, te)), { size: 44, subSize: 32, col: COL.accent, subCol: COL.muted });
  lbl('a água leva o sal pro rio', 480, 440, eo(seg(t, er - 0.1, er + 0.3)), { size: 38, col: COL.hl });
}
const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/* ================= CENA 4: o rio ================= */
function scene4(t) {
  const t0 = 36, tt = T('c_tambem'), ts = VOP('c_tambem', 1), tp = T('c_pouco2'), td = T('c_doce'), tc = T('c_continua'), cc = VOP('c_continua', 1);
  camOn(1, 0.4, 0, 1.25, 820);
  const lv = 0.5 + 0.18 * eio(seg(t, td, cc));
  worldT();
  landBox(-7, -4, -0.8, 16, 3, 1);
  water(-7, -1, -0.8, 16, 2.6, lv, FRESH, t, { flow: 1.0 });
  landBox(-7, 1.6, -0.8, 16, 3, 1);
  screenT();
  // poucos grãos de sal no rio
  const hl = seg(t, ts - 0.2, ts + 0.2);
  for (let i = 0; i < 5; i++) { const x = -5 + ((rnd(i * 3) * 14 + (t - t0) * 0.5) % 14), y = -0.6 + rnd(i * 7) * 1.8, p = S(x, y, -0.8 + lv);
    grain(p[0], p[1] + Math.sin(t * 2.5 + i) * 2, 11, 1); if (hl > 0 && i === 2) sparkles(p[0], p[1], 34, t, hl * (1 - seg(t, tp - 0.2, tp))); }
  const g2 = S(-5 + ((rnd(6) * 14 + (t - t0) * 0.5) % 14), -0.6 + rnd(14) * 1.8, -0.8 + lv);
  lbl('o rio também tem sal', 480, 470, eo(seg(t, ts - 0.1, ts + 0.3)) * (1 - seg(t, tp - 0.2, tp)), { col: '#fff' });
  // medidor: muito pouco
  const ma = eo(seg(t, tp - 0.1, tp + 0.3)) * (1 - seg(t, td - 0.2, td));
  card(480, 470, 520, 150, ma, COL.accent, () => {
    txt('sal no rio', -230, -34, 30, COL.muted, { w: 700, align: 'left' }); txt('muito pouco', 230, -34, 30, COL.hl, { w: 800, align: 'right' });
    rrect(-230, 6, 460, 34, 17); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
    rrect(-230, 6, 460 * 0.06 * eo(seg(t, tp + 0.1, tp + 0.6)) + 1, 34, 17); ctx.fillStyle = COL.accent; ctx.fill();
  });
  // chuva enchendo o rio de água doce
  const ra = eo(seg(t, td - 0.2, td + 0.3));
  cloud(480, 430, 1.25, ra, 0.1); rain(250, 720, 500, 860, t, 30, ra, 7);
  lbl('água doce o tempo todo', 480, 620, eo(seg(t, VOP('c_doce', 1) - 0.2, VOP('c_doce', 1) + 0.2)) * (1 - seg(t, tc - 0.2, tc)), { size: 38, col: COL.hl });
  const ga = eo(seg(t, cc - 0.2, cc + 0.3));
  glass(480, 1075, 150, 160, 0.8, FRESH, 1, ga, t, { pop: eback(ga) });
  lbl('continua doce', 480, 620, ga, { col: '#fff' });
  if (ga > 0) { ctx.save(); ctx.globalAlpha = ga; ctx.beginPath(); ctx.arc(600, 950, 34, 0, 7); ctx.fillStyle = COL.green; ctx.fill(); check(600, 952, 15, '#06223a', 7); ctx.restore(); }
}

/* ================= CENA 5: o mar ================= */
function scene5(t) {
  const t0 = 52, td = T('c_desagua'), ti = T('c_importante'), tsol = T('c_sol'), ev = VOP('c_sol', 1), tn = T('c_naoevapora'), tf = T('c_fica');
  const zm = eio(seg(t, ti - 0.2, ti + 0.6));
  camOn(lerp(6, 8.5, zm), lerp(4, 3.6, zm), -0.5, lerp(1.0, 1.12, zm), lerp(640, 720, zm));
  diorama(t, { mount: true });
  // sal descendo o rio e entrando no mar
  for (let i = 0; i < 12; i++) {
    const st = t0 + i * 0.35, d = seg(t, st, st + 2.2); if (t < st) continue;
    const sx = 7 + rnd(i * 1.9) * 4.5, sy = 0.5 + rnd(i * 2.7) * 7;
    let q = d < 0.6 ? [lerp(-1, 6, d / 0.6), 4 + (i % 3 - 1) * 0.35, -0.2] : lerp3([6, 4, -0.28], [sx, sy, -0.28], eio((d - 0.6) / 0.4));
    const jump = Math.max(0, Math.sin(clamp((t - tn - i * 0.04) / 0.7) * Math.PI)) * 0.9;
    const p = S(q[0], q[1], q[2] + jump); grain(p[0], p[1] + Math.sin(t * 2 + i) * 2, 9, 1);
  }
  lbl('o sal vai junto', 480, 470, eo(seg(t, VOP('c_desagua', 1) - 0.1, VOP('c_desagua', 1) + 0.3)) * (1 - seg(t, ti - 0.2, ti)), { col: '#fff' });
  lbl('a parte importante', 480, 470, eo(seg(t, VOP('c_importante', 1) - 0.1, VOP('c_importante', 1) + 0.3)) * (1 - seg(t, tsol - 0.2, tsol)), { col: COL.hl });
  // sol, evaporação e nuvem
  const sa = eo(seg(t, tsol - 0.1, tsol + 0.4));
  sun(770, 420, 62 * eback(sa), t, sa);
  const va = eo(seg(t, ev - 0.4, ev + 0.2));
  vapor(470, 820, 800, 470, t, 14, va);
  const na = eo(seg(t, ev + 0.6, ev + 1.2));
  cloud(330, 420, 0.9 * eback(na), na);
  lbl('a água evapora', 640, 620, va * (1 - seg(t, ev + 0.9, ev + 1.2)), { size: 36, col: COL.hl });
  lbl('vira nuvem', 330, 560, na * (1 - seg(t, tn - 0.2, tn)), { size: 36, col: COL.hl });
  // o sal não sobe
  const xa = eo(seg(t, tn - 0.1, tn + 0.3)) * (1 - seg(t, tf - 0.2, tf));
  if (xa > 0) { ctx.save(); ctx.globalAlpha = xa; arrow(680, 760, 680, 640, 1, COL.accent, 9); xmark(680, 690, 34, COL.red, 11, seg(t, tn + 0.1, tn + 0.5)); ctx.restore(); }
  lbl('o sal não evapora', 480, 470, xa, { col: '#fff' });
  const fa = eo(seg(t, tf - 0.1, tf + 0.3));
  lbl('o sal fica no mar', 480, 470, fa, { col: COL.accent });
  if (fa > 0) sparkles(690, 770, 90, t, fa);
}

/* ================= CENA 6: milhões de anos ================= */
const RC = [480, 735], RR = 235;
function scene6(t) {
  const t0 = 70, tm = T('c_milhoes'), mm = VOP('c_milhoes', 1), tv = T('c_vai'), vv = VOP('c_vai', 1), ta = T('c_acumulando'), as = VOP('c_acumulando', 1);
  const a0 = eo(seg(t, t0, t0 + 0.5));
  // velocidade crescente do ciclo
  const ph = (t - t0) * 2.2 + Math.pow(Math.max(0, t - t0), 2) * 0.12;
  const loops = ph / 6.283, w = clamp(loops / 9) * 0.85;
  // anel tracejado
  ctx.save(); ctx.globalAlpha = a0; ctx.strokeStyle = 'rgba(150,205,240,0.55)'; ctx.lineWidth = 8; ctx.setLineDash([22, 18]); ctx.lineDashOffset = ph * 40;
  ctx.beginPath(); ctx.arc(RC[0], RC[1], RR, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  for (const an of [-Math.PI * 0.75, Math.PI * 0.75, Math.PI * 0.25, -Math.PI * 0.25]) { // setas no sentido anti-horário
    const x = RC[0] + Math.cos(an) * RR, y = RC[1] + Math.sin(an) * RR, dir = an - Math.PI / 2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir); ctx.fillStyle = 'rgba(170,220,248,0.9)'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-12, -14); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // gota correndo o ciclo
  const an = -Math.PI / 2 - ph, dx = RC[0] + Math.cos(an) * RR, dy = RC[1] + Math.sin(an) * RR;
  dropPath(dx, dy + 6, 12); ctx.fillStyle = '#9fdcff'; ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalAlpha = a0;
  // chuva (topo)
  cloud(RC[0], RC[1] - RR - 10, 0.55, 1, 0.1); rain(RC[0] - 50, RC[0] + 50, RC[1] - RR + 30, RC[1] - RR + 90, t * 2, 7, 1, 2);
  // rio (esquerda): rocha + filete
  const lx = RC[0] - RR, ly = RC[1];
  ctx.fillStyle = ROCK; ctx.beginPath(); ctx.moveTo(lx - 60, ly + 30); ctx.lineTo(lx - 20, ly - 45); ctx.lineTo(lx + 20, ly - 10); ctx.lineTo(lx + 45, ly + 30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = FRESH; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx - 20, ly - 20); ctx.quadraticCurveTo(lx - 10, ly + 30, lx + 60, ly + 45); ctx.stroke();
  // evaporação (direita)
  const rx = RC[0] + RR, ry = RC[1];
  sun(rx + 20, ry - 50, 30, t, 1); vapor(rx - 40, rx + 10, ry + 50, ry - 20, t * 2, 5, 1, 8);
  // mar (embaixo) ficando branco
  const sea = mix(SEA, '#dfe9f2', w);
  setCam(0, 0, 1, RC[0], RC[1] + RR - 15); worldT(); water(-2.2, -2.2, -0.9, 4.4, 4.4, 0.9, sea, t, { flow: 0.3 }); screenT();
  for (let i = 0; i < Math.floor(w * 40); i++) { const p = S(-1.9 + rnd(i * 1.3) * 3.8, -1.9 + rnd(i * 2.9) * 3.8, 0); grain(p[0], p[1], 6, 1); }
  ctx.restore();
  // contador de anos girando
  const spin = t < mm - 0.1;
  card(RC[0], RC[1], 280, 150, eo(seg(t, tm - 0.2, tm + 0.3)), COL.accent, () => {
    if (spin) { for (let k = 0; k < 6; k++) { const dg = Math.floor(t * 24 + k * 7.3 + k * k) % 10; ctx.save(); ctx.globalAlpha *= 0.85; txt(String(dg), -100 + k * 40, -12, 52, COL.accent, { w: 900 }); ctx.restore(); } txt('anos', 0, 46, 28, COL.muted, { w: 700 }); }
    else { const k = eback(clamp(seg(t, mm - 0.1, mm + 0.3))); ctx.save(); ctx.scale(k, k); txt('MILHÕES', 0, -16, 50, COL.accent, { w: 900, ls: 1 }); txt('de anos', 0, 38, 30, COL.muted, { w: 700 }); ctx.restore(); }
  });
  lbl('a água vai e volta', 480, 385, eo(seg(t, tv - 0.1, tv + 0.3)) * (1 - seg(t, vv - 0.2, vv)), { col: COL.hl, size: 38 });
  const sa = eo(seg(t, vv - 0.1, vv + 0.3)) * (1 - seg(t, ta - 0.2, ta));
  lbl('o sal só chega e nunca sai', 480, 385, sa, { col: '#fff', size: 38 });
  if (sa > 0) { ctx.save(); ctx.globalAlpha = sa; const bx = RC[0] + 150, by = RC[1] + RR - 40; arrow(bx, by, bx + 60, by - 90, 1, COL.accent, 8); xmark(bx + 30, by - 45, 26, COL.red, 10, seg(t, vv + 0.2, vv + 0.6)); ctx.restore(); }
  lbl('o sal foi se acumulando', 480, 385, eo(seg(t, ta - 0.1, ta + 0.3)) * (1 - seg(t, as - 0.2, as)), { col: COL.accent, size: 38 });
  lbl('mar salgado', 480, 385, eo(seg(t, as - 0.1, as + 0.3)), { col: COL.accent, size: 44 });
}

/* ================= CENA 7: quanto sal ================= */
const CONT = [ // continentes genéricos (u,v no topo do mapa 9x6)
  [[0.6, 0.8], [2.2, 0.5], [2.9, 1.4], [2.4, 2.4], [1.6, 2.6], [1.9, 3.6], [1.4, 5.2], [0.9, 4.0], [0.5, 2.4]],
  [[3.6, 0.6], [5.4, 0.4], [6.2, 1.2], [5.6, 2.2], [4.6, 2.0], [4.9, 3.4], [4.2, 4.6], [3.6, 3.2], [3.9, 2.0]],
  [[6.4, 0.7], [8.4, 0.9], [8.3, 2.2], [7.2, 2.6], [6.6, 1.8]],
  [[6.9, 3.8], [8.2, 3.7], [8.4, 4.8], [7.2, 5.1]],
];
function contPath(pts) { ctx.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) ctx.moveTo(m[0], m[1]); else ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]); }); const p = pts[0], q = pts[1]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); ctx.closePath(); }
const HL = 2.0;
function scene7(t) {
  const t0 = 84, tm = T('c_muito'), tt = T('c_tirar'), tc = T('c_camada'), cc = VOP('c_camada', 1), tp = T('c_predio'), pp = VOP('c_predio', 1);
  // monte de sal
  const ha = eo(seg(t, t0, t0 + 0.4)) * (1 - seg(t, tt - 0.1, tt + 0.3));
  if (ha > 0) { ctx.save(); ctx.globalAlpha = ha; const gr = eo(seg(t, t0, tt));
    for (let r = 0; r < 11; r++) for (let c = 0; c <= r; c++) { if (r / 11 > gr * 1.2) continue; grain(480 + (c - r / 2) * 30, 650 + r * 26 * (0.6 + 0.4 * gr) + 120 * (1 - gr), 15, 1); }
    ctx.restore(); }
  lbl('muito sal', 480, 440, eo(seg(t, tm, tm + 0.3)) * (1 - seg(t, tt - 0.2, tt)), { col: COL.accent, size: 46 });
  const ma = eo(seg(t, tt - 0.1, tt + 0.5)); if (ma <= 0) return;
  camOn(5.8, 3, 1.2, 1.35, 800);
  ctx.save(); ctx.globalAlpha = ma;
  const hl = HL * eio(seg(t, tc, cc + 0.6)), hb = HL * eo(seg(t, tp - 0.2, pp + 0.1));
  worldT();
  // prédio de 40 andares
  if (hb > 0.01) {
    box(-2.6, 0.8, -0.5, 1.6, 1.6, hb + 0.5, '#5d7390', { top: '#8aa0bb', edgeCol: 'rgba(255,255,255,0.25)' });
    const fl = 40, fh = HL / fl, nf = Math.floor(hb / fh + 1e-6);
    face('L', -2.6, 2.4, 0, () => { ctx.fillStyle = 'rgba(255,230,160,0.75)'; for (let k = 0; k < nf; k++) { const v = -(k + 1) * fh + fh * 0.25; ctx.fillRect(0.2, v, 0.45, fh * 0.5); ctx.fillRect(0.95, v, 0.45, fh * 0.5); } });
    face('R', -1.0, 2.4, 0, () => { ctx.fillStyle = 'rgba(255,230,160,0.5)'; for (let k = 0; k < nf; k++) { const v = -(k + 1) * fh + fh * 0.25; ctx.fillRect(0.2, v, 0.45, fh * 0.5); ctx.fillRect(0.95, v, 0.45, fh * 0.5); } });
  }
  box(0, 0, -0.5, 9, 6, 0.5, SEA, { top: SEA, edgeCol: 'rgba(255,255,255,0.3)' });
  face('T', 0, 0, 0, () => { ctx.fillStyle = '#4c9a6a'; CONT.forEach(c => { contPath(c); ctx.fill(); }); });
  // camada de sal por cima dos continentes (extrusão)
  if (hl > 0.01) { const n = Math.ceil(hl / 0.06);
    for (let k = 0; k <= n; k++) { const z = hl * k / n; face('T', 0, 0, z, () => { ctx.fillStyle = k === n ? SALT : mix('#9fb3c6', '#d5e1ec', k / n); CONT.forEach(c => { contPath(c); ctx.fill(); }); }); } }
  screenT();
  // sal saindo do mar e indo pros continentes
  for (let i = 0; i < 16; i++) { const st = tt + 0.2 + i * 0.09, u = eio(seg(t, st, st + 0.7)); if (t < st || u >= 1) continue;
    const a = [rnd(i) < 0.5 ? 3.2 : 6.3, 0.6 + rnd(i * 3) * 4.8, 0], b = CONT[i % 4][Math.floor(rnd(i * 5) * 3) + 1];
    const p = S(lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.sin(u * Math.PI) * 2); grain(p[0], p[1], 8, 1); }
  ctx.restore();
  lbl('espalhar nos continentes', 480, 440, eo(seg(t, VOP('c_tirar', 1) - 0.1, VOP('c_tirar', 1) + 0.3)) * (1 - seg(t, tc - 0.2, tc)), { size: 38, col: '#fff' });
  const top = S(5.0, 1.0, HL + 0.2), bt = S(-1.8, 1.6, HL + 0.15);
  lbl('mais de 150 m', top[0], top[1] - 10, eo(seg(t, cc - 0.1, cc + 0.3)), { size: 38, col: COL.accent, tail: true });
  lbl('40 andares', bt[0], bt[1] - 10, eo(seg(t, pp - 0.1, pp + 0.3)), { size: 38, col: COL.hl, tail: true });
}

/* ================= CENA 8: o caminhão do sal + chamada ================= */
function scene8(t) {
  const t0 = 96, to = T('c_ouseja'), oo = VOP('c_ouseja', 1), tc = T('c_comenta'), cv = VOP('c_comenta', 1);
  camOn(0.2, 0.3, 0, 1.15, 860);
  worldT();
  for (const x of [-5.2, -1.5, 2.2]) box(x, -0.5, -1.2, 0.5, 1, 1.2, '#2c3a4c', { edgeCol: 'rgba(255,255,255,0.12)' });
  box(-6, -0.8, 0, 9.2, 1.6, 0.45, '#34465c', { top: FRESH, edgeCol: 'rgba(255,255,255,0.25)' });
  face('T', -6, -0.8, 0.45, () => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 9.2, 1.6); ctx.clip(); ctx.strokeStyle = 'rgba(10,50,90,0.45)'; ctx.lineWidth = 0.12;
    const off = ((t - t0) * 1.6) % 0.8; for (let u = -0.8 + off; u < 9.4; u += 0.8) { ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u, 1.6); ctx.stroke(); } ctx.restore(); });
  water(3.6, -3.2, -1.4, 6, 7, 1.0, SEA, t, { flow: 0.3 });
  screenT();
  for (let i = 0; i < 14; i++) { const x = -5.6 + (((t - t0) * 1.6 + i * 0.75) % 10.5), y = -0.45 + rnd(i * 3) * 0.9;
    let z = 0.45; if (x > 3.2) z = 0.45 - Math.pow((x - 3.2) * 1.4, 2); if (z < -0.4) continue; const p = S(x, y, z); grain(p[0], p[1], 10, 1); }
  const ra = S(-4.6, 0, 0.5), sa = S(6.4, 0.5, -0.4);
  lbl('rio', ra[0], ra[1] - 20, eo(seg(t, t0 + 0.2, t0 + 0.6)), { size: 32, col: COL.hl, tail: true });
  lbl('mar', sa[0], sa[1] - 20, eo(seg(t, t0 + 0.4, t0 + 0.8)), { size: 32, col: COL.hl, tail: true });
  lbl('o caminhão do sal', 480, 450, eo(seg(t, to + 0.6, to + 1.0)) * (1 - seg(t, tc - 0.3, tc)), { col: COL.accent, size: 46 });
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) { // botão de seguir
    const on = t > cv - 0.1, pr = seg(t, cv - 0.2, cv);
    ctx.save(); ctx.translate(480, 450); const kk = eback(b) * (1 - 0.08 * Math.sin(pr * Math.PI)); ctx.scale(kk, kk);
    rrect(-190, -60, 380, 120, 60); ctx.fillStyle = on ? '#0b2540' : COL.accent; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; ctx.stroke();
    if (on) { check(-132, 0, 20, COL.accent, 9); txt('SEGUINDO', 22, 3, 42, COL.accent, { w: 900, ls: 1 }); }
    else { ctx.fillStyle = '#0b2540'; ctx.fillRect(-128, -6, 44, 12); ctx.fillRect(-112, -22, 12, 44); txt('SEGUIR', 30, 3, 48, '#0b2540', { w: 900, ls: 2 }); }
    const hm = 1 - eo(seg(t, tc + 0.3, cv - 0.2)), hx = 120 + 40 * hm, hy = 50 + 40 * hm - 10 * pr;
    ctx.globalAlpha *= seg(t, tc + 0.3, tc + 0.6); ctx.fillStyle = '#e2d3c3'; ctx.beginPath(); ctx.ellipse(hx + 30, hy + 55, 34, 40, -0.3, 0, 7); ctx.fill(); rrect(hx - 4, hy, 22, 60, 11); ctx.fill();
    ctx.restore();
    sparkles(480, 450, 230, t, seg(t, cv, cv + 0.4));
  }
}

/* ---------- títulos ---------- */
const TITLES = [['A CHUVA', 's2'], ['AS ROCHAS', 's3'], ['O RIO', 's4'], ['O MAR', 's5'], ['MILHÕES DE ANOS', 's6'], ['QUANTO SAL', 's7']];
function sceneTitle(t) {
  for (const [s, id] of TITLES) {
    const sc = SCENES.find(x => x.id === id);
    const al = win(t, sc.start + 0.1, sc.start + 0.5, sc.end - 0.4, sc.end);
    if (al <= 0) continue;
    txt(s, 480, 250, 34, COL.accent, { w: 900, ls: 3, alpha: al });
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(COL.hl, 0.8);
    const w = measure(s, 34, 900) + s.length * 3; ctx.fillRect(480 - w / 2, 274, w * eo(seg(t, sc.start, sc.start + 0.6)), 3); ctx.restore();
  }
}

/* ---------- composição ---------- */
const SCN = { s1: scene1, s2: scene2, s3: scene3, s4: scene4, s5: scene5, s6: scene6, s7: scene7, s8: scene8 };
const OFF = [document.createElement('canvas'), document.createElement('canvas')];
OFF.forEach(c => { c.width = W; c.height = H; });
function drawScene(id, t, slot, alpha, scale) {
  const c = OFF[slot], g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  ctx = g; g.globalAlpha = 1; SCN[id](t); ctx = MAIN;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'destination-out';
  const mk = g.createLinearGradient(0, 0, 0, H); mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(150 / H, 'rgba(0,0,0,1)'); mk.addColorStop(290 / H, 'rgba(0,0,0,0)');
  mk.addColorStop(1100 / H, 'rgba(0,0,0,0)'); mk.addColorStop(1215 / H, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = mk; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  MAIN.save(); MAIN.globalAlpha = alpha; MAIN.translate(FX, FY); MAIN.scale(scale, scale); MAIN.translate(-FX, -FY); MAIN.drawImage(c, 0, 0); MAIN.restore();
}
const TR = 0.45;
function background() {
  const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 80, W * 0.45, H * 0.45, H * 0.85);
  g.addColorStop(0, '#11497a'); g.addColorStop(0.55, '#0a2c52'); g.addColorStop(1, '#03142a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function VOP(id, part) {
  if (!HAS_VO) return T(id);
  const ps = VO.cues.filter(c => c.id === id);
  const p = ps[Math.min(part, ps.length - 1)];
  return warp(p.start);
}
