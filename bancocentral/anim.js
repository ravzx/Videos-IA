'use strict';
/* ================================================================
   "Como tirar R$ 160 milhões do Banco Central?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#7ed957', text: '#f6f0e4', muted: '#cbb89a', red: '#ff5a4a', green: '#7ed957', blue: '#4aa3ff', earth: '#6b4a2b',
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
  ctx.fillStyle = o.bg || 'rgba(24,16,9,0.94)'; ctx.fill();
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
   Cenas — "Como tirar R$ 160 milhões do Banco Central?"
   Bonecos genéricos sem rosto, prédio genérico (sem logo oficial).
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);
const PANEL = 'rgba(24,16,9,0.94)';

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
  ctx.fillStyle = o.legs || shade(body, -0.4);
  rrect(x - s * 0.17 + sw * s * 0.06, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill(); rrect(x + s * 0.03 - sw * s * 0.06, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill();
  const hl = arm(sh, o.handL, o.angL ?? (-0.15 + sw * 0.35));
  const bot = yb - s * 0.32;
  rrect(x - s * 0.25, yb - s * 0.8, s * 0.5, bot - (yb - s * 0.8), s * 0.12);
  const g = ctx.createLinearGradient(x - s * 0.25, 0, x + s * 0.25, 0); g.addColorStop(0, shade(body, 0.12)); g.addColorStop(1, shade(body, -0.2)); ctx.fillStyle = g; ctx.fill();
  if (o.vest) { ctx.fillStyle = o.vest; ctx.fillRect(x - s * 0.25, yb - s * 0.62, s * 0.5, s * 0.06); ctx.fillRect(x - s * 0.25, yb - s * 0.48, s * 0.5, s * 0.06); }
  ctx.fillStyle = skin; ctx.fillRect(x - s * 0.05, yb - s * 0.86, s * 0.1, s * 0.08);
  const hg = ctx.createRadialGradient(x - s * 0.05, yb - s * 1.0, s * 0.02, x, yb - s * 0.96, s * 0.16); hg.addColorStop(0, shade(skin, 0.2)); hg.addColorStop(1, shade(skin, -0.15));
  ctx.beginPath(); ctx.arc(x, yb - s * 0.97, s * 0.14, 0, 7); ctx.fillStyle = hg; ctx.fill();
  if (o.hat === 'cap') { ctx.fillStyle = o.capCol || '#1b2a4a'; ctx.beginPath(); ctx.ellipse(x, yb - s * 1.07, s * 0.15, s * 0.07, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - s * 0.15, yb - s * 1.08, s * 0.3, s * 0.04); ctx.fillStyle = shade(o.capCol || '#1b2a4a', -0.3); ctx.fillRect(x + s * 0.02, yb - s * 1.06, s * 0.2, s * 0.03); ctx.fillStyle = '#f0c24f'; ctx.fillRect(x - s * 0.03, yb - s * 1.13, s * 0.06, s * 0.04); }
  if (o.hat === 'helmet') { ctx.fillStyle = '#f0b429'; ctx.beginPath(); ctx.ellipse(x, yb - s * 1.04, s * 0.17, s * 0.13, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - s * 0.19, yb - s * 1.05, s * 0.38, s * 0.035); }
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
  rrect(-w / 2, -h / 2, w, h, 14); ctx.fillStyle = 'rgba(24,16,9,0.88)'; ctx.fill(); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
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
function card(x, y, w, h, a, border, draw) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(a); ctx.translate(x, y); const k = eback(clamp(a)); ctx.scale(k, k);
  rrect(-w / 2, -h / 2, w, h, 22); ctx.fillStyle = PANEL; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = border || COL.accent; ctx.stroke();
  draw(); ctx.restore();
}
function badge(label, x, y, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; rrect(x - 150, y - 34, 300, 68, 34); ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.moveTo(x - 112, y - 15); ctx.lineTo(x - 86, y); ctx.lineTo(x - 112, y + 15); ctx.closePath(); ctx.fill(); txt(label, x + 18, y + 2, 34, '#fff', { w: 900, ls: 3 }); ctx.restore();
}
function calendar(x, y, top, big, a, col = COL.red) {
  card(x, y, 220, 170, a, col, () => { ctx.fillStyle = col; rrect(-110, -85, 220, 52, 22); ctx.fill(); ctx.fillRect(-110, -55, 220, 22); txt(top, 0, -58, 26, '#fff', { w: 900, ls: 2 }); txt(big, 0, 20, 44, '#fff', { w: 900 }); });
}
function counterCard(x, y, label, value, a, w = 640) {
  card(x, y, w, 170, a, COL.accent, () => { txt(label, 0, -44, 28, COL.muted, { w: 700 }); txt(value, 0, 22, 66, COL.accent, { w: 900 }); });
}
// nota genérica (sem desenho real)
function note(x, y, w, rot, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); const h = w * 0.48;
  rrect(-w / 2, -h / 2, w, h, w * 0.05); ctx.fillStyle = '#d99a52'; ctx.fill(); ctx.strokeStyle = '#8a5a26'; ctx.lineWidth = Math.max(1, w * 0.02); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,20,0.5)'; ctx.strokeRect(-w * 0.42, -h * 0.36, w * 0.84, h * 0.72);
  ctx.beginPath(); ctx.arc(-w * 0.2, 0, h * 0.26, 0, 7); ctx.fillStyle = 'rgba(255,230,190,0.55)'; ctx.fill();
  txt('50', w * 0.22, h * 0.03, h * 0.5, '#5a3410', { w: 900 });
  ctx.restore();
}
// rolo de "grama" (saco de terra disfarçado), em tela
function grassRoll(x, y, r, len, reveal = 0, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  rrect(-len / 2, -r, len, 2 * r, r * 0.3); ctx.fillStyle = '#3f8a2a'; ctx.fill();
  ctx.strokeStyle = 'rgba(160,230,110,0.55)'; ctx.lineWidth = 2; for (let i = 0; i < len / 9; i++) { const xx = -len / 2 + 4 + i * 9; ctx.beginPath(); ctx.moveTo(xx, -r + 2); ctx.lineTo(xx + 3, -r - 5); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(len / 2, 0, r * 0.45, r, 0, 0, 7); ctx.fillStyle = '#4f9e35'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(len / 2, 0, r * 0.3, r * 0.7, 0, 0, 7); ctx.fillStyle = mix('#2e6a1e', '#7a5230', reveal); ctx.fill();
  if (reveal > 0) { ctx.save(); ctx.globalAlpha *= reveal; ctx.beginPath(); rrect(-len / 2 + r * 0.4, -r * 0.55, len * 0.7, r * 1.1, r * 0.3); ctx.fillStyle = '#7a5230'; ctx.fill(); ctx.fillStyle = '#5a3a20'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-len / 2 + r * 0.7 + rnd(i) * len * 0.62, (rnd(i + 9) - 0.5) * r * 0.8, 3 + rnd(i + 4) * 4, 0, 7); ctx.fill(); } ctx.restore(); }
  ctx.restore();
}
function shovelAt(hx, hy, ang, len, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(hx, hy); ctx.rotate(ang);
  ctx.strokeStyle = '#a0703c'; ctx.lineWidth = len * 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -len * 0.25); ctx.lineTo(0, len * 0.75); ctx.stroke();
  ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(-len * 0.12, len * 0.72); ctx.lineTo(len * 0.12, len * 0.72); ctx.lineTo(len * 0.1, len * 0.98); ctx.quadraticCurveTo(0, len * 1.06, -len * 0.1, len * 0.98); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function dirt(x, y, t, a, n = 6) {
  if (a <= 0) return;
  for (let i = 0; i < n; i++) { const ph = (t * 1.6 + i / n) % 1; ctx.save(); ctx.globalAlpha *= a * (1 - ph); ctx.fillStyle = i % 2 ? '#7a5230' : '#5e3e22';
    ctx.beginPath(); ctx.arc(x + (rnd(i) - 0.3) * 90 * ph, y - Math.sin(ph * Math.PI) * 70 - ph * 10, 5 + rnd(i + 2) * 6, 0, 7); ctx.fill(); ctx.restore(); }
}

/* ---------- mundo: casa e banco ---------- */
const PZ = 4.6;
const pupS = () => PZ * U * CAM.z;
function ground(x0, y0, w, d, col = '#4a3520') { box(x0, y0, -0.3, w, d, 0.3, col, { edgeCol: 'rgba(255,255,255,0.05)' }); }
// casa: x,y canto de trás; w ao longo de x, d ao longo de y; fachada na face y+d
const HOUSE = { x: 0, y: 0, w: 8, d: 5, h: 4.4 };
function house(o = {}) {
  const { x, y, w, d, h } = HOUSE;
  box(x, y, 0, w, d, h, '#cdb38a', { edgeCol: 'rgba(255,255,255,0.15)' });
  // telhado (duas águas, cumeeira ao longo de x)
  const r = 2.2, a1 = P(x + w + 0.3, y - 0.3, h), a2 = P(x + w + 0.3, y + d + 0.3, h), top2 = P(x + w + 0.3, y + d / 2, h + r), top1 = P(x - 0.3, y + d / 2, h + r), f1 = P(x - 0.3, y + d + 0.3, h);
  poly([a1, a2, top2], '#7a3e26'); poly([f1, a2, top2, top1], '#a5512e', 'rgba(255,255,255,0.12)', 1);
  face('L', x, y + d, h, () => {
    ctx.fillStyle = '#4a2f1c'; ctx.fillRect(1.0, 1.9, 1.5, 2.5);                    // porta
    ctx.fillStyle = '#7a5232'; ctx.fillRect(1.0, 1.9, 1.5 * (1 - 0.7 * (o.door || 0)), 2.5);
    ctx.fillStyle = '#2a3a48'; ctx.fillRect(4.6, 2.0, 2.4, 1.3); ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 0.12; ctx.strokeRect(4.6, 2.0, 2.4, 1.3);
    ctx.beginPath(); ctx.moveTo(5.8, 2.0); ctx.lineTo(5.8, 3.3); ctx.stroke();
    // placa
    const sa = o.sign ?? 1;
    if (sa > 0) {
      ctx.save(); const drop = o.signDrop || 0, rot = o.signRot || 0;
      ctx.translate(4, 0.95 + drop); ctx.rotate(rot);
      ctx.globalAlpha *= clamp(sa * 2);
      if (!o.signFall) { ctx.translate(0, -(1 - eo(clamp(sa))) * 2.2); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(-2.6, -0.75); ctx.lineTo(-2.2, -1.1); ctx.moveTo(2.6, -0.75); ctx.lineTo(2.2, -1.1); ctx.stroke(); }
      ctx.fillStyle = '#f3ecd8'; ctx.fillRect(-3.6, -0.75, 7.2, 1.5); ctx.fillStyle = '#3f8a2a'; ctx.fillRect(-3.6, -0.75, 7.2, 0.25); ctx.fillRect(-3.6, 0.5, 7.2, 0.25);
      ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `900 ${62}px ${FONT}`; ctx.fillStyle = '#24521a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('GRAMA SINTÉTICA', 0, 3); ctx.restore();
      ctx.restore();
    }
  });
}
function houseDoor() { return S(HOUSE.x + 1.75, HOUSE.y + HOUSE.d, 0); }
// banco genérico
const BANK = { x: 18, y: -2, w: 10, d: 7, h: 7.5 };
function bank() {
  const { x, y, w, d, h } = BANK;
  box(x - 0.4, y - 0.4, 0, w + 0.8, d + 0.8, 0.5, '#8d8f94');
  box(x, y, 0.5, w, d, h, '#b9bcc2', { edgeCol: 'rgba(255,255,255,0.2)' });
  box(x - 0.2, y - 0.2, h + 0.5, w + 0.4, d + 0.4, 0.5, '#9a9ea6');
  face('L', x, y + d, h + 0.5, () => {
    ctx.fillStyle = '#5f6670'; for (let i = 0; i < 5; i++) ctx.fillRect(1.0 + i * 1.9, 1.2, 0.5, h - 1.2);   // colunas
    ctx.fillStyle = '#e9ecef'; for (let i = 0; i < 5; i++) ctx.fillRect(0.95 + i * 1.9, 1.2, 0.18, h - 1.2);
    ctx.fillStyle = '#2c3138'; ctx.fillRect(4.3, h - 2.6, 1.6, 2.6);
    ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `900 ${70}px ${FONT}`; ctx.fillStyle = '#2c3138'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BANCO CENTRAL', 500, 62); ctx.restore();
  });
}

/* ================= CENA 1: tutorial ================= */
function scene1(t, frozen) {
  camOn(5, 6, 2.6, 1.22, 790);
  const ta = T('c_aluga'), sgn = VOP('c_aluga', 1), tc = T('c_cavar');
  worldT();
  ground(-4, -3, 18, 15);
  face('T', -4, 7.5, 0, () => { ctx.fillStyle = '#5c4228'; ctx.fillRect(0, 0, 18, 4.5); ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 18; i += 2) ctx.fillRect(i, 2.1, 1, 0.25); });
  const hu = eback(clamp(seg(t, ta - 0.2, ta + 0.5)));
  if (hu > 0) { ctx.save(); const c = P(4, 2.5, 0); ctx.translate(c[0], c[1]); ctx.scale(hu, hu); ctx.translate(-c[0], -c[1]); house({ sign: seg(t, sgn, sgn + 0.6) }); ctx.restore(); }
  screenT();
  // boneco: pendura a placa e depois cava
  const pp = S(10.2, 6.2, 0), s = pupS();
  const dig = seg(t, tc, tc + 0.3);
  const ph = (t - tc) * 3.2;
  const handR = dig > 0 ? [pp[0] + s * 0.32, pp[1] - s * (0.5 - 0.12 * Math.sin(ph))] : (t > sgn - 0.4 && t < sgn + 0.9 ? [pp[0] - s * 0.1, pp[1] - s * 1.25] : null);
  const r = puppet(pp[0], pp[1], s, { col: '#3f6a8a', hat: 'cap', capCol: '#3f8a2a', handR, handL: dig > 0 ? [pp[0] + s * 0.15, pp[1] - s * (0.66 - 0.1 * Math.sin(ph))] : null, alpha: seg(t, 0.15, 0.6) });
  // pá: encostada, depois na mão
  const sp = [pp[0] + s * 0.55, pp[1] - s * 0.55];
  if (dig > 0 && r.hr) shovelAt(lerp(sp[0], r.hr[0], dig), lerp(sp[1], r.hr[1], dig), lerp(0.1, -0.35 + 0.25 * Math.sin(ph), dig), s * 0.95);
  else shovelAt(sp[0], sp[1], 0.1, s * 0.95, seg(t, 0.3, 0.8));
  if (dig > 0) dirt(pp[0] + s * 0.4, pp[1] + 4, t, dig * (frozen ? 0 : 1));
  badge('TUTORIAL', 480, 340, eo(seg(t, 0.2, 0.7)));
  const fu = seg(t, T('c_facil'), T('c_facil') + 0.4);
  stampTxt('FÁCIL.', 480, 470, -0.07, 64, COL.accent, fu, 1 - seg(t, ta + 0.2, ta + 0.6));
  sparkles(480, 470, 190, t, fu * (1 - seg(t, ta, ta + 0.5)));
  const aa = eo(seg(t, ta + 0.1, ta + 0.5)) * (1 - seg(t, sgn - 0.2, sgn + 0.1));
  pill('aluga uma casa perto', 480, 470, { alpha: aa, pop: eback(aa), size: 40, tail: false, col: COL.accent });
  const ca = eo(seg(t, tc + 0.1, tc + 0.5));
  pill('e começa a cavar', 480, 470, { alpha: ca * (frozen ? 0 : 1), pop: eback(ca), size: 40, tail: false, col: COL.accent });
}

/* ================= CENA 2: jornal ================= */
function newspaper(a, sc, rot) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(480, 650); ctx.rotate(rot); ctx.scale(sc, sc);
  rrect(-330, -330, 660, 660, 6); ctx.fillStyle = '#efe6cf'; ctx.fill();
  for (let i = 0; i < 9; i++) ellipse(-300 + rnd(i) * 600, -300 + rnd(i + 3) * 600, 30 + rnd(i + 5) * 40, 20, 'rgba(140,100,40,0.1)');
  txt('JORNAL', 0, -282, 50, '#1d1a14', { w: 900, ls: 8 });
  ctx.fillStyle = '#1d1a14'; ctx.fillRect(-300, -248, 600, 4); ctx.fillRect(-300, -210, 600, 2);
  txt('2005', 0, -229, 26, '#1d1a14', { w: 800, ls: 4 });
  txt('FURTO AO', 0, -150, 72, '#1d1a14', { w: 900 }); txt('BANCO CENTRAL', 0, -78, 66, '#1d1a14', { w: 900 });
  // ilustração: chão com buraco
  ctx.save(); ctx.translate(-290, -20); ctx.fillStyle = '#d8ccae'; ctx.fillRect(0, 0, 250, 280);
  ctx.fillStyle = '#8b8f96'; ctx.fillRect(20, 40, 210, 200); ctx.fillStyle = '#6b6f76'; for (let i = 0; i < 3; i++) ctx.fillRect(34 + i * 66, 60, 50, 70);
  ctx.beginPath(); ctx.ellipse(125, 195, 62, 26, 0, 0, 7); ctx.fillStyle = '#1d1a14'; ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(29,26,20,0.55)'; for (let i = 0; i < 11; i++) ctx.fillRect(-10, -10 + i * 26, 290 - (i % 4) * 30, 9);
  ctx.restore();
}
function scene2(t) {
  const tf = T('c_fortaleza'), x = eio(seg(t, tf - 0.3, tf + 0.5));
  if (x < 1) {
    ctx.save(); ctx.globalAlpha = 1 - x; ctx.filter = 'grayscale(0.9) brightness(0.7)'; scene1(9.5, true); ctx.filter = 'none'; screenT();
    const pa = eo(seg(t, 10.0, 10.25)); ctx.globalAlpha *= pa; ctx.fillStyle = '#fff'; rrect(420, 560, 40, 120, 8); ctx.fill(); rrect(500, 560, 40, 120, 8); ctx.fill(); ctx.restore();
    const pq = eo(seg(t, T('c_piada'), T('c_piada') + 0.4));
    pill('parece piada…', 480, 420, { alpha: pq * (1 - x), pop: eback(pq), size: 42, tail: false });
  }
  const na = eo(seg(t, tf - 0.2, tf + 0.6));
  newspaper(na, lerp(0.2, 1, eo(seg(t, tf - 0.2, tf + 0.7))), lerp(-4, -0.03, eo(seg(t, tf - 0.2, tf + 0.7))));
  const c1 = eo(seg(t, tf + 0.5, tf + 0.9)), c2 = eo(seg(t, VOP('c_fortaleza', 1), VOP('c_fortaleza', 1) + 0.4));
  for (const [s, a, cx] of [['Fortaleza', c1, 280], ['agosto de 2005', c2, 660]]) {
    if (a <= 0) continue; ctx.save(); ctx.globalAlpha = a; const w = measure(s, 34, 800) + 56; ctx.translate(cx, 1015); ctx.scale(eback(a), eback(a));
    rrect(-w / 2, -32, w, 64, 32); ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3; ctx.stroke(); txt(s, 0, 2, 34, '#fff', { w: 800 }); ctx.restore();
  }
  const ma = seg(t, VOP('c_maior', 1) - 0.1, VOP('c_maior', 1) + 0.3);
  stampTxt('MAIOR FURTO A BANCO DO BRASIL', 480, 860, -0.05, 36, COL.red, ma);
}

/* ================= CENA 3: a fachada ================= */
function street(t, o = {}) {
  worldT();
  ground(-4, -4, 36, 18);
  face('T', -4, 7, 0, () => { ctx.fillStyle = '#3b3530'; ctx.fillRect(0, 0, 36, 5); ctx.fillStyle = 'rgba(255,235,160,0.5)'; for (let i = 0; i < 36; i += 3) ctx.fillRect(i, 2.35, 1.5, 0.3); });
  face('T', -4, 6, 0, () => { ctx.fillStyle = '#8a8070'; ctx.fillRect(0, 0, 36, 1); });
  // casas vizinhas genéricas entre a casa e o banco
  box(10, 0.5, 0, 3, 4, 3, '#a58a66'); box(13.6, 0.5, 0, 3, 4, 3.6, '#8f7a5e');
  house({ sign: o.sign ?? 1, door: o.door || 0 });
  bank();
  screenT();
}
function scene3(t) {
  camOn(13, 4, 2, 0.74, 800);
  const tm = T('c_meses'), qa = VOP('c_meses', 1), te = T('c_empresa'), pl = VOP('c_empresa', 1), ts = T('c_sacos'), sv = VOP('c_sacos', 1);
  street(t, { sign: seg(t, te + 0.2, te + 0.8), door: seg(t, ts - 0.2, ts + 0.2) });
  const ma = eo(seg(t, tm + 0.1, tm + 0.5)) * (1 - seg(t, te - 0.3, te));
  calendar(480, 430, 'ANTES', '3 meses', ma, COL.accent);
  // régua de um quarteirão
  const ru = eio(seg(t, qa - 0.1, qa + 0.7)) * (1 - seg(t, ts - 0.2, ts + 0.2));
  if (ru > 0) { const a = S(4, 6.5, 0.05), b = S(18, 6.5, 0.05); ctx.save(); ctx.globalAlpha = clamp(ru * 3) * (1 - seg(t, ts - 0.2, ts + 0.2)); ctx.strokeStyle = COL.accent; ctx.lineWidth = 5; ctx.setLineDash([16, 10]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], ru), lerp(a[1], b[1], ru)); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    pill('a um quarteirão', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 30, { alpha: seg(ru, 0.6, 1) * (1 - seg(t, ts - 0.2, ts + 0.2)), size: 34, tail: false }); }
  const hp = S(4, 2.5, 7);
  const ea = eo(seg(t, te + 0.6, te + 1.0)) * (1 - seg(t, ts - 0.3, ts));
  pill(['empresa falsa', 'de grama sintética'], hp[0] + 40, hp[1], { alpha: ea, pop: eback(ea), size: 38, subSize: 30 });
  stampTxt('FALSA', hp[0] + 250, hp[1] + 130, -0.12, 34, COL.red, seg(t, pl, pl + 0.3), 1 - seg(t, ts - 0.3, ts));
  // sacos saindo pela porta e empilhando na calçada
  const s0 = ts - 0.1, dp = houseDoor(), sc = CAM.z;
  for (let i = 0; i < 6; i++) {
    const st = s0 + i * 0.55; const u = eio(seg(t, st, st + 0.7)); if (t < st) continue;
    const tgt = S(3.4 + (i % 3) * 1.7, 6.6, 0.6 + Math.floor(i / 3) * 1.0);
    const x = lerp(dp[0], tgt[0], u), y = lerp(dp[1] - 30, tgt[1], u) - Math.sin(u * Math.PI) * 30;
    grassRoll(x, y, 22 * sc / 0.74, 80 * sc / 0.74, 0);
  }
  // carregador
  const cp = S(2.2 + Math.sin(t * 2.2) * 0.5, 7.4, 0);
  puppet(cp[0], cp[1], pupS(), { col: '#3f6a8a', hat: 'cap', capCol: '#3f8a2a', alpha: seg(t, ts - 0.3, ts), handR: [cp[0] + 30, cp[1] - pupS() * 0.6], handL: [cp[0] + 10, cp[1] - pupS() * 0.62] });
  const ra = eo(seg(t, sv + 0.2, sv + 0.6));
  card(480, 640, 520, 230, ra, COL.accent, () => grassRoll(-20, 0, 70, 300, eo(seg(t, sv + 0.5, sv + 1.0))));
  pill(['por fora: grama', 'por dentro: terra'], 480, 470, { alpha: ra, pop: eback(ra), size: 40, subSize: 36, tail: false, col: COL.accent, subCol: '#d9a35a' });
  const na = eo(seg(t, ts + 0.4, ts + 0.8)) * (1 - seg(t, sv, sv + 0.2));
  pill('ninguém estranhava', 480, 470, { alpha: na, pop: eback(na), size: 40, tail: false });
}

/* ================= CENA 4: o túnel (corte do terreno) ================= */
const SURF = 560, TUN_Y = 860, HX = 200, VX = 735, VBOT = 770;
function tunnelPath(u) { // 0..1 ao longo do túnel: desce da casa, segue reto, sobe até o cofre
  const L1 = TUN_Y - 600, L2 = VX - HX, L3 = TUN_Y - VBOT, L = L1 + L2 + L3; let d = u * L; const pts = [[HX, 600]];
  pts.push([HX, 600 + Math.min(d, L1)]); d -= L1; if (d <= 0) return pts;
  pts.push([HX + Math.min(d, L2), TUN_Y]); d -= L2; if (d <= 0) return pts;
  pts.push([VX, TUN_Y - Math.min(d, L3)]); return pts;
}
function crossSection(t, o = {}) {
  // céu já é o fundo; terreno em camadas
  const g = ctx.createLinearGradient(0, SURF, 0, 1120); g.addColorStop(0, '#7a5634'); g.addColorStop(0.5, '#5e3f24'); g.addColorStop(1, '#3a2614');
  ctx.fillStyle = g; ctx.fillRect(40, SURF, 880, 600);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(60 + rnd(i) * 840, SURF + 30 + rnd(i + 7) * 520, 3 + rnd(i + 3) * 7, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#3f8a2a'; ctx.fillRect(40, SURF - 8, 880, 12); ctx.fillStyle = '#3b3530'; ctx.fillRect(330, SURF - 8, 230, 12);
  // casa
  ctx.fillStyle = '#cdb38a'; ctx.fillRect(110, SURF - 150, 190, 150); ctx.fillStyle = '#a5512e'; ctx.beginPath(); ctx.moveTo(95, SURF - 150); ctx.lineTo(205, SURF - 225); ctx.lineTo(315, SURF - 150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3ecd8'; ctx.fillRect(118, SURF - 140, 174, 34); ctx.fillStyle = '#24521a'; txt('GRAMA SINTÉTICA', 205, SURF - 122, 19, '#24521a', { w: 900 });
  ctx.fillStyle = '#4a2f1c'; ctx.fillRect(150, SURF - 80, 40, 80);
  // banco
  ctx.fillStyle = '#b9bcc2'; ctx.fillRect(590, SURF - 250, 300, 250); ctx.fillStyle = '#9a9ea6'; ctx.fillRect(578, SURF - 266, 324, 20);
  ctx.fillStyle = '#5f6670'; for (let i = 0; i < 5; i++) ctx.fillRect(612 + i * 58, SURF - 220, 16, 220);
  txt('BANCO CENTRAL', 740, SURF - 233, 22, '#2c3138', { w: 900 });
  // cofre embaixo do banco
  const vg = o.vaultGlow || 0;
  ctx.fillStyle = '#6b7078'; ctx.fillRect(640, 640, 200, VBOT - 640); ctx.fillStyle = '#4a4f57'; ctx.fillRect(652, 652, 176, VBOT - 664);
  ctx.fillStyle = '#d99a52'; for (let i = 0; i < 4; i++) ctx.fillRect(664 + i * 42, 700, 34, 56);
  txt('COFRE', 740, 675, 22, '#e9ecef', { w: 900, ls: 2 });
  if (vg > 0) { ctx.save(); ctx.strokeStyle = rgba(COL.accent, vg); ctx.lineWidth = 6; ctx.strokeRect(634, 634, 212, VBOT - 628); ctx.restore(); }
  // túnel
  const u = o.dig ?? 1; if (u <= 0) return;
  const pts = tunnelPath(u);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e140b'; ctx.lineWidth = 34; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  ctx.strokeStyle = 'rgba(126,217,87,0.25)'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  // ponta cavando
  const e = pts[pts.length - 1]; if (u < 1) dirt(e[0], e[1] + 20, t, 1, 5);
  // casa por dentro: buraco no piso
  ctx.fillStyle = '#1e140b'; ctx.fillRect(HX - 17, SURF - 4, 34, 50);
}
function scene4(t) {
  const td = T('c_dentro'), tm = T('c_medidas'), lg = VOP('c_medidas', 1), tc = T('c_cofre'), cf = VOP('c_cofre', 1);
  const dig = eio(seg(t, td + 0.2, cf + 0.3));
  crossSection(t, { dig, vaultGlow: eo(seg(t, cf, cf + 0.4)) * (0.6 + 0.4 * Math.sin(t * 6)) });
  const ta = eo(seg(t, td + 0.3, td + 0.7)) * (1 - seg(t, tm - 0.2, tm + 0.1));
  pill('túnel', 340, TUN_Y - 40, { alpha: ta, pop: eback(ta), size: 38, col: COL.accent });
  // régua de 80 m
  const ru = eio(seg(t, tm, tm + 0.9));
  if (ru > 0) { ctx.save(); ctx.globalAlpha = clamp(ru * 3); ctx.strokeStyle = COL.accent; ctx.lineWidth = 5; const y = TUN_Y + 75, x1 = lerp(HX, VX, ru);
    ctx.beginPath(); ctx.moveTo(HX, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(HX, y - 16); ctx.lineTo(HX, y + 16); ctx.moveTo(x1, y - 16); ctx.lineTo(x1, y + 16); ctx.stroke();
    for (let i = 1; i < 8; i++) { const xx = HX + (VX - HX) * i / 8; if (xx < x1) { ctx.beginPath(); ctx.moveTo(xx, y - 8); ctx.lineTo(xx, y + 8); ctx.stroke(); } }
    ctx.restore();
    const la = eo(seg(t, tm + 0.6, tm + 1.0)); card((HX + VX) / 2, TUN_Y + 150, 230, 90, la, COL.accent, () => txt('80 m', 0, 3, 54, COL.accent, { w: 900 })); }
  // lupa: 70 cm de largura
  const za = eo(seg(t, lg - 0.1, lg + 0.4)) * (1 - seg(t, tc + 0.2, tc + 0.6));
  if (za > 0) { ctx.save(); ctx.globalAlpha = za; const cx = 450, cy = 700, R = 120 * eback(za);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(cx, cy + R); ctx.lineTo(430, TUN_Y - 18); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fillStyle = '#5e3f24'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = COL.accent; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + 6, R * 0.62, 0, 7); ctx.fillStyle = '#1e140b'; ctx.fill();
    // boneco agachado dentro
    puppet(cx, cy + R * 0.55, R * 0.62, { col: '#3f6a8a', angL: -1.2, angR: 1.2 });
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - R * 0.62, cy - R * 0.75); ctx.lineTo(cx + R * 0.62, cy - R * 0.75); ctx.stroke();
    ctx.restore();
    pill('70 cm de largura', cx, cy - R - 10, { alpha: za, size: 34, col: COL.accent }); }
  const ca = eo(seg(t, cf + 0.1, cf + 0.5));
  pill('embaixo do cofre', 740, 615, { alpha: ca, pop: eback(ca), size: 36, col: COL.accent });
}

/* ================= CENA 5 e 6: o cofre ================= */
const BOXES = [[1.5, 1.5], [4.5, 1.5], [7.5, 1.5], [1.5, 4.5], [4.5, 4.5]];
const HOLE = [9.6, 6.4];
function vaultRoom(t, o = {}) {
  worldT();
  box(0, 0, -0.3, 12, 9, 0.3, '#5a5e66', { edgeCol: 'rgba(255,255,255,0.06)' });
  face('T', 0, 0, 0, () => { ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 0.04; for (let i = 0; i <= 12; i += 1.5) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 9); ctx.stroke(); } for (let j = 0; j <= 9; j += 1.5) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(12, j); ctx.stroke(); } });
  box(0, -0.5, 0, 12, 0.5, 6, '#3d4249', { edgeCol: 'rgba(255,255,255,0.08)' });
  box(-0.5, -0.5, 0, 0.5, 9.5, 6, '#33373d', { edgeCol: 'rgba(255,255,255,0.08)' });
  // porta do cofre na parede do fundo
  face('L', 0, 0, 6, () => {
    ctx.fillStyle = '#1a1c20'; ctx.fillRect(8.3, 1.6, 2.6, 4.4);
    const d = o.door || 0; ctx.fillStyle = '#8d939c'; ctx.fillRect(8.3, 1.6, 2.6 * (1 - 0.85 * d), 4.4);
    if (d < 0.3) { ctx.strokeStyle = '#cfd4da'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.arc(9.6, 3.8, 0.7, 0, 7); ctx.stroke(); for (let k = 0; k < 3; k++) { const an = k * 2.09 + d * 6; ctx.beginPath(); ctx.moveTo(9.6, 3.8); ctx.lineTo(9.6 + Math.cos(an) * 0.7, 3.8 + Math.sin(an) * 0.7); ctx.stroke(); } }
    if (o.light) { ctx.fillStyle = `rgba(255,240,190,${0.35 * o.light})`; ctx.fillRect(8.3, 1.6, 2.6, 4.4); }
  });
  // buraco
  face('T', 0, 0, 0, () => { ctx.beginPath(); ctx.ellipse(HOLE[0], HOLE[1], 1.15, 1.15, 0, 0, 7); ctx.fillStyle = '#120b05'; ctx.fill(); ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 0.18; ctx.stroke(); });
  // contêineres
  BOXES.forEach(([x, y], i) => {
    const full = o.full ? o.full(i) : 1;
    box(x, y, 0, 2.2, 2.2, 1.8, '#7a828e', { edgeCol: 'rgba(255,255,255,0.18)' });
    if (full > 0) { box(x + 0.15, y + 0.15, 1.8, 1.9, 1.9, 0.5 * full, '#d99a52', { edgeCol: 'rgba(120,70,20,0.6)', top: '#e8b06a' }); }
    if (o.hl && o.hl(i) > 0) { const c = S(x + 1.1, y + 1.1, 2.4); ctx.save(); screenT(); ctx.globalAlpha = o.hl(i); ctx.beginPath(); ctx.ellipse(c[0], c[1], 95 * CAM.z, 55 * CAM.z, 0, 0, 7); ctx.strokeStyle = COL.accent; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); worldT(); }
  });
  screenT();
}
function basin(x, y, z, a = 1) { box(x - 0.6, y - 0.45, z, 1.2, 0.9, 0.5, '#3a6fb0', { alpha: a, edgeCol: 'rgba(255,255,255,0.3)' }); box(x - 0.5, y - 0.35, z + 0.5, 1.0, 0.7, 0.15, '#d99a52', { alpha: a, edgeCol: 'rgba(0,0,0,0)', top: '#e8b06a' }); }
function scene5(t) {
  camOn(6, 4.5, 1.5, 1.12, 800);
  const tf = T('c_fds'), fc = VOP('c_fds', 1), tn = T('c_notas'), ci = VOP('c_notas', 1), tr = T('c_rastrear'), rr = VOP('c_rastrear', 1), tt = T('c_toneladas'), pu = VOP('c_toneladas', 1);
  const drain = seg(t, tt, 70);
  vaultRoom(t, { full: i => i < 3 ? 1 - 0.85 * clamp(drain * 1.3 - i * 0.15) : 1, hl: i => i < 3 ? eo(seg(t, tn + 0.3, tn + 0.7)) * (1 - seg(t, tr - 0.3, tr)) : 0 });
  // os de baixo: outras notas (cinza-azulado), sem destaque
  worldT(); BOXES.slice(3).forEach(([x, y]) => box(x + 0.15, y + 0.15, 1.8, 1.9, 1.9, 0.5, '#8aa0b8', { edgeCol: 'rgba(0,0,0,0.2)', top: '#9cb3cc' })); screenT();
  // bonecos saindo do buraco
  const up = eio(seg(t, 52.2, 53.0));
  const hp = S(HOLE[0], HOLE[1], 0), s = pupS();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hp[1] + 2); ctx.clip();
  puppet(hp[0] - 10, hp[1] + s * (1 - up) * 0.9, s, { col: '#3f6a8a', hat: 'cap', capCol: '#3f8a2a', angL: -0.3, handR: drain > 0 ? [hp[0] - 60, hp[1] - s * 0.4] : null });
  ctx.restore();
  // fim de semana
  calendar(330, 420, 'FIM DE SEMANA', 'SÁB · DOM', eo(seg(t, tf + 0.1, tf + 0.5)) * (1 - seg(t, tn - 0.3, tn)), COL.accent);
  const ba = seg(t, fc, fc + 0.3); stampTxt('BANCO FECHADO', 640, 470, 0.06, 32, COL.red, ba, 1 - seg(t, tn - 0.3, tn));
  // notas de 50
  const na = eo(seg(t, tn + 0.2, tn + 0.6)) * (1 - seg(t, tr - 0.3, tr));
  pill(['só notas de R$ 50', 'que já estavam em circulação'], 480, 470, { alpha: na, pop: eback(na), size: 40, subSize: 30, tail: false, col: COL.accent, subCol: '#fff' });
  // close na nota: numeração não registrada
  const ra = eo(seg(t, tr - 0.1, tr + 0.4)) * (1 - seg(t, tt - 0.3, tt));
  if (ra > 0) { card(480, 610, 560, 330, ra, COL.accent, () => {
      note(0, -40, 360, -0.04);
      ctx.save(); ctx.globalAlpha *= seg(t, tr + 0.3, tr + 0.7); rrect(-150, 70, 300, 50, 12); ctx.fillStyle = '#fff'; ctx.fill(); txt('Nº  ????????', 0, 96, 30, '#5a3410', { w: 900, ls: 2 }); ctx.restore();
      txt('numeração não registrada', 0, 150, 28, COL.muted, { w: 700, alpha: seg(t, tr + 0.4, tr + 0.8) }); });
    stampTxt('NÃO DÁ PRA RASTREAR', 480, 405, -0.06, 32, COL.red, seg(t, rr, rr + 0.3), ra); }
  // bacias puxadas pela corda até o buraco
  if (t > tt - 0.2) {
    worldT();
    for (let k = 0; k < 3; k++) { const ph = ((t - tt) * 0.45 + k / 3) % 1; const a = Math.min(1, ph * 6, (1 - ph) * 6);
      const x = lerp(3.6, HOLE[0], eio(ph)), y = lerp(3.8, HOLE[1], eio(ph)); basin(x, y, 0, a * seg(t, tt - 0.2, tt + 0.3)); }
    screenT();
    const h0 = S(HOLE[0], HOLE[1], 0.3); ctx.save(); ctx.globalAlpha = seg(t, tt - 0.2, tt + 0.3); ctx.strokeStyle = '#e8d9a8'; ctx.lineWidth = 4; ctx.beginPath(); const b0 = S(3.6, 3.8, 0.3); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(h0[0], h0[1]); ctx.stroke(); ctx.restore();
    const w = 3.5 * eio(seg(t, tt + 0.2, pu + 1.2));
    counterCard(480, 440, 'dinheiro puxado pelo túnel', w.toFixed(1).replace('.', ',') + ' t', eo(seg(t, tt, tt + 0.4)), 560);
  }
}
function scene6(t) {
  camOn(6, 4.5, 1.5, 1.12, 800);
  const ts = T('c_segunda'), sm = VOP('c_segunda', 1), tv = T('c_voltaram'), tt = T('c_total'), tm = VOP('c_total', 1);
  const op = eio(seg(t, tv, tv + 0.8));
  vaultRoom(t, { full: i => i < 3 ? 0.15 : 1, door: op, light: op });
  worldT(); BOXES.slice(3).forEach(([x, y]) => box(x + 0.15, y + 0.15, 1.8, 1.9, 1.9, 0.5, '#8aa0b8', { edgeCol: 'rgba(0,0,0,0.2)', top: '#9cb3cc' })); screenT();
  // funcionário entra
  const wk = eio(seg(t, tv + 0.5, tv + 1.8)), x = lerp(9.6, 8.4, wk), y = lerp(0.4, 3.6, wk);
  const pp = S(x, y, 0), s = pupS(), shock = seg(t, tv + 1.8, tv + 2.1);
  puppet(pp[0], pp[1], s, { col: '#e9ecef', legs: '#3b4252', alpha: seg(t, tv + 0.4, tv + 0.7), walk: wk > 0 && wk < 1 ? t * 9 : null, handL: shock > 0 ? [pp[0] - s * 0.3, pp[1] - s * 1.2] : null, handR: shock > 0 ? [pp[0] + s * 0.3, pp[1] - s * 1.2] : null });
  bubble(pp[0] + 110, pp[1] - s * 1.35, 90, 80, shock, () => txt('!', 0, 2, 60, COL.red, { w: 900 }));
  const hp = S(HOLE[0], HOLE[1], 0);
  pill('um buraco no chão', hp[0] - 60, hp[1] - 40, { alpha: eo(seg(t, tv + 2.0, tv + 2.4)) * (1 - seg(t, tt - 0.3, tt)), size: 34, col: COL.red, border: COL.red });
  calendar(480, 430, 'SEGUNDA-FEIRA', 'de manhã', eo(seg(t, ts + 0.1, ts + 0.5)) * (1 - seg(t, tv + 0.3, tv + 0.7)));
  if (eo(seg(t, sm, sm + 0.4)) > 0 && t < tv + 0.7) { ctx.save(); ctx.globalAlpha = eo(seg(t, sm, sm + 0.4)) * (1 - seg(t, tv + 0.3, tv + 0.7)); const cx = 650, cy = 360; ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = 6; for (let i = 0; i < 8; i++) { const an = i * 0.785 + t; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * 46, cy + Math.sin(an) * 46); ctx.lineTo(cx + Math.cos(an) * 62, cy + Math.sin(an) * 62); ctx.stroke(); } ctx.restore(); }
  const ca = eo(seg(t, tt + 0.1, tt + 0.5));
  if (ca > 0) { const v = 164.7 * eio(seg(t, tt + 0.3, tm + 0.9)); counterCard(480, 450, 'o Banco Central perdeu', 'R$ ' + v.toFixed(1).replace('.', ',') + ' milhões', ca, 700); }
}

/* ================= CENA 7: como foram pegos ================= */
const ROAD = 960;
function carIcon(x, y, w, col, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.fillStyle = col; rrect(-w / 2, -w * 0.28, w, w * 0.28, w * 0.08); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-w * 0.3, -w * 0.28); ctx.lineTo(-w * 0.18, -w * 0.48); ctx.lineTo(w * 0.2, -w * 0.48); ctx.lineTo(w * 0.33, -w * 0.28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200,230,255,0.85)'; ctx.beginPath(); ctx.moveTo(-w * 0.24, -w * 0.3); ctx.lineTo(-w * 0.15, -w * 0.44); ctx.lineTo(w * 0.01, -w * 0.44); ctx.lineTo(w * 0.01, -w * 0.3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w * 0.05, -w * 0.3); ctx.lineTo(w * 0.05, -w * 0.44); ctx.lineTo(w * 0.18, -w * 0.44); ctx.lineTo(w * 0.27, -w * 0.3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#15171b'; for (const k of [-0.3, 0.3]) { ctx.beginPath(); ctx.arc(k * w, 0, w * 0.11, 0, 7); ctx.fill(); }
  ctx.restore();
}
const CARCOLS = ['#d64545', '#3f7fd6', '#e8e8e8', '#2f2f35', '#e0b030', '#5aa05a', '#9a4ad6', '#d6843f', '#4ac4c4', '#c4c4c4'];
function carrier(x, t, moving) { // caminhão-cegonha, frente pra direita; x = para-choque da frente
  ctx.save(); ctx.translate(x, ROAD);
  ctx.fillStyle = '#2c3138'; ctx.fillRect(-620, -30, 500, 14);  // chassi
  ctx.fillStyle = '#c9cdd3'; ctx.fillRect(-620, -150, 500, 8); for (let i = 0; i < 6; i++) ctx.fillRect(-615 + i * 98, -150, 6, 120);
  for (let i = 0; i < 3; i++) carIcon(-540 + i * 160, -35, 140, CARCOLS[i]);
  for (let i = 0; i < 3; i++) carIcon(-540 + i * 160, -155, 140, CARCOLS[i + 3]);
  // cabine
  ctx.fillStyle = '#c0392b'; rrect(-115, -150, 115, 135, 14); ctx.fill(); ctx.fillStyle = 'rgba(200,230,255,0.85)'; rrect(-60, -135, 50, 50, 6); ctx.fill();
  ctx.fillStyle = '#15171b'; for (const k of [-570, -450, -200, -55]) { ctx.beginPath(); ctx.arc(k, -8, 24, 0, 7); ctx.fill(); ctx.fillStyle = '#6b7078'; ctx.beginPath(); ctx.arc(k, -8, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#15171b'; }
  ctx.restore();
}
function scene7(t) {
  const tg = T('c_gastar'), tc = T('c_carros'), tp = T('c_preso'), pm = VOP('c_preso', 1), tf = T('c_pf'), tq = T('c_parte');
  // estrada
  ctx.fillStyle = '#3b3530'; ctx.fillRect(40, ROAD + 10, 880, 120); ctx.fillStyle = 'rgba(255,235,160,0.6)'; for (let i = 0; i < 9; i++) ctx.fillRect(60 + i * 100, ROAD + 66, 55, 8);
  ctx.fillStyle = '#4a3520'; ctx.fillRect(40, ROAD + 130, 880, 40);
  // blitz: cones e cancela à direita
  const bx = 820;
  for (const k of [bx - 30, bx + 40]) { ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(k - 18, ROAD + 30); ctx.lineTo(k, ROAD - 20); ctx.lineTo(k + 18, ROAD + 30); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(k - 9, ROAD, 18, 6); }
  ctx.save(); ctx.translate(bx + 70, ROAD - 60); ctx.fillStyle = '#e9ecef'; ctx.fillRect(-6, 0, 12, 90); ctx.rotate(-Math.PI / 2 * eio(seg(t, pm + 1.2, pm + 2))); for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#d64545'; ctx.fillRect(-200 + i * 40, -6, 40, 12); } ctx.restore();
  // giroflex
  const sl = (Math.sin(t * 12) > 0);
  const drive = eio(seg(t, 82.0, tc - 0.2));
  const fx = lerp(-80, 650, drive);
  carrier(fx, t, drive < 1);
  // policial
  const ps = 220, px = 750, py = ROAD + 40;
  const open = eio(seg(t, tp + 0.2, tp + 0.8));
  puppet(px, py, ps, { col: '#2b3a55', hat: 'cap', capCol: '#1b2a4a', vest: '#d8ff4a', alpha: seg(t, tc - 0.6, tc - 0.2), handR: open > 0 ? [px - 110, py - 150 - 30 * open] : null, handL: sl && t < tp ? [px + 20, py - ps * 1.15] : null, flip: true });
  if (t > tc - 0.6) { ctx.save(); ctx.globalAlpha = seg(t, tc - 0.6, tc - 0.2); ctx.fillStyle = sl ? '#ff3b3b' : '#3b7bff'; ctx.beginPath(); ctx.arc(bx + 70, ROAD - 70, 16, 0, 7); ctx.fill(); ctx.globalAlpha *= 0.3; ctx.beginPath(); ctx.arc(bx + 70, ROAD - 70, 46, 0, 7); ctx.fill(); ctx.restore(); }
  // dinheiro saindo do carro
  if (open > 0) { const cx = fx - 220, cy = ROAD - 90;
    for (let i = 0; i < 9; i++) { const u = eo(seg(t, tp + 0.4 + i * 0.08, tp + 1.0 + i * 0.08)); if (u <= 0) continue; note(cx + (rnd(i) - 0.5) * 260 * u, cy - 40 - 140 * u * (0.6 + rnd(i + 3) * 0.4), 90, (rnd(i + 5) - 0.5) * 1.2, 1); } }
  // cartões
  const ga = eo(seg(t, tg + 0.2, tg + 0.6)) * (1 - seg(t, tc - 0.3, tc));
  pill(['gastar o dinheiro', 'foi mais difícil que roubar'], 480, 470, { alpha: ga, pop: eback(ga), size: 40, subSize: 32, tail: false, col: COL.accent, subCol: '#fff' });
  // 10 carros de uma vez
  const ka = eo(seg(t, tc, tc + 0.3)) * (1 - seg(t, tp - 0.2, tp + 0.1));
  if (ka > 0) { card(480, 470, 640, 250, ka, COL.accent, () => { txt('10 carros de uma vez', 0, -80, 38, '#fff', { w: 900 });
      for (let i = 0; i < 10; i++) { const u = seg(t, tc + 0.2 + i * 0.12, tc + 0.4 + i * 0.12); if (u <= 0) continue; carIcon(-240 + (i % 5) * 120, 10 + Math.floor(i / 5) * 80, 96 * eback(u), CARCOLS[i]); } }); }
  const ma = eo(seg(t, pm - 0.1, pm + 0.3)) * (1 - seg(t, tf - 0.2, tf + 0.1));
  card(480, 450, 520, 170, ma, COL.accent, () => { txt('preso com', 0, -44, 30, COL.muted, { w: 700 }); txt('R$ 6 milhões', 0, 22, 62, COL.accent, { w: 900 }); });
  txt('escondidos num dos carros', 480, 575, 30, '#fff', { w: 700, alpha: ma });
  const fa = eo(seg(t, tf, tf + 0.4)) * (1 - seg(t, tq - 0.2, tq + 0.1));
  card(480, 450, 520, 170, fa, COL.accent, () => { txt('Polícia Federal', 0, -30, 46, '#fff', { w: 900 }); txt('anos prendendo gente', 0, 32, 32, COL.accent, { w: 800 }); });
  const qa = eo(seg(t, tq, tq + 0.4));
  card(480, 450, 600, 190, qa, COL.accent, () => { txt('dinheiro recuperado', 0, -52, 32, '#fff', { w: 800 });
    rrect(-240, -6, 480, 46, 23); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); const u = 0.3 * eio(seg(t, tq + 0.3, tq + 1.2)); if (u > 0) { rrect(-240, -6, 480 * u + 1, 46, 23); ctx.fillStyle = COL.accent; ctx.fill(); }
    txt('só uma parte', 0, 68, 28, COL.muted, { w: 700 }); });
}

/* ================= CENA 8: a placa cai ================= */
function scene8(t) {
  camOn(4, 5, 3, 1.25, 820);
  const to = T('c_ouseja'), op = VOP('c_ouseja', 1), tc = T('c_comenta');
  const fall = seg(t, op - 0.1, op + 0.5);
  worldT(); ground(-4, -3, 16, 14);
  house({ sign: 1, signFall: fall > 0, signDrop: 3.2 * eo(fall) * eo(fall), signRot: 0.25 * Math.sin(Math.min(1, fall) * Math.PI) - 0.08 * fall });
  screenT();
  const ta = eo(seg(t, to + 0.1, to + 0.5));
  pill('80 m de túnel', 480, 380, { alpha: ta * (1 - seg(t, tc - 0.2, tc + 0.1)), pop: eback(ta), size: 42, tail: false, col: COL.accent });
  const ca = eo(seg(t, op, op + 0.4));
  if (ca > 0 && t < tc + 0.1) { ctx.save(); ctx.globalAlpha = 1 - seg(t, tc - 0.2, tc + 0.1); pill('pegos comprando carro', 480, 480, { alpha: ca, pop: eback(ca), size: 42, tail: false, col: COL.red, border: COL.red }); ctx.restore(); }
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) {
    ctx.save(); ctx.translate(690, 440); const k = eback(b); ctx.scale(k, k);
    rrect(-150, -85, 300, 170, 40); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-130, 140); ctx.lineTo(-30, 80); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 12; ctx.beginPath(); ctx.arc(-60 + i * 60, -bob, 20, 0, 7); ctx.fillStyle = '#1a120a'; ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- títulos ---------- */
const TITLES = [['A VIRADA', 's2'], ['A FACHADA', 's3'], ['O TÚNEL', 's4'], ['O FIM DE SEMANA', 's5'], ['A DESCOBERTA', 's6'], ['COMO FORAM PEGOS', 's7']];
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
  g.addColorStop(0, '#3a2a1a'); g.addColorStop(0.55, '#24180e'); g.addColorStop(1, '#100a05');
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
  g.addColorStop(0, 'rgba(20,12,6,0)'); g.addColorStop(0.35, 'rgba(20,12,6,0.72)'); g.addColorStop(0.8, 'rgba(20,12,6,0.72)'); g.addColorStop(1, 'rgba(20,12,6,0)');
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
  g.addColorStop(0, 'rgba(20,12,6,0)'); g.addColorStop(0.4, 'rgba(20,12,6,0.5)'); g.addColorStop(1, 'rgba(20,12,6,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(20,12,6,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
