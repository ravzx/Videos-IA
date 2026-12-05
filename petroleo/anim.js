'use strict';
/* ================================================================
   "Como tiram petróleo do pré-sal?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#ff8c2e', text: '#f4f6f8', muted: '#9fb0c6', red: '#ff5a5a', green: '#5fe39a', blue: '#4aa3ff',
  water: '#1e6aa8', rock: '#6a5844', salt: '#e2e8ee', oilrock: '#2c2119', oil: '#e0782a', steel: '#c9d1da', hull: '#3d4757', dim: '#13243b',
};

const cv = document.getElementById('c');
let ctx = cv.getContext('2d');
const MAIN = ctx;

/* ---------------- helpers ---------------- */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eo = u => 1 - Math.pow(1 - u, 3);
const eback = u => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const win = (t, a, b, c, d) => (t <= a || t >= d) ? 0 : t < b ? eio(seg(t, a, b)) : t <= c ? 1 : 1 - eio(seg(t, c, d));
const T = id => CUE[id].start;
const TE = id => CUE[id].end;
function hex2rgb(h) {
  if (h[0] !== '#') { const m = h.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2]]; }
  h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function rgbStr(c, a = 1) { return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function shade(h, f) {
  const c = hex2rgb(h);
  return rgbStr(c.map(v => f >= 0 ? v + (255 - v) * f : v * (1 + f)));
}
function rgba(h, a) { return rgbStr(hex2rgb(h), a); }
function mix(h1, h2, u) {
  const a = hex2rgb(h1), b = hex2rgb(h2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], u)).toString(16).padStart(2, '0')).join('');
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------------- projeção / câmera ---------------- */
function P(x, y, z = 0) { return [(x - y) * C30 * U, (x + y) * 0.5 * U - z * U]; }
const CAM = { px: 0, py: 0, z: 1, fx: BASE_FX, fy: BASE_FY };
function toScreen(x, y, z = 0) {
  const [a, b] = P(x, y, z);
  return [(a - CAM.px) * CAM.z + CAM.fx, (b - CAM.py) * CAM.z + CAM.fy];
}
function projToScreen(a, b) { return [(a - CAM.px) * CAM.z + CAM.fx, (b - CAM.py) * CAM.z + CAM.fy]; }
function worldT() { ctx.setTransform(CAM.z, 0, 0, CAM.z, CAM.fx - CAM.px * CAM.z, CAM.fy - CAM.py * CAM.z); }
function screenT() { ctx.setTransform(1, 0, 0, 1, 0, 0); }

/* ---------------- primitivas ---------------- */
function path(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
function poly(pts, fill, stroke, lw) {
  path(pts);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
}
function rrect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function box(x, y, z, w, d, h, col, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.004) return;
  ctx.save(); ctx.globalAlpha *= a;
  const t1 = P(x, y, z + h), t2 = P(x + w, y, z + h), t3 = P(x + w, y + d, z + h), t4 = P(x, y + d, z + h);
  const b2 = P(x + w, y, z), b3 = P(x + w, y + d, z), b4 = P(x, y + d, z);
  poly([b4, b3, t3, t4], o.left || shade(col, -0.1));
  poly([b3, b2, t2, t3], o.right || shade(col, -0.35));
  poly([t1, t2, t3, t4], o.top || shade(col, 0.12));
  if (o.edge !== false) {
    ctx.strokeStyle = o.edgeCol || 'rgba(255,255,255,0.22)'; ctx.lineWidth = o.lw || 0.7; ctx.lineJoin = 'round';
    path([t1, t2, t3, t4]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(t3[0], t3[1]); ctx.lineTo(b3[0], b3[1]); ctx.stroke();
  }
  ctx.restore();
}
// Transforma para uma face. 'L' = face y=const (u:+x), 'R' = face x=const (u:-y), 'T' = topo (u:+x, v:+y)
function face(kind, x, y, z, fn) {
  ctx.save();
  const o = P(x, y, z);
  if (kind === 'L') ctx.transform(C30 * U, 0.5 * U, 0, U, o[0], o[1]);
  else if (kind === 'R') ctx.transform(C30 * U, -0.5 * U, 0, U, o[0], o[1]);
  else ctx.transform(C30 * U, 0.5 * U, -C30 * U, 0.5 * U, o[0], o[1]);
  fn(); ctx.restore();
}
function faceText(kind, x, y, z, text, u, v, size, color, weight = 800) {
  face(kind, x, y, z, () => {
    ctx.scale(0.01, 0.01);
    ctx.font = `${weight} ${size * 100}px ${FONT}`; ctx.fillStyle = color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, u * 100, v * 100);
  });
}
function faceRect(kind, x, y, z, u, v, w, h, fill) {
  face(kind, x, y, z, () => { ctx.fillStyle = fill; ctx.fillRect(u, v, w, h); });
}
function ellipse(x, y, rx, ry, fill) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }

/* ---------------- texto (tela) ---------------- */
function txt(s, x, y, size, col, o = {}) {
  ctx.save();
  ctx.globalAlpha *= (o.alpha ?? 1);
  ctx.font = `${o.w || 800} ${size}px ${FONT}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.ls) ctx.letterSpacing = o.ls + 'px';
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowB || 18; }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
  ctx.restore();
}
function measure(s, size, w = 800) { ctx.save(); ctx.font = `${w} ${size}px ${FONT}`; const m = ctx.measureText(s).width; ctx.restore(); return m; }

// Etiqueta: pílula com borda colorida, ponta embaixo apontando pro alvo (x,y)
function pill(lines, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const size = o.size || 40, sub = o.subSize || Math.round(size * 0.72);
  if (typeof lines === 'string') lines = [lines];
  const sizes = lines.map((l, i) => i === 0 ? size : sub);
  const ws = lines.map((l, i) => measure(l, sizes[i], i === 0 ? 800 : 600));
  const padX = 24, padY = 14, gap = 6;
  const bw = Math.max(...ws) + padX * 2;
  const bh = sizes.reduce((s, v) => s + v * 1.12, 0) + gap * (lines.length - 1) + padY * 2;
  const tail = o.tail === false ? 0 : 16;
  let cx = x, by = y - tail;              // by = borda de baixo da caixa
  cx = clamp(cx, SAFE.x0 + bw / 2, SAFE.x1 - bw / 2);
  by = clamp(by, SAFE.y0 + bh, SAFE.y1);
  ctx.save(); ctx.globalAlpha *= a;
  const s = o.pop ?? 1;
  ctx.translate(cx, by); ctx.scale(s, s); ctx.translate(-cx, -by);
  rrect(cx - bw / 2, by - bh, bw, bh, 18);
  ctx.fillStyle = o.bg || 'rgba(6,16,34,0.93)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = o.border || COL.accent; ctx.stroke();
  if (tail && Math.abs(cx - x) < bw / 2 - 20) {
    ctx.beginPath(); ctx.moveTo(x - 13, by - 1.5); ctx.lineTo(x, by + tail - 2); ctx.lineTo(x + 13, by - 1.5); ctx.closePath();
    ctx.fillStyle = o.border || COL.accent; ctx.fill();
  }
  let yy = by - bh + padY;
  lines.forEach((l, i) => {
    const sz = sizes[i];
    txt(l, cx, yy + sz * 0.56, sz, i === 0 ? (o.col || COL.text) : (o.subCol || COL.muted), { w: i === 0 ? 800 : 600 });
    yy += sz * 1.12 + gap;
  });
  ctx.restore();
}
// etiqueta presa a um ponto do mundo
function wpill(lines, wx, wy, wz, o = {}) {
  const [sx, sy] = toScreen(wx, wy, wz);
  const m = 160;
  const inside = sx > SAFE.x0 - m && sx < SAFE.x1 + m && sy > SAFE.y0 - m && sy < SAFE.y1 + m;
  if (!inside) return;
  pill(lines, sx, sy - 6, o);
}

/* ---------------- trajetórias com keyframes ---------------- */
function makePath(keys) {
  const norm = k => ({ p: k.p, s: k.s ?? 1, v: k.v ?? 1 });
  return t => {
    if (t <= keys[0].t) return norm(keys[0]);
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b.t) {
        const u = eio(seg(t, a.t, b.t));
        const arc = (b.arc || 0) * Math.sin(Math.PI * u);
        return {
          p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u) + arc],
          s: lerp(a.s ?? 1, b.s ?? 1, u), v: lerp(a.v ?? 1, b.v ?? 1, u),
        };
      }
    }
    return norm(keys[keys.length - 1]);
  };
}
const K = (t, x, y, z, o = {}) => ({ t, p: [x, y, z], ...o });

/* geografia (lon, lat) */
const BR = [[-73.9, -7.4], [-73, -9.4], [-70.5, -11], [-69.5, -10.9], [-66.6, -9.9], [-65.3, -10.9], [-64.3, -12.5], [-61, -13.5], [-60, -15.1], [-58.2, -16.3], [-58.3, -17.5], [-57.5, -18.2], [-58, -20], [-57.8, -22.1], [-55.6, -22.6], [-54.6, -25.6], [-53.6, -26.2], [-53.8, -27.2], [-55.8, -28.2], [-57.6, -30.2], [-56, -30.9], [-53.4, -33.7], [-52, -32.2], [-50.5, -30], [-48.6, -28.2], [-48.4, -26], [-46.5, -24], [-44, -23], [-41.9, -22.9], [-41, -21.6], [-39.7, -19.5], [-39, -17.5], [-39, -14], [-38.5, -13], [-37, -11], [-35.2, -9], [-34.8, -7.1], [-35.2, -5.4], [-37.5, -4.7], [-40, -2.9], [-43.5, -2.4], [-44.3, -2.5], [-47, -0.7], [-48.5, -1], [-50, -0.3], [-50.5, 1.8], [-51.2, 4], [-51.6, 4.4], [-52.9, 2.2], [-54, 2.3], [-56, 1.9], [-58, 1.6], [-59.6, 1.7], [-59.8, 2.9], [-60, 4.5], [-60.7, 5.2], [-62, 4], [-63, 3.9], [-64.6, 4.1], [-64, 2.2], [-66.8, 1.2], [-67.3, 2], [-69.8, 1.1], [-69.5, -1], [-69.9, -4.2], [-72.9, -5.2]];
const SAM = [[-78, 8], [-60, 10], [-50, 0], [-35, -6], [-39, -14], [-48, -26], [-58, -34], [-62, -40], [-66, -48], [-70, -54], [-75, -50], [-72, -35], [-71, -20], [-76, -14], [-81, -5], [-80, 1]];
const AFR = [[-17, 15], [-17, 21], [-10, 30], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [27, -34], [18, -35], [12, -17], [13, -5], [8, 4], [-8, 5], [-13, 8]];
/* ================================================================
   Cenas — "Como tiram petróleo do pré-sal?"
   ================================================================ */
const FX = 480, FY = 740;   // centro do palco (área segura)
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
const CZ = 0.9, CFY = 725; // vista inteira do bloco
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }

/* ---------- mundo: o corte do mar (bloco isométrico) ---------- */
const SL = { w: 11, d: 4 };
const Z = { sea: 15, bed: 10.71, rock: 8.3, salt: 3.5, bot: 0 };   // 2 mil m de 7 mil m = 2/7 da altura
const DIM = '#16273f';
// desenha no plano da face da frente (y = SL.d): u = x, v = profundidade (Z.sea - z)
function front(fn) { face('L', 0, SL.d, Z.sea, fn); }
function rightF(fn) { face('R', SL.w, SL.d, Z.sea, fn); }    // u = SL.d - y
function column(o = {}) {
  const r = o.rev || {}, rv = k => r[k] ?? 1;
  worldT();
  const lay = (z0, z1, col, k) => box(0, 0, z0, SL.w, SL.d, z1 - z0, mix(DIM, col, rv(k)), { edgeCol: 'rgba(255,255,255,0.14)' });
  lay(Z.bot, Z.salt, COL.oilrock, 'oil');
  // gotas de petróleo presas na rocha
  const ao = rv('oil');
  if (ao > 0) {
    ctx.save(); ctx.globalAlpha *= ao;
    front(() => { for (let i = 0; i < 70; i++) { const u = 0.2 + rnd(i) * (SL.w - 0.4), v = Z.sea - Z.salt + 0.25 + rnd(i + 9) * (Z.salt - 0.5); ellipse(u, v, 0.09 + rnd(i + 3) * 0.12, 0.06 + rnd(i + 5) * 0.06, rgba(COL.oil, 0.5 + rnd(i + 7) * 0.4)); } });
    rightF(() => { for (let i = 0; i < 26; i++) { const u = 0.15 + rnd(i + 40) * (SL.d - 0.3), v = Z.sea - Z.salt + 0.25 + rnd(i + 49) * (Z.salt - 0.5); ellipse(u, v, 0.07 + rnd(i + 43) * 0.1, 0.05 + rnd(i + 45) * 0.05, rgba(COL.oil, 0.35 + rnd(i + 47) * 0.3)); } });
    ctx.restore();
  }
  lay(Z.salt, Z.rock, COL.salt, 'salt');
  const as = rv('salt');
  if (as > 0) { ctx.save(); ctx.globalAlpha *= as * 0.5; front(() => { ctx.strokeStyle = 'rgba(120,140,160,0.5)'; ctx.lineWidth = 0.03; for (let i = 1; i < 8; i++) { const v = Z.sea - Z.rock + i * 0.6; ctx.beginPath(); for (let u = 0; u <= SL.w; u += 0.5) ctx.lineTo(u, v + Math.sin(u * 1.3 + i) * 0.06); ctx.stroke(); } }); ctx.restore(); }
  lay(Z.rock, Z.bed, COL.rock, 'rock');
  const ar = rv('rock');
  if (ar > 0) { ctx.save(); ctx.globalAlpha *= ar * 0.7; front(() => { for (let i = 0; i < 40; i++) { const u = rnd(i + 70) * SL.w, v = Z.sea - Z.bed + 0.2 + rnd(i + 80) * (Z.bed - Z.rock - 0.4); ellipse(u, v, 0.18, 0.08, 'rgba(40,30,22,0.55)'); } }); ctx.restore(); }
  // água
  const aw = rv('water');
  box(0, 0, Z.bed, SL.w, SL.d, Z.sea - Z.bed, mix(DIM, COL.water, aw), {
    left: mix(DIM, '#1a5f99', aw), right: mix(DIM, '#14497a', aw), top: mix(DIM, '#2f86c7', aw), edgeCol: 'rgba(160,220,255,0.35)' });
  if (aw > 0) { // luz entrando na água
    ctx.save(); ctx.globalAlpha *= aw;
    front(() => { const g = ctx.createLinearGradient(0, 0, 0, Z.sea - Z.bed); g.addColorStop(0, 'rgba(140,210,255,0.28)'); g.addColorStop(1, 'rgba(0,10,30,0.25)'); ctx.fillStyle = g; ctx.fillRect(0, 0, SL.w, Z.sea - Z.bed); });
    ctx.restore();
  }
  waves(0, 0, Z.sea, SL.w, SL.d, o.t || 0, aw);
}
function waves(x, y, z, w, d, t, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a * 0.55;
  face('T', x, y, z, () => {
    ctx.strokeStyle = 'rgba(200,235,255,0.55)'; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
    for (let i = 0; i < Math.floor(w * d / 6); i++) {
      const u = rnd(i + 200) * (w - 1.2) + 0.2 + ((t * 0.25 + rnd(i)) % 1) * 0.6, v = rnd(i + 300) * (d - 0.4) + 0.2;
      ctx.beginPath(); ctx.moveTo(u, v); ctx.quadraticCurveTo(u + 0.25, v - 0.12, u + 0.5, v); ctx.stroke();
    }
  });
  ctx.restore();
}
// régua de profundidade, ao lado esquerdo do bloco
function ruler(a, mark, shown) {
  if (a <= 0) return;
  const at = z => { const s = toScreen(0, SL.d, z); return [s[0] - 44, s[1]]; };
  const [x0, y0] = at(Z.sea), [, y1] = at(Z.bot);
  screenT(); ctx.save(); ctx.globalAlpha *= a;
  ctx.strokeStyle = 'rgba(200,215,235,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.stroke();
  for (let i = 0; i <= 14; i++) { const y = lerp(y0, y1, i / 14); ctx.beginPath(); ctx.moveTo(x0 - 8, y); ctx.lineTo(x0, y); ctx.stroke(); }
  const ticks = [[Z.sea, 'superfície', 1], [Z.bed, '2 mil m', shown.bed], [Z.bot, '7 mil m', shown.bot]];
  for (const [z, s, al] of ticks) {
    if (!al) continue; const y = at(z)[1];
    ctx.save(); ctx.globalAlpha *= al; ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 - 18, y); ctx.lineTo(x0 + 6, y); ctx.stroke();
    txt(s, x0 - 26, y, z === Z.sea ? 26 : 32, z === Z.sea ? COL.muted : '#fff', { align: 'right', w: 800 }); ctx.restore();
  }
  if (mark != null) { const y = at(mark)[1]; ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.moveTo(x0 + 4, y); ctx.lineTo(x0 + 26, y - 13); ctx.lineTo(x0 + 26, y + 13); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
// etiqueta com linha-guia saindo do bloco pra direita
function tag(label, wx, wy, wz, tx, a, col = '#fff', sub) {
  if (a <= 0) return;
  const [sx, sy] = toScreen(wx, wy, wz);
  screenT(); ctx.save(); ctx.globalAlpha *= a;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx - 12, sy); ctx.stroke();
  ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  txt(label, tx, sy - (sub ? 14 : 0), 36, col, { align: 'left', w: 800 });
  if (sub) txt(sub, tx, sy + 22, 26, COL.muted, { align: 'left', w: 600 });
  ctx.restore();
}
function colTags(a, act = {}) {
  const tx = 730, k = n => a * (act[n] ?? 1);
  tag('água', SL.w, SL.d / 2, (Z.sea + Z.bed) / 2, tx, k('water'), '#9fd4ff');
  tag('rocha', SL.w, SL.d / 2, (Z.bed + Z.rock) / 2, tx, k('rock'), '#d8c2a6');
  tag('sal', SL.w, SL.d / 2, (Z.rock + Z.salt) / 2, tx, k('salt'), '#ffffff', act.saltSub);
  tag('petróleo', SL.w, SL.d / 2, Z.salt / 2, tx, k('oil'), COL.accent);
}

/* ---------- objetos ---------- */
function lattice(x, y, z, h, b, col = '#d6dde5', lw = 0.05) { // torre treliçada
  const top = b * 0.28, c = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const pt = (i, f) => { const s = lerp(b, top, f), o = (b - s) / 2; return P(x + o + c[i][0] * s, y + o + c[i][1] * s, z + h * f); };
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  for (const i of [0, 1, 3]) { ctx.beginPath(); const a = pt(i, 0), q = pt(i, 1); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  const n = 6;
  for (let k = 0; k <= n; k++) for (const [i, j] of [[0, 1], [3, 0]]) {
    const a = pt(i, k / n), q = pt(j, k / n); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    if (k < n) { const q2 = pt(j, (k + 1) / n); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke(); }
  }
  ctx.restore();
}
function flame(x, y, s, t) { // em coordenadas da tela atual
  const f = 1 + 0.12 * Math.sin(t * 17) + 0.08 * Math.sin(t * 29);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s * f);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-0.55, -0.3, -0.35, -0.9, 0, -1.4); ctx.bezierCurveTo(0.35, -0.9, 0.55, -0.3, 0, 0);
  ctx.fillStyle = '#ff7a1f'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-0.28, -0.2, -0.18, -0.6, 0, -0.9); ctx.bezierCurveTo(0.18, -0.6, 0.28, -0.2, 0, 0);
  ctx.fillStyle = '#ffd36b'; ctx.fill(); ctx.restore();
}
// plataforma fixa no mar (cenas 1 e 8)
function platform(cx, cy, t) {
  const z0 = Z.sea, x = cx - 1.6, y = cy - 1.3;
  for (const [a, b] of [[0, 0], [2.6, 0], [0, 2.1], [2.6, 2.1]]) box(x + a + 0.1, y + b + 0.1, z0, 0.5, 0.5, 1.6, '#e0a23a');
  box(x - 0.2, y - 0.2, z0 + 1.6, 3.6, 3.0, 0.45, '#c4ccd6');
  box(x + 2.0, y + 0.0, z0 + 2.05, 1.2, 1.4, 0.9, '#e7ebef');           // módulo
  box(x + 0.0, y + 1.7, z0 + 2.05, 1.5, 1.0, 0.6, '#8fa0b4');
  box(x + 2.0, y + 1.7, z0 + 2.05, 1.2, 1.0, 1.3, '#f1f3f5');           // acomodação
  face('T', x + 2.0, y + 1.7, z0 + 3.36, () => { ctx.strokeStyle = COL.accent; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.arc(0.6, 0.5, 0.38, 0, 7); ctx.stroke(); });
  lattice(x + 0.2, y + 0.1, z0 + 2.05, 3.6, 1.2);
  // queimador (flare)
  const a = P(x - 0.2, y + 0.3, z0 + 2.0), b = P(x - 1.6, y - 0.6, z0 + 3.4);
  ctx.strokeStyle = '#d6dde5'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  flame(b[0], b[1], 18, t);
}
function bubbles(a, t, seed = 1) {
  if (a <= 0) return;
  screenT(); ctx.save(); ctx.globalAlpha *= a;
  for (let i = 0; i < 40; i++) {
    const sp = 120 + rnd(i + seed) * 220, x = 120 + rnd(i * 3 + seed) * 760 + Math.sin(t * 2 + i) * 10;
    const y = 1250 - ((t * sp + rnd(i * 7 + seed) * 1100) % 1100);
    ctx.beginPath(); ctx.arc(x, y, 4 + rnd(i * 5) * 9, 0, 7); ctx.strokeStyle = 'rgba(190,230,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/* ---------- mapa inclinado (lon, lat) ---------- */
function mproj(M, lon, lat) { return [M.cx + (lon - M.lonC) * M.k, M.cy + (M.latC - lat) * M.k * 0.72]; }
function mpoly(M, pts, top, side, ext, stroke) {
  const pp = pts.map(p => mproj(M, p[0], p[1]));
  for (let e = ext; e > 0; e -= 2) { path(pp.map(p => [p[0], p[1] + e])); ctx.fillStyle = side; ctx.fill(); }
  path(pp); ctx.fillStyle = top; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
const PRESAL = [[-39.4, -19.9], [-40.6, -21.8], [-41.8, -23.3], [-44, -23.6], [-46.3, -24.6], [-48, -26.5], [-47.2, -28.2], [-44, -26.8], [-40.3, -24.8], [-38.3, -22.2], [-37.9, -19.9]];

/* ================= CENA 1: plataforma, câmera mergulha ================= */
function seaView(t, dive) { // dive 0 = plataforma, 1 = fundo do mar
  const u = eio(dive);
  camOn(5.5, lerp(2, SL.d, u), lerp(16.9, 11.6, u), lerp(1.75, 2.3, u));
  column({ rev: { water: 1, rock: 0.35, salt: 0, oil: 0 }, t });
  platform(5.5, 2, t);
  // tubos descendo pela face da frente
  front(() => { ctx.strokeStyle = 'rgba(230,236,242,0.55)'; ctx.lineWidth = 0.08; for (const uu of [4.6, 6.4]) { ctx.beginPath(); ctx.moveTo(uu, 0); ctx.lineTo(uu, Z.sea - Z.bed); ctx.stroke(); } });
  screenT();
  // escurece ao descer
  ctx.fillStyle = `rgba(3,14,34,${0.45 * u})`; ctx.fillRect(0, 0, W, H);
  bubbles(seg(dive, 0.05, 0.4) * (1 - seg(dive, 0.95, 1) * 0.3), t);
}
function scene1(t) {
  seaView(t, seg(t, 2.6, 5.8));
}

/* ================= CENA 2: onde fica ================= */
function scene2(t) {
  const tc = T('c_agua') - 0.5;                     // troca do mapa pro corte
  const xm = eio(seg(t, tc, tc + 0.8));
  if (xm < 1) {
    const z = 1 + 1.6 * eio(seg(t, tc - 0.3, tc + 0.8));
    const M = { cx: 480, cy: 700, k: 11 * z, lonC: -52 + 8.5 * eio(seg(t, tc - 0.3, tc + 0.8)), latC: -14 - 9 * eio(seg(t, tc - 0.3, tc + 0.8)) };
    ctx.save(); ctx.globalAlpha = (1 - xm) * eo(seg(t, 6, 6.6));
    mpoly(M, SAM, '#1b2c44', '#0d1828', 10);
    mpoly(M, BR, '#2d4a6e', '#152843', 14, 'rgba(255,255,255,0.25)');
    const hl = eo(seg(t, VOP('c_sudeste', 0) + 0.4, VOP('c_sudeste', 0) + 1.0));
    if (hl > 0) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 5);
      ctx.save(); ctx.globalAlpha *= hl;
      const pp = PRESAL.map(p => mproj(M, p[0], p[1]));
      path(pp); ctx.fillStyle = rgba(COL.accent, 0.85 * pulse); ctx.fill(); ctx.strokeStyle = '#ffd2a8'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      const [px, py] = mproj(M, -43, -24.5);
      pill(['pré-sal', 'fundo do mar'], px, py - 30, { alpha: hl * (1 - seg(t, tc - 0.4, tc)), pop: eback(hl), size: 42 });
    }
    const se = eo(seg(t, VOP('c_sudeste', 1), VOP('c_sudeste', 1) + 0.5));
    if (se > 0) {
      const [sx, sy] = mproj(M, -45, -20);
      ctx.save(); ctx.globalAlpha *= se * (1 - seg(t, tc - 0.4, tc));
      txt('SUDESTE', sx - 10, sy, 30, '#fff', { w: 900, ls: 2 }); ctx.restore();
    }
    ctx.restore();
  }
  if (xm > 0) {
    ctx.save(); ctx.globalAlpha = xm;
    camOn(5.5, 2, 7.5, lerp(1.15, CZ, eio(seg(t, tc, tc + 1.2))), CFY);
    const rv = {
      water: eo(seg(t, tc + 0.2, tc + 1)), rock: eo(seg(t, VOP('c_camadas', 0) + 0.3, VOP('c_camadas', 0) + 0.9)),
      salt: eo(seg(t, VOP('c_camadas', 1) + 0.3, VOP('c_camadas', 1) + 0.9)), oil: eo(seg(t, T('c_embaixo') + 0.3, T('c_embaixo') + 1)),
    };
    column({ rev: rv, t });
    const m1 = eio(seg(t, T('c_agua') + 0.2, T('c_agua') + 1.6)), m2 = eio(seg(t, VOP('c_embaixo', 1) - 0.3, VOP('c_embaixo', 1) + 1.4));
    ruler(eo(seg(t, tc + 0.4, tc + 1)), lerp(lerp(Z.sea, Z.bed, m1), Z.bot, m2), { bed: eo(seg(m1, 0.8, 1)), bot: eo(seg(m2, 0.8, 1)) });
    colTags(1, { water: rv.water, rock: rv.rock, salt: rv.salt, oil: rv.oil, saltSub: 'camada grossa' });
    ctx.restore();
  }
}

/* ================= CENA 3: por que tem sal ================= */
const AF_A = [8, 4], AF_A2 = [-27, -2.5], AF_ROT = -46 * Math.PI / 180;
function afr(p, sep) { // África voltando à posição atual (sep = 1)
  const th = AF_ROT * (1 - sep), dx = p[0] - AF_A[0], dy = p[1] - AF_A[1];
  const c = Math.cos(th), s = Math.sin(th);
  return [AF_A[0] + c * dx - s * dy + (AF_A2[0] - AF_A[0]) * (1 - sep), AF_A[1] + s * dx + c * dy + (AF_A2[1] - AF_A[1]) * (1 - sep)];
}
function scene3(t) {
  const tb = VOP('c_evapora', 0) - 0.35, xb = eio(seg(t, tb, tb + 0.7));
  if (xb < 1) {
    ctx.save(); ctx.globalAlpha = 1 - xb;
    const M = { cx: 470, cy: 760, k: 5.4, lonC: -16, latC: -10 };
    const sep = eio(seg(t, VOP('c_100m', 1) - 0.2, VOP('c_100m', 1) + 2.6));
    // oceano entrando no meio
    mpoly(M, SAM, '#4a5d74', '#25344a', 12, 'rgba(255,255,255,0.25)');
    mpoly(M, AFR.map(p => afr(p, sep)), '#5a5f6a', '#2c313b', 12, 'rgba(255,255,255,0.25)');
    if (sep > 0.05) { // ondas no mar que se abre
      ctx.save(); ctx.globalAlpha *= seg(sep, 0.05, 0.5); ctx.strokeStyle = 'rgba(120,200,255,0.6)'; ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) { const [x, y] = mproj(M, -24 + i * 1.5 + (rnd(i) - 0.5) * 4, -4 - i * 5.2); const o = Math.sin(t * 3 + i) * 4;
        ctx.beginPath(); ctx.moveTo(x - 18 + o, y); ctx.quadraticCurveTo(x - 6 + o, y - 8, x + 6 + o, y); ctx.stroke(); }
      ctx.restore();
    }
    const la = eo(seg(t, VOP('c_100m', 1) + 0.1, VOP('c_100m', 1) + 0.6));
    { const [x, y] = mproj(M, -60, -14); pill('América do Sul', x, y, { alpha: la, size: 34, tail: false }); }
    { const [x, y] = mproj(M, ...afr([22, 2], sep)); pill('África', x + 20, y, { alpha: la * seg(sep, 0.4, 0.8), size: 34, tail: false }); }
    const ya = eo(seg(t, T('c_100m'), T('c_100m') + 0.5));
    pill(['há mais de', '100 milhões de anos'], 480, 420, { alpha: ya, pop: eback(ya), size: 44, subSize: 36, tail: false, col: COL.muted, subCol: COL.accent });
    ctx.restore();
  }
  if (xb > 0) {
    ctx.save(); ctx.globalAlpha = xb;
    camOn(4.5, 1.75, 2.6, 1.25);
    worldT();
    const ev = eio(seg(t, VOP('c_evapora', 0) + 0.3, VOP('c_evapora', 1) + 1.0));
    const hs = 2.1 * ev, wl = 2.0 * (1 - ev);
    box(0, 0, 0, 9, 3.5, 2, COL.oilrock, { edgeCol: 'rgba(255,255,255,0.15)' });
    // petróleo subindo e batendo na tampa
    const tp = seg(t, T('c_tampa') - 0.2, T('c_tampa') + 0.3);
    face('L', 0, 3.5, 2, () => {
      for (let i = 0; i < 26; i++) {
        const u = 0.3 + rnd(i + 11) * 8.4, base = 0.4 + rnd(i + 5) * 1.4;
        const rise = tp > 0 ? Math.min(base - 0.12, ((t - T('c_tampa')) * (0.5 + rnd(i) * 0.6) + rnd(i + 2) * 0.5) % 1.6) : 0;
        ellipse(u, base - Math.max(0, rise), 0.13, 0.08, rgba(COL.oil, 0.85));
      }
    });
    if (hs > 0.01) box(0, 0, 2, 9, 3.5, hs, COL.salt, { edgeCol: 'rgba(255,255,255,0.3)' });
    if (wl > 0.01) { box(0, 0, 2 + hs, 9, 3.5, wl, COL.water, { alpha: 0.85, left: '#1a5f99', right: '#14497a', top: '#2f86c7' }); waves(0, 0, 2 + hs + wl, 9, 3.5, t, 1); }
    // vapor subindo
    const va = seg(t, VOP('c_evapora', 0) + 0.2, VOP('c_evapora', 0) + 0.6) * (1 - seg(t, VOP('c_evapora', 1) + 0.6, VOP('c_evapora', 1) + 1.4));
    if (va > 0) {
      screenT(); ctx.save(); ctx.globalAlpha *= va;
      for (let i = 0; i < 18; i++) {
        const [sx, sy] = toScreen(0.5 + rnd(i) * 8, 0.3 + rnd(i + 4) * 3, 2 + hs + wl);
        const ph = ((t * 0.7 + rnd(i + 8)) % 1), yy = sy - ph * 220;
        ctx.strokeStyle = `rgba(230,240,250,${0.55 * (1 - ph)})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, yy); ctx.bezierCurveTo(sx - 14, yy - 20, sx + 14, yy - 40, sx, yy - 60); ctx.stroke();
      }
      // sol
      const sx = 200, sy = 400; ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, 7); ctx.fill();
      ctx.strokeStyle = COL.accent; ctx.lineWidth = 7; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + t * 0.6; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 62, sy + Math.sin(a) * 62); ctx.lineTo(sx + Math.cos(a) * 82, sy + Math.sin(a) * 82); ctx.stroke(); }
      ctx.restore(); worldT();
    }
    // tampa: contorno laranja no sal
    const ta = eo(seg(t, T('c_tampa') + 0.1, T('c_tampa') + 0.7));
    if (ta > 0) {
      ctx.save(); ctx.globalAlpha *= ta * (0.75 + 0.25 * Math.sin(t * 6));
      const q = [P(0, 3.5, 2), P(9, 3.5, 2), P(9, 0, 2), P(9, 0, 2 + hs), P(0, 0, 2 + hs), P(0, 3.5, 2 + hs)];
      path(q); ctx.strokeStyle = COL.accent; ctx.lineWidth = 0.1; ctx.stroke(); ctx.restore();
    }
    screenT();
    const [lx, ly] = toScreen(4.5, 1.75, 2 + hs + wl);
    pill('água do mar', lx, ly - 30, { alpha: (1 - ev) * eo(seg(t, tb + 0.4, tb + 0.9)), size: 36 });
    pill('sal', lx, ly - 30, { alpha: eo(seg(ev, 0.85, 1)) * (1 - ta), size: 40 });
    pill('tampa de sal', lx, ly - 30, { alpha: ta, pop: eback(ta), size: 42, col: COL.accent });
    const [ox, oy] = toScreen(9, 3.5, 1);
    tag('petróleo', 9, 3.5, 1, 760, eo(seg(t, T('c_tampa') + 0.6, T('c_tampa') + 1.1)), COL.accent, 'preso embaixo');
    ctx.restore();
  }
}

/* ================= CENA 4: navio-sonda e broca ================= */
const WX = 5.6; // posição do poço no eixo x
function drillShip(t, x = WX) {
  const y = SL.d - 1.5, z = Z.sea - 0.25;
  box(x - 2.6, y, z, 5.4, 1.5, 0.9, '#d8dde3');
  box(x - 2.6, y, z, 5.4, 1.5, 0.35, '#c2532a', { edge: false });
  box(x + 1.5, y + 0.2, z + 0.9, 1.1, 1.1, 0.9, '#f1f3f5');
  box(x - 2.3, y + 0.2, z + 0.9, 1.4, 1.1, 0.3, '#8fa0b4');
  face('T', x - 2.3, y + 0.2, z + 1.2, () => { ctx.strokeStyle = COL.accent; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.arc(0.7, 0.55, 0.4, 0, 7); ctx.stroke(); });
  lattice(x - 0.55, y + 0.2, z + 0.9, 3.2, 1.1);
}
function wellPath(front, zTip) { // furo + coluna de perfuração na face da frente
  front(() => {
    const v0 = Z.sea - Z.bed, v1 = Z.sea - zTip;
    if (v1 > v0) { ctx.fillStyle = '#0a0d12'; ctx.fillRect(WX - 0.17, v0, 0.34, v1 - v0); }
    ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.moveTo(WX, -0.25); ctx.lineTo(WX, v1); ctx.stroke();
  });
}
function scene4(t) {
  const tz = T('c_broca');
  camOn(lerp(WX, 5.5, eio(seg(t, T('c_sonda') + 1.6, tz))), lerp(SL.d - 0.8, 2, eio(seg(t, T('c_sonda') + 1.6, tz))), lerp(15.6, 7.5, eio(seg(t, T('c_sonda') + 1.6, tz))), lerp(1.35, CZ, eio(seg(t, T('c_sonda') + 1.6, tz))), lerp(820, CFY, eio(seg(t, T('c_sonda') + 1.6, tz))));
  column({ t });
  const p0 = VOP('c_broca', 0), p1 = VOP('c_broca', 1), p2 = VOP('c_broca', 2);
  let zt = Z.sea;
  zt = lerp(zt, Z.bed, eio(seg(t, T('c_sonda') + 0.8, tz - 0.1)));
  zt = lerp(zt, Z.rock, eio(seg(t, p0 + 0.3, p1)));
  zt = lerp(zt, Z.salt, eio(seg(t, p1 + 0.1, p2)));
  zt = lerp(zt, 1.4, eio(seg(t, p2 + 0.1, p2 + 1.3)));
  wellPath(front, zt);
  const drilling = zt < Z.sea - 0.1 && zt > 1.45;
  // broca
  front(() => {
    const v = Z.sea - zt, sp = drilling ? t * 30 : 0;
    ctx.save(); ctx.translate(WX, v);
    ctx.beginPath(); ctx.moveTo(-0.22, -0.35); ctx.lineTo(0.22, -0.35); ctx.lineTo(0, 0.12); ctx.closePath(); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.strokeStyle = '#7a3b10'; ctx.lineWidth = 0.035; for (let k = 0; k < 3; k++) { const o = ((sp * 0.02 + k / 3) % 1) * 0.44 - 0.22; ctx.beginPath(); ctx.moveTo(o, -0.33); ctx.lineTo(o * 0.3, 0.05); ctx.stroke(); }
    ctx.restore();
    if (drilling && zt < Z.bed) for (let i = 0; i < 10; i++) { const ph = (t * 2.5 + rnd(i)) % 1; ellipse(WX + (rnd(i + 3) - 0.5) * 0.9 * ph, v - 0.2 - ph * 0.5, 0.05, 0.05, `rgba(220,200,170,${0.7 * (1 - ph)})`); }
  });
  // poço destacado
  const pa = eo(seg(t, T('c_poco'), T('c_poco') + 0.5));
  if (pa > 0) front(() => { ctx.save(); ctx.globalAlpha *= pa * (0.7 + 0.3 * Math.sin(t * 6)); ctx.strokeStyle = COL.accent; ctx.lineWidth = 0.09; ctx.strokeRect(WX - 0.24, Z.sea - Z.bed, 0.48, Z.bed - zt + 0.1); ctx.restore(); });
  worldT(); drillShip(t);
  screenT();
  const sa = eo(seg(t, T('c_sonda') + 0.3, T('c_sonda') + 0.8)) * (1 - seg(t, tz - 0.5, tz));
  { const [x, y] = toScreen(WX, SL.d - 0.8, Z.sea + 4.3); pill('navio-sonda', x, y, { alpha: sa, pop: eback(sa), size: 44 }); }
  const act = { water: 0.35, rock: zt < Z.bed && zt >= Z.rock - 0.3 ? 1 : 0.35, salt: zt < Z.rock && zt >= Z.salt - 0.3 ? 1 : 0.35, oil: zt < Z.salt ? 1 : 0.35 };
  colTags(eo(seg(t, tz - 0.2, tz + 0.5)), act);
  const ba = eo(seg(t, p0, p0 + 0.4)) * (1 - seg(t, T('c_poco') - 0.3, T('c_poco')));
  { const [x, y] = toScreen(WX, SL.d, zt); pill('broca', x - 150, y + 30, { alpha: ba, size: 36, tail: false }); }
  { const [x, y] = toScreen(WX, SL.d, (Z.bed + 1.4) / 2); pill('poço', x - 150, y, { alpha: pa, pop: eback(pa), size: 44, col: COL.accent, tail: false }); }
}

/* ================= CENA 5: a pressão empurra o petróleo pra cima ================= */
const RISER = (() => { const pts = [[WX, Z.sea - 1.4]]; pts.push([WX, Z.sea - Z.bed]); for (let i = 1; i <= 16; i++) { const s = i / 16; pts.push([WX + 2.8 * s * s, (Z.sea - Z.bed) * (1 - s)]); } return pts; })();
function polyPart(pts, p) { // pedaço inicial da linha (0..1 do comprimento)
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1] * p, out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { if (L[i] <= tot) out.push(pts[i]); else { const u = (tot - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); break; } }
  return { out, len: L[L.length - 1] };
}
function fpsoMini(a) { // casco do FPSO aparecendo lá em cima
  if (a <= 0) return;
  box(WX + 1.3, SL.d - 1.6, Z.sea - 0.2, 4.4, 1.6, 0.8, '#5b6676', { alpha: a });
  box(WX + 4.4, SL.d - 1.4, Z.sea + 0.6, 1.0, 1.1, 0.8, '#eef1f4', { alpha: a });
}
function scene5(t) {
  const z = eio(seg(t, T('c_sobe') + 0.4, T('c_sobe') + 2.4));
  camOn(lerp(WX, 5.5, z), lerp(SL.d, 2, z), lerp(2.6, 7.5, z), lerp(1.4, CZ, z), lerp(800, CFY, z));
  column({ t });
  const fp = eio(seg(t, T('c_sobe') + 0.6, VOP('c_tubos', 1) + 1.0));
  front(() => {
    ctx.fillStyle = '#0a0d12'; ctx.fillRect(WX - 0.17, Z.sea - Z.bed, 0.34, Z.bed - 1.4);
    // tubo
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); RISER.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.strokeStyle = '#9aa6b3'; ctx.lineWidth = 0.3; ctx.stroke(); ctx.strokeStyle = '#1a222c'; ctx.lineWidth = 0.18; ctx.stroke();
    if (fp > 0) {
      const { out, len } = polyPart(RISER, fp);
      ctx.beginPath(); out.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = COL.oil; ctx.lineWidth = 0.18; ctx.stroke();
      // setas andando pra cima no tubo
      ctx.setLineDash([0.12, 0.5]); ctx.lineDashOffset = -t * 2.2; ctx.strokeStyle = '#ffe0bf'; ctx.lineWidth = 0.08; ctx.stroke(); ctx.setLineDash([]);
    }
    // cabeça do poço no fundo do mar
    ctx.fillStyle = '#c9d1da'; ctx.fillRect(WX - 0.4, Z.sea - Z.bed - 0.5, 0.8, 0.5);
    const op = seg(t, T('c_sobe') + 0.2, T('c_sobe') + 0.6);
    ctx.fillStyle = op > 0 ? COL.accent : '#6c7785'; ctx.beginPath(); ctx.arc(WX, Z.sea - Z.bed - 0.25, 0.15, 0, 7); ctx.fill();
  });
  // pressão: setas empurrando pro poço
  const pa = eo(seg(t, VOP('c_pressao', 1) - 0.2, VOP('c_pressao', 1) + 0.4)) * (1 - 0.5 * z);
  if (pa > 0) front(() => {
    ctx.save(); ctx.globalAlpha *= pa;
    const vb = Z.sea - 1.4;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), ph = (t * 1.2 + i * 0.13) % 1;
      const u = WX + side * (3.6 - ph * 2.2), v = vb - 0.5 - row * 0.5;
      ctx.save(); ctx.translate(u, v); ctx.rotate(side < 0 ? -0.35 : Math.PI + 0.35);
      ctx.globalAlpha *= Math.sin(ph * Math.PI);
      ctx.beginPath(); ctx.moveTo(0.3, 0); ctx.lineTo(-0.05, -0.18); ctx.lineTo(-0.05, 0.18); ctx.closePath(); ctx.fillStyle = COL.accent; ctx.fill();
      ctx.fillRect(-0.45, -0.06, 0.42, 0.12);
      ctx.restore();
    }
    ctx.restore();
  });
  worldT(); fpsoMini(eo(seg(t, VOP('c_tubos', 1) - 0.3, VOP('c_tubos', 1) + 0.3)));
  screenT();
  { const [x, y] = toScreen(WX, SL.d, 2.4); pill('muita pressão', x, y - 30, { alpha: pa * (1 - seg(t, T('c_sobe') + 0.4, T('c_sobe') + 0.9)), pop: eback(pa), size: 44, col: COL.accent }); }
  const ta = eo(seg(t, VOP('c_tubos', 0) + 0.1, VOP('c_tubos', 0) + 0.6));
  { const [x, y] = toScreen(WX + 1.0, SL.d, Z.bed + 1.6); pill('tubos', x - 120, y, { alpha: ta, size: 40, tail: false }); }
  { const [x, y] = toScreen(WX + 2.8, SL.d, Z.sea + 1.6); pill('superfície', x, y - 20, { alpha: eo(seg(t, VOP('c_tubos', 1) + 0.2, VOP('c_tubos', 1) + 0.7)), size: 36 }); }
  colTags(eo(seg(t, T('c_sobe') + 1.5, T('c_sobe') + 2.4)) * 0.8, { water: 0.6, rock: 0.6, salt: 0.6, oil: 1 });
}

/* ================= CENA 6: FPSO ================= */
const FP = { x: 0, y: 2.6, w: 10, d: 2.8, z: 0.9 };
function tankFill(x, y, z, w, d, h, lvl, col) {
  box(x, y, z, w, d, h, '#2a3441', { alpha: 0.9 });
  if (lvl > 0.01) box(x + 0.06, y + 0.06, z, w - 0.12, d - 0.12, h * lvl, col, { edge: false });
}
function scene6(t) {
  const tn = T('c_navios'), pv = eio(seg(t, tn - 0.3, tn + 1.4));
  const c1 = eio(seg(t, T('c_separa') - 0.2, T('c_separa') + 0.8)), c2 = eio(seg(t, T('c_casco') - 0.2, T('c_casco') + 0.8));
  let cx = 5, cy = 4, cz = 1, zz = 1.1;
  cx = lerp(cx, 6.2, c1); cy = lerp(cy, 3.6, c1); cz = lerp(cz, 1.6, c1); zz = lerp(zz, 1.6, c1);
  cx = lerp(cx, 5, c2); cy = lerp(cy, 5, c2); cz = lerp(cz, 0.8, c2); zz = lerp(zz, 1.3, c2);
  camOn(lerp(cx, -1.5, pv), lerp(cy, 4.3, pv), lerp(cz, 1, pv), lerp(zz, 0.86, pv));
  worldT();
  // mar
  box(-22, -6, -1.2, 36, 14, 1.2, COL.water, { left: '#1a5f99', right: '#14497a', top: '#245f93', edgeCol: 'rgba(160,220,255,0.3)' });
  waves(-22, -6, 0, 36, 14, t, 0.8);
  // tubos chegando do fundo (face da frente do mar)
  face('L', 0, 8, 0, () => { ctx.strokeStyle = 'rgba(255,140,46,0.75)'; ctx.lineWidth = 0.12; ctx.setLineDash([0.25, 0.25]); ctx.lineDashOffset = t * 1.5; for (const u of [6.6, 7.6, 8.6]) { ctx.beginPath(); ctx.moveTo(u, 1.2); ctx.lineTo(u, 0); ctx.stroke(); } ctx.setLineDash([]); });
  // navio que leva o petróleo (atrás do FPSO no desenho)
  const arr = eio(seg(t, tn - 0.2, tn + 1.6)), dep = eio(seg(t, VOP('c_navios', 1) + 0.3, VOP('c_navios', 1) + 2.6));
  const tx = lerp(-17, -10.5, arr) - 9 * dep, tl = eio(seg(t, tn + 1.6, VOP('c_navios', 1) + 0.2));
  if (arr > 0) {
    ctx.save(); ctx.globalAlpha *= clamp(arr * 3) * (1 - seg(dep, 0.7, 1));
    box(tx, FP.y + 0.3, -0.2, 7, 2.2, 1.0, '#8a3b22');
    box(tx, FP.y + 0.3, 0.55, 7, 2.2, 0.25, '#c9cfd6', { edge: false });
    box(tx + 0.2, FP.y + 0.6, 0.8, 1.2, 1.6, 1.1, '#f1f3f5');
    face('L', tx, FP.y + 2.5, 0.8, () => { ctx.fillStyle = '#2a3441'; ctx.fillRect(1.6, 0.15, 5, 0.6); ctx.fillStyle = COL.oil; ctx.fillRect(1.6, 0.15 + 0.6 * (1 - tl), 5 * 1, 0.6 * tl); });
    ctx.restore();
  }
  // mangueira de transferência
  const ha = seg(t, tn + 1.4, tn + 1.8) * (1 - seg(t, VOP('c_navios', 1) + 0.1, VOP('c_navios', 1) + 0.4));
  if (ha > 0) {
    const a = P(FP.x, FP.y + 1.4, FP.z + 0.4), b = P(tx + 7, FP.y + 1.4, 0.8), m = P((FP.x + tx + 7) / 2, FP.y + 1.4, -0.1);
    ctx.save(); ctx.globalAlpha *= ha; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.strokeStyle = '#2a3441'; ctx.lineWidth = 9; ctx.stroke();
    ctx.setLineDash([10, 14]); ctx.lineDashOffset = t * 60; ctx.strokeStyle = COL.oil; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
  }
  // FPSO
  const { x, y, w, d, z } = FP;
  box(x, y, -0.3, w, d, z + 0.3, COL.hull);
  box(x, y, -0.3, w, d, 0.35, '#8a3b22', { edge: false });
  // casco cortado: tanques enchendo
  const lv = eio(seg(t, T('c_casco') + 0.2, T('c_casco') + 1.6)) * (1 - 0.6 * tl);
  face('L', x, y + d, z, () => {
    for (let i = 0; i < 4; i++) { const u = 1.9 + i * 1.95; ctx.fillStyle = '#1a222c'; ctx.fillRect(u, 0.15, 1.75, 0.85); if (lv > 0) { ctx.fillStyle = COL.oil; ctx.fillRect(u, 0.15 + 0.85 * (1 - lv), 1.75, 0.85 * lv); } }
  });
  box(x, y, z, w, d, 0.12, '#9aa6b3', { edge: false });
  // acomodação e heliponto na popa
  box(x + 0.2, y + 0.3, z + 0.12, 1.4, 2.2, 1.9, '#eef1f4');
  face('T', x + 0.2, y + 0.3, z + 2.02, () => { ctx.strokeStyle = COL.accent; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.arc(0.7, 1.1, 0.5, 0, 7); ctx.stroke(); });
  // separador
  const sa = eo(seg(t, T('c_separa') + 0.1, T('c_separa') + 0.6));
  box(x + 2.2, y + 0.6, z + 0.12, 2.2, 1.6, 1.1, sa > 0 ? mix('#b9c3ce', '#ffd2a8', sa * (0.6 + 0.4 * Math.sin(t * 6))) : '#b9c3ce');
  // três tanques: petróleo, gás, água
  const sp = eio(seg(t, VOP('c_separa', 1) - 0.2, VOP('c_separa', 1) + 1.4));
  const tanks = [[COL.oil, 'petróleo'], ['#d9dee6', 'gás'], [COL.blue, 'água']];
  tanks.forEach(([c], i) => tankFill(x + 5.0 + i * 1.3, y + 0.8, z + 0.12, 1.0, 1.2, 1.2, sp * (0.9 - i * 0.15), c));
  box(x + 9.0, y + 0.6, z + 0.12, 0.8, 1.6, 0.6, '#7d8a99');
  lattice(x + 9.1, y + 0.9, z + 0.72, 3.2, 0.8);
  const ft = P(x + 9.5, y + 1.3, z + 3.9); flame(ft[0], ft[1], 16, t);
  // petróleo chegando pelos tubos (setas subindo no costado)
  face('L', x, y + d, -0.3, () => { ctx.save(); ctx.strokeStyle = COL.oil; ctx.lineWidth = 0.12; ctx.setLineDash([0.2, 0.2]); ctx.lineDashOffset = t * 1.5; for (const u of [6.6, 7.6, 8.6]) { ctx.beginPath(); ctx.moveTo(u, 1.5); ctx.lineTo(u, -0.9); ctx.stroke(); } ctx.restore(); });
  screenT();
  const fa = eo(seg(t, T('c_fpso') + 0.2, T('c_fpso') + 0.7)) * (1 - seg(t, T('c_separa') - 0.2, T('c_separa') + 0.2));
  { const [px, py] = toScreen(x + 5, y + d / 2, z + 2.6); pill(['FPSO', 'navio-plataforma'], px, py, { alpha: fa, pop: eback(fa), size: 52, col: COL.accent }); }
  { const [px, py] = toScreen(x + 3.3, y + 1.4, z + 1.3); pill('separa', px, py - 6, { alpha: sa * (1 - seg(t, VOP('c_separa', 1), VOP('c_separa', 1) + 0.3)), size: 38 }); }
  const ca = eo(seg(t, VOP('c_separa', 1), VOP('c_separa', 1) + 0.5)) * (1 - seg(t, T('c_casco') - 0.3, T('c_casco') + 0.1));
  tanks.forEach(([c, s], i) => {
    const [px, py] = toScreen(x + 5.5 + i * 1.3, y + 2.0, z + 1.32);
    ctx.save(); ctx.globalAlpha *= clamp(ca * 3 - i * 0.8);
    const ly = 1020, lx = 250 + i * 240;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lx, ly - 30); ctx.stroke();
    ctx.beginPath(); ctx.arc(lx - 46, ly, 12, 0, 7); ctx.fillStyle = c; ctx.fill();
    txt(s, lx - 26, ly, 36, '#fff', { align: 'left', w: 800 }); ctx.restore();
  });
  { const [px, py] = toScreen(x + 5, y + d, z * 0.4); pill('casco', px, py + 90, { alpha: eo(seg(t, T('c_casco') + 0.2, T('c_casco') + 0.6)) * (1 - seg(t, tn - 0.3, tn)), size: 40, tail: false }); }
  const ga = eo(seg(t, VOP('c_navios', 1) + 0.2, VOP('c_navios', 1) + 0.7));
  if (ga > 0) {
    const [px, py] = toScreen(tx + 3.5, FP.y + 1.4, 2.2);
    pill('rumo ao continente', clamp(px, 260, 700), py - 40, { alpha: ga * (1 - seg(dep, 0.75, 1)), size: 38, tail: false, col: COL.accent });
  }
}

/* ================= CENA 7: 80,5% ================= */
function pie(cx, cy, rx, ry, th, p, t) {
  const a0 = -Math.PI / 2, a1 = a0 + 2 * Math.PI * p;
  const side = (s0, s1, col) => { // parte da frente (0..π) da lateral
    for (const off of [0, 2 * Math.PI]) {
      const b0 = Math.max(s0, off), b1 = Math.min(s1, off + Math.PI); if (b1 <= b0) continue;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, b0, b1); ctx.ellipse(cx, cy + th, rx, ry, 0, b1, b0, true); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    }
  };
  side(a0, a1, '#b45a16'); side(a1, a0 + 2 * Math.PI, '#3a4b63');
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fillStyle = '#5a6f8c'; ctx.fill();
  if (p > 0.001) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.ellipse(cx, cy, rx, ry, 0, a0, a1); ctx.closePath(); ctx.fillStyle = COL.accent; ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.stroke();
}
function scene7(t) {
  const M = { cx: 470, cy: 590, k: 8.6, lonC: -53, latC: -15 };
  const ma = eo(seg(t, 84, 84.7));
  ctx.save(); ctx.globalAlpha = ma;
  mpoly(M, BR, '#2d4a6e', '#152843', 14, 'rgba(255,255,255,0.25)');
  const pp = PRESAL.map(p => mproj(M, p[0], p[1]));
  path(pp); ctx.fillStyle = rgba(COL.accent, 0.75 + 0.25 * Math.sin(t * 5)); ctx.fill();
  ctx.restore();
  const pa = eo(seg(t, VOP('c_805', 0) + 0.2, VOP('c_805', 0) + 0.8));
  const p = 0.805 * eio(seg(t, VOP('c_805', 1) - 0.4, VOP('c_805', 1) + 1.0));
  const cx = 290, cy = 930;
  ctx.save(); ctx.globalAlpha = pa; ctx.translate(cx, cy); const s = eback(pa); ctx.scale(s, s); ctx.translate(-cx, -cy);
  pie(cx, cy, 165, 92, 34, p, t); ctx.restore();
  const na = eo(seg(t, VOP('c_805', 1) + 0.8, VOP('c_805', 1) + 1.2));
  ctx.save(); ctx.globalAlpha = na; const ns = eback(na);
  ctx.translate(700, 900); ctx.scale(ns, ns); txt('80,5%', 0, 0, 104, COL.accent, { w: 900 }); ctx.restore();
  txt('do petróleo e gás', 700, 980, 32, '#fff', { w: 700, alpha: na });
  txt('do Brasil', 700, 1022, 32, '#fff', { w: 700, alpha: na });
  const da = eo(seg(t, VOP('c_805', 0), VOP('c_805', 0) + 0.5));
  pill('maio de 2026', 480, 360, { alpha: da, pop: eback(da), size: 42, tail: false, col: COL.accent });
  txt('pré-sal', 290, 1070, 30, COL.accent, { w: 800, alpha: pa });
}

/* ================= CENA 8: volta pra plataforma ================= */
function scene8(t) {
  seaView(t, 1 - seg(t, 94, 97.4));
  const b = seg(t, T('c_comenta'), T('c_comenta') + 0.5);
  if (b > 0) {
    screenT(); ctx.save(); ctx.translate(700, 420); const s = eback(b); ctx.scale(s, s);
    rrect(-150, -85, 300, 170, 40); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-130, 140); ctx.lineTo(-30, 80); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 12; ctx.beginPath(); ctx.arc(-60 + i * 60, -bob, 20, 0, 7); ctx.fillStyle = '#0d1a2e'; ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- títulos ---------- */
const TITLES = [['ONDE ELE FICA', 's2'], ['POR QUE TEM SAL', 's3'], ['A PERFURAÇÃO', 's4'], ['A PRESSÃO', 's5'], ['O FPSO', 's6'], ['O TAMANHO', 's7']];
function sceneTitle(t) {
  for (const [s, id] of TITLES) {
    const sc = SCENES.find(x => x.id === id);
    const al = win(t, sc.start + 0.1, sc.start + 0.5, sc.end - 0.4, sc.end);
    if (al <= 0) continue;
    txt(s, 480, 250, 34, COL.accent, { w: 900, ls: 3, alpha: al });
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(COL.accent, 0.6);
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
  // palco some antes da faixa da legenda e do título
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out';
  const mk = g.createLinearGradient(0, 0, 0, H); mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(150 / H, 'rgba(0,0,0,1)'); mk.addColorStop(300 / H, 'rgba(0,0,0,0)');
  mk.addColorStop(1090 / H, 'rgba(0,0,0,0)'); mk.addColorStop(1210 / H, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = mk; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  MAIN.save(); MAIN.globalAlpha = alpha; MAIN.translate(FX, FY); MAIN.scale(scale, scale); MAIN.translate(-FX, -FY); MAIN.drawImage(c, 0, 0); MAIN.restore();
}
const TR = 0.45;
function background() {
  const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 80, W * 0.45, H * 0.45, H * 0.85);
  g.addColorStop(0, '#12284a'); g.addColorStop(0.55, '#0a1a33'); g.addColorStop(1, '#040b18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function VOP(id, part) {
  if (!HAS_VO) return T(id);
  const ps = VO.cues.filter(c => c.id === id);
  const p = ps[Math.min(part, ps.length - 1)];
  return warp(p.start);
}
/* ---------------- legendas ---------------- */
function richTokens(text) {
  text = text.replace(/ \| /g, ' ');
  // -> lista de palavras; cada palavra = [{s, hl}]
  const parts = text.split('*');
  const words = []; let cur = [];
  parts.forEach((p, i) => {
    const hl = i % 2 === 1;
    const bits = p.split(/(\s+)/);
    bits.forEach(b => {
      if (!b) return;
      if (/^\s+$/.test(b)) { if (cur.length) { words.push(cur); cur = []; } return; }
      cur.push({ s: b, hl });
    });
  });
  if (cur.length) words.push(cur);
  return words;
}
const CAP = { size: 50, lh: 64, maxW: 700, cx: 540, bottom: 1440 };
function captions(t, list = CUES) {
  if (window.NOCAP) return;
  const c = list.find(c => t >= c.start - 0.05 && t < c.end + 0.12);
  // fundo suave (degradê) atrás da legenda
  const g = ctx.createLinearGradient(0, 1080, 0, 1560);
  g.addColorStop(0, 'rgba(4,10,22,0)'); g.addColorStop(0.35, 'rgba(4,10,22,0.72)'); g.addColorStop(0.8, 'rgba(4,10,22,0.72)'); g.addColorStop(1, 'rgba(4,10,22,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 1080, W, 480);
  if (!c) return;
  const a = clamp((t - c.start + 0.05) / 0.12) * clamp((c.end + 0.12 - t) / 0.1);
  const words = richTokens(c.text);
  ctx.font = `700 ${CAP.size}px ${FONT}`;
  const space = ctx.measureText(' ').width;
  const ww = words.map(w => w.reduce((s, p) => s + ctx.measureText(p.s).width, 0));
  const lines = []; let line = [], lw = 0;
  words.forEach((w, i) => {
    const add = (line.length ? space : 0) + ww[i];
    if (line.length && lw + add > CAP.maxW) { lines.push([line, lw]); line = []; lw = 0; }
    lw += (line.length ? space : 0) + ww[i]; line.push(i);
  });
  if (line.length) lines.push([line, lw]);
  const pop = 1 + 0.04 * (1 - eo(clamp((t - c.start) / 0.2)));
  ctx.save(); ctx.globalAlpha = a;
  ctx.translate(CAP.cx, CAP.bottom); ctx.scale(pop, pop); ctx.translate(-CAP.cx, -CAP.bottom);
  let y = CAP.bottom - (lines.length - 1) * CAP.lh - CAP.lh / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (const [idx, width] of lines) {
    let x = CAP.cx - width / 2;
    idx.forEach((wi, k) => {
      if (k) x += space;
      for (const p of words[wi]) {
        // sombra discreta só pra leitura (sem contorno nem brilho)
        ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
        ctx.font = `${p.hl ? 800 : 700} ${CAP.size}px ${FONT}`;
        ctx.fillStyle = p.hl ? COL.accent : '#ffffff'; ctx.fillText(p.s, x, y);
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        x += ctx.measureText(p.s).width;
      }
    });
    y += CAP.lh;
  }
  ctx.restore();
}

/* ---------------- render ---------------- */
const HAS_VO = typeof VO !== 'undefined' && !/[?&]novo/.test(location.search);
const TOTAL = HAS_VO ? VO.total : DUR;
function warp(tn) {
  const k = VO.knots;
  if (tn <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0]));
  return k[k.length - 1][1];
}
function render(tn) {
  tn = clamp(tn, 0, TOTAL);
  const t = HAS_VO ? warp(tn) : tn;
  ctx = MAIN; screenT(); ctx.globalAlpha = 1;
  background();
  let i = SCENES.findIndex(s => t < s.end); if (i < 0) i = SCENES.length - 1;
  const s = SCENES[i];
  if (i > 0 && t < s.start + TR) { // entrando
    const u = (t - (s.start - TR)) / (2 * TR);
    drawScene(SCENES[i - 1].id, t, 0, 1 - eio(u), 1 + 0.06 * u);
    drawScene(s.id, t, 1, eio(u), 0.95 + 0.05 * u);
  } else if (i < SCENES.length - 1 && t > s.end - TR) { // saindo
    const u = (t - (s.end - TR)) / (2 * TR);
    drawScene(s.id, t, 0, 1 - eio(u), 1 + 0.06 * u);
    drawScene(SCENES[i + 1].id, t, 1, eio(u), 0.95 + 0.05 * u);
  } else drawScene(s.id, t, 0, 1, 1);
  const g = ctx.createLinearGradient(0, 120, 0, 360);
  g.addColorStop(0, 'rgba(4,10,22,0)'); g.addColorStop(0.4, 'rgba(4,10,22,0.5)'); g.addColorStop(1, 'rgba(4,10,22,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(4,10,22,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
