
/* ================================================================
   Cenas — "Por que o ventilador dá sensação de frio, se ele não esfria o ar?"
   Isométrico limpo, fundo laranja-quente escuro, destaque azul-gelo.
   Ventilador genérico de mesa, sem marca.
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);
const PANEL = 'rgba(46,18,6,0.95)';
const ICE = '#9fe3ff', HEATC = '#ff5d4d', SKIN = '#e3b48f', LAYER = 'rgba(255,90,60,';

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
function arrow(x0, y0, x1, y1, u, col, lw = 8) { if (u <= 0) return; const x = lerp(x0, x1, u), y = lerp(y0, y1, u), an = Math.atan2(y1 - y0, x1 - x0); ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); ctx.translate(x, y); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(lw, 0); ctx.lineTo(-lw * 2.4, -lw * 1.7); ctx.lineTo(-lw * 2.4, lw * 1.7); ctx.closePath(); ctx.fill(); ctx.restore(); }
const lbl = (s, x, y, a, o = {}) => pill(s, x, y, { alpha: a, pop: eback(clamp(a)), size: o.size || 42, tail: false, col: o.col || COL.accent, ...o });
function dropPath(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.8); ctx.bezierCurveTo(x + r * 0.35, y - r * 1.1, x + r, y - r * 0.5, x + r, y + r * 0.1); ctx.arc(x, y + r * 0.1, r, 0, Math.PI); ctx.bezierCurveTo(x - r, y - r * 0.5, x - r * 0.35, y - r * 1.1, x, y - r * 1.8); ctx.closePath(); }
function sweat(x, y, r, a = 1) { if (a <= 0.01 || r <= 0.5) return; ctx.save(); ctx.globalAlpha *= a; dropPath(x, y, r); const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.6); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#7cc8f0'); ctx.fillStyle = g; ctx.fill(); ctx.restore(); }
function wisp(x, y, len, t, a, i = 0, col = 'rgba(255,255,255,') {
  if (a <= 0.01) return; ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = col + (0.65 * a) + ')'; ctx.beginPath();
  for (let k = 0; k <= 8; k++) { const yy = y - k * len / 8, xx = x + Math.sin(k * 0.8 + t * 4 + i) * 7; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore();
}
function thermo(x, y, h, lvl, a) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a;
  rrect(x - 22, y - h, 44, h, 22); ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 36, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff5d4d'; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); const top = y - 20 - (h - 40) * lvl; rrect(x - 10, top, 20, y - top, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,20,0.5)'; ctx.lineWidth = 3; for (let i = 1; i < 7; i++) { const yy = y - 20 - (h - 40) * i / 7; ctx.beginPath(); ctx.moveTo(x + 24, yy); ctx.lineTo(x + 38, yy); ctx.stroke(); }
  ctx.restore();
}

/* ---------- boneco (com carinha simples) ---------- */
// (x, yb) = pés; s = escala. o: face 'sweat'|'relief'|'ok', cool 0..1 (pele azulada), drops [0..1 tamanho], evap 0..1
const DROPS = [[-0.08, -1.04], [0.09, -0.98], [-0.31, -0.6], [0.32, -0.56], [-0.13, -0.7], [0.15, -0.47], [0.0, -0.86]];
function puppet(x, yb, s, t, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a;
  const cool = o.cool || 0, skin = mix(SKIN, '#a9d8f5', cool * 0.7), body = mix('#e8673a', '#5aa9d6', cool * 0.35);
  const arm = (p, ang) => { const L = s * 0.42, hx = p[0] + Math.sin(ang) * L, hy = p[1] + Math.cos(ang) * L;
    ctx.strokeStyle = skin; ctx.lineWidth = s * 0.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(hx, hy); ctx.stroke(); };
  ctx.fillStyle = '#34405a'; rrect(x - s * 0.17, yb - s * 0.38, s * 0.14, s * 0.38, s * 0.05); ctx.fill(); rrect(x + s * 0.03, yb - s * 0.38, s * 0.14, s * 0.38, s * 0.05); ctx.fill();
  const sway = o.relax ? Math.sin(t * 1.5) * 0.05 : 0;
  arm([x - s * 0.21, yb - s * 0.74], -0.25 + sway); arm([x + s * 0.21, yb - s * 0.74], 0.25 - sway);
  rrect(x - s * 0.25, yb - s * 0.8, s * 0.5, s * 0.46, s * 0.12); const g = ctx.createLinearGradient(x - s * 0.25, 0, x + s * 0.25, 0); g.addColorStop(0, shade(body, 0.12)); g.addColorStop(1, shade(body, -0.22)); ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = shade(skin, -0.08); ctx.fillRect(x - s * 0.06, yb - s * 0.87, s * 0.12, s * 0.09);
  const hx = x, hy = yb - s * 0.99, hr = s * 0.17;
  const hg = ctx.createRadialGradient(hx - hr * 0.3, hy - hr * 0.3, 2, hx, hy, hr * 1.3); hg.addColorStop(0, shade(skin, 0.15)); hg.addColorStop(1, shade(skin, -0.12));
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a2c1a'; ctx.beginPath(); ctx.arc(hx, hy - hr * 0.1, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  // carinha
  const f = o.face || 'ok', ink = '#3a2214';
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = s * 0.014; ctx.lineCap = 'round';
  if (f === 'relief') { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + sx * hr * 0.38, hy + hr * 0.05, hr * 0.14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(hx, hy + hr * 0.42, hr * 0.22, 0.15, Math.PI - 0.15); ctx.stroke(); }
  else { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sx * hr * 0.38, hy + hr * 0.02, hr * 0.08, hr * 0.11, 0, 0, 7); ctx.fill();
      if (f === 'sweat') { ctx.beginPath(); ctx.moveTo(hx + sx * hr * 0.6, hy - hr * 0.22); ctx.lineTo(hx + sx * hr * 0.18, hy - hr * 0.34); ctx.stroke(); } }
    if (f === 'sweat') { ctx.beginPath(); ctx.moveTo(hx - hr * 0.22, hy + hr * 0.52); ctx.quadraticCurveTo(hx, hy + hr * 0.38, hx + hr * 0.22, hy + hr * 0.52); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(hx, hy + hr * 0.36, hr * 0.2, 0.2, Math.PI - 0.2); ctx.stroke(); } }
  ctx.fillStyle = 'rgba(230,100,90,0.3)'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sx * hr * 0.6, hy + hr * 0.35, hr * 0.15, hr * 0.09, 0, 0, 7); ctx.fill(); }
  // suor
  const dr = o.drops ?? 0, ev = o.evap || 0;
  if (dr > 0) DROPS.forEach(([dx, dy], i) => { const px = x + dx * s, py = yb + dy * s + (o.drip ? ((t * 0.15 + i * 0.3) % 1) * s * 0.05 : 0);
    const sz = s * 0.028 * dr * (1 - ev); sweat(px, py, sz);
    if (o.vapor > 0) wisp(px, py - s * 0.05 - ((t * 0.9 + i * 0.37) % 1) * s * 0.25, s * 0.12, t, o.vapor * Math.sin(((t * 0.9 + i * 0.37) % 1) * Math.PI), i); });
  ctx.restore();
}
// camada de ar quente e úmido em volta do corpo ("cobertor invisível")
function layer(x, yb, s, t, a, push = 0) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a * (1 - push);
  const dx = -push * s * 1.4;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath(); const n = 40;
    for (let i = 0; i <= n; i++) { const an = i / n * 6.283, w = 1 + 0.03 * Math.sin(an * 5 + t * 3 + k) + push * 0.4 * Math.max(0, -Math.cos(an)) * (1 + Math.sin(an * 7 + t * 5));
      const px = x + dx + Math.cos(an) * s * (0.4 + k * 0.03) * w, py = yb - s * 0.6 + Math.sin(an) * s * (0.68 + k * 0.03) * w; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fillStyle = LAYER + (0.12 - k * 0.03) + ')'; ctx.fill(); if (!k) { ctx.strokeStyle = LAYER + '0.55)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]); }
  }
  ctx.restore();
}

/* ---------- ventilador genérico de mesa (olha pra esquerda) ---------- */
function fan(x, y, s, t, spin, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return [x, y]; ctx.save(); ctx.globalAlpha *= a;
  const hx = x - s * 0.04, hy = y - s * 0.95, R = s * 0.42, sq = 0.5;
  // base
  const bg = ctx.createLinearGradient(0, y - s * 0.1, 0, y + s * 0.1); bg.addColorStop(0, '#f5f7fa'); bg.addColorStop(1, '#aeb6c2');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(x, y, s * 0.42, s * 0.13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#d4dbe4'; ctx.fillRect(x - s * 0.42, y - s * 0.03, s * 0.84, s * 0.03);
  ctx.fillStyle = '#f5f7fa'; ctx.beginPath(); ctx.ellipse(x, y - s * 0.03, s * 0.42, s * 0.13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = o.on ? ICE : '#8b95a3'; ctx.beginPath(); ctx.arc(x + s * 0.22, y - s * 0.04, s * 0.025, 0, 7); ctx.fill();
  // haste
  const pg = ctx.createLinearGradient(x - s * 0.04, 0, x + s * 0.04, 0); pg.addColorStop(0, '#f2f5f8'); pg.addColorStop(1, '#9aa4b1'); ctx.fillStyle = pg; ctx.fillRect(x - s * 0.035, hy, s * 0.07, y - hy);
  // motor (atrás)
  const mg = ctx.createLinearGradient(0, hy - s * 0.14, 0, hy + s * 0.14); mg.addColorStop(0, '#f6f8fb'); mg.addColorStop(1, '#a3adba');
  ctx.fillStyle = mg; rrect(hx + s * 0.03, hy - s * 0.13, s * 0.27, s * 0.26, s * 0.12); ctx.fill();
  // pás (vistas de lado: achatadas no x)
  ctx.save(); ctx.translate(hx, hy); ctx.scale(sq, 1);
  ctx.fillStyle = 'rgba(40,50,60,0.25)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  const blur = clamp(o.speed ?? 0);
  if (blur > 0.4) { ctx.fillStyle = rgba(ICE, 0.35 * blur); ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, 7); ctx.fill(); }
  ctx.fillStyle = rgba(ICE, 0.95 - 0.5 * blur);
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(spin + i * 2.094); ctx.beginPath(); ctx.ellipse(0, -R * 0.5, R * 0.24, R * 0.44, 0.3, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#e8edf3'; ctx.beginPath(); ctx.arc(0, 0, R * 0.16, 0, 7); ctx.fill();
  // grade
  ctx.strokeStyle = 'rgba(235,240,246,0.9)'; ctx.lineWidth = s * 0.012 / sq;
  for (const k of [1, 0.66, 0.33]) { ctx.beginPath(); ctx.arc(0, 0, R * k, 0, 7); ctx.stroke(); }
  ctx.lineWidth = s * 0.008 / sq; for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283; ctx.beginPath(); ctx.moveTo(Math.cos(an) * R * 0.18, Math.sin(an) * R * 0.18); ctx.lineTo(Math.cos(an) * R, Math.sin(an) * R); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#f2f5f8'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.ellipse(hx, hy, R * sq, R, 0, 0, 7); ctx.stroke();
  ctx.restore();
  return [hx - R * sq * 0.6, hy];
}
// vento: tracinhos saindo de (x0,y0) até (x1,y1)
function wind(x0, y0, x1, y1, t, a, col = '#ffffff', n = 7, spread = 110) {
  if (a <= 0.01) return; ctx.save(); ctx.lineCap = 'round'; const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
  for (let i = 0; i < n; i++) { const off = (i / (n - 1) - 0.5) * spread;
    for (let k = 0; k < 3; k++) { const u = (t * 0.9 + k / 3 + rnd(i * 3.1) * 0.3) % 1, u1 = Math.min(1, u + 0.16), fan = 1 + u * 0.8;
      ctx.strokeStyle = col; ctx.globalAlpha = a * Math.sin(u * Math.PI) * 0.85; ctx.lineWidth = 6; ctx.beginPath();
      for (let j = 0; j <= 6; j++) { const v = lerp(u, u1, j / 6), w = Math.sin(v * 12 + t * 6 + i) * 6; const px = x0 + ux * L * v + nx * (off * fan + w), py = y0 + uy * L * v + ny * (off * fan + w); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke(); } }
  ctx.restore();
}

/* ---------- quarto isométrico ---------- */
const PW = [2.2, 5.6], FW = [6.3, 2.2];  // boneco e ventilador (mundo)
function room(t, o = {}) {
  camOn(4, 4, 1.6, 1.05, 790);
  worldT();
  box(0, 0, -0.3, 8, 8, 0.3, '#8a4a28', { top: '#b0673c', edgeCol: 'rgba(255,220,180,0.15)' });
  box(0, -0.4, 0, 8, 0.4, 5.2, '#a8552c', { left: '#c96a3a', top: '#d98a5a', edgeCol: 'rgba(255,220,180,0.15)' });
  box(-0.4, -0.4, 0, 0.4, 8.4, 5.2, '#a8552c', { right: '#a14f28', top: '#d98a5a', edgeCol: 'rgba(255,220,180,0.15)' });
  // janela com sol forte (parede do fundo)
  face('L', 1.2, 0, 1.8, () => { ctx.fillStyle = '#ffd27a'; ctx.fillRect(0, -2.4, 2.6, 2.4); ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(1.7, -1.6, 0.45, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7a3a1a'; ctx.lineWidth = 0.12; ctx.strokeRect(0, -2.4, 2.6, 2.4); ctx.beginPath(); ctx.moveTo(1.3, -2.4); ctx.lineTo(1.3, 0); ctx.stroke(); });
  // tomada (parede da direita)
  face('R', 0, 4.4, 0.7, () => { ctx.fillStyle = '#f2ece4'; ctx.fillRect(0, -0.7, 0.7, 0.7); ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.arc(0.22, -0.35, 0.07, 0, 7); ctx.arc(0.48, -0.35, 0.07, 0, 7); ctx.fill(); });
  // mesinha do ventilador
  box(FW[0] - 0.8, FW[1] - 0.8, 0, 1.6, 1.6, 1.4, '#6e3a1e', { top: '#9a5a32', edgeCol: 'rgba(255,220,180,0.2)' });
  screenT();
  // fio do ventilador até a tomada
  const p0 = S(FW[0], FW[1], 1.4), p1 = S(0, 4.75, 0.35);
  ctx.save(); ctx.strokeStyle = '#2e1a10'; ctx.lineWidth = 4 * CAM.z; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.bezierCurveTo(p0[0] - 40, p0[1] + 120, p1[0] + 60, p1[1] + 200, p1[0], p1[1]); ctx.stroke(); ctx.restore();
  const fp = S(FW[0], FW[1], 1.4), pp = S(PW[0], PW[1], 0);
  return { fp, pp, sock: S(0, 4.75, 0.35) };
}
const FANS = 215, PUPS = 300;
function fanAt(r, t, on, alpha = 1) {
  const sp = clamp(on);
  return fan(r.fp[0], r.fp[1], FANS, t, (t * 22) * sp + t * 0.2 * (1 - sp), { on: sp > 0.5, speed: sp, alpha });
}

/* ================= CENA 1 ================= */
function scene1(t) {
  const r = room(t);
  const h = fanAt(r, t, 1);
  wind(h[0] - 10, h[1], r.pp[0] + 40, r.pp[1] - PUPS * 0.75, t, 0.9, '#e8f8ff');
  puppet(r.pp[0], r.pp[1], PUPS, t, { face: 'relief', drops: 1, vapor: 0.6 });
  const v1 = VOP('c_porque', 1);
  lbl('sensação de frio', 480, 400, eo(seg(t, 0.5, 0.9)) * (1 - seg(t, v1 - 0.2, v1)), { col: COL.ice });
  lbl('mas o ar não esfria?', 480, 400, eo(seg(t, v1, v1 + 0.3)), { col: '#fff' });
}

/* ================= CENA 2: não esfria o ar ================= */
function scene2(t) {
  const t0 = 6, tm = T('c_mesmo'), mm = VOP('c_mesmo', 1), tt = T('c_termo'), cm = VOP('c_termo', 1), te = T('c_empurra'), ee = VOP('c_empurra', 1);
  const r = room(t);
  const on = 1 - eio(seg(t, tt, tt + 0.5)) + eio(seg(t, cm - 0.4, cm));
  const h = fanAt(r, t, clamp(on));
  // termômetro na frente do ventilador (mesma altura sempre)
  const ta = eo(seg(t, tt - 0.2, tt + 0.3));
  const tx = r.pp[0] + 40, ty = r.pp[1] - 20;
  wind(h[0] - 10, h[1], tx, ty - 240, t, clamp(on) * (te > t ? 0.9 : 0), '#ffb27a');
  thermo(tx, ty, 300, 0.7, ta);
  if (ta > 0) { ctx.save(); ctx.globalAlpha = ta; ctx.setLineDash([8, 8]); ctx.strokeStyle = COL.ice; ctx.lineWidth = 3; const ly = ty - 20 - 260 * 0.7; ctx.beginPath(); ctx.moveTo(tx - 70, ly); ctx.lineTo(tx + 70, ly); ctx.stroke(); ctx.restore(); }
  const st = clamp(on) < 0.5 ? 'desligado' : 'ligado';
  card(tx, ty - 360, 230, 70, ta * (1 - seg(t, te - 0.2, te)), COL.accent, () => txt(st, 0, 2, 32, clamp(on) < 0.5 ? COL.muted : COL.ice, { w: 800 }));
  lbl('não deixa o ar mais gelado', 480, 400, eo(seg(t, mm - 0.1, mm + 0.3)) * (1 - seg(t, tt - 0.2, tt)), { col: '#fff', size: 38 });
  lbl('a temperatura continua a mesma', 480, 400, eo(seg(t, cm, cm + 0.3)) * (1 - seg(t, te - 0.2, te)), { col: COL.ice, size: 38 });
  // ar quente sendo só empurrado
  const ea = eo(seg(t, te - 0.1, te + 0.4));
  if (ea > 0) { for (let i = 0; i < 3; i++) { const y = 560 + i * 110, u = (t * 0.5 + i * 0.33) % 1; ctx.save(); ctx.globalAlpha = ea * Math.sin(u * Math.PI); arrow(lerp(700, 150, u) + 120, y, lerp(700, 150, u), y, 1, '#ff8a4c', 12); ctx.restore(); }
    lbl('ar quente', 330, 520, ea * (1 - seg(t, ee - 0.2, ee)), { size: 34, col: '#ffb27a' }); }
  lbl('só empurra o ar de um lugar pro outro', 480, 400, eo(seg(t, ee - 0.1, ee + 0.3)), { col: '#ffb27a', size: 34 });
}

/* ================= CENA 3: o suor ================= */
const SD = [[1.2, 1.6], [3.4, 1.0], [5.6, 1.8], [2.2, 3.6], [4.6, 3.4], [6.6, 3.9], [1.4, 5.0], [3.8, 5.2], [6.0, 5.6]];
function scene3(t) {
  const t0 = 20, tc = T('c_corpo'), ts = T('c_sua'), ss = VOP('c_sua', 1), te = T('c_evapora'), ev = VOP('c_evapora', 1), ta = T('c_assim'), aa = VOP('c_assim', 1);
  camOn(4, 3.4, -0.5, 1.15, 820);
  const cool = eio(seg(t, ta, aa + 0.8));
  const sk = mix('#e3a07a', '#b8cde0', cool * 0.6);
  worldT();
  box(0, 0, -2.2, 8, 7, 2.2, sk, { top: sk, left: shade(sk, -0.1), right: shade(sk, -0.3), edgeCol: 'rgba(255,255,255,0.2)' });
  face('L', 0, 7, -2.2, () => { const g = ctx.createLinearGradient(0, -2.2, 0, 0); g.addColorStop(0, shade(sk, -0.05)); g.addColorStop(0.4, '#e98b6c'); g.addColorStop(1, '#d06a50'); ctx.fillStyle = g; ctx.fillRect(0, -1.6, 8, 1.6); });
  face('T', 0, 0, 0, () => { ctx.fillStyle = 'rgba(120,60,40,0.18)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(rnd(i) * 8, rnd(i * 3.3) * 7, 0.05, 0, 7); ctx.fill(); } });
  screenT();
  // calor do corpo subindo (setas vermelhas)
  const heatA = eo(seg(t, t0 + 0.3, t0 + 0.8));
  // gotas de suor
  const grow = eback(clamp(seg(t, ss - 0.2, ss + 0.3))), evap = eio(seg(t, ev - 0.6, ev + 1.6)), vap = eo(seg(t, te + 0.2, te + 0.6));
  SD.forEach(([x, y], i) => {
    const p = S(x, y, 0), r = 26 * CAM.z * grow * (1 - 0.85 * evap) * (0.8 + 0.4 * rnd(i));
    ctx.save(); ctx.globalAlpha = 0.25 * grow; ctx.fillStyle = '#5a2a1a'; ctx.beginPath(); ctx.ellipse(p[0], p[1] + 2, r * 1.1, r * 0.45, 0, 0, 7); ctx.fill(); ctx.restore();
    sweat(p[0], p[1] - r * 0.1, r);
    if (vap > 0) { const u = (t * 0.6 + rnd(i * 5)) % 1, al = vap * Math.sin(u * Math.PI) * (1 - cool * 0.5);
      wisp(p[0], p[1] - 40 - u * 220, 90, t, al, i);
      ctx.save(); ctx.globalAlpha = al; arrow(p[0] + 16, p[1] - 20 - u * 220, p[0] + 16, p[1] - 70 - u * 220, 1, HEATC, 5); ctx.restore(); }
    if (heatA > 0 && t < ts) { const u = (t * 0.7 + rnd(i * 7)) % 1; ctx.save(); ctx.globalAlpha = heatA * Math.sin(u * Math.PI) * 0.8; arrow(p[0], p[1] + 30 - u * 60, p[0], p[1] - 10 - u * 60, 1, HEATC, 5); ctx.restore(); }
  });
  lbl('o seu próprio corpo', 480, 410, eo(seg(t, tc + 0.3, tc + 0.7)) * (1 - seg(t, ts - 0.2, ts)), { col: COL.ice });
  lbl('você sua', 480, 410, eo(seg(t, ss - 0.1, ss + 0.3)) * (1 - seg(t, te - 0.2, te)), { col: '#fff' });
  lbl('o suor evapora', 480, 410, eo(seg(t, te + 0.1, te + 0.5)) * (1 - seg(t, ev - 0.2, ev)), { col: COL.ice });
  lbl('e leva calor junto', 480, 410, eo(seg(t, ev - 0.1, ev + 0.3)) * (1 - seg(t, ta - 0.2, ta)), { col: '#ff8a7a' });
  lbl('o corpo se resfria', 480, 410, eo(seg(t, aa - 0.1, aa + 0.3)), { col: COL.ice });
}

/* ================= CENA 4: o cobertor invisível ================= */
function scene4(t) {
  const t0 = 36, tp = T('c_parado'), pv = VOP('c_parado', 1), tc = T('c_camada'), cc = VOP('c_camada', 1), tb = T('c_cobertor');
  const r = room(t);
  fanAt(r, t, 0, 0.75);
  const la = eo(seg(t, tc + 0.1, cc + 0.6));
  layer(r.pp[0], r.pp[1], PUPS, t, la);
  puppet(r.pp[0], r.pp[1], PUPS, t, { face: 'sweat', drops: 1, drip: true });
  if (la > 0) { // umidade dentro da camada
    ctx.save(); ctx.globalAlpha = la * 0.5; ctx.fillStyle = '#ffd0c0'; for (let i = 0; i < 18; i++) { const an = rnd(i) * 6.283, rr = PUPS * (0.3 + 0.12 * rnd(i * 3)); ctx.beginPath(); ctx.arc(r.pp[0] + Math.cos(an + t * 0.3) * rr * 0.75, r.pp[1] - PUPS * 0.6 + Math.sin(an + t * 0.3) * rr * 1.2, 3, 0, 7); ctx.fill(); } ctx.restore(); }
  const sa = eo(seg(t, tp + 0.1, tp + 0.5)) * (1 - seg(t, tc - 0.2, tc));
  lbl(pv < t ? 'o suor evapora devagar' : 'ar parado', 480, 400, sa, { col: '#fff', size: 40 });
  lbl(['camada fina de ar', 'quente e úmido'], 480, 420, eo(seg(t, cc - 0.1, cc + 0.3)) * (1 - seg(t, tb - 0.2, tb)), { col: '#ff9a7a', size: 40, subSize: 34, subCol: '#ffd0c0' });
  lbl('cobertor invisível', 480, 400, eo(seg(t, tb + 0.1, tb + 0.5)), { col: '#ff9a7a', size: 46 });
  // ar parado: setinhas paradas e "zzz"
  const za = eo(seg(t, tp + 0.2, tp + 0.6)) * (1 - seg(t, tc, tc + 0.4));
  if (za > 0) { ctx.save(); ctx.globalAlpha = za; for (let i = 0; i < 3; i++) txt('…', r.fp[0] - 160 - i * 40, r.fp[1] - 220 + Math.sin(t * 2 + i) * 4, 50, COL.muted, { w: 900 }); ctx.restore(); }
}

/* ================= CENA 5: o vento ================= */
function scene5(t) {
  const t0 = 54, tv = T('c_vento'), vv = VOP('c_vento', 1), te = T('c_empurra2'), ee = VOP('c_empurra2', 1), tq = T('c_quanto'), qq = VOP('c_quanto', 1), tf = T('c_frio');
  const r = room(t);
  const on = eio(seg(t, t0 + 0.1, tv + 0.6));
  const h = fanAt(r, t, on);
  const push = eio(seg(t, vv - 0.3, vv + 1.0));
  layer(r.pp[0], r.pp[1], PUPS, t, 1 - seg(t, ee, ee + 0.5) * 0, push);
  wind(h[0] - 10, h[1], r.pp[0] - 60, r.pp[1] - PUPS * 0.7, t, on * 0.95, '#e8f8ff', 8, 160);
  const evap = eio(seg(t, ee - 0.2, ee + 1.5)), cool = eio(seg(t, tq + 0.3, tf + 0.8));
  puppet(r.pp[0], r.pp[1], PUPS, t, { face: cool > 0.4 ? 'relief' : 'sweat', drops: 1, evap, vapor: eo(seg(t, ee - 0.3, ee + 0.2)) * (1 - seg(t, tf + 0.5, tf + 1.5) * 0.7), cool });
  // calor saindo do corpo
  const ha = eo(seg(t, qq - 0.2, qq + 0.2));
  if (ha > 0) for (let i = 0; i < 5; i++) { const u = (t * 0.8 + i * 0.2) % 1, x = r.pp[0] + (i - 2) * 45; ctx.save(); ctx.globalAlpha = ha * Math.sin(u * Math.PI); arrow(x, r.pp[1] - PUPS * 0.8 - u * 120, x - 30, r.pp[1] - PUPS * 1.05 - u * 120, 1, HEATC, 6); ctx.restore(); }
  lbl('tira o cobertor do caminho', 480, 400, eo(seg(t, vv - 0.1, vv + 0.3)) * (1 - seg(t, te - 0.2, te)), { col: COL.ice, size: 40 });
  lbl('o suor evapora bem mais rápido', 480, 400, eo(seg(t, ee - 0.1, ee + 0.3)) * (1 - seg(t, tq - 0.2, tq)), { col: COL.ice, size: 38 });
  lbl('mais calor sai do corpo', 480, 400, eo(seg(t, qq - 0.1, qq + 0.3)) * (1 - seg(t, tf - 0.2, tf)), { col: '#ff8a7a', size: 40 });
  const fa = eo(seg(t, tf, tf + 0.4));
  lbl('mais frio você sente', 480, 400, fa, { col: COL.ice, size: 44 });
  if (fa > 0) sparkles(r.pp[0], r.pp[1] - PUPS * 0.6, 170, t, fa, COL.ice);
}

/* ================= CENA 6: quarto vazio ================= */
function scene6(t) {
  const t0 = 72, tv = T('c_vazio'), vv = VOP('c_vazio', 1), tn = T('c_ninguem'), nn = VOP('c_ninguem', 1), tg = T('c_gasta');
  const r = room(t);
  const h = fanAt(r, t, 1);
  wind(h[0] - 10, h[1], r.pp[0] - 60, r.pp[1] - PUPS * 0.7, t, 0.6, '#ffd2b0', 7, 150);
  // contador de energia na tomada
  const ca = eo(seg(t, t0 + 0.4, t0 + 0.9)), val = Math.floor(Math.max(0, t - t0) * 9.3 + (t > tg ? (t - tg) * 25 : 0));
  card(r.sock[0] + 150, r.sock[1] - 170, 250, 120, ca, '#ffcc33', () => {
    ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.moveTo(-90, -30); ctx.lineTo(-108, 6); ctx.lineTo(-96, 6); ctx.lineTo(-104, 34); ctx.lineTo(-80, -6); ctx.lineTo(-92, -6); ctx.closePath(); ctx.fill();
    txt(String(val).padStart(4, '0'), 22, -8, 52, '#ffcc33', { w: 900, ls: 3 }); txt('energia', 22, 36, 24, COL.muted, { w: 700 }); });
  if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(r.sock[0] + 10, r.sock[1] - 20); ctx.lineTo(r.sock[0] + 60, r.sock[1] - 110); ctx.stroke(); ctx.restore(); }
  lbl('quarto vazio', 480, 400, eo(seg(t, vv - 0.1, vv + 0.3)) * (1 - seg(t, tn - 0.2, tn)), { col: '#fff' });
  const na = eo(seg(t, nn - 0.1, nn + 0.3)) * (1 - seg(t, tg - 0.2, tg));
  lbl('não tem suor pra evaporar', 480, 400, na, { col: COL.ice, size: 40 });
  if (na > 0) { ctx.save(); ctx.globalAlpha = na; sweat(r.pp[0] + 20, r.pp[1] - 120, 30); xmark(r.pp[0] + 20, r.pp[1] - 135, 46, COL.red, 10, seg(t, nn, nn + 0.4)); ctx.restore(); }
  lbl('só gasta energia', 480, 400, eo(seg(t, tg + 0.1, tg + 0.5)), { col: '#ffcc33', size: 46 });
}

/* ================= CENA 7: fechamento ================= */
function scene7(t) {
  const t0 = 84, to = T('c_ouseja'), oo = VOP('c_ouseja', 1), tv = T('c_voce'), tc = T('c_comenta'), cv = VOP('c_comenta', 1);
  const r = room(t);
  const h = fanAt(r, t, 1);
  wind(h[0] - 10, h[1], r.pp[0] + 40, r.pp[1] - PUPS * 0.75, t, 0.85, '#e8f8ff');
  puppet(r.pp[0], r.pp[1], PUPS, t, { face: 'relief', cool: 0.5, relax: true });
  const qa = eo(seg(t, oo - 0.1, oo + 0.3)) * (1 - seg(t, tv - 0.2, tv));
  lbl('não esfria o quarto', 480, 400, qa, { col: '#fff' });
  const va = eo(seg(t, tv, tv + 0.3)) * (1 - seg(t, tc - 0.2, tc));
  lbl('esfria você', 480, 400, va, { col: COL.ice, size: 50 });
  if (va > 0) sparkles(r.pp[0], r.pp[1] - PUPS * 0.6, 170, t, va, COL.ice);
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) {
    const on = t > cv - 0.1, pr = seg(t, cv - 0.2, cv);
    ctx.save(); ctx.translate(480, 430); const kk = eback(b) * (1 - 0.08 * Math.sin(pr * Math.PI)); ctx.scale(kk, kk);
    rrect(-190, -60, 380, 120, 60); ctx.fillStyle = on ? '#2e1206' : COL.accent; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; ctx.stroke();
    if (on) { check(-132, 0, 20, COL.accent, 9); txt('SEGUINDO', 22, 3, 42, COL.accent, { w: 900, ls: 1 }); }
    else { ctx.fillStyle = '#2e1206'; ctx.fillRect(-128, -6, 44, 12); ctx.fillRect(-112, -22, 12, 44); txt('SEGUIR', 30, 3, 48, '#2e1206', { w: 900, ls: 2 }); }
    const hm = 1 - eo(seg(t, tc + 0.3, cv - 0.2)), hx = 120 + 40 * hm, hy = 50 + 40 * hm - 10 * pr;
    ctx.globalAlpha *= seg(t, tc + 0.3, tc + 0.6); ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(hx + 30, hy + 55, 34, 40, -0.3, 0, 7); ctx.fill(); rrect(hx - 4, hy, 22, 60, 11); ctx.fill();
    ctx.restore();
    sparkles(480, 430, 230, t, seg(t, cv, cv + 0.4));
  }
}

/* ---------- títulos ---------- */
const TITLES = [['NÃO ESFRIA O AR', 's2'], ['O SUOR', 's3'], ['O COBERTOR INVISÍVEL', 's4'], ['O VENTO', 's5'], ['O QUARTO VAZIO', 's6']];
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
const SCN = { s1: scene1, s2: scene2, s3: scene3, s4: scene4, s5: scene5, s6: scene6, s7: scene7 };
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
  g.addColorStop(0, '#8a3a12'); g.addColorStop(0.55, '#5a220a'); g.addColorStop(1, '#2a0e03');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function VOP(id, part) {
  if (!HAS_VO) return T(id);
  const ps = VO.cues.filter(c => c.id === id);
  const p = ps[Math.min(part, ps.length - 1)];
  return warp(p.start);
}
