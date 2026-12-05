'use strict';
/* ================================================================
   "Como fazer uma empresa valer bilhões sem ter produto?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#e3263c', text: '#f4f4f6', muted: '#a9a9b2', red: '#e3263c', green: '#5fe39a', blue: '#4aa3ff',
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
  ctx.fillStyle = o.bg || 'rgba(16,14,16,0.95)'; ctx.fill();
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
   Cenas — "Como fazer uma empresa valer bilhões sem ter produto?"
   Bonecos genéricos sem rosto, nenhuma marca real.
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);
const PANEL = 'rgba(16,14,16,0.95)';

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
  if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(x, yb - s * 0.9, s * 0.19, s * 0.2, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = o.turtle ? body : skin; ctx.fillRect(x - s * 0.07, yb - s * 0.88, s * 0.14, s * 0.1);
  const hg = ctx.createRadialGradient(x - s * 0.05, yb - s * 1.0, s * 0.02, x, yb - s * 0.96, s * 0.16); hg.addColorStop(0, shade(skin, 0.2)); hg.addColorStop(1, shade(skin, -0.15));
  ctx.beginPath(); ctx.arc(x, yb - s * 0.97, s * 0.14, 0, 7); ctx.fillStyle = hg; ctx.fill();
  if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(x, yb - s * 1.06, s * 0.15, s * 0.07, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(x - s * 0.02, yb - s * 1.12, s * 0.06, 0, 7); ctx.fill(); }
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
  rrect(-w / 2, -h / 2, w, h, 14); ctx.fillStyle = 'rgba(16,14,16,0.9)'; ctx.fill(); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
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
// nota genérica de dólar (sem desenho real)
function note(x, y, w, rot, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); const h = w * 0.48;
  rrect(-w / 2, -h / 2, w, h, w * 0.05); ctx.fillStyle = '#8fb38a'; ctx.fill(); ctx.strokeStyle = '#3f6a3a'; ctx.lineWidth = Math.max(1, w * 0.02); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,80,40,0.5)'; ctx.strokeRect(-w * 0.42, -h * 0.36, w * 0.84, h * 0.72);
  ctx.beginPath(); ctx.arc(-w * 0.2, 0, h * 0.26, 0, 7); ctx.fillStyle = 'rgba(230,255,220,0.5)'; ctx.fill();
  txt('$', w * 0.22, h * 0.03, h * 0.6, '#2a4a26', { w: 900 });
  ctx.restore();
}
// rolo de "grama" (saco de terra disfarçado), em tela


const PZ = 4.6;
const pupS = () => PZ * U * CAM.z;
const FOUNDER = { col: '#111114', turtle: true, hair: '#d9b46a', legs: '#1c1c22' };
function check(x, y, s, col, lw) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore(); }
function moneySack(x, y, s, rot = 0, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.5); ctx.quadraticCurveTo(-s * 0.62, -s * 0.1, -s * 0.5, s * 0.35); ctx.quadraticCurveTo(0, s * 0.6, s * 0.5, s * 0.35); ctx.quadraticCurveTo(s * 0.62, -s * 0.1, s * 0.2, -s * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8916a'; ctx.beginPath(); ctx.ellipse(0, -s * 0.52, s * 0.24, s * 0.09, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a6440'; ctx.fillRect(-s * 0.2, -s * 0.47, s * 0.4, s * 0.07);
  txt('$', 0, s * 0.08, s * 0.5, '#3f6a3a', { w: 900 }); ctx.restore();
}
function blackBox(x, y, z, o = {}) { // caixa preta (mundo), 1.4 de lado
  const lift = o.lift || 0;
  box(x, y, z, 1.4, 1.4, 1.3, '#0b0b0d', { edgeCol: rgba(COL.accent, 0.9), lw: 1.4, top: lift > 0 ? '#000' : '#1a1a1e' });
  if (lift > 0) box(x - 0.05, y - 0.05, z + 1.3 + lift * 1.6, 1.5, 1.5, 0.18, '#0b0b0d', { edgeCol: rgba(COL.accent, 0.9), lw: 1.4 });
}
function padlock(x, y, s, close, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); const k = eback(clamp(a)); ctx.scale(k, k);
  ctx.strokeStyle = '#c9ccd2'; ctx.lineWidth = s * 0.16; ctx.beginPath(); const up = (1 - close) * s * 0.35;
  ctx.moveTo(-s * 0.32, -s * 0.1 - up * 0); ctx.lineTo(-s * 0.32, -s * 0.45 - up); ctx.arc(0, -s * 0.45 - up, s * 0.32, Math.PI, 0); ctx.lineTo(s * 0.32, -s * 0.1 - up); ctx.stroke();
  rrect(-s * 0.55, -s * 0.15, s * 1.1, s * 0.85, s * 0.14); ctx.fillStyle = COL.accent; ctx.fill();
  ctx.fillStyle = '#1a0006'; ctx.beginPath(); ctx.arc(0, s * 0.2, s * 0.11, 0, 7); ctx.fill(); ctx.fillRect(-s * 0.04, s * 0.22, s * 0.08, s * 0.22);
  ctx.restore();
}

/* ================= CENA 1: o palco ================= */
const PED = [5.6, 2.2, 1.0];
function stage(t, o = {}) {
  worldT();
  box(-1, -1, 0, 12, 7, 1.0, '#1a1a1e', { edgeCol: 'rgba(255,255,255,0.12)' });
  box(-1, -1.4, 1.0, 12, 0.4, 7.5, '#0f0f12', { edgeCol: 'rgba(255,255,255,0.06)' });
  face('L', -1, -1, 8.5, () => { ctx.fillStyle = rgba(COL.accent, 0.85); ctx.fillRect(0, 7.1, 12, 0.12); });
  box(PED[0] - 0.2, PED[1] - 0.2, PED[2], 1.8, 1.8, 1.5, '#2a2a30', { edgeCol: 'rgba(255,255,255,0.15)' });
  blackBox(PED[0], PED[1], PED[2] + 1.5, { lift: o.lift || 0 });
  screenT();
  // holofote
  const bc = S(PED[0] + 0.7, PED[1] + 0.7, PED[2] + 2.2);
  const g = ctx.createRadialGradient(bc[0], bc[1], 10, bc[0], bc[1], 260); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(bc[0] - 260, bc[1] - 260, 520, 520);
  return bc;
}
const SACK_PILE = i => [lerp(560, 760, rnd(i + 11)), 900 - Math.floor(i / 4) * 34 - rnd(i) * 10];
function audience(t, a, throwT) {
  const cols = ['#3a3a44', '#4a3f3f', '#3f4a48', '#44404a', '#2f3a4a', '#4a4438'];
  [120, 250, 380, 510, 640, 770].forEach((x, i) => { const yb = 1130 + (i % 2) * 30; const th = throwT != null && t > throwT + i * 0.18 && t < throwT + i * 0.18 + 0.6;
    puppet(x, yb, 230, { col: cols[i], alpha: a, handR: th ? [x + 30, yb - 300] : null, angR: 0.2 }); });
}
function scene1(t, frozen) {
  camOn(4.6, 3, 2.5, 1.22, 680);
  const tc = T('c_caixa'), mm = VOP('c_caixa', 1), tp = T('c_pede');
  const lift = eio(seg(t, tc + 0.2, tc + 0.7)) * (1 - eio(seg(t, mm + 0.4, mm + 0.9)));
  const bc = stage(t, { lift });
  // apresentador
  const pp = S(2.6, 3.6, 1.0), s = pupS();
  const show = t > tc - 0.2 && t < tp + 1.5;
  puppet(pp[0], pp[1], s, { col: '#2a2a30', legs: '#141418', handR: show ? [bc[0] - 40, bc[1] - 10] : null, handL: t > mm && t < tp ? [pp[0] - s * 0.3, pp[1] - s * 1.2] : null, alpha: seg(t, 0.1, 0.5) });
  if (lift > 0.3) pill('vazia', bc[0], bc[1] - 170, { alpha: seg(lift, 0.3, 0.8), size: 36, col: COL.accent });
  const mw = eo(seg(t, mm, mm + 0.4)) * (1 - seg(t, tp - 0.1, tp + 0.2));
  pill('vai mudar o mundo', 480, 470, { alpha: mw, pop: eback(mw), size: 42, tail: false, col: COL.accent });
  sparkles(bc[0], bc[1] - 20, 150, t, mw);
  // plateia jogando sacos de dinheiro
  audience(t, seg(t, tp - 0.6, tp - 0.2), tp);
  for (let i = 0; i < 12; i++) { const st = tp + i * 0.18, u = seg(t, st, st + 0.7); if (u <= 0) continue;
    const x0 = [120, 250, 380, 510, 640, 770][i % 6] + 30, y0 = 840; const [x1, y1] = SACK_PILE(i);
    moneySack(lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 260, 64, (1 - u) * 4 * (i % 2 ? 1 : -1)); }
  badge('TUTORIAL', 480, 340, eo(seg(t, 0.2, 0.7)));
  const fu = seg(t, T('c_simples'), T('c_simples') + 0.4);
  stampTxt('SIMPLES.', 480, 470, -0.07, 64, COL.accent, fu, 1 - seg(t, tc + 0.2, tc + 0.6));
}

/* ================= gráfico de valor (cena 2 e 6) ================= */
const CH = { x0: 130, x1: 830, y0: 1010, y1: 520 };
function valueAt(x) { return x < 0.72 ? Math.pow(x / 0.72, 2.6) : x < 0.8 ? 1 : Math.max(0, 1 - Math.pow((x - 0.8) / 0.12, 1.4)); }
function chart(rise, fall, a, o = {}) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a;
  const { x0, x1, y0, y1 } = CH, X = u => lerp(x0, x1, u), Y = v => lerp(y0, y1, v);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y1 - 30); ctx.lineTo(x0, y0); ctx.lineTo(x1 + 20, y0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 2; for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(x0, Y(k / 4)); ctx.lineTo(x1, Y(k / 4)); ctx.stroke(); }
  txt('valor da empresa', x0 + 10, y0 + 38, 26, COL.muted, { w: 700, align: 'left' });
  const end = 0.8 * rise + 0.2 * fall; if (end <= 0) { ctx.restore(); return; }
  const pts = []; for (let i = 0; i <= 120; i++) { const u = end * i / 120; pts.push([X(u), Y(valueAt(u))]); }
  const g = ctx.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, rgba(COL.accent, 0.45)); g.addColorStop(1, rgba(COL.accent, 0));
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.lineTo(pts[pts.length - 1][0], y0); ctx.lineTo(x0, y0); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = COL.accent; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  const e = pts[pts.length - 1]; ctx.beginPath(); ctx.arc(e[0], e[1], 13, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
  return e;
}

/* ================= CENA 2: a virada ================= */
function scene2(t) {
  const tt = T('c_theranos'), tv = T('c_valer'), vb = VOP('c_valer', 1);
  const x = eio(seg(t, tt - 0.2, tt + 0.5));
  if (x < 1) {
    ctx.save(); ctx.globalAlpha = 1 - x; ctx.filter = 'grayscale(1) brightness(0.6)'; scene1(9.6, true); ctx.filter = 'none'; screenT();
    const pa = eo(seg(t, 10.0, 10.25)); ctx.globalAlpha *= pa; ctx.fillStyle = '#fff'; rrect(420, 560, 40, 120, 8); ctx.fill(); rrect(500, 560, 40, 120, 8); ctx.fill(); ctx.restore();
    const pq = eo(seg(t, T('c_piada'), T('c_piada') + 0.4));
    pill('parece piada…', 480, 430, { alpha: pq * (1 - x), pop: eback(pq), size: 42, tail: false });
  }
  const ca = eo(seg(t, tt + 0.1, tt + 0.6));
  const ta = eo(seg(t, tt + 0.2, tt + 0.6));
  pill(['Theranos', 'empresa americana'], 480, 415, { alpha: ta, pop: eback(ta), size: 52, subSize: 30, tail: false, col: COL.accent });
  const e = chart(eio(seg(t, tv - 0.3, vb + 0.6)), 0, ca);
  const la = eo(seg(t, vb, vb + 0.4));
  if (e && la > 0) { ctx.save(); ctx.globalAlpha = la; card(600, 600, 440, 110, la, COL.accent, () => txt('US$ 9 BILHÕES', 0, 3, 52, '#fff', { w: 900 })); ctx.restore(); sparkles(e[0], e[1], 70, t, la); }
}

/* ================= CENA 3: a promessa ================= */
function building(x, y, w, d, h, col, label, lcol) {
  box(x, y, 0, w, d, h, col, { edgeCol: 'rgba(255,255,255,0.15)' });
  face('L', x, y + d, h, () => { ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < Math.floor(w / 1.2); i++) for (let j = 0; j < Math.floor((h - 1.6) / 1.4); j++) ctx.fillRect(0.5 + i * 1.2, 1.4 + j * 1.4, 0.7, 0.8);
    ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `900 ${64}px ${FONT}`; ctx.fillStyle = lcol; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, w * 50, 55); ctx.restore(); });
}
function finger(x, y, s) { ctx.save(); ctx.fillStyle = '#e2c7ad'; rrect(x - s * 0.18, y - s, s * 0.36, s, s * 0.18); ctx.fill(); ctx.fillStyle = '#f1dccb'; rrect(x - s * 0.12, y - s * 0.28, s * 0.24, s * 0.22, s * 0.08); ctx.fill(); ctx.restore(); }
function drop(x, y, r) { ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x + r, y - r * 0.3, x + r, y + r * 0.1); ctx.arc(x, y + r * 0.1, r, 0, Math.PI); ctx.quadraticCurveTo(x - r, y - r * 0.3, x, y - r * 1.6); ctx.fill(); }
function syringe(x, y, s, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(220,235,245,0.9)'; rrect(-s * 0.9, -s * 0.12, s * 1.1, s * 0.24, 6); ctx.fill(); ctx.fillStyle = rgba(COL.accent, 0.8); ctx.fillRect(-s * 0.3, -s * 0.09, s * 0.48, s * 0.18);
  ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-s * 1.15, -s * 0.04, s * 0.25, s * 0.08); ctx.fillRect(-s * 1.2, -s * 0.16, s * 0.06, s * 0.32);
  ctx.strokeStyle = '#c9ccd2'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(s * 0.2, 0); ctx.lineTo(s * 0.75, 0); ctx.stroke(); ctx.restore(); }
function scene3(t) {
  const t3 = T('c_2003'), n3 = VOP('c_2003', 1), tl = T('c_largou'), fu = VOP('c_largou', 1), tp = T('c_promessa'), cn = VOP('c_promessa', 1), tk = T('c_picada'), ag = VOP('c_picada', 1);
  const sw = eio(seg(t, tp - 0.3, tp + 0.3));
  if (sw < 1) {
    ctx.save(); ctx.globalAlpha = 1 - sw;
    camOn(8, 3, 2.5, 0.9, 780); worldT();
    box(-3, -3, -0.3, 24, 12, 0.3, '#141416', { edgeCol: 'rgba(255,255,255,0.05)' });
    building(-1, -2, 6, 4, 6, '#8c8378', 'FACULDADE', '#2a2520');
    const ob = eback(clamp(seg(t, fu - 0.1, fu + 0.4)));
    if (ob > 0) { ctx.save(); const c = P(15, 0, 0); ctx.translate(c[0], c[1]); ctx.scale(ob, ob); ctx.translate(-c[0], -c[1]); building(12, -2, 6, 4, 5, '#e9e9ec', 'THERANOS', '#1a1a1e'); ctx.restore(); }
    screenT();
    const wk = eio(seg(t, tl + 0.3, fu + 0.6)), px = lerp(2, 14, wk), pp = S(px, 4.2, 0), s = pupS();
    puppet(pp[0], pp[1], s, { ...FOUNDER, walk: wk > 0 && wk < 1 ? t * 9 : null, ring: eo(seg(t, n3, n3 + 0.4)) * (1 - seg(t, tl, tl + 0.4)) });
    const ya = eo(seg(t, t3 + 0.1, t3 + 0.5)) * (1 - seg(t, tl - 0.2, tl + 0.2));
    calendar(300, 440, 'ANO', '2003', ya, COL.accent); calendar(650, 440, 'IDADE', '19 anos', ya * seg(t, t3 + 0.6, t3 + 1.0), COL.accent);
    const na = eo(seg(t, n3, n3 + 0.4)) * (1 - seg(t, tl - 0.2, tl + 0.2));
    pill(['Elizabeth Holmes', 'estudante'], 640, 690, { alpha: na, pop: eback(na), size: 38, subSize: 28, tail: false, col: COL.accent, subCol: '#fff' });
    const sa = eo(seg(t, tl + 0.1, tl + 0.5)) * (1 - seg(t, fu - 0.2, fu));
    pill('largou Stanford', 480, 450, { alpha: sa, pop: eback(sa), size: 42, tail: false, col: COL.accent });
    const fa = eo(seg(t, fu + 0.2, fu + 0.6));
    pill('fundou a Theranos', 480, 450, { alpha: fa, pop: eback(fa), size: 42, tail: false, col: COL.accent });
    ctx.restore();
  }
  if (sw > 0) {
    ctx.save(); ctx.globalAlpha = sw;
    // centenas de exames
    const ga = eo(seg(t, cn - 0.1, cn + 0.3));
    if (ga > 0) { pill('centenas de exames de sangue', 480, 430, { alpha: ga, size: 38, tail: false, col: COL.accent });
      for (let i = 0; i < 24; i++) { const u = seg(t, cn + i * 0.03, cn + 0.25 + i * 0.03); if (u <= 0) continue; const x = 170 + (i % 12) * 56, y = 490 + Math.floor(i / 12) * 50; ctx.save(); ctx.globalAlpha *= u; ctx.fillStyle = 'rgba(255,255,255,0.85)'; rrect(x - 9, y - 18, 18, 36, 8); ctx.fill(); ctx.fillStyle = COL.accent; rrect(x - 9, y + 2, 18, 16, 8); ctx.fill(); ctx.restore(); } }
    // esquerda: picadinha no dedo
    const la = eo(seg(t, tk - 0.1, tk + 0.3));
    card(270, 830, 330, 380, la, COL.accent, () => {
      finger(-50, -40, 150); const dp = seg(t, tk + 0.3, tk + 1.2);
      if (dp < 1) drop(-50 + 0, lerp(-20, 120, eio(dp)), 13);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; rrect(-66, 110, 32, 52, 10); ctx.fill(); ctx.fillStyle = COL.accent; const lv = eo(seg(t, tk + 1.1, tk + 1.5)); rrect(-66, 162 - 30 * lv, 32, 30 * lv + 0.1, 10); ctx.fill();
      txt('picadinha', 70, -120, 30, '#fff', { w: 800 }); txt('no dedo', 70, -84, 30, '#fff', { w: 800 });
      if (lv > 0.5) check(80, 120, 34, '#fff', 10);
    });
    // direita: agulha no braço
    const ra = eo(seg(t, ag - 0.2, ag + 0.2));
    card(690, 830, 330, 380, ra, 'rgba(255,255,255,0.3)', () => {
      ctx.fillStyle = '#e2c7ad'; rrect(-150, 60, 300, 80, 40); ctx.fill();
      syringe(lerp(50, 30, eio(seg(t, ag, ag + 0.5))), 10, 120, 0.5);
      txt('agulha no braço', 0, -150, 30, '#fff', { w: 800 });
      xmark(0, 60, 100, COL.accent, 18, seg(t, ag + 0.5, ag + 1.0));
    });
    ctx.restore();
  }
}

/* ================= CENA 4: o hype ================= */
function edison(x, y, o = {}) { // máquina branca (mundo)
  box(x, y, 0, 2.6, 2.2, 3.6, '#ececee', { edgeCol: 'rgba(255,255,255,0.6)', left: '#f4f4f6', right: '#c9c9ce', top: '#ffffff' });
  face('L', x, y + 2.2, 3.6, () => {
    ctx.fillStyle = '#16161a'; rrect(0.35, 0.4, 1.9, 1.2, 0.15); ctx.fill();
    const st = o.state || 'ok';
    if (st === 'ok') { ctx.fillStyle = rgba(COL.accent, 0.9); ctx.fillRect(0.6, 0.9, 1.4 * ((o.t || 0) % 1), 0.15); }
    if (st === 'err') { ctx.strokeStyle = (Math.sin((o.t || 0) * 10) > 0) ? COL.accent : '#55151d'; ctx.lineWidth = 0.14; ctx.beginPath(); ctx.moveTo(1.0, 0.7); ctx.lineTo(1.6, 1.3); ctx.moveTo(1.6, 0.7); ctx.lineTo(1.0, 1.3); ctx.stroke(); }
    ctx.fillStyle = '#d0d0d5'; rrect(0.8, 2.1, 1.0, 0.5, 0.1); ctx.fill();
    ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `800 ${46}px ${FONT}`; ctx.fillStyle = '#26262c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Edison', 130, 310); ctx.restore();
  });
}
function magazine(x, y, w, rot, headline, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); const h = w * 1.32;
  ctx.fillStyle = '#efe9e0'; rrect(-w / 2, -h / 2, w, h, 6); ctx.fill();
  ctx.fillStyle = '#b8b0a4'; ctx.fillRect(-w / 2, -h / 2 + h * 0.2, w, h * 0.8);
  txt('REVISTA', 0, -h / 2 + h * 0.1, w * 0.17, COL.accent, { w: 900, ls: 2 });
  puppet(0, h / 2, w * 0.95, { ...FOUNDER });
  if (headline) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(-w / 2, h * 0.12, w, h * 0.2); txt(headline[0], 0, h * 0.17, w * 0.085, '#fff', { w: 900 }); txt(headline[1], 0, h * 0.26, w * 0.085, '#fff', { w: 900 }); }
  ctx.restore();
}
function scene4(t) {
  const te = T('c_edison'), ne = VOP('c_edison', 1), t7 = T('c_700'), tf = T('c_forbes'), tj = T('c_jovem');
  const mg = eio(seg(t, tf - 0.3, tf + 0.3));
  if (mg < 1) {
    ctx.save(); ctx.globalAlpha = 1 - mg;
    camOn(1.3, 1.1, 1.8, 1.7, 840); worldT();
    box(-3, -3, -0.3, 9, 9, 0.3, '#121214', { edgeCol: 'rgba(255,255,255,0.05)' });
    const up = eback(clamp(seg(t, te, te + 0.6)));
    if (up > 0) { ctx.save(); const c = P(1.3, 1.1, 0); ctx.translate(c[0], c[1]); ctx.scale(up, up); ctx.translate(-c[0], -c[1]); edison(0, 0, { t }); ctx.restore(); }
    screenT();
    const mc = S(1.3, 1.1, 4);
    sparkles(mc[0], mc[1], 210, t, eo(seg(t, ne, ne + 0.4)) * (1 - seg(t, t7, t7 + 0.4)));
    const na = eo(seg(t, ne - 0.1, ne + 0.3)) * (1 - seg(t, t7 - 0.2, t7 + 0.1));
    pill(['Edison', 'a máquina dos exames'], 480, 440, { alpha: na, pop: eback(na), size: 50, subSize: 30, tail: false, col: COL.accent });
    // chuva de dinheiro
    if (t > t7 - 0.2) for (let i = 0; i < 26; i++) { const ph = ((t - t7) * 0.5 + rnd(i)) % 1; if (t - t7 < rnd(i) * 1.5) continue; note(80 + rnd(i + 3) * 800, lerp(300, 1150, ph), 80, Math.sin(t * 2 + i) * 0.8, Math.min(1, (1 - ph) * 5) * seg(t, t7, t7 + 0.4)); }
    const ca = eo(seg(t, t7 + 0.2, t7 + 0.6));
    counterCard(480, 450, 'levantou mais de', 'US$ ' + Math.round(700 * eio(seg(t, t7 + 0.3, t7 + 1.6))) + ' milhões', ca, 600);
    ctx.restore();
  }
  if (mg > 0) {
    ctx.save(); ctx.globalAlpha = mg;
    const hl = seg(t, tj, tj + 0.4);
    if (t > tj) for (let i = 0; i < 18; i++) { const ph = ((t - tj) * 0.5 + rnd(i + 40)) % 1; note(80 + rnd(i + 43) * 800, lerp(500, 1150, ph), 70, Math.sin(t * 2 + i) * 0.8, Math.min(1, (1 - ph) * 5) * seg(t, tj, tj + 0.5) * 0.85); }
    magazine(250, 800, 230, -0.12, null, eo(seg(t, tf, tf + 0.4)));
    magazine(710, 800, 230, 0.12, null, eo(seg(t, tf + 0.25, tf + 0.65)));
    magazine(480, 760, 280, 0, hl > 0 ? ['A BILIONÁRIA', 'MAIS JOVEM'] : null, eo(seg(t, tf + 0.1, tf + 0.5)));
    const ya = eo(seg(t, tf + 0.2, tf + 0.6)) * (1 - seg(t, tj - 0.2, tj + 0.1));
    pill(['revista Forbes', '2015'], 480, 430, { alpha: ya, pop: eback(ya), size: 42, subSize: 34, tail: false, col: COL.accent, subCol: '#fff' });
    const ja = eo(seg(t, tj + 0.1, tj + 0.5));
    pill(['bilionária mais jovem dos EUA', 'que fez fortuna sozinha'], 480, 440, { alpha: ja, pop: eback(ja), size: 36, subSize: 30, tail: false, col: COL.accent, subCol: '#fff' });
    ctx.restore();
  }
}

/* ================= CENA 5: a verdade ================= */
const MACH = [[3.0, 0.6], [6.2, 0.6], [9.4, 0.6]];
function commonMachine(x, y, t, i) {
  box(x, y, 0, 2.4, 2.0, 2.6, '#6a6f78', { edgeCol: 'rgba(255,255,255,0.15)' });
  face('L', x, y + 2.0, 2.6, () => { ctx.fillStyle = '#2a2d33'; ctx.fillRect(0.3, 0.4, 1.8, 0.9); for (let k = 0; k < 3; k++) { ctx.fillStyle = Math.sin(t * 7 + k * 2 + i) > 0 ? '#7cff9a' : '#244a2c'; ctx.beginPath(); ctx.arc(0.6 + k * 0.6, 1.8, 0.13, 0, 7); ctx.fill(); } });
}
function lab(t, o = {}) {
  worldT();
  box(-0.5, -0.5, -0.3, 14, 10, 0.3, '#1d1d22', { edgeCol: 'rgba(255,255,255,0.05)' });
  box(-0.5, -1.0, 0, 14, 0.5, 5.5, '#141418'); box(-1.0, -1.0, 0, 0.5, 10.5, 5.5, '#101014');
  MACH.forEach(([x, y], i) => commonMachine(x, y, t, i));
  // técnico escondido
  screenT(); const tp = S(12.0, 2.2, 0); puppet(tp[0], tp[1], pupS(), { col: '#d8dade', legs: '#3b4252', angR: 0.8 + Math.sin(t * 3) * 0.3, angL: -0.4, alpha: o.wall < 1 ? 1 : 0 }); worldT();
  // parede divisória
  const wa = o.wall ?? 1;
  if (wa > 0.01) { box(-0.5, 3.4, 0, 14, 0.4, 4.6, '#e4e4e8', { alpha: wa, left: '#ececf0', right: '#c4c4ca', top: '#f6f6f8', edgeCol: 'rgba(255,255,255,0.5)' });
    face('L', -0.5, 3.8, 4.6, () => { ctx.globalAlpha *= wa; ctx.fillStyle = rgba(COL.accent, 0.8); ctx.fillRect(0, 2.2, 14, 0.12); }); }
  edison(0.3, 5.6, { t, state: o.err ? 'err' : 'idle' });
  screenT();
}
function sheet(x, y, s, rot, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#f2f2f4'; rrect(-s * 0.36, -s / 2, s * 0.72, s, 6); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) ctx.fillRect(-s * 0.26, -s * 0.34 + i * s * 0.13, s * 0.3, s * 0.05);
  txt('?', s * 0.14, s * 0.22, s * 0.42, COL.accent, { w: 900 }); ctx.restore();
}
function scene5(t) {
  const tn = T('c_naofunc'), df = VOP('c_naofunc', 1), tw = T('c_paredes'), tc = T('c_comuns'), oe = VOP('c_comuns', 1), tr = T('c_errados'), er = VOP('c_errados', 1);
  const push = eio(seg(t, tw - 0.2, tw + 1.2));
  camOn(lerp(4.5, 7.0, push), lerp(5.2, 2.6, push), 1.6, lerp(0.95, 1.08, push), 780);
  lab(t, { wall: 1 - push * 0.92, err: t > df - 0.2 });
  const ep = S(1.6, 6.7, 4.2);
  stampTxt('NÃO FUNCIONAVA DIREITO', 480, 430, -0.05, 34, COL.accent, seg(t, df, df + 0.3), 1 - seg(t, tw, tw + 0.3));
  const pa = eo(seg(t, VOP('c_paredes', 1) - 0.2, VOP('c_paredes', 1) + 0.2)) * (1 - seg(t, tc - 0.2, tc + 0.1));
  pill('por trás das paredes…', 480, 430, { alpha: pa, pop: eback(pa), size: 40, tail: false, col: COL.accent });
  const ca = eo(seg(t, tc + 0.1, tc + 0.5)) * (1 - seg(t, tr - 0.2, tr + 0.1));
  pill(['máquinas comuns', 'compradas de outras empresas'], 480, 430, { alpha: ca, pop: eback(ca), size: 42, subSize: 30, tail: false, col: COL.accent, subCol: '#fff' });
  MACH.forEach(([x, y], i) => { const c = S(x + 1.2, y + 1.0, 3.0); const r = eo(seg(t, tc + 0.3 + i * 0.15, tc + 0.6 + i * 0.15)) * (1 - seg(t, tr - 0.2, tr + 0.1)); if (r > 0) { ctx.save(); ctx.globalAlpha = r; ctx.beginPath(); ctx.ellipse(c[0], c[1] + 40, 90, 50, 0, 0, 7); ctx.strokeStyle = COL.accent; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); } });
  const ea = eo(seg(t, oe, oe + 0.3)) * (1 - seg(t, tr - 0.2, tr + 0.1));
  pill('Edison: parada no canto', ep[0] + 60, ep[1] - 10, { alpha: ea, size: 30 });
  if (t > tr) for (let i = 0; i < 6; i++) { const u = eback(clamp(seg(t, tr + 0.1 + i * 0.18, tr + 0.5 + i * 0.18))); sheet(190 + i * 116, 470 + (i % 2) * 70, 110, (rnd(i) - 0.5) * 0.4, clamp(u)); }
  stampTxt('RESULTADOS ERRADOS', 480, 640, 0.04, 34, COL.accent, seg(t, er, er + 0.3));
}

/* ================= CENA 6: a queda ================= */
function newspaper(a, sc, rot) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(480, 700); ctx.rotate(rot); ctx.scale(sc, sc);
  rrect(-330, -330, 660, 660, 6); ctx.fillStyle = '#efe6cf'; ctx.fill();
  txt('JORNAL', 0, -282, 50, '#1d1a14', { w: 900, ls: 8 });
  ctx.fillStyle = '#1d1a14'; ctx.fillRect(-300, -248, 600, 4); ctx.fillRect(-300, -210, 600, 2);
  txt('2015', 0, -229, 26, '#1d1a14', { w: 800, ls: 4 });
  txt('A MÁQUINA', 0, -150, 76, '#1d1a14', { w: 900 }); txt('NÃO FUNCIONA', 0, -78, 70, '#1d1a14', { w: 900 });
  ctx.save(); ctx.translate(-290, -20); ctx.fillStyle = '#d8ccae'; ctx.fillRect(0, 0, 250, 280); ctx.translate(125, 250); ctx.scale(1, 1);
  ctx.fillStyle = '#9a958c'; rrect(-70, -190, 140, 190, 10); ctx.fill(); ctx.fillStyle = '#2a2a2e'; rrect(-50, -165, 100, 60, 6); ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-20, -150); ctx.lineTo(20, -120); ctx.moveTo(20, -150); ctx.lineTo(-20, -120); ctx.stroke(); ctx.restore();
  ctx.fillStyle = 'rgba(29,26,20,0.55)'; for (let i = 0; i < 11; i++) ctx.fillRect(-10, -10 + i * 26, 290 - (i % 4) * 30, 9);
  ctx.restore();
}
function gavel(x, y, ang, s) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#5a3a20'; ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.75, s * 0.18, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a5232'; ctx.fillRect(-s * 0.75, -s * 0.05, s * 1.5, s * 0.15); ctx.beginPath(); ctx.ellipse(0, -s * 0.05, s * 0.75, s * 0.18, 0, 0, 7); ctx.fill();
  ctx.translate(s * 1.3, -s * 0.2); ctx.rotate(ang);
  ctx.fillStyle = '#8a5a30'; rrect(-s * 1.3, -s * 0.06, s * 1.3, s * 0.12, s * 0.05); ctx.fill();
  ctx.fillStyle = '#6a4024'; rrect(-s * 1.55, -s * 0.3, s * 0.5, s * 0.6, s * 0.08); ctx.fill(); ctx.fillStyle = '#c9a26b'; ctx.fillRect(-s * 1.55, -s * 0.2, s * 0.5, s * 0.07); ctx.fillRect(-s * 1.55, s * 0.13, s * 0.5, s * 0.07);
  ctx.restore();
}
function scene6(t) {
  const te = T('c_ex'), wj = VOP('c_ex', 1), tpb = T('c_publicou'), tz = T('c_zero'), zz = VOP('c_zero', 1), tf = T('c_fechou'), t22 = T('c_2022'), en = VOP('c_2022', 1), tpr = T('c_prisao');
  const xA = eio(seg(t, tz - 0.3, tz + 0.3)), xB = eio(seg(t, t22 - 0.3, t22 + 0.3));
  if (xA < 1) {
    ctx.save(); ctx.globalAlpha = 1 - xA;
    const np = eio(seg(t, tpb - 0.3, tpb + 0.4));
    if (np < 1) { ctx.save(); ctx.globalAlpha *= 1 - np;
      const xs = [230, 400], s = 300;
      xs.forEach((x, i) => { puppet(x, 1050, s, { col: '#d8dade', legs: '#3b4252', handR: [x + 90, 1050 - s * 0.7 + Math.sin(t * 5 + i) * 10] }); bubble(x + 40, 1050 - s * 1.35, 110, 80, seg(t, te + 0.2 + i * 0.3, te + 0.6 + i * 0.3), () => txt('…', 0, -6, 48, '#222', { w: 900 })); });
      puppet(700, 1050, s, { col: '#5a5f6a', flip: true, handR: [640, 1050 - s * 0.6] });
      ctx.fillStyle = '#f2f2f4'; rrect(600, 1050 - s * 0.72, 60, 80, 6); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; for (let k = 0; k < 4; k++) ctx.fillRect(610, 1050 - s * 0.68 + k * 16, 40, 6);
      const ea = eo(seg(t, te + 0.3, te + 0.7));
      pill('ex-funcionários', 315, 610, { alpha: ea, pop: eback(ea), size: 34 });
      const ja = eo(seg(t, wj, wj + 0.4));
      pill(['jornalista do', 'Wall Street Journal'], 700, 620, { alpha: ja, pop: eback(ja), size: 30, subSize: 30, subCol: '#fff' });
      ctx.restore(); }
    newspaper(np, lerp(0.2, 1, np), lerp(-4, -0.03, np));
    ctx.restore();
  }
  if (xA > 0 && xB < 1) {
    ctx.save(); ctx.globalAlpha = xA * (1 - xB);
    const fall = eio(seg(t, tz + 0.2, tf + 0.8));
    const e = chart(1, fall, 1);
    const fa = eo(seg(t, zz - 0.1, zz + 0.3));
    card(480, 450, 520, 150, fa, COL.accent, () => { txt('fortuna dela, segundo a Forbes', 0, -36, 26, COL.muted, { w: 700 }); txt('ZERO', 0, 24, 62, COL.accent, { w: 900 }); });
    stampTxt('EMPRESA FECHOU EM 2018', 480, 760, -0.06, 38, COL.accent, seg(t, tf + 0.1, tf + 0.4));
    ctx.restore();
  }
  if (xB > 0) {
    ctx.save(); ctx.globalAlpha = xB;
    const hits = [en - 0.1, tpr + 0.1];
    let ang = 0.9; for (const h of hits) { const u = t - h; if (u > -0.25 && u < 0) ang = lerp(0.9, -0.1, eio((u + 0.25) / 0.25)); else if (u >= 0 && u < 0.4) ang = lerp(-0.1, 0.9, eo(u / 0.4)); }
    gavel(330, 930, ang, 190);
    for (const h of hits) { const u = seg(t, h, h + 0.35); if (u > 0 && u < 1) { ctx.save(); ctx.globalAlpha *= 1 - u; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; for (let k = 0; k < 6; k++) { const an = -Math.PI * (0.1 + k * 0.16); ctx.beginPath(); ctx.moveTo(380 + Math.cos(an) * (150 + 60 * u), 930 + Math.sin(an) * (60 + 40 * u)); ctx.lineTo(380 + Math.cos(an) * (190 + 90 * u), 930 + Math.sin(an) * (90 + 60 * u)); ctx.stroke(); } ctx.restore(); } }
    const ca = eo(seg(t, t22 + 0.2, t22 + 0.6)) * (1 - seg(t, tpr - 0.2, tpr + 0.1));
    card(480, 470, 460, 170, ca, COL.accent, () => { txt('2022', 0, -40, 34, COL.muted, { w: 800 }); txt('CONDENADA', 0, 24, 60, COL.accent, { w: 900 }); });
    txt('por enganar investidores', 480, 600, 32, '#fff', { w: 700, alpha: ca * seg(t, en, en + 0.3) });
    const pa = eo(seg(t, tpr + 0.1, tpr + 0.5));
    card(480, 470, 600, 190, pa, COL.accent, () => { txt('11 anos e 3 meses', 0, -20, 58, COL.accent, { w: 900 }); txt('de prisão', 0, 44, 34, '#fff', { w: 800 }); });
    ctx.restore();
  }
}

/* ================= CENA 7: a caixa trancada ================= */
function scene7(t) {
  const to = T('c_ouseja'), mn = VOP('c_ouseja', 1), tc = T('c_comenta');
  camOn(6.3, 2.9, 3.2, 1.3, 760);
  const bc = stage(t, {});
  const la = seg(t, 90.3, 90.8);
  padlock(bc[0], bc[1] + 40, 120, eio(seg(t, 90.8, 91.3)), la);
  const pa = eo(seg(t, to + 0.2, to + 0.6));
  pill('bilhões em promessa', 480, 400, { alpha: pa * (1 - seg(t, tc - 0.2, tc + 0.1)), pop: eback(pa), size: 42, tail: false, col: COL.accent });
  const na = eo(seg(t, mn, mn + 0.4));
  pill('produto: nunca entregue', 480, 490, { alpha: na * (1 - seg(t, tc - 0.2, tc + 0.1)), pop: eback(na), size: 42, tail: false });
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) {
    ctx.save(); ctx.translate(690, 430); const k = eback(b); ctx.scale(k, k);
    rrect(-150, -85, 300, 170, 40); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-130, 140); ctx.lineTo(-30, 80); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 12; ctx.beginPath(); ctx.arc(-60 + i * 60, -bob, 20, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- títulos ---------- */
const TITLES = [['A VIRADA', 's2'], ['A PROMESSA', 's3'], ['O HYPE', 's4'], ['A VERDADE', 's5'], ['A QUEDA', 's6']];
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
  g.addColorStop(0, '#16161a'); g.addColorStop(0.55, '#09090b'); g.addColorStop(1, '#000000');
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
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.35, 'rgba(0,0,0,0.72)'); g.addColorStop(0.8, 'rgba(0,0,0,0.72)'); g.addColorStop(1, 'rgba(0,0,0,0)');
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
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.4, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
