'use strict';
/* ================================================================
   "Como fingir ser piloto de avião?"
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
  ctx.fillStyle = o.bg || 'rgba(9,16,36,0.95)'; ctx.fill();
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
   Cenas — "Como fingir ser piloto de avião?"
   Bonecos genéricos sem rosto, sem marca de companhia real.
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);
const PANEL = 'rgba(9,16,36,0.95)';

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
  outfitDetails(x, yb, s, o.outfit);
  if (o.vest) { ctx.fillStyle = o.vest; ctx.fillRect(x - s * 0.25, yb - s * 0.62, s * 0.5, s * 0.06); ctx.fillRect(x - s * 0.25, yb - s * 0.48, s * 0.5, s * 0.06); }
  if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(x, yb - s * 0.9, s * 0.19, s * 0.2, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = o.turtle ? body : skin; ctx.fillRect(x - s * 0.07, yb - s * 0.88, s * 0.14, s * 0.1);
  const hg = ctx.createRadialGradient(x - s * 0.05, yb - s * 1.0, s * 0.02, x, yb - s * 0.96, s * 0.16); hg.addColorStop(0, shade(skin, 0.2)); hg.addColorStop(1, shade(skin, -0.15));
  ctx.beginPath(); ctx.arc(x, yb - s * 0.97, s * 0.14, 0, 7); ctx.fillStyle = hg; ctx.fill();
  if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(x, yb - s * 1.06, s * 0.15, s * 0.07, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(x - s * 0.02, yb - s * 1.12, s * 0.06, 0, 7); ctx.fill(); }
  if (o.hat === 'pilot') pilotCap(x, yb - s * (1.1 + (o.hatDrop || 0)), s * 0.42, 0, o.hatA ?? 1);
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
  rrect(-w / 2, -h / 2, w, h, 14); ctx.fillStyle = 'rgba(9,16,36,0.9)'; ctx.fill(); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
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


function pilotCap(x, y, w, rot, a = 1) { // centro da copa em (x,y), largura w
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#121a2e'; ctx.beginPath(); ctx.ellipse(w * 0.12, w * 0.2, w * 0.42, w * 0.1, 0, 0, 7); ctx.fill();                // aba
  ctx.fillStyle = '#1b2a4a'; ctx.fillRect(-w * 0.4, -w * 0.02, w * 0.8, w * 0.2);                                              // faixa
  ctx.fillStyle = '#f0c24f'; ctx.fillRect(-w * 0.4, w * 0.04, w * 0.8, w * 0.05);
  ctx.fillStyle = '#f4f4f6'; ctx.beginPath(); ctx.ellipse(0, -w * 0.04, w * 0.52, w * 0.16, 0, 0, 7); ctx.fill();               // copa
  ctx.fillStyle = '#f0c24f'; ctx.beginPath(); ctx.moveTo(-w * 0.16, w * 0.06); ctx.lineTo(0, w * 0.0); ctx.lineTo(w * 0.16, w * 0.06); ctx.lineTo(0, w * 0.14); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function outfitDetails(x, yb, s, k) {
  if (!k) return;
  const top = yb - s * 0.8, bot = yb - s * 0.32;
  if (k === 'pilot' || k === 'lawyer') { ctx.fillStyle = '#f4f4f6'; ctx.beginPath(); ctx.moveTo(x - s * 0.1, top + 2); ctx.lineTo(x, top + s * 0.2); ctx.lineTo(x + s * 0.1, top + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = k === 'pilot' ? '#121a2e' : '#a8323a'; ctx.beginPath(); ctx.moveTo(x - s * 0.025, top + s * 0.04); ctx.lineTo(x + s * 0.025, top + s * 0.04); ctx.lineTo(x + s * 0.035, top + s * 0.24); ctx.lineTo(x, top + s * 0.28); ctx.lineTo(x - s * 0.035, top + s * 0.24); ctx.closePath(); ctx.fill(); }
  if (k === 'pilot') { ctx.fillStyle = '#f0c24f'; for (const d of [-1, 1]) { ctx.fillRect(x + d * s * 0.25 - (d > 0 ? s * 0.12 : 0), top + s * 0.02, s * 0.12, s * 0.035); ctx.fillRect(x + d * s * 0.25 - (d > 0 ? s * 0.12 : 0), top + s * 0.07, s * 0.12, s * 0.035); }
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + s * 0.13, top + s * 0.18 + i * s * 0.1, s * 0.018, 0, 7); ctx.fill(); }
    ctx.fillRect(x - s * 0.2, top + s * 0.14, s * 0.1, s * 0.03); }
  if (k === 'doctor') { ctx.strokeStyle = '#3a4a6a'; ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(x - s * 0.1, top + 3); ctx.quadraticCurveTo(x - s * 0.12, top + s * 0.3, x, top + s * 0.32); ctx.quadraticCurveTo(x + s * 0.12, top + s * 0.3, x + s * 0.1, top + 3); ctx.stroke();
    ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.arc(x, top + s * 0.33, s * 0.035, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, top + s * 0.36); ctx.lineTo(x, bot); ctx.stroke(); }
  if (k === 'prof') { ctx.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 5; i++) ctx.fillRect(x - s * 0.24, top + s * 0.06 + i * s * 0.09, s * 0.48, s * 0.02); ctx.fillStyle = '#f4f4f6'; ctx.beginPath(); ctx.moveTo(x - s * 0.08, top + 2); ctx.lineTo(x, top + s * 0.14); ctx.lineTo(x + s * 0.08, top + 2); ctx.closePath(); ctx.fill(); }
}
const OUT = { pilot: { col: '#1b2a4a', legs: '#121a2e', outfit: 'pilot' }, doctor: { col: '#f2f2f4', legs: '#3b4252', outfit: 'doctor' }, lawyer: { col: '#2a2d36', legs: '#1a1c22', outfit: 'lawyer' }, prof: { col: '#7a5a3a', legs: '#3a2a1a', outfit: 'prof' }, casual: { col: '#7d8aa3', legs: '#3b4252' } };

const PZ = 4.6;
const pupS = () => PZ * U * CAM.z;
function check(x, y, s, col, lw) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore(); }
function poof(x, y, r, u) { if (u <= 0 || u >= 1) return; ctx.save(); ctx.globalAlpha *= 1 - u; ctx.fillStyle = 'rgba(230,236,250,0.9)'; for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283; ctx.beginPath(); ctx.arc(x + Math.cos(an) * r * (0.4 + u), y + Math.sin(an) * r * (0.4 + u) * 0.8, r * 0.25 * (1 - u * 0.5), 0, 7); ctx.fill(); } ctx.restore(); }
function cheque(x, y, w, rot, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); const h = w * 0.45;
  rrect(-w / 2, -h / 2, w, h, w * 0.04); ctx.fillStyle = '#dfeee0'; ctx.fill(); ctx.strokeStyle = '#7a9a7c'; ctx.lineWidth = Math.max(1, w * 0.015); ctx.stroke();
  ctx.fillStyle = 'rgba(40,70,50,0.45)'; ctx.fillRect(-w * 0.42, -h * 0.3, w * 0.4, h * 0.08); ctx.fillRect(-w * 0.42, h * 0.02, w * 0.6, h * 0.06);
  txt('$', w * 0.32, -h * 0.18, h * 0.32, '#2f5a3a', { w: 900 });
  ctx.strokeStyle = '#2b3a8a'; ctx.lineWidth = Math.max(1, w * 0.012); ctx.beginPath(); ctx.moveTo(w * 0.05, h * 0.3); for (let i = 0; i < 6; i++) ctx.lineTo(w * 0.08 + i * w * 0.05, h * (0.22 + (i % 2) * 0.12)); ctx.stroke();
  ctx.restore();
}
function seal(x, y, r, rot, crack, a) { // selo "HISTÓRIA REAL"
  if (a <= 0) return;
  const half = (side) => {
    ctx.save(); if (crack > 0) { ctx.beginPath(); const j = [[0, -r * 1.2], [r * 0.12, -r * 0.6], [-r * 0.1, -r * 0.2], [r * 0.12, r * 0.2], [-r * 0.08, r * 0.6], [0, r * 1.2]]; ctx.moveTo(side * r * 1.3, -r * 1.3); j.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(side * r * 1.3, r * 1.3); ctx.closePath(); ctx.clip(); }
    ctx.rotate(rot);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, 7); ctx.fillStyle = '#0d1a36'; ctx.fill();
    ctx.lineWidth = r * 0.03; ctx.strokeStyle = '#0d1a36'; ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, 7); ctx.stroke();
    const str = 'HISTÓRIA REAL • HISTÓRIA REAL • '; ctx.font = `900 ${r * 0.16}px ${FONT}`; ctx.fillStyle = '#0d1a36'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < str.length; i++) { const an = i / str.length * 6.283; ctx.save(); ctx.rotate(an); ctx.translate(0, -r * 0.82); ctx.fillText(str[i], 0, 0); ctx.restore(); }
    ctx.restore();
    ctx.save(); if (crack > 0) { ctx.beginPath(); ctx.rect(side < 0 ? -r : 0, -r, r, 2 * r); } check(0, 0, r * 0.32, COL.accent, r * 0.1); ctx.restore();
  };
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  const k = eo(clamp(crack)); for (const side of [-1, 1]) { ctx.save(); ctx.translate(side * k * r * 0.35, k * r * 0.25); ctx.rotate(side * k * 0.25); half(side); ctx.restore(); }
  ctx.restore();
}
function plane(x, y, s, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = '#f4f4f6';
  rrect(-s * 0.5, -s * 0.07, s, s * 0.14, s * 0.07); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.05, 0); ctx.lineTo(-s * 0.2, -s * 0.42); ctx.lineTo(-s * 0.02, -s * 0.42); ctx.lineTo(s * 0.15, 0); ctx.lineTo(-s * 0.02, s * 0.42); ctx.lineTo(-s * 0.2, s * 0.42); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s * 0.42, 0); ctx.lineTo(-s * 0.52, -s * 0.18); ctx.lineTo(-s * 0.44, -s * 0.18); ctx.lineTo(-s * 0.34, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = COL.accent; ctx.fillRect(-s * 0.3, -s * 0.02, s * 0.6, s * 0.04); ctx.restore(); }

/* ================= CENA 1: espelho e aeroporto ================= */
function mirrorRoom(t, o) {
  camOn(4.2, 2.6, 2.6, 1.35, 800);
  worldT();
  box(0, 0, -0.3, 9, 7, 0.3, '#1e2c4e', { edgeCol: 'rgba(255,255,255,0.05)' });
  box(0, -0.4, 0, 9, 0.4, 6.5, '#2a3b63', { edgeCol: 'rgba(255,255,255,0.08)' });
  face('L', 0, 0, 6.5, () => { ctx.fillStyle = '#b8892e'; ctx.fillRect(4.3, 0.6, 3.0, 4.8); ctx.fillStyle = '#9fb6d8'; ctx.fillRect(4.45, 0.75, 2.7, 4.5); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(4.7, 1.0); ctx.lineTo(5.3, 1.0); ctx.lineTo(4.7, 2.2); ctx.closePath(); ctx.fill(); });
  screenT();
  // reflexo (recortado no espelho)
  const c = [S(4.45, 0, 5.75), S(7.15, 0, 5.75), S(7.15, 0, 1.25), S(4.45, 0, 1.25)];
  ctx.save(); path(c); ctx.clip(); const rp = S(5.6, 0.3, 1.25); ctx.globalAlpha = 0.55; puppet(rp[0], rp[1] + 30, pupS() * 0.78, o.look); ctx.restore();
  const pp = S(4.6, 3.4, 0); return { pp, r: puppet(pp[0], pp[1], pupS(), o.look) };
}
function airport(t, wk) {
  camOn(7, 5, 2.2, 0.92, 820);
  worldT();
  box(-2, -2, -0.3, 20, 14, 0.3, '#24345a', { edgeCol: 'rgba(255,255,255,0.05)' });
  face('T', -2, -2, 0, () => { ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 0.05; for (let i = 0; i < 20; i += 2) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 14); ctx.stroke(); } });
  box(-2, -2.4, 0, 20, 0.4, 6, '#18233f', { edgeCol: 'rgba(255,255,255,0.06)' });
  face('L', -2, -2, 6, () => { ctx.fillStyle = '#0b1226'; ctx.fillRect(4, 0.8, 9, 3.2); ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `900 ${50}px ${FONT}`; ctx.fillStyle = COL.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('PARTIDAS', 450, 125); ctx.restore();
    ctx.fillStyle = 'rgba(240,194,79,0.55)'; for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) ctx.fillRect(4.5 + k * 1.4, 1.8 + r * 0.5, 1.0, 0.22); });
  screenT();
}
const PAX = [[4, 4.6, '#6a4a5a', -1], [6.5, 5.6, '#3f5a52', 1], [9, 4.4, '#5a5240', -1], [11.5, 5.4, '#4a3f6a', 1], [14, 4.8, '#6a5a3a', -1]];
function scene1(t, frozen) {
  const tf = T('c_farda'), qp = VOP('c_farda', 1), te = T('c_entra'), nn = VOP('c_entra', 1);
  const sw = eio(seg(t, te - 0.4, te + 0.2));
  if (sw < 1) {
    ctx.save(); ctx.globalAlpha = 1 - sw;
    const dressed = t > tf + 0.4;
    const look = { ...(dressed ? OUT.pilot : OUT.casual), hat: t > qp ? 'pilot' : null, hatDrop: 1.2 * (1 - eo(seg(t, qp, qp + 0.4))), hatA: seg(t, qp, qp + 0.2), handR: t > qp - 0.3 && t < qp + 0.7 ? [0, 0] : null };
    const pp0 = S(4.6, 3.4, 0); if (look.handR) look.handR = [pp0[0] + 20, pp0[1] - pupS() * 1.15];
    const { pp } = mirrorRoom(t, { look });
    poof(pp[0], pp[1] - pupS() * 0.55, 110, seg(t, tf + 0.2, tf + 0.8));
    const fa = eo(seg(t, tf + 0.3, tf + 0.7)) * (1 - seg(t, qp - 0.2, qp));
    pill('farda', 480, 470, { alpha: fa, pop: eback(fa), size: 44, tail: false, col: COL.accent });
    const qa = eo(seg(t, qp + 0.1, qp + 0.5));
    pill('quepe', 480, 470, { alpha: qa, pop: eback(qa), size: 44, tail: false, col: COL.accent });
    const fu = seg(t, T('c_facil'), T('c_facil') + 0.4);
    stampTxt('FÁCIL.', 480, 470, -0.07, 64, COL.accent, fu, 1 - seg(t, tf - 0.1, tf + 0.3));
    ctx.restore();
  }
  if (sw > 0) {
    ctx.save(); ctx.globalAlpha = sw;
    airport(t);
    const wk = eio(seg(t, te, 10.2)), px = lerp(1, 15, wk), py = 5;
    // passageiros abrem caminho (desenhados por profundidade)
    const ppl = PAX.map(([x, y, c, d]) => { const near = clamp(1 - Math.abs(px - x) / 3.2); const away = Math.max(seg(px, x - 3, x - 1), 0) > 0 ? 1 : 0; const off = d * 2.2 * eo(clamp((px - (x - 3.2)) / 2)); return { x, y: y + off, c, d, moving: near > 0 && near < 1 }; });
    const all = [...ppl.map(p => ({ ...p, pax: true })), { x: px, y: py, pilot: true }].sort((a, b) => (a.x + a.y) - (b.x + b.y));
    for (const p of all) { const sp = S(p.x, p.y, 0);
      if (p.pilot) puppet(sp[0], sp[1], pupS(), { ...OUT.pilot, hat: 'pilot', walk: wk > 0 && wk < 1 && !frozen ? t * 8 : null });
      else puppet(sp[0], sp[1], pupS(), { col: p.c, flip: p.d > 0 }); }
    const ca = eo(seg(t, te + 0.2, te + 0.6)) * (1 - seg(t, nn - 0.2, nn));
    pill('andando com confiança', 480, 450, { alpha: ca * (frozen ? 0 : 1), pop: eback(ca), size: 40, tail: false, col: COL.accent });
    stampTxt('NINGUÉM PERGUNTA NADA', 480, 450, -0.05, 36, COL.accent, seg(t, nn, nn + 0.3) * (frozen ? 0 : 1));
    ctx.restore();
  }
  badge('TUTORIAL', 480, 340, eo(seg(t, 0.2, 0.7)));
}

/* ================= CENA 2: livro e claquete ================= */
function book(x, y, w, open, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); const h = w * 1.35;
  // páginas
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(-w / 2 + 6, -h / 2 + 6, w - 6, h - 10); ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 12; i++) ctx.fillRect(-w / 2 + 40, -h / 2 + 60 + i * 30, w - 100 - (i % 3) * 30, 8);
  // capa girando
  const sx = Math.cos(open * Math.PI); ctx.save(); ctx.translate(-w / 2, 0); ctx.scale(sx, 1); ctx.translate(w / 2, 0);
  ctx.fillStyle = sx > 0 ? '#1b2a4a' : '#d8ccae'; rrect(-w / 2, -h / 2, w, h, 10); ctx.fill();
  if (sx > 0) { ctx.strokeStyle = COL.accent; ctx.lineWidth = 6; ctx.strokeRect(-w / 2 + 22, -h / 2 + 22, w - 44, h - 44); txt('LIVRO', 0, -h * 0.18, w * 0.16, COL.accent, { w: 900, ls: 4 }); ctx.fillStyle = COL.accent; ctx.fillRect(-w * 0.25, -h * 0.06, w * 0.5, 4); txt('1980', 0, h * 0.12, w * 0.22, '#fff', { w: 900 }); }
  ctx.restore(); ctx.restore();
}
function clapper(x, y, w, clap, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); const k = eback(clamp(a)); ctx.scale(k, k); const h = w * 0.62;
  ctx.fillStyle = '#16161a'; rrect(-w / 2, -h / 2 + 40, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w / 2 + 20, -h / 2 + 130); ctx.lineTo(w / 2 - 20, -h / 2 + 130); ctx.moveTo(0, -h / 2 + 130); ctx.lineTo(0, h / 2 + 30); ctx.stroke();
  txt('HOLLYWOOD', 0, -h / 2 + 90, w * 0.1, '#fff', { w: 900, ls: 3 }); txt('CENA', -w / 4, -h / 2 + 175, w * 0.05, COL.muted, { w: 700 }); txt('1', -w / 4, -h / 2 + 235, w * 0.09, '#fff', { w: 900 }); txt('TAKE', w / 4, -h / 2 + 175, w * 0.05, COL.muted, { w: 700 }); txt('1', w / 4, -h / 2 + 235, w * 0.09, '#fff', { w: 900 });
  const bar = (yy, rot) => { ctx.save(); ctx.translate(-w / 2, yy); ctx.rotate(rot); ctx.fillStyle = '#16161a'; ctx.fillRect(0, -36, w, 36); ctx.save(); ctx.beginPath(); ctx.rect(0, -36, w, 36); ctx.clip(); ctx.fillStyle = '#f4f4f6'; for (let i = -1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 70, 0); ctx.lineTo(i * 70 + 35, 0); ctx.lineTo(i * 70 + 70, -36); ctx.lineTo(i * 70 + 35, -36); ctx.closePath(); ctx.fill(); } ctx.restore(); ctx.restore(); };
  bar(-h / 2 + 40, 0); bar(-h / 2 + 2, -0.45 * (1 - clap));
  ctx.restore();
}
function scene2(t) {
  const tfr = T('c_frank'), tl = T('c_livro'), tfi = T('c_filme'), fn = VOP('c_filme', 1);
  const x = eio(seg(t, tfr - 0.2, tfr + 0.5));
  if (x < 1) {
    ctx.save(); ctx.globalAlpha = 1 - x; ctx.filter = 'grayscale(1) brightness(0.6)'; scene1(9.9, true); ctx.filter = 'none'; screenT();
    const pa = eo(seg(t, 10.0, 10.25)); ctx.globalAlpha *= pa; ctx.fillStyle = '#fff'; rrect(420, 560, 40, 120, 8); ctx.fill(); rrect(500, 560, 40, 120, 8); ctx.fill(); ctx.restore();
    const pq = eo(seg(t, T('c_piada'), T('c_piada') + 0.4));
    pill('parece piada…', 480, 430, { alpha: pq * (1 - x), pop: eback(pq), size: 42, tail: false });
  }
  // Frank: boneco de piloto em destaque
  const fa = eo(seg(t, tfr, tfr + 0.4)) * (1 - seg(t, tl - 0.3, tl));
  if (fa > 0) { ctx.save(); ctx.globalAlpha = fa; puppet(480, 1040, 460, { ...OUT.pilot, hat: 'pilot' }); ctx.restore();
    pill(['Frank Abagnale', 'americano'], 480, 450, { alpha: fa, pop: eback(fa), size: 48, subSize: 30, tail: false, col: COL.accent, subCol: '#fff' });
    const da = eo(seg(t, VOP('c_frank', 1), VOP('c_frank', 1) + 0.4)); stampTxt('DIZIA', 700, 560, 0.1, 34, COL.accent, seg(t, VOP('c_frank', 1), VOP('c_frank', 1) + 0.3), fa); }
  const ba = eo(seg(t, tl - 0.2, tl + 0.3)) * (1 - seg(t, tfi + 0.4, tfi + 0.8));
  book(480, 720, 340, eio(seg(t, tfi - 0.1, tfi + 0.6)), ba);
  const ca = eo(seg(t, tfi + 0.5, tfi + 0.9));
  clapper(480, 760, 560, eio(seg(t, fn - 0.1, fn + 0.1)), ca);
  const ha = eo(seg(t, tfi + 0.6, tfi + 1.0)) * (1 - seg(t, fn - 0.2, fn));
  pill('filme famoso de Hollywood', 480, 450, { alpha: ha, pop: eback(ha), size: 40, tail: false, col: COL.accent });
  const na = eo(seg(t, fn, fn + 0.4));
  pill('Prenda-me Se For Capaz', 480, 450, { alpha: na, pop: eback(na), size: 46, tail: false, col: COL.accent });
}

/* ================= CENA 3: o que ele contava ================= */
function platform() { worldT(); box(0, 0, 0, 6, 6, 0.5, '#22335a', { edgeCol: 'rgba(240,194,79,0.5)', lw: 1.2 }); screenT(); }
function scene3(t) {
  const ts = T('c_segundo'), tp = T('c_piloto'), vg = VOP('c_piloto', 1), tm = T('c_medico'), pr = VOP('c_medico', 1), tc = T('c_cheques'), cf = VOP('c_cheques', 1);
  const tDoc = tm + 0.6, tLaw = lerp(tm, pr, 0.72), tProf = pr + 0.15;
  camOn(3, 3, 1.6, 1.35, 820); platform();
  const pp = S(3, 3, 0.5), s = pupS();
  let key = 'pilot', lbl = null, swT = tp;
  if (t >= tProf) { key = 'prof'; lbl = 'professor de faculdade'; swT = tProf; } else if (t >= tLaw) { key = 'lawyer'; lbl = 'advogado'; swT = tLaw; } else if (t >= tDoc) { key = 'doctor'; lbl = 'médico'; swT = tDoc; } else if (t >= tp) { lbl = 'piloto'; }
  const ch = t >= tc; if (ch) { key = 'lawyer'; lbl = null; }
  const r = puppet(pp[0], pp[1], s, { ...OUT[key], hat: key === 'pilot' && t >= tp ? 'pilot' : null, handR: key === 'prof' || key === 'lawyer' ? [pp[0] + s * 0.38, pp[1] - s * 0.45] : null, alpha: 1 });
  if (key === 'lawyer' && r.hr) { ctx.fillStyle = '#5a3a20'; rrect(r.hr[0] - 30, r.hr[1], 60, 44, 6); ctx.fill(); ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(r.hr[0], r.hr[1], 10, Math.PI, 0); ctx.stroke(); }
  if (key === 'prof' && r.hr) { ctx.fillStyle = '#8a2a2a'; ctx.fillRect(r.hr[0] - 24, r.hr[1] - 10, 48, 60); ctx.fillStyle = '#efe6cf'; ctx.fillRect(r.hr[0] + 18, r.hr[1] - 6, 6, 52); }
  for (const tt of [tp, tDoc, tLaw, tProf]) poof(pp[0], pp[1] - s * 0.55, 120, seg(t, tt - 0.1, tt + 0.5));
  const va0 = eo(seg(t, vg - 0.2, vg + 0.2)) * (1 - seg(t, tm - 0.3, tm));
  if (lbl && !ch) { const la = eo(seg(t, swT, swT + 0.3)) * (1 - va0); pill(lbl, pp[0], pp[1] - s * 1.25, { alpha: la, pop: eback(la), size: 40, col: COL.accent }); }
  // idade
  calendar(480, 430, 'IDADE', '16 a 21 anos', eo(seg(t, ts + 0.2, ts + 0.6)) * (1 - seg(t, tp + 0.4, tp + 0.8)), COL.accent);
  // avião em volta do mundo
  const va = eo(seg(t, vg - 0.2, vg + 0.2)) * (1 - seg(t, tm - 0.3, tm));
  if (va > 0) { ctx.save(); ctx.globalAlpha = va; const cx = 480, cy = 440; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, 7); ctx.fillStyle = '#1d4a7a'; ctx.fill(); ctx.fillStyle = '#3f7a4a'; for (const [a, b, rr] of [[-20, -15, 26], [25, 10, 20], [-5, 30, 14]]) { ctx.beginPath(); ctx.arc(cx + a, cy + b, rr, 0, 7); ctx.fill(); }
    const an = t * 2.2; plane(cx + Math.cos(an) * 120, cy + Math.sin(an) * 60, 70, an + Math.PI / 2 + 0.3); ctx.restore();
    pill('viajar de graça', 480, 600, { alpha: va, size: 34, tail: false }); }
  // cheques e contador
  if (t > tc - 0.2) {
    for (let i = 0; i < 14; i++) { const st = tc + i * 0.12, u = eo(seg(t, st, st + 0.6)); if (u <= 0) continue; cheque(lerp(pp[0] + 60, 160 + (i % 7) * 110, u), lerp(pp[1] - s * 0.5, 620 + Math.floor(i / 7) * 60, u), 120, (rnd(i) - 0.5) * 0.5, 1); }
    const v = 2.5 * eio(seg(t, tc + 0.3, cf + 0.8));
    counterCard(480, 440, 'em cheques falsos', 'US$ ' + v.toFixed(1).replace('.', ',') + ' MILHÕES', eo(seg(t, tc, tc + 0.4)), 640);
  }
}

/* ================= CENA 4: a fama ================= */
function stage(t) {
  worldT();
  box(-1, -1, 0, 12, 7, 1.0, '#1b2a4a', { edgeCol: 'rgba(255,255,255,0.12)' });
  box(-1, -1.4, 1.0, 12, 0.4, 7.5, '#0f1830', { edgeCol: 'rgba(255,255,255,0.06)' });
  face('L', -1, -1, 8.5, () => { ctx.fillStyle = rgba(COL.accent, 0.85); ctx.fillRect(0, 7.1, 12, 0.12); });
  box(5.4, 2.2, 1.0, 1.4, 1.1, 2.3, '#2a3b63', { edgeCol: 'rgba(240,194,79,0.6)' });
  screenT();
}
function audienceClap(t, a) {
  const cols = ['#3d4a6e', '#6a4a5a', '#3f5a52', '#5a5240', '#4a3f6a', '#2f4a6a'];
  [120, 250, 380, 510, 640, 770].forEach((x, i) => { const yb = 1140 + (i % 2) * 30, c = Math.abs(Math.sin(t * 9 + i)) * 20; puppet(x, yb, 230, { col: cols[i], alpha: a, handL: [x - 8 - c, yb - 290], handR: [x + 8 + c, yb - 290] }); });
}
function spot(x0, y0, x1, y1, w, a) { ctx.save(); ctx.globalAlpha *= a; const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,240,200,0.32)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 - 8, y0); ctx.lineTo(x0 + 8, y0); ctx.lineTo(x1 + w, y1); ctx.lineTo(x1 - w, y1); ctx.closePath(); ctx.fill(); ctx.restore(); }
function scene4(t) {
  const tp = T('c_palestrante'), cs = VOP('c_palestrante', 1), tf = T('c_famoso'), td = T('c_decadas'), ta = VOP('c_decadas', 1);
  camOn(5, 3, 2.5, 1.2, 690); stage(t);
  const pp = S(4.6, 3.6, 1.0), s = pupS();
  puppet(pp[0], pp[1], s, { ...OUT.lawyer, handR: [pp[0] + s * 0.45, pp[1] - s * 0.9 + Math.sin(t * 3) * 10] });
  spot(200, 300, pp[0], pp[1], 110, 1); spot(800, 300, pp[0], pp[1], 110, 1);
  audienceClap(t, 1);
  const la = [[tp + 0.1, cs - 0.1, 'palestrante'], [cs, tf - 0.1, 'consultor de segurança'], [tf + 0.1, td - 0.1, 'golpista famoso']];
  la.forEach(([a0, a1, l]) => { const a = eo(seg(t, a0, a0 + 0.3)) * (1 - seg(t, a1 - 0.2, a1)); pill(l, 480, 450, { alpha: a, pop: eback(a), size: 44, tail: false, col: COL.accent }); });
  const sa = eo(seg(t, td + 0.1, td + 0.6));
  seal(480, 460, 120 * eback(sa), t * 0.8, 0, sa);
  sparkles(480, 460, 170, t, seg(t, ta, ta + 0.4));
}

/* ================= CENA 5: a investigação ================= */
function paperStack(x, y, n, col) { worldT(); for (let i = 0; i < n; i++) box(x + (rnd(i + x) - 0.5) * 0.15, y + (rnd(i + y) - 0.5) * 0.15, 2.2 + i * 0.22, 1.6, 2.0, 0.2, col, { edgeCol: 'rgba(0,0,0,0.25)', top: shade(col, 0.15) }); screenT(); }
function scene5(t) {
  const t20 = T('c_2020'), al = VOP('c_2020', 1), tr = T('c_registros'), rp = VOP('c_registros', 1), td = T('c_descobriu'), tpr = T('c_preso');
  const sw = eio(seg(t, td - 0.3, td + 0.3));
  if (sw < 1) {
    ctx.save(); ctx.globalAlpha = 1 - sw;
    camOn(4, 3, 1.5, 1.2, 820); worldT();
    box(0, 0, -0.3, 9, 7, 0.3, '#1e2c4e', { edgeCol: 'rgba(255,255,255,0.05)' });
    box(1, 1, 0, 6, 3, 2.2, '#5a3a24', { top: '#7a5634', edgeCol: 'rgba(255,255,255,0.12)' });
    screenT();
    const st = [[1.6, 1.4, '#e8dcc0', tr], [3.4, 1.4, '#d8c8a0', rp], [5.2, 1.4, '#cfc4b0', rp + 0.8]];
    st.forEach(([x, y, c, t0], i) => { const n = Math.round(7 * eo(seg(t, t0, t0 + 0.6))); if (n > 0) paperStack(x, y, n, c); });
    // os papéis ficam em cima da mesa
    const wp = S(5, 5.2, 0), s = pupS();
    puppet(wp[0], wp[1], s, { col: '#5a6a7a', legs: '#2a3040', handR: [wp[0] - s * 0.3, wp[1] - s * 0.7] });
    // lupa na mão
    { const h = [wp[0] - s * 0.3, wp[1] - s * 0.7]; ctx.save(); ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(h[0] - 26, h[1] - 26); ctx.stroke(); ctx.beginPath(); ctx.arc(h[0] - 48, h[1] - 48, 32, 0, 7); ctx.fillStyle = 'rgba(200,230,255,0.25)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 7; ctx.stroke(); ctx.restore(); }
    const ya = eo(seg(t, t20 + 0.1, t20 + 0.5)) * (1 - seg(t, al - 0.2, al));
    calendar(480, 430, 'ANO', '2020', ya, COL.accent);
    const na = eo(seg(t, al, al + 0.4)) * (1 - seg(t, tr - 0.2, tr));
    pill(['Alan Logan', 'escritor'], 480, 450, { alpha: na, pop: eback(na), size: 48, subSize: 30, tail: false, col: COL.accent, subCol: '#fff' });
    const ra = eo(seg(t, tr, tr + 0.4));
    card(480, 460, 600, 200, ra, COL.accent, () => {
      [['registros públicos', tr + 0.2], ['documentos de prisão', rp], ['jornais da época', rp + 0.8]].forEach(([l, t0], i) => { const u = eo(seg(t, t0, t0 + 0.3)); if (u <= 0) return; ctx.save(); ctx.globalAlpha *= u; check(-230, -58 + i * 58, 14, COL.accent, 6); txt(l, -200, -58 + i * 58, 34, '#fff', { w: 800, align: 'left' }); ctx.restore(); });
    });
    ctx.restore();
  }
  if (sw > 0) {
    ctx.save(); ctx.globalAlpha = sw;
    const X0 = 150, X1 = 830, ay = 790;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X0, ay); ctx.lineTo(X1, ay); ctx.stroke();
    for (let i = 0; i <= 6; i++) { const x = lerp(X0, X1, i / 6); ctx.beginPath(); ctx.moveTo(x, ay - 10); ctx.lineTo(x, ay + 10); ctx.stroke(); }
    txt('linha do tempo', X1, ay + 36, 24, COL.muted, { w: 700, align: 'right' });
    // em cima: o que ele contava
    txt('o que ele contava', X0, 560, 28, COL.accent, { w: 800, align: 'left' });
    const icons = ['plane', 'doctor', 'lawyer', 'cheque'];
    icons.forEach((k, i) => { const u = eback(clamp(seg(t, td + 0.2 + i * 0.25, td + 0.6 + i * 0.25))); if (u <= 0) return; const x = lerp(X0 + 70, X1 - 70, i / 3), y = 660; ctx.save(); ctx.globalAlpha *= clamp(u); ctx.translate(x, y); ctx.scale(u, u);
      ctx.beginPath(); ctx.arc(0, 0, 58, 0, 7); ctx.fillStyle = '#1b2a4a'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.stroke();
      if (k === 'plane') plane(0, 0, 76, -0.5); else if (k === 'cheque') cheque(0, 0, 80, -0.1); else puppet(0, 44, 100, { ...OUT[k] });
      ctx.restore(); });
    // embaixo: onde ele estava
    const cu = eio(seg(t, VOP('c_descobriu', 1) + 0.2, tpr + 0.2));
    txt('onde ele estava', X0, 865, 28, '#fff', { w: 800, align: 'left' });
    if (cu > 0) { const xa = lerp(X1, 230, cu); ctx.save(); ctx.beginPath(); ctx.rect(xa, 900, 750 - 230 + 0, 170); ctx.clip();
      ctx.fillStyle = '#2a2f3a'; ctx.fillRect(230, 900, 520, 170); ctx.fillStyle = '#9aa3ad'; for (let i = 0; i < 14; i++) ctx.fillRect(244 + i * 37, 900, 9, 170); ctx.fillRect(230, 900, 520, 12); ctx.fillRect(230, 1058, 520, 12); ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.25 * cu; ctx.fillStyle = COL.red; ctx.fillRect(230, 600, 520, 140); ctx.restore(); }
    stampTxt('PRESO', 490, 985, -0.08, 52, COL.red, seg(t, tpr + 0.1, tpr + 0.4));
    ctx.restore();
  }
}

/* ================= CENA 6: o que era verdade ================= */
function money(v) { if (v >= 1e6) return 'US$ ' + (v / 1e6).toFixed(1).replace('.', ',') + ' MILHÕES'; if (v >= 1e4) return 'US$ ' + Math.round(v / 1000) + ' MIL'; return 'US$ ' + (Math.round(v / 10) * 10).toLocaleString('pt-BR'); }
function scene6(t) {
  const tm = T('c_menor'), t70 = T('c_1970'), tr3 = VOP('c_1970', 1), tfa = T('c_faculdades'), rc = VOP('c_faculdades', 1), tpa = T('c_passava'), tfe = T('c_federal'), c10 = VOP('c_federal', 1), tmn = T('c_menos');
  const xA = eio(seg(t, t70 - 0.3, t70 + 0.3)), xB = eio(seg(t, tfe - 0.3, tfe + 0.3));
  if (xA < 1) { ctx.save(); ctx.globalAlpha = 1 - xA; seal(480, 700, 200, 0.2 + t * 0.2, 0, 1); pill('bem menor', 480, 430, { alpha: eo(seg(t, tm + 0.6, tm + 1.0)), size: 46, tail: false, col: COL.accent }); ctx.restore(); }
  if (xA > 0 && xB < 1) {
    ctx.save(); ctx.globalAlpha = xA * (1 - xB);
    camOn(7, 3.5, 2.5, 0.95, 800); worldT();
    box(-2, -3, -0.3, 18, 13, 0.3, '#1e2c4e', { edgeCol: 'rgba(255,255,255,0.05)' });
    box(6, -2, 0, 8, 4, 6, '#8c8378', { edgeCol: 'rgba(255,255,255,0.15)' });
    face('L', 6, 2, 6, () => { ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) ctx.fillRect(0.6 + i * 1.25, 1.5 + j * 1.3, 0.7, 0.8); ctx.save(); ctx.scale(0.01, 0.01); ctx.font = `900 ${64}px ${FONT}`; ctx.fillStyle = '#2a2520'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FACULDADE', 400, 60); ctx.restore(); });
    screenT();
    const wk = eio(seg(t, t70 + 0.2, tfa + 0.4)), pp = S(lerp(0, 6.5, wk), 5, 0), s = pupS();
    const st = [[8.5, 4.4, '#6a4a5a'], [10.2, 5.0, '#3f5a52'], [11.8, 4.5, '#5a5240']];
    st.forEach(([x, y, c]) => { const p = S(x, y, 0); puppet(p[0], p[1], s, { col: c, hair: '#3a2a1a', alpha: seg(t, tfa, tfa + 0.4) }); });
    const r = puppet(pp[0], pp[1], s, { ...OUT.pilot, hat: 'pilot', walk: wk > 0 && wk < 1 ? t * 8 : null, handR: t > tpa ? [pp[0] + s * 0.4, pp[1] - s * 0.6] : null });
    if (t > tpa) for (let i = 0; i < 5; i++) { const u = eo(seg(t, tpa + 0.1 + i * 0.2, tpa + 0.7 + i * 0.2)); if (u > 0) cheque(lerp(pp[0] + s * 0.4, pp[0] + 200 + i * 60, u), lerp(pp[1] - s * 0.6, pp[1] - s * 1.3 - i * 20, u), 90, (rnd(i) - 0.5), 1 - seg(t, tfe - 0.5, tfe)); }
    const ca = eo(seg(t, t70 + 0.1, t70 + 0.5)) * (1 - seg(t, tfa - 0.2, tfa + 0.1));
    calendar(210, 430, 'ANO', '1970', ca, COL.accent); calendar(480, 430, 'IDADE', '22 anos', ca * seg(t, t70 + 0.8, t70 + 1.1), COL.accent); calendar(750, 430, 'DE PILOTO', '3 meses', ca * seg(t, tr3, tr3 + 0.3), COL.accent);
    const ra = eo(seg(t, rc - 0.1, rc + 0.3)) * (1 - seg(t, tpa - 0.2, tpa + 0.1));
    pill(['recrutando', 'comissárias de bordo'], 480, 450, { alpha: ra, pop: eback(ra), size: 42, subSize: 36, tail: false, col: COL.accent, subCol: '#fff' });
    const pa = eo(seg(t, tpa + 0.1, tpa + 0.5));
    pill('cheques falsos', 480, 450, { alpha: pa, pop: eback(pa), size: 42, tail: false, col: COL.accent });
    ctx.restore();
  }
  if (xB > 0) {
    ctx.save(); ctx.globalAlpha = xB;
    const fall = eio(seg(t, tmn - 0.2, tmn + 1.4));
    const v = Math.exp(lerp(Math.log(2.5e6), Math.log(1500), fall));
    counterCard(480, 430, fall >= 1 ? 'menos de' : 'o que ele dizia', money(v), 1, 620);
    txt('caso federal ligado à companhia aérea', 480, 560, 28, COL.muted, { w: 700 });
    for (let i = 0; i < 10; i++) { const u = eback(clamp(seg(t, c10 - 0.1 + i * 0.08, c10 + 0.2 + i * 0.08))); if (u <= 0) continue; ctx.save(); ctx.translate(135 + i * 77, 640); ctx.scale(u, u); cheque(0, 0, 70, (i % 2 ? 0.08 : -0.08)); ctx.restore(); }
    const ta = eo(seg(t, c10 + 0.9, c10 + 1.3)); pill('10 cheques', 480, 735, { alpha: ta, size: 32, tail: false });
    seal(480, 930, 120, 0.15, eo(seg(t, tmn + 1.0, tmn + 1.5)), 1);
    ctx.restore();
  }
}

/* ================= CENA 7: o quepe cai ================= */
function scene7(t) {
  const to = T('c_ouseja'), tf = T('c_fingiu'), tc = T('c_comenta');
  camOn(3, 3, 0, 1.3, 800); worldT();
  box(0, 0, -0.3, 7, 7, 0.3, '#1e2c4e', { edgeCol: 'rgba(240,194,79,0.25)' });
  screenT();
  const land = S(3.5, 3.5, 0); const u = seg(t, 92.3, 93.3);
  const y = u < 0.6 ? lerp(320, land[1] - 20, (u / 0.6) ** 2) : land[1] - 20 - Math.sin(clamp((u - 0.6) / 0.4) * Math.PI) * 40 * (1 - clamp((u - 0.6) / 0.4) * 0.3);
  const rot = u < 0.6 ? lerp(-0.6, 0.4, u / 0.6) : lerp(0.4, 0, eo(clamp((u - 0.6) / 0.4)));
  ctx.save(); ctx.globalAlpha = 0.35 * seg(u, 0.4, 1); ellipse(land[0], land[1] + 8, 130, 30, '#000'); ctx.restore();
  pilotCap(land[0] + lerp(-60, 0, eo(u)), y, 280, rot, seg(t, 92.2, 92.4));
  const pa = eo(seg(t, VOP('c_ouseja', 1) - 0.1, VOP('c_ouseja', 1) + 0.3)) * (1 - seg(t, tf - 0.2, tf));
  pill(['o maior golpe dele', 'não foi fingir ser piloto'], 480, 450, { alpha: pa, pop: eback(pa), size: 40, subSize: 34, tail: false, subCol: '#fff' });
  const fa = eo(seg(t, tf, tf + 0.4)) * (1 - seg(t, tc - 0.2, tc + 0.1));
  pill('foi fingir que fingiu', 480, 450, { alpha: fa, pop: eback(fa), size: 48, tail: false, col: COL.accent });
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) { // botão de seguir
    const on = t > VOP('c_comenta', 1) - 0.1, pr = seg(t, VOP('c_comenta', 1) - 0.2, VOP('c_comenta', 1));
    ctx.save(); ctx.translate(480, 450); const kk = eback(b) * (1 - 0.08 * Math.sin(pr * Math.PI)); ctx.scale(kk, kk);
    rrect(-190, -60, 380, 120, 60); ctx.fillStyle = on ? '#1b2a4a' : COL.accent; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; ctx.stroke();
    if (on) { check(-132, 0, 20, COL.accent, 9); txt('SEGUINDO', 22, 3, 42, COL.accent, { w: 900, ls: 1 }); }
    else { ctx.fillStyle = '#0b1226'; ctx.fillRect(-128, -6, 44, 12); ctx.fillRect(-112, -22, 12, 44); txt('SEGUIR', 30, 3, 48, '#0b1226', { w: 900, ls: 2 }); }
    // mãozinha tocando
    const hx = 120 + 40 * (1 - eo(seg(t, tc + 0.3, VOP('c_comenta', 1) - 0.2))), hy = 50 + 40 * (1 - eo(seg(t, tc + 0.3, VOP('c_comenta', 1) - 0.2))) - 10 * pr;
    ctx.globalAlpha *= seg(t, tc + 0.3, tc + 0.6); ctx.fillStyle = '#e2d3c3'; ctx.beginPath(); ctx.ellipse(hx + 30, hy + 55, 34, 40, -0.3, 0, 7); ctx.fill(); rrect(hx - 4, hy, 22, 60, 11); ctx.fill();
    ctx.restore();
    sparkles(480, 450, 230, t, seg(t, VOP('c_comenta', 1), VOP('c_comenta', 1) + 0.4));
  }
}

/* ---------- títulos ---------- */
const TITLES = [['A VIRADA', 's2'], ['O QUE ELE CONTAVA', 's3'], ['A FAMA', 's4'], ['A INVESTIGAÇÃO', 's5'], ['O QUE ERA VERDADE', 's6']];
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
  g.addColorStop(0, '#16264a'); g.addColorStop(0.55, '#0c1632'); g.addColorStop(1, '#050915');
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
