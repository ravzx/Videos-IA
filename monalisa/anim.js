'use strict';
/* ================================================================
   "Como roubar a Mona Lisa?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#f0c24f', text: '#f4f2ec', muted: '#a9b4cf', red: '#ff4d4d', green: '#5fe39a', blue: '#4aa3ff',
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
  ctx.fillStyle = o.bg || 'rgba(8,12,28,0.93)'; ctx.fill();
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

/* ================================================================
   Cenas — "Como roubar a Mona Lisa?"
   Mona Lisa estilizada (obra de domínio público), bonecos genéricos sem rosto.
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);

/* ---------- Mona Lisa estilizada (origem no canto de cima, largura w) ---------- */
function monaLisa(w, o = {}) {
  const h = w * 1.45;
  ctx.save();
  if (o.frame !== false) { const f = w * 0.09; ctx.fillStyle = '#b8892e'; ctx.fillRect(-f, -f, w + 2 * f, h + 2 * f); ctx.fillStyle = '#e0b555'; ctx.fillRect(-f * 0.55, -f * 0.55, w + f * 1.1, h + f * 1.1); ctx.fillStyle = '#7a5a1c'; ctx.fillRect(-f * 0.15, -f * 0.15, w + f * 0.3, h + f * 0.3); }
  if (o.empty) { ctx.fillStyle = '#20283f'; ctx.fillRect(0, 0, w, h); ctx.restore(); return; }
  const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#7d8a63'); bg.addColorStop(0.45, '#56623f'); bg.addColorStop(1, '#2c2a1a');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  // paisagem ao fundo
  ctx.strokeStyle = 'rgba(160,190,170,0.55)'; ctx.lineWidth = w * 0.02;
  for (const [y0, side] of [[0.3, 0], [0.42, 1], [0.5, 0]]) { ctx.beginPath(); const xa = side ? w * 0.68 : 0, xb = side ? w : w * 0.32; ctx.moveTo(xa, h * y0); ctx.quadraticCurveTo((xa + xb) / 2, h * (y0 - 0.05), xb, h * y0); ctx.stroke(); }
  // cabelo / véu atrás
  ctx.fillStyle = '#2a1e12';
  ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.55); ctx.quadraticCurveTo(w * 0.26, h * 0.12, w * 0.5, h * 0.1); ctx.quadraticCurveTo(w * 0.74, h * 0.12, w * 0.7, h * 0.55); ctx.closePath(); ctx.fill();
  // corpo (vestido)
  ctx.fillStyle = '#2f2a18';
  ctx.beginPath(); ctx.moveTo(w * 0.32, h * 0.47); ctx.quadraticCurveTo(w * 0.5, h * 0.43, w * 0.68, h * 0.47); ctx.quadraticCurveTo(w * 0.86, h * 0.6, w * 0.94, h); ctx.lineTo(w * 0.06, h); ctx.quadraticCurveTo(w * 0.14, h * 0.6, w * 0.32, h * 0.47); ctx.closePath(); ctx.fill();
  // decote
  ctx.fillStyle = '#d2ad74'; ctx.beginPath(); ctx.moveTo(w * 0.4, h * 0.46); ctx.quadraticCurveTo(w * 0.5, h * 0.56, w * 0.6, h * 0.46); ctx.closePath(); ctx.fill();
  // rosto
  const fg = ctx.createRadialGradient(w * 0.47, h * 0.26, w * 0.02, w * 0.5, h * 0.29, w * 0.16); fg.addColorStop(0, '#f0d49c'); fg.addColorStop(1, '#b98d55');
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.29, w * 0.12, w * 0.16, 0, 0, 7); ctx.fillStyle = fg; ctx.fill();
  ctx.fillStyle = '#3a2614'; for (const ex of [0.45, 0.55]) { ctx.beginPath(); ctx.ellipse(w * ex, h * 0.275, w * 0.018, w * 0.009, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = w * 0.01; ctx.beginPath(); ctx.moveTo(w * 0.465, h * 0.335); ctx.quadraticCurveTo(w * 0.5, h * 0.345, w * 0.535, h * 0.333); ctx.stroke();
  // mãos
  ctx.fillStyle = '#d8b27a'; ctx.beginPath(); ctx.ellipse(w * 0.44, h * 0.86, w * 0.09, w * 0.05, 0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(w * 0.58, h * 0.84, w * 0.09, w * 0.05, -0.15, 0, 7); ctx.fill();
  ctx.restore();
}
function landscape(w, h, seed) {
  const f = w * 0.07; ctx.fillStyle = '#9a7428'; ctx.fillRect(-f, -f, w + 2 * f, h + 2 * f);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, seed ? '#6f8fb0' : '#c9a06a'); g.addColorStop(1, seed ? '#3f5a3a' : '#6a4a2a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(0, h * 0.7); ctx.quadraticCurveTo(w * 0.4, h * 0.45, w, h * 0.65); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
}

/* ---------- boneco genérico (sem rosto) ---------- */
function puppet(x, yb, s, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return {};
  const body = o.col || '#8a8fa3', skin = o.skin || '#e2d3c3';
  ctx.save(); ctx.globalAlpha *= a;
  if (o.flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
  const sw = o.walk != null ? Math.sin(o.walk) : 0;
  const sh = [x - s * 0.2, yb - s * 0.72], sh2 = [x + s * 0.2, yb - s * 0.72];
  const arm = (p, tgt, ang) => {
    let hx, hy; const L = s * 0.42;
    if (tgt) { let tx = tgt[0]; if (o.flip) tx = 2 * x - tx; const dx = tx - p[0], dy = tgt[1] - p[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, L / d); hx = p[0] + dx * k; hy = p[1] + dy * k; }
    else { hx = p[0] + Math.sin(ang || 0) * L; hy = p[1] + Math.cos(ang || 0) * L; }
    ctx.strokeStyle = shade(body, -0.15); ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, s * 0.06, 0, 7); ctx.fillStyle = skin; ctx.fill(); return [o.flip ? 2 * x - hx : hx, hy];
  };
  // pernas
  ctx.fillStyle = o.legs || shade(body, -0.4);
  rrect(x - s * 0.17 + sw * s * 0.06, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill(); rrect(x + s * 0.03 - sw * s * 0.06, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill();
  const hl = arm(sh, o.handL, o.angL ?? (-0.15 + sw * 0.35));
  // tronco (jaleco desce até o joelho)
  const bot = o.coat ? yb - s * 0.2 : yb - s * 0.32;
  rrect(x - s * 0.25, yb - s * 0.8, s * 0.5, bot - (yb - s * 0.8), s * 0.12);
  const g = ctx.createLinearGradient(x - s * 0.25, 0, x + s * 0.25, 0); g.addColorStop(0, shade(body, 0.12)); g.addColorStop(1, shade(body, -0.2)); ctx.fillStyle = g; ctx.fill();
  if (o.coat) { ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yb - s * 0.78); ctx.lineTo(x, bot); ctx.stroke(); }
  if (o.bulge) { ctx.fillStyle = shade(body, 0.05); rrect(x - s * 0.22, yb - s * 0.7, s * 0.44, s * 0.36 * o.bulge, s * 0.05); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.stroke(); }
  // pescoço e cabeça
  ctx.fillStyle = skin; ctx.fillRect(x - s * 0.05, yb - s * 0.86, s * 0.1, s * 0.08);
  const hg = ctx.createRadialGradient(x - s * 0.05, yb - s * 1.0, s * 0.02, x, yb - s * 0.96, s * 0.16); hg.addColorStop(0, shade(skin, 0.2)); hg.addColorStop(1, shade(skin, -0.15));
  ctx.beginPath(); ctx.arc(x, yb - s * 0.97, s * 0.14, 0, 7); ctx.fillStyle = hg; ctx.fill();
  if (o.hat === 'beret') { ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.ellipse(x + s * 0.02, yb - s * 1.08, s * 0.17, s * 0.07, -0.15, 0, 7); ctx.fill(); ctx.fillRect(x - s * 0.01, yb - s * 1.17, s * 0.03, s * 0.05); }
  if (o.hat === 'cap') { ctx.fillStyle = '#1b2a4a'; ctx.beginPath(); ctx.ellipse(x, yb - s * 1.07, s * 0.15, s * 0.07, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - s * 0.15, yb - s * 1.08, s * 0.3, s * 0.04); ctx.fillStyle = '#0f1a30'; ctx.fillRect(x + s * 0.02, yb - s * 1.06, s * 0.2, s * 0.03); ctx.fillStyle = COL.accent; ctx.fillRect(x - s * 0.03, yb - s * 1.13, s * 0.06, s * 0.04); }
  const hr = arm(sh2, o.handR, o.angR ?? (0.15 - sw * 0.35));
  if (o.ring) { ctx.beginPath(); ctx.arc(x, yb - s * 0.6, s * 0.62, 0, 7); ctx.strokeStyle = rgba(COL.accent, o.ring); ctx.lineWidth = 4; ctx.stroke(); }
  ctx.restore();
  return { hl, hr, head: [x, yb - s * 0.97] };
}

/* ---------- utilitários de tela ---------- */
function stampTxt(text, x, y, rot, size, col, u, a = 1) {
  if (u <= 0 || a <= 0) return;
  const s = lerp(1.9, 1, eo(clamp(u)));
  ctx.save(); ctx.globalAlpha *= clamp(u * 3) * a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const w = measure(text, size, 900) + size * 1.1, h = size * 1.7;
  rrect(-w / 2, -h / 2, w, h, 14); ctx.fillStyle = 'rgba(8,12,28,0.85)'; ctx.fill(); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
  txt(text, 0, size * 0.05, size, col, { w: 900, ls: 2 });
  ctx.restore();
}
function xmark(x, y, s, col, lw, u = 1) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const a = clamp(u * 2), b = clamp(u * 2 - 1);
  ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x - s + 2 * s * a, y - s + 2 * s * a); ctx.stroke();
  if (b > 0) { ctx.beginPath(); ctx.moveTo(x + s, y - s); ctx.lineTo(x + s - 2 * s * b, y - s + 2 * s * b); ctx.stroke(); }
  ctx.restore();
}
function check(x, y, s, col, lw) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore(); }
function sparkles(x, y, r, t, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = COL.accent;
  for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + t, rr = r * (0.7 + 0.3 * Math.sin(t * 3 + i)), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr, k = 6 + 4 * Math.sin(t * 5 + i);
    ctx.beginPath(); ctx.moveTo(px, py - k); ctx.lineTo(px + k * 0.3, py); ctx.lineTo(px, py + k); ctx.lineTo(px - k * 0.3, py); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function bubble(x, y, w, h, a, draw) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(a); ctx.translate(x, y); const s = eback(clamp(a)); ctx.scale(s, s);
  rrect(-w / 2, -h / 2, w, h, 26); ctx.fillStyle = 'rgba(246,242,232,0.96)'; ctx.fill();
  ctx.beginPath(); ctx.arc(-w * 0.25, h / 2 + 16, 11, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-w * 0.32, h / 2 + 38, 7, 0, 7); ctx.fill();
  draw(); ctx.restore();
}
function notes(x, y, t, a) { // assobio
  if (a <= 0) return;
  for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= a * Math.sin(ph * Math.PI); txt(i % 2 ? '♪' : '♫', x + 30 + ph * 60 + Math.sin(t * 4 + i) * 8, y - ph * 110, 44, COL.accent, { w: 700 }); ctx.restore(); }
}
function phone(x, y, s, ring, t) {
  ctx.save(); ctx.translate(x, y); if (ring) ctx.rotate(Math.sin(t * 40) * 0.08 * ring);
  ctx.fillStyle = '#1b1b22'; rrect(-s * 0.6, -s * 0.2, s * 1.2, s * 0.6, s * 0.12); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -s * 0.28, s * 0.7, s * 0.16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8e2d0'; ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.2, 0, 7); ctx.fill();
  ctx.restore();
  if (ring) for (let i = 0; i < 2; i++) { ctx.save(); ctx.globalAlpha *= ring * (0.6 - i * 0.2); ctx.strokeStyle = COL.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y - s * 0.1, s * (0.95 + i * 0.3 + ((t * 2) % 1) * 0.2), -2.4, -0.7); ctx.stroke(); ctx.restore(); }
}

/* ---------- a galeria (mundo isométrico) ---------- */
const ML = { x: 7, v: 1.5, w: 2.6 };              // Mona Lisa na parede (x da face, topo em v)
const WALLH = 8;
function onWall(fn) { face('L', 0, 0, WALLH, fn); }   // u = x, v = descida a partir do topo da parede
function gallery(t, o = {}) {
  worldT();
  box(-4, 0, -0.3, 20, 10, 0.3, '#1b2442', { edgeCol: 'rgba(255,255,255,0.06)' });
  // faixas do piso
  face('T', -4, 0, 0, () => { ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 0.04; for (let i = 0; i < 20; i += 2) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 10); ctx.stroke(); } });
  box(-4, -0.6, 0, 20, 0.6, WALLH, o.wall || '#2b3a63', { edgeCol: 'rgba(255,255,255,0.1)' });
  onWall(() => {
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-4, WALLH - 0.5, 20, 0.5);   // rodapé
    // porta
    if (o.door !== false) { const d = o.doorOpen || 0; ctx.fillStyle = '#121a30'; ctx.fillRect(0.6, 3.2, 2.2, 4.8); ctx.fillStyle = '#6b4a2c'; ctx.fillRect(0.6, 3.2, 2.2 * (1 - 0.75 * d), 4.8); ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.arc(0.6 + 2.2 * (1 - 0.75 * d) - 0.25, 5.8, 0.1, 0, 7); ctx.fill();
      if (o.doorSign) { ctx.fillStyle = '#e8e2d0'; ctx.fillRect(0.3, 2.3, 2.8, 0.7); } }
    for (const p of (o.others || [[3.6, 2.0, 1.9, 1.5, 0], [10.6, 1.8, 3.0, 2.1, 1], [14.2, 2.2, 1.6, 2.0, 0]])) { ctx.save(); ctx.translate(p[0], p[1]); landscape(p[2], p[3], p[4]); ctx.restore(); }
    if (o.mona !== 'none') {
      ctx.save(); ctx.translate(ML.x, ML.v);
      if (o.mona === 'empty') { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(0, 0, ML.w, ML.w * 1.45); ctx.fillStyle = '#c9c2a8'; for (const [a, b] of [[0.3, -0.1], [ML.w - 0.3, -0.1]]) { ctx.beginPath(); ctx.arc(a, b, 0.08, 0, 7); ctx.fill(); } }
      else if (o.mona === 'frame') monaLisa(ML.w, { empty: true });
      else monaLisa(ML.w);
      if (o.glass) { ctx.save(); ctx.globalAlpha *= o.glass; ctx.fillStyle = 'rgba(160,210,255,0.22)'; ctx.fillRect(-0.45, -0.45, ML.w + 0.9, ML.w * 1.45 + 0.9); ctx.strokeStyle = 'rgba(200,235,255,0.85)'; ctx.lineWidth = 0.07; ctx.strokeRect(-0.45, -0.45, ML.w + 0.9, ML.w * 1.45 + 0.9);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.12; for (const k of [0.2, 0.55]) { ctx.beginPath(); ctx.moveTo(ML.w * k, -0.3); ctx.lineTo(ML.w * k - 0.9, 1.4); ctx.stroke(); } ctx.restore(); }
      ctx.restore();
    }
    if (o.label) { ctx.fillStyle = '#e8e2d0'; ctx.fillRect(ML.x + ML.w + 0.4, ML.v + 2.6, 0.7, 0.4); }
  });
  screenT();
}
// centro da Mona Lisa na tela
function monaC() { return S(ML.x + ML.w / 2, 0, WALLH - ML.v - ML.w * 0.725); }
const PZ = 6;                                    // altura do boneco em unidades
const pupS = () => PZ * U * CAM.z;
function walker(x, y, o = {}) { const p = S(x, y, 0); return puppet(p[0], p[1], pupS(), o); }
function heldPainting(x, y, scale, rot, empty) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const w = ML.w * U * CAM.z * scale; ctx.translate(-w / 2, -w * 0.725); monaLisa(w, { frame: !empty ? undefined : false }); ctx.restore(); }

/* ================= CENA 1: tutorial ================= */
function heist1(t, gray) {
  camOn(5.6, 1.6, 3.4, 1.05, 760);
  const ta = T('c_entra'), p1 = VOP('c_entra', 1), b0 = T('c_braco'), b1 = VOP('c_braco', 1);
  const takeU = eio(seg(t, p1 + 0.1, p1 + 0.9));
  gallery(t, { mona: takeU > 0 ? 'empty' : 'full', doorOpen: Math.max(seg(t, ta - 0.4, ta) * (1 - seg(t, ta + 0.8, ta + 1.2)), seg(t, b1 + 0.6, b1 + 1.0)) });
  // caminho: porta (x 1.7) -> quadro (x 8.3) -> porta
  const inn = eio(seg(t, ta, p1)), out = eio(seg(t, b0 + 0.4, b1 + 1.4));
  const x = lerp(lerp(1.7, 8.0, inn), 1.7, out), y = lerp(lerp(0.7, 1.6, inn), 0.7, out);
  const moving = (t > ta && t < p1) || (t > b0 + 0.4 && t < b1 + 1.4);
  const al = (t < ta ? seg(t, ta - 0.2, ta + 0.2) : 1) * (1 - seg(out, 0.88, 1));
  const mc = monaC();
  const reach = t > p1 - 0.2 && t < b0 + 0.4;
  const pp = S(x, y, 0), s = pupS();
  let hand = reach ? [lerp(mc[0], pp[0] + s * 0.3, takeU), lerp(mc[1], pp[1] - s * 0.55, takeU)] : null;
  const r = puppet(pp[0], pp[1], s, { col: '#3d4a6e', hat: 'beret', walk: moving ? t * 9 : null, handR: hand, alpha: al, flip: out > 0 && out < 1 });
  if (takeU > 0 && al > 0) {
    ctx.save(); ctx.globalAlpha *= al;
    const held = takeU < 1 ? [lerp(mc[0], pp[0] + s * 0.32, takeU), lerp(mc[1], pp[1] - s * 0.5, takeU)] : [pp[0] + (out > 0 ? -1 : 1) * s * 0.3, pp[1] - s * 0.5];
    heldPainting(held[0], held[1], lerp(1, 0.62, takeU), lerp(0, out > 0 ? -0.35 : 0.35, takeU));
    ctx.restore();
  }
  if (out > 0 && out < 0.95) notes(pp[0], pp[1] - s * 1.05, t, al);
  return { pp, s };
}
function scene1(t) {
  heist1(t);
  const ba = eo(seg(t, 0.2, 0.7));
  if (ba > 0) { ctx.save(); ctx.globalAlpha = ba; const x = 480, y = 340; rrect(x - 150, y - 34, 300, 68, 34); ctx.fillStyle = 'rgba(8,12,28,0.9)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.moveTo(x - 112, y - 15); ctx.lineTo(x - 86, y); ctx.lineTo(x - 112, y + 15); ctx.closePath(); ctx.fill(); txt('TUTORIAL', x + 18, y + 2, 34, '#fff', { w: 900, ls: 3 }); ctx.restore(); }
  const fu = seg(t, T('c_simples'), T('c_simples') + 0.4);
  stampTxt('SIMPLES.', 480, 470, -0.07, 60, COL.accent, fu, 1 - seg(t, T('c_entra') + 0.4, T('c_entra') + 0.8));
  sparkles(480, 470, 190, t, fu * (1 - seg(t, T('c_entra'), T('c_entra') + 0.5)));
}

/* ================= CENA 2: jornal ================= */
function newspaper(a, sc, rot) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(480, 650); ctx.rotate(rot); ctx.scale(sc, sc);
  rrect(-330, -330, 660, 660, 6); ctx.fillStyle = '#efe6cf'; ctx.fill();
  ctx.fillStyle = 'rgba(120,90,40,0.12)'; for (let i = 0; i < 9; i++) ellipse(-300 + rnd(i) * 600, -300 + rnd(i + 3) * 600, 30 + rnd(i + 5) * 40, 20, 'rgba(140,100,40,0.1)');
  txt('JORNAL', 0, -282, 50, '#1d1a14', { w: 900, ls: 8 });
  ctx.fillStyle = '#1d1a14'; ctx.fillRect(-300, -248, 600, 4); ctx.fillRect(-300, -210, 600, 2);
  txt('1911', 0, -229, 26, '#1d1a14', { w: 800, ls: 4 });
  txt('MONA LISA', 0, -150, 76, '#1d1a14', { w: 900 }); txt('DESAPARECE', 0, -78, 76, '#1d1a14', { w: 900 });
  ctx.save(); ctx.translate(-280, -20); ctx.scale(1, 1); ctx.fillStyle = '#d8ccae'; ctx.fillRect(0, 0, 240, 280); ctx.translate(55, 35); monaLisa(130, { empty: true }); ctx.restore();
  ctx.fillStyle = 'rgba(29,26,20,0.55)'; for (let i = 0; i < 11; i++) ctx.fillRect(-10, -10 + i * 26, 290 - (i % 4) * 30, 9);
  ctx.restore();
}
function scene2(t) {
  const tf = T('c_1911'), x = eio(seg(t, tf - 0.3, tf + 0.5));
  if (x < 1) {
    ctx.save(); ctx.globalAlpha = 1 - x; ctx.filter = 'grayscale(0.9) brightness(0.75)'; heist1(9.0); ctx.filter = 'none'; screenT();
    const pa = eo(seg(t, 10.0, 10.25)); ctx.globalAlpha *= pa; ctx.fillStyle = '#fff'; rrect(420, 400, 40, 120, 8); ctx.fill(); rrect(500, 400, 40, 120, 8); ctx.fill(); ctx.restore();
  }
  const na = eo(seg(t, tf - 0.2, tf + 0.6));
  newspaper(na, lerp(0.2, 1, eo(seg(t, tf - 0.2, tf + 0.7))), lerp(-4, -0.03, eo(seg(t, tf - 0.2, tf + 0.7))));
  const chips = [['sem arma', 0], ['sem alarme', 1], ['sem ninguém perceber', 2]];
  chips.forEach(([s, i]) => { const a = eo(seg(t, VOP('c_sem', 0) + i * 0.55, VOP('c_sem', 0) + i * 0.55 + 0.35)); const x = [215, 455, 745][i] - (i === 2 ? 0 : 0);
    if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; const w = measure(s, 30, 800) + 50; ctx.translate(i === 2 ? 480 : [260, 700][i], i === 2 ? 1065 : 1000); ctx.scale(eback(a), eback(a));
    rrect(-w / 2, -30, w, 60, 30); ctx.fillStyle = 'rgba(8,12,28,0.93)'; ctx.fill(); ctx.strokeStyle = COL.red; ctx.lineWidth = 3; ctx.stroke(); txt(s, 0, 2, 30, '#fff', { w: 800 }); ctx.restore(); });
}

/* ================= CENA 3: quem roubou ================= */
function scene3(t) {
  camOn(8.2, 1.4, 4.4, 1.45, 780);
  const gv = eio(seg(t, T('c_vidro') + 0.2, VOP('c_vidro', 1) + 0.4));
  gallery(t, { mona: 'full', glass: gv });
  const mc = monaC(), pp = S(6.0, 1.4, 0), s = pupS();
  // vidro sendo carregado até o quadro
  const carry = gv < 1 && t > T('c_vidro') - 0.6;
  const hand = carry ? [lerp(pp[0] + s * 0.55, mc[0] - 60, gv), lerp(pp[1] - s * 0.6, mc[1], gv)] : null;
  puppet(pp[0], pp[1], s, { col: '#eef0f2', coat: true, legs: '#3b4252', handR: hand, ring: eo(seg(t, T('c_nome'), T('c_nome') + 0.5)) * (1 - seg(t, T('c_louvre'), T('c_louvre') + 0.4)) });
  if (carry && t > T('c_vidro') - 0.6) { ctx.save(); ctx.globalAlpha = seg(t, T('c_vidro') - 0.6, T('c_vidro') - 0.2) * (1 - gv); ctx.fillStyle = 'rgba(160,210,255,0.3)'; ctx.strokeStyle = 'rgba(210,240,255,0.9)'; ctx.lineWidth = 3; rrect(hand[0] - 60, hand[1] - 110, 120, 170, 6); ctx.fill(); ctx.stroke(); ctx.restore(); }
  sparkles(mc[0], mc[1], 170, t, seg(gv, 0.9, 1) * (1 - seg(t, VOP('c_vidro', 1) + 1.2, VOP('c_vidro', 1) + 1.8)));
  const na = eo(seg(t, T('c_nome') + 0.1, T('c_nome') + 0.6));
  if (na > 0) { ctx.save(); ctx.globalAlpha = na * (1 - seg(t, VOP('c_louvre', 1) - 0.3, VOP('c_louvre', 1))); ctx.translate(480, 380); const k = eback(na); ctx.scale(k, k);
    rrect(-270, -60, 540, 120, 16); ctx.fillStyle = 'rgba(8,12,28,0.94)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3; ctx.stroke();
    txt('Vincenzo Peruggia', 0, -10, 48, '#fff', { w: 900 }); txt('o ladrão', 0, 34, 26, COL.muted, { w: 600 }); ctx.restore(); }
  const la = eo(seg(t, VOP('c_louvre', 1) - 0.1, VOP('c_louvre', 1) + 0.4));
  pill(['Louvre', 'museu em Paris'], 480, 400, { alpha: la * (1 - seg(t, T('c_vidro') - 0.3, T('c_vidro'))), pop: eback(la), size: 46, tail: false, col: COL.accent });
  const ea = eo(seg(t, T('c_louvre') + 0.3, T('c_louvre') + 0.8));
  pill('ex-funcionário do museu', pp[0], pp[1] - s * 1.25, { alpha: ea, pop: eback(ea), size: 34 });
  const va = eo(seg(t, VOP('c_vidro', 1), VOP('c_vidro', 1) + 0.4));
  pill('caixa de vidro', 480, 400, { alpha: va, pop: eback(va), size: 44, tail: false, col: COL.accent });
}

/* ================= CENA 4: como ele fez ================= */
function scene4(t) {
  const tp = T('c_porta'), tm = T('c_moldura'), m1 = VOP('c_moldura', 1), m2 = VOP('c_moldura', 2);
  camOn(lerp(4.5, 7.2, eio(seg(t, tp + 1.0, tm))), 1.6, 3.4, 1.05, 770);
  const take = eio(seg(t, tm + 0.3, m1 - 0.1)), hide = eio(seg(t, m1, m1 + 0.7));
  gallery(t, { mona: take > 0 ? 'frame' : 'full', doorOpen: Math.max(seg(t, tp - 0.3, tp + 0.1) * (1 - seg(t, tp + 0.9, tp + 1.3)), seg(t, m2 + 0.6, m2 + 1.0) * (1 - seg(t, m2 + 1.8, m2 + 2.2))) });
  // funcionários que nem olham
  const busy = [[2.6, 4.2, '#eef0f2'], [13.8, 4.0, '#eef0f2']];
  const se = eo(seg(t, T('c_estranhou'), T('c_estranhou') + 0.3)) * (1 - seg(t, tm - 0.2, tm + 0.2));
  busy.forEach(([x, y, c], i) => { const p = S(x, y, 0); const r = puppet(p[0], p[1], pupS(), { col: c, coat: true, legs: '#3b4252', angR: 0.6 + Math.sin(t * 3 + i) * 0.3, angL: -0.3, flip: i === 0 });
    if (se > 0) bubble(p[0] + 60, p[1] - pupS() * 1.25, 90, 70, se, () => txt('…', 0, -6, 44, '#222', { w: 900 })); });
  // ladrão
  const inn = eio(seg(t, tp, tm + 0.1)), out = eio(seg(t, m2 - 0.4, m2 + 1.6));
  const x = lerp(lerp(1.7, 8.0, inn), 1.7, out), y = lerp(lerp(0.8, 1.2, inn), 0.8, out);
  const al = (t < tp ? seg(t, tp - 0.2, tp + 0.2) : 1) * (1 - seg(out, 0.9, 1));
  const moving = (t > tp && t < tm + 0.1) || (t > m2 - 0.4 && t < m2 + 1.6);
  const mc = monaC(), pp = S(x, y, 0), s = pupS();
  const reach = t > tm && t < m1 + 0.6;
  const hand = reach ? [lerp(mc[0], pp[0] + s * 0.2, take), lerp(mc[1], pp[1] - s * 0.55, take)] : null;
  puppet(pp[0], pp[1], s, { col: '#eef0f2', coat: true, legs: '#3b4252', walk: moving ? t * 9 : null, handR: hand, bulge: hide > 0.5 ? 1 : 0, alpha: al, flip: out > 0 && out < 1, ring: 0.75 * eo(seg(t, tp + 0.2, tp + 0.7)) });
  { const dp = S(1.7, 0, 3.2); const pa = eo(seg(t, tp, tp + 0.4)) * (1 - seg(t, T('c_jaleco') + 0.1, T('c_jaleco') + 0.4)); pill('porta dos funcionários', dp[0] + 40, dp[1] - 20, { alpha: pa, pop: eback(pa), size: 32 }); }
  if (take > 0 && hide < 1) { ctx.save(); ctx.globalAlpha = al; heldPainting(lerp(mc[0], pp[0], hide), lerp(mc[1], pp[1] - s * 0.55, hide), lerp(0.92, 0.3, hide), 0, true); ctx.restore(); }
  // segunda-feira / fechado
  const da = eo(seg(t, T('c_segunda'), T('c_segunda') + 0.5));
  if (da > 0) { ctx.save(); ctx.globalAlpha = da * (1 - seg(t, T('c_jaleco') - 0.3, T('c_jaleco'))); ctx.translate(480, 390); const k = eback(da); ctx.scale(k, k);
    rrect(-190, -70, 180, 140, 14); ctx.fillStyle = '#f2eee4'; ctx.fill(); ctx.fillStyle = COL.red; rrect(-190, -70, 180, 40, 14); ctx.fill(); ctx.fillRect(-190, -45, 180, 15);
    txt('SEGUNDA', -100, -50, 22, '#fff', { w: 900, ls: 1 }); txt('FEIRA', -100, 20, 34, '#1d1a14', { w: 900 });
    const fa = seg(t, VOP('c_segunda', 1), VOP('c_segunda', 1) + 0.4); ctx.globalAlpha *= fa; rrect(20, -40, 190, 80, 12); ctx.fillStyle = COL.red; ctx.fill(); txt('FECHADO', 115, 2, 32, '#fff', { w: 900, ls: 2 }); ctx.restore(); }
  const ja = eo(seg(t, T('c_jaleco') + 0.2, T('c_jaleco') + 0.6)) * (1 - seg(t, T('c_estranhou') - 0.1, T('c_estranhou') + 0.2));
  pill('jaleco branco', pp[0], pp[1] - s * 1.2, { alpha: ja * al, pop: eback(ja), size: 34 });
  const ma = eo(seg(t, tm + 0.6, tm + 1.0)) * (1 - seg(t, m1 + 0.4, m1 + 0.8));
  pill('fora da moldura', mc[0], mc[1] - 180, { alpha: ma, size: 34, col: COL.accent });
}
function onWallText() { onWall(() => { faceSign(); }); }
function faceSign() { ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `900 ${34}px ${FONT}`; ctx.fillStyle = '#1d1a14'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FUNCIONÁRIOS', 170, 265); ctx.restore(); }

/* ================= CENA 5: ninguém notou ================= */
function clock(x, y, r, hrs, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#f2eee4'; ctx.fill(); ctx.lineWidth = r * 0.1; ctx.strokeStyle = COL.accent; ctx.stroke();
  ctx.fillStyle = '#1d1a14'; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; ctx.beginPath(); ctx.arc(Math.sin(an) * r * 0.78, -Math.cos(an) * r * 0.78, r * 0.04, 0, 7); ctx.fill(); }
  const ah = hrs / 12 * 6.283, am = hrs * 6.283; ctx.strokeStyle = '#1d1a14'; ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ah) * r * 0.45, -Math.cos(ah) * r * 0.45); ctx.stroke();
  ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(am) * r * 0.68, -Math.cos(am) * r * 0.68); ctx.stroke();
  ctx.restore();
}
function scene5(t) {
  const tv = T('c_vazia'), ts = T('c_seguinte'), s1 = VOP('c_seguinte', 1);
  camOn(8.2, 1.5, 3.6, 1.2, 760);
  gallery(t, { mona: 'empty', door: false });
  const mc = monaC();
  const wk = eio(seg(t, 54.2, tv + 0.5)), wk2 = eio(seg(t, VOP('c_vazia', 1) + 0.6, ts + 0.6));
  const x = lerp(lerp(3.0, 8.3, wk), 14, wk2), pp = S(x, 1.8, 0), s = pupS();
  const shrug = seg(t, tv + 0.5, tv + 0.8) * (1 - seg(t, VOP('c_vazia', 1) + 0.4, VOP('c_vazia', 1) + 0.7));
  const moving = (t > 54.2 && t < tv + 0.5) || (t > VOP('c_vazia', 1) + 0.6 && t < ts + 0.6);
  puppet(pp[0], pp[1], s, { col: '#1f3160', hat: 'cap', walk: moving ? t * 9 : null, handL: shrug > 0 ? [pp[0] - s * 0.4, pp[1] - s * 0.95 * shrug - s * 0.3] : null, handR: shrug > 0 ? [pp[0] + s * 0.4, pp[1] - s * 0.95 * shrug - s * 0.3] : null, alpha: 1 - seg(wk2, 0.8, 1) });
  bubble(pp[0] + 120, pp[1] - s * 1.3, 100, 90, shrug, () => txt('?', 0, 2, 60, '#1d1a14', { w: 900 }));
  const va = eo(seg(t, tv + 0.2, tv + 0.6)) * (1 - seg(t, ts - 0.3, ts));
  pill('parede vazia', mc[0], mc[1] - 190, { alpha: va, size: 36 });
  // relógio até o dia seguinte e alerta
  const ca = eo(seg(t, ts - 0.2, ts + 0.3));
  clock(480, 520, 130, 9 + 24 * eio(seg(t, ts + 0.1, s1 - 0.1)), ca * (1 - seg(t, s1 + 0.9, s1 + 1.3)));
  pill('dia seguinte', 480, 720, { alpha: eo(seg(t, s1 - 0.4, s1)) * (1 - seg(t, s1 + 0.9, s1 + 1.3)), size: 38, tail: false, col: COL.accent });
  const ra = eo(seg(t, s1 + 0.3, s1 + 0.7));
  if (ra > 0) { ctx.save(); ctx.globalAlpha = ra * (0.25 + 0.15 * Math.sin(t * 10)); ctx.fillStyle = COL.red; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.globalAlpha = ra; ctx.translate(480, 520); const k = eback(ra); ctx.scale(k, k);
    rrect(-300, -80, 600, 160, 20); ctx.fillStyle = COL.red; ctx.fill(); txt('⚠ ALERTA', 0, -22, 50, '#fff', { w: 900, ls: 3 }); txt('a Mona Lisa sumiu', 0, 36, 36, '#fff', { w: 700 }); ctx.restore(); }
}

/* ================= CENA 6: dois anos escondida ================= */
function trunk(x, y, s, open) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#5a3a20'; rrect(-s, -s * 0.6, 2 * s, s * 0.6, 10); ctx.fill();
  ctx.fillStyle = '#b8892e'; ctx.fillRect(-s, -s * 0.36, 2 * s, s * 0.06); for (const k of [-0.6, 0.6]) ctx.fillRect(k * s - s * 0.05, -s * 0.6, s * 0.1, s * 0.6);
  ctx.save(); ctx.translate(0, -s * 0.6); ctx.scale(1, lerp(1, -1.2, open));
  ctx.fillStyle = '#6b4628'; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(-s, -s * 0.2); ctx.quadraticCurveTo(0, -s * 0.5, s, -s * 0.2); ctx.lineTo(s, 0); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.restore();
}
function train(x, y, s, t) {
  ctx.save(); ctx.translate(x, y);
  for (let c = 0; c < 3; c++) { const cx = -c * s * 1.25; ctx.fillStyle = c ? '#7a2a2a' : '#2a2f3f'; rrect(cx - s * 0.55, -s * 0.6, s * 1.1, s * 0.5, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; if (c) for (let w = 0; w < 3; w++) ctx.fillRect(cx - s * 0.42 + w * s * 0.3, -s * 0.5, s * 0.18, s * 0.15);
    ctx.fillStyle = '#111'; for (const k of [-0.3, 0.3]) { ctx.beginPath(); ctx.arc(cx + k * s, -s * 0.08, s * 0.1, 0, 7); ctx.fill(); } }
  ctx.fillStyle = '#2a2f3f'; ctx.fillRect(s * 0.15, -s * 0.85, s * 0.14, s * 0.3);
  for (let i = 0; i < 4; i++) { const ph = (t * 1.2 + i / 4) % 1; ctx.save(); ctx.globalAlpha *= 0.5 * (1 - ph); ctx.beginPath(); ctx.arc(s * 0.22 - ph * s * 0.9, -s * 0.9 - ph * s * 0.5, s * (0.08 + ph * 0.15), 0, 7); ctx.fillStyle = '#d8dde6'; ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function scene6(t) {
  const t13 = T('c_1913'), tf = T('c_florenca'), tpo = T('c_policia');
  const xA = eio(seg(t, t13 - 0.3, t13 + 0.3)), xB = eio(seg(t, tf + 0.6, tf + 1.2));
  if (xA < 1) { // quartinho com o baú
    ctx.save(); ctx.globalAlpha = (1 - xA) * eo(seg(t, 66, 66.4));
    camOn(3, 2.5, 2, 1.3, 800); worldT();
    box(0, 0, -0.3, 7, 6, 0.3, '#2a2030'); box(0, -0.4, 0, 7, 0.4, 6, '#3a3352'); box(-0.4, -0.4, 0, 0.4, 6.4, 6, '#2f2a44');
    face('L', 0, 0, 6, () => { ctx.fillStyle = '#1a1830'; ctx.fillRect(4.2, 1.2, 1.8, 1.6); ctx.fillStyle = '#e9d89a'; ctx.beginPath(); ctx.arc(4.7, 1.7, 0.25, 0, 7); ctx.fill(); ctx.strokeStyle = '#5a4a70'; ctx.lineWidth = 0.08; ctx.strokeRect(4.2, 1.2, 1.8, 1.6); ctx.beginPath(); ctx.moveTo(5.1, 1.2); ctx.lineTo(5.1, 2.8); ctx.stroke(); });
    box(0.4, 0.3, 0, 2.5, 1.5, 1.4, '#6b5a7a'); box(0.4, 0.3, 1.4, 2.5, 1.5, 0.3, '#e8e2d0');
    screenT();
    const op = eio(seg(t, 66.6, 67.4)), tp = S(4.4, 3.4, 0);
    trunk(tp[0], tp[1], 160, op);
    if (op > 0.5) { ctx.save(); ctx.translate(tp[0] - 60, tp[1] - 96 - 110 * eo(seg(op, 0.5, 1))); monaLisa(120); ctx.restore(); ctx.save(); ctx.translate(tp[0], tp[1]); ctx.fillStyle = '#5a3a20'; rrect(-160, -96, 320, 96, 12); ctx.fill(); ctx.fillStyle = '#b8892e'; ctx.fillRect(-160, -58, 320, 9); for (const k of [-0.6, 0.6]) ctx.fillRect(k * 160 - 8, -96, 16, 96); ctx.restore(); }
    const da = eo(seg(t, T('c_dois'), T('c_dois') + 0.5));
    pill(['2 anos escondida', 'no apartamento, em Paris'], 480, 400, { alpha: da, pop: eback(da), size: 42, subSize: 32, tail: false, col: COL.accent, subCol: '#fff' });
    ctx.restore();
  }
  if (xA > 0 && xB < 1) { // trem pra Itália
    ctx.save(); ctx.globalAlpha = xA * (1 - xB);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(60, 820); ctx.lineTo(900, 820); ctx.stroke();
    ctx.lineWidth = 4; for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.moveTo(70 + i * 40, 812); ctx.lineTo(80 + i * 40, 832); ctx.stroke(); }
    pill('Paris', 150, 900, { size: 34, tail: false }); pill('Itália', 790, 900, { size: 34, tail: false, col: COL.accent });
    const u = eio(seg(t, t13, tf + 0.6));
    train(lerp(150, 980, u), 818, 120, t);
    const ya = eo(seg(t, t13 + 0.1, t13 + 0.5));
    pill('1913', 480, 420, { alpha: ya, pop: eback(ya), size: 56, tail: false, col: COL.accent });
    const fa = eo(seg(t, VOP('c_florenca', 1) - 0.1, VOP('c_florenca', 1) + 0.3));
    txt('Florença', 790, 960, 30, COL.muted, { w: 700, alpha: fa });
    ctx.restore();
  }
  if (xB > 0) { // comerciante com lupa, telefone
    ctx.save(); ctx.globalAlpha = xB;
    camOn(4, 2, 2, 1.25, 800); worldT();
    box(0, 0, -0.3, 9, 6, 0.3, '#2a2038'); box(1.5, 1.0, 0, 5, 2.2, 2.6, '#5a3a24'); box(1.4, 0.9, 2.6, 5.2, 2.4, 0.2, '#7a5634');
    screenT();
    const dp = S(3.0, 0.0, 0); const ds = 5.5 * U * CAM.z;
    const lupe = seg(t, tf + 1.2, tpo + 0.5), ph = seg(t, VOP('c_policia', 1) - 0.2, VOP('c_policia', 1) + 0.3);
    const pc = S(4.2, 2.0, 2.8);
    const r = puppet(dp[0], dp[1], ds, { col: '#5a4a6a', tie: COL.accent, handR: ph > 0 ? [dp[0] + ds * 0.25, dp[1] - ds * 0.95] : [pc[0] + Math.sin(t * 2) * 20, pc[1] - 60], handL: [pc[0] - 120, pc[1] - 40] });
    ctx.save(); ctx.translate(pc[0] - 55, pc[1] - 160); ctx.rotate(-0.05); monaLisa(110); ctx.restore();
    if (ph <= 0) { const h = r.hr; ctx.save(); ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(h[0] + 30, h[1] - 30); ctx.stroke(); ctx.beginPath(); ctx.arc(h[0] + 55, h[1] - 55, 38, 0, 7); ctx.fillStyle = 'rgba(200,230,255,0.25)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 8; ctx.stroke(); ctx.restore(); }
    const va = eo(seg(t, T('c_policia') + 0.4, T('c_policia') + 0.8));
    if (va > 0) { ctx.save(); ctx.globalAlpha = va; pill('é o verdadeiro', pc[0], pc[1] - 200, { size: 36, col: COL.green }); ctx.restore(); }
    phone(pc[0] + 170, pc[1] - 10, 60, ph > 0 ? 1 : 0, t);
    const pa = eo(seg(t, VOP('c_policia', 1) + 0.1, VOP('c_policia', 1) + 0.5));
    pill('chamou a polícia', 480, 400, { alpha: pa, pop: eback(pa), size: 44, tail: false, col: COL.accent });
    const ca = eo(seg(t, tf + 1.0, tf + 1.4)) * (1 - seg(t, T('c_policia') + 0.2, T('c_policia') + 0.5));
    pill('comerciante de arte', dp[0], dp[1] - ds * 1.2, { alpha: ca, size: 34 });
    ctx.restore();
  }
}

/* ================= CENA 7: a ironia ================= */
function crowd(xs, y0, t, phones, a) {
  const cols = ['#3d4a6e', '#6a4a5a', '#3f5a52', '#5a5240', '#4a3f6a', '#2f4a6a'];
  xs.forEach((x, i) => { const yb = y0 + (i % 2) * 40, s = 230; const hand = phones ? [x + 40, yb - s * 1.15 - Math.sin(t * 2 + i) * 8] : null;
    const r = puppet(x, yb, s, { col: cols[i % 6], handR: hand, alpha: a });
    if (phones && a > 0 && r.hr) { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = '#0d0f18'; rrect(r.hr[0] - 14, r.hr[1] - 50, 28, 46, 5); ctx.fill(); if (Math.sin(t * 5 + i * 2.3) > 0.85) { ctx.fillStyle = 'rgba(255,255,230,0.95)'; ctx.beginPath(); ctx.arc(r.hr[0], r.hr[1] - 30, 22, 0, 7); ctx.fill(); } ctx.restore(); } });
}
function scene7(t) {
  const tsu = T('c_sumico'), tfa = T('c_famoso');
  const back = eio(seg(t, tfa - 0.2, tfa + 0.6));
  camOn(8.2, 1.5, 3.8, 1.15, 720);
  gallery(t, { mona: back > 0.5 ? 'full' : (t < tsu - 0.2 ? 'full' : 'empty'), door: false, glass: back > 0.5 ? 1 : 0 });
  const mc = monaC();
  // antes: quadro comum, ninguém olhando
  const na = eo(seg(t, VOP('c_nem', 1) - 0.2, VOP('c_nem', 1) + 0.3)) * (1 - seg(t, tsu - 0.3, tsu));
  pill('nem era o mais famoso', mc[0], mc[1] - 200, { alpha: na, pop: eback(na), size: 36 });
  // jornais voando e fila na parede vazia
  const qa = eo(seg(t, tsu, tsu + 0.6)) * (1 - back);
  if (qa > 0) {
    for (let i = 0; i < 5; i++) { const ph = clamp((t - tsu - i * 0.35) / 1.6); if (ph <= 0 || ph >= 1) continue; ctx.save(); ctx.globalAlpha = qa * Math.sin(ph * Math.PI); ctx.translate(lerp(-100, 1000, ph), 380 + i * 30 + Math.sin(ph * 6) * 30); ctx.rotate(ph * 4 + i); ctx.scale(0.22, 0.22); ctx.translate(-480, -650); newspaper(1, 1, 0); ctx.restore(); }
    const shift = ((t - tsu) * 60) % 160;
    crowd([200, 330, 460, 590, 720].map(x => x + 0), 1060, t, false, qa);
    pill('fila pra ver a parede vazia', 480, 400, { alpha: eo(seg(t, VOP('c_sumico', 1) - 0.2, VOP('c_sumico', 1) + 0.3)) * qa, size: 34, tail: false });
  }
  if (back > 0) {
    crowd([160, 290, 420, 550, 680, 810], 1080, t, true, back);
    sparkles(mc[0], mc[1], 180, t, back);
    pill('o mais famoso do mundo', 480, 380, { alpha: eo(seg(t, VOP('c_famoso', 1) - 0.1, VOP('c_famoso', 1) + 0.4)), size: 40, tail: false, col: COL.accent });
  }
}

/* ================= CENA 8: zoom no rosto ================= */
function scene8(t) {
  const z = eio(seg(t, 94, 96.5));
  const w = lerp(330, 1250, z);
  ctx.save(); ctx.translate(480 - w / 2, lerp(470, 220, z) - lerp(0, w * 0.12, z)); monaLisa(w); ctx.restore();
  const fa = eo(seg(t, VOP('c_ouseja', 1) - 0.1, VOP('c_ouseja', 1) + 0.4)) * (1 - seg(t, T('c_comenta') - 0.2, T('c_comenta') + 0.1));
  pill('fama de graça', 480, 360, { alpha: fa, pop: eback(fa), size: 48, tail: false, col: COL.accent });
  const b = seg(t, T('c_comenta'), T('c_comenta') + 0.5);
  if (b > 0) {
    ctx.save(); ctx.translate(690, 420); const k = eback(b); ctx.scale(k, k);
    rrect(-150, -85, 300, 170, 40); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-130, 140); ctx.lineTo(-30, 80); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 12; ctx.beginPath(); ctx.arc(-60 + i * 60, -bob, 20, 0, 7); ctx.fillStyle = '#0b1226'; ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- títulos ---------- */
const TITLES = [['A VIRADA', 's2'], ['QUEM ROUBOU', 's3'], ['COMO ELE FEZ', 's4'], ['NINGUÉM NOTOU', 's5'], ['DOIS ANOS ESCONDIDA', 's6'], ['O DETALHE', 's7']];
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
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'destination-out';
  const mk = g.createLinearGradient(0, 0, 0, H); mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(150 / H, 'rgba(0,0,0,1)'); mk.addColorStop(290 / H, 'rgba(0,0,0,0)');
  mk.addColorStop(1100 / H, 'rgba(0,0,0,0)'); mk.addColorStop(1215 / H, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = mk; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  MAIN.save(); MAIN.globalAlpha = alpha; MAIN.translate(FX, FY); MAIN.scale(scale, scale); MAIN.translate(-FX, -FY); MAIN.drawImage(c, 0, 0); MAIN.restore();
}
const TR = 0.45;
function background() {
  const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 80, W * 0.45, H * 0.45, H * 0.85);
  g.addColorStop(0, '#16224a'); g.addColorStop(0.55, '#0c1532'); g.addColorStop(1, '#050915');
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
  g.addColorStop(0, 'rgba(4,7,18,0)'); g.addColorStop(0.35, 'rgba(4,7,18,0.72)'); g.addColorStop(0.8, 'rgba(4,7,18,0.72)'); g.addColorStop(1, 'rgba(4,7,18,0)');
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
  g.addColorStop(0, 'rgba(4,7,18,0)'); g.addColorStop(0.4, 'rgba(4,7,18,0.5)'); g.addColorStop(1, 'rgba(4,7,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(4,7,18,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
