'use strict';
/* ================================================================
   "Por que tem ovo branco e ovo vermelho?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#e8850c', text: '#fbf6ec', muted: '#e6d5b8', red: '#d6452b', green: '#4caf50', blue: '#4aa3ff',
  capText: '#2e2012', capHl: '#c8620a', panel: 'rgba(58,40,22,0.95)', white: '#fbf8f1', brown: '#b8643a',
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
  ctx.fillStyle = o.bg || 'rgba(58,40,22,0.95)'; ctx.fill();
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
   Cenas — "Por que tem ovo branco e ovo vermelho?"
   Bonecos genéricos sem rosto, sem marca de companhia real.
   ================================================================ */
const FX = 480, FY = 740;
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);
const PANEL = 'rgba(58,40,22,0.95)';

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
  rrect(-w / 2, -h / 2, w, h, 14); ctx.fillStyle = 'rgba(58,40,22,0.9)'; ctx.fill(); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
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
const EW = COL.white, ER = COL.brown;
function check(x, y, s, col, lw) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore(); }
function eggPath(x, y, r) { // centro (x,y), raio r (largura 2r, altura ~2.6r)
  ctx.beginPath(); ctx.moveTo(x, y - r * 1.45);
  ctx.bezierCurveTo(x + r * 0.78, y - r * 1.45, x + r * 1.05, y - r * 0.2, x + r, y + r * 0.25);
  ctx.bezierCurveTo(x + r * 0.95, y + r * 0.95, x + r * 0.5, y + r * 1.15, x, y + r * 1.15);
  ctx.bezierCurveTo(x - r * 0.5, y + r * 1.15, x - r * 0.95, y + r * 0.95, x - r, y + r * 0.25);
  ctx.bezierCurveTo(x - r * 1.05, y - r * 0.2, x - r * 0.78, y - r * 1.45, x, y - r * 1.45); ctx.closePath();
}
function egg(x, y, r, col, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a;
  if (o.shadow !== false) { ctx.save(); ctx.globalAlpha *= 0.25; ellipse(x, y + r * 1.15, r * 0.9, r * 0.22, '#3a2816'); ctx.restore(); }
  eggPath(x, y, r); const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.6, r * 0.1, x, y, r * 1.6); g.addColorStop(0, shade(col, 0.35)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.25)); ctx.fillStyle = g; ctx.fill();
  if (o.paint > 0) { ctx.save(); eggPath(x, y, r); ctx.clip(); const top = y - r * 1.5, h = r * 2.7 * o.paint; const g2 = ctx.createRadialGradient(x - r * 0.35, y - r * 0.6, r * 0.1, x, y, r * 1.6); g2.addColorStop(0, shade(ER, 0.25)); g2.addColorStop(0.6, ER); g2.addColorStop(1, shade(ER, -0.3)); ctx.fillStyle = g2;
    ctx.beginPath(); ctx.moveTo(x - r * 1.2, top); ctx.lineTo(x + r * 1.2, top); ctx.lineTo(x + r * 1.2, top + h); for (let i = 6; i >= 0; i--) ctx.lineTo(x - r * 1.2 + i * r * 0.4, top + h + Math.sin(i * 2.1) * r * 0.12 * (o.paint < 1 ? 1 : 0)); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.65, r * 0.14, r * 0.3, -0.35, 0, 7); ctx.fill();
  ctx.restore();
}
function priceTag(x, y, dots, a = 1, hl = 0) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.fillStyle = hl > 0 ? mix('#fff4d6', '#ffd08a', hl) : '#fff4d6'; ctx.beginPath(); ctx.moveTo(-70, -30); ctx.lineTo(50, -30); ctx.lineTo(75, 0); ctx.lineTo(50, 30); ctx.lineTo(-70, 30); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3a2816'; ctx.lineWidth = 3; ctx.stroke();
  txt('R$ ' + '•'.repeat(dots), -8, 2, 28, '#3a2816', { w: 900 }); ctx.restore();
}
// bandeja isométrica com ovos (2 x 5)
function tray(x, y, col, o = {}) {
  worldT(); box(x, y, 0, 2.4, 5.4, 0.5, '#d9cbb0', { edgeCol: 'rgba(80,60,30,0.3)', top: '#e8dcc4' }); screenT();
  const eggs = []; for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) eggs.push([x + 0.6 + i * 1.2, y + 0.55 + j * 1.07]);
  eggs.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(([ex, ey]) => { const p = S(ex, ey, 0.5); egg(p[0], p[1] - 14 * CAM.z, 15 * CAM.z, col, { shadow: false }); });
}
// galinha simpática (x,y = pés), s = altura
function hen(x, y, s, col, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); if (o.flip) ctx.scale(-1, 1);
  const peck = o.peck || 0, k = s / 100;
  ctx.strokeStyle = '#e8a33a'; ctx.lineWidth = 4 * k; ctx.lineCap = 'round'; for (const dx of [-10, 10]) { ctx.beginPath(); ctx.moveTo(dx * k, -22 * k); ctx.lineTo(dx * k, 0); ctx.lineTo(dx * k + 8 * k, 0); ctx.stroke(); }
  ctx.fillStyle = shade(col, -0.2); ctx.beginPath(); ctx.moveTo(-34 * k, -55 * k); ctx.quadraticCurveTo(-62 * k, -95 * k, -46 * k, -100 * k); ctx.quadraticCurveTo(-38 * k, -75 * k, -24 * k, -60 * k); ctx.closePath(); ctx.fill();  // rabo
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -48 * k, 42 * k, 30 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = shade(col, -0.12); ctx.beginPath(); ctx.ellipse(-4 * k, -46 * k, 22 * k, 14 * k, 0.3, 0, 7); ctx.fill();     // asa
  // cabeça
  ctx.save(); ctx.translate(26 * k, -70 * k); ctx.rotate(peck * 0.9); ctx.translate(0, peck * 18 * k);
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -10 * k, 17 * k, 19 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#d6452b'; for (const [cx, cy, r] of [[-6, -29, 6], [1, -32, 7], [8, -29, 6]]) { ctx.beginPath(); ctx.arc(cx * k, cy * k, r * k, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(12 * k, 4 * k, 4 * k, 7 * k, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0a326'; ctx.beginPath(); ctx.moveTo(14 * k, -12 * k); ctx.lineTo(28 * k, -7 * k); ctx.lineTo(14 * k, -2 * k); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2012'; ctx.beginPath(); ctx.arc(6 * k, -15 * k, 3.2 * k, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
}
const HEN_W = '#f6f1e6', HEN_R = '#a8532c';
function sack(x, y, w, h, a = 1) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.fillStyle = '#d8c39a'; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w * 0.45, -h); ctx.lineTo(w * 0.45, -h); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#b89a62'; ctx.fillRect(-w * 0.45, -h, w * 0.9, h * 0.12); txt('RAÇÃO', 0, -h * 0.5, w * 0.17, '#5a4020', { w: 900 });
  ctx.fillStyle = '#c9a050'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(-w * 0.3 + rnd(i) * w * 0.6, 8 + rnd(i + 3) * 10, 4, 0, 7); ctx.fill(); } ctx.restore(); }
function arrow(x0, y0, x1, y1, u, col, lw = 8) { if (u <= 0) return; const x = lerp(x0, x1, u), y = lerp(y0, y1, u), an = Math.atan2(y1 - y0, x1 - x0); ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); ctx.translate(x, y); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-20, -14); ctx.lineTo(-20, 14); ctx.closePath(); ctx.fill(); ctx.restore(); }
function clock(x, y, r, hrs, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#fbf6ec'; ctx.fill(); ctx.lineWidth = r * 0.1; ctx.strokeStyle = COL.accent; ctx.stroke();
  ctx.fillStyle = '#2e2012'; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; ctx.beginPath(); ctx.arc(Math.sin(an) * r * 0.78, -Math.cos(an) * r * 0.78, r * 0.04, 0, 7); ctx.fill(); }
  const ah = hrs / 12 * 6.283, am = hrs * 6.283; ctx.strokeStyle = '#2e2012'; ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ah) * r * 0.45, -Math.cos(ah) * r * 0.45); ctx.stroke();
  ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(am) * r * 0.68, -Math.cos(am) * r * 0.68); ctx.stroke();
  ctx.restore();
}

/* ================= mercado (cenas 1, 2 e 6) ================= */
const TRW = [1.2, 0.8], TRR = [5.2, 0.8];   // bandejas: branca e vermelha
function market(t, o = {}) {
  worldT();
  box(-1, -1, -0.3, 11, 8.5, 0.3, '#cdb994', { edgeCol: 'rgba(80,60,30,0.15)' });
  box(-1, -1.6, 0, 11, 0.6, 5.2, '#a88a5c', { edgeCol: 'rgba(255,255,255,0.15)' });
  box(-0.2, -0.6, 0, 9.4, 7.6, 0.4, '#8a6a3e', { edgeCol: 'rgba(255,255,255,0.2)', top: '#b0905e' });
  screenT();
  const z = 0.4; const tw = { x: TRW[0], y: TRW[1] }, tr = { x: TRR[0], y: TRR[1] };
  // bandejas sobre a prateleira (z da prateleira embutido via deslocamento de tela)
  ctx.save(); ctx.translate(0, -z * U * CAM.z); tray(tw.x, tw.y, EW); tray(tr.x, tr.y, o.redCol || ER); ctx.restore();
  const pw = S(TRW[0] + 1.2, TRW[1] + 6.4, 0.3), pr = S(TRR[0] + 1.2, TRR[1] + 6.4, 0.3);
  priceTag(pw[0], pw[1] + 10, 2, o.tags ?? 1); priceTag(pr[0], pr[1] + 10, 3, o.tags ?? 1, o.hlTag || 0);
  return { pw, pr, cw: S(TRW[0] + 1.2, TRW[1] + 2.7, 1.2), cr: S(TRR[0] + 1.2, TRR[1] + 2.7, 1.2) };
}
function scene1(t) {
  camOn(4.4, 3.4, 0.6, 1.2, 760);
  const m = market(t);
  const a = eo(seg(t, 0.3, 0.8)), b = eo(seg(t, VOP('c_porque', 1) - 0.1, VOP('c_porque', 1) + 0.3));
  pill('ovo branco', m.cw[0], m.cw[1] - 90, { alpha: a, pop: eback(a), size: 36 });
  pill('ovo vermelho', m.cr[0], m.cr[1] - 90, { alpha: b, pop: eback(b), size: 36, col: COL.accent });
  const q = eo(seg(t, 2.0, 2.5)); if (q > 0) { ctx.save(); ctx.globalAlpha = q; txt('?', 480, 400, 120 * eback(q), COL.capHl, { w: 900 }); ctx.restore(); }
}
function myth(x, y, label, xu, a) { if (a <= 0) return; pill(label, x, y, { alpha: a, pop: eback(a), size: 38, tail: false, col: '#fff' }); if (xu > 0) { ctx.save(); ctx.globalAlpha = a; xmark(x, y - 32, 70, COL.red, 14, xu); ctx.restore(); } }
function scene2(t) {
  const tc = T('c_caipira'), tn = T('c_nada'), tr = T('c_raca'), rg = VOP('c_raca', 1), ms = VOP('c_acha', 1);
  camOn(4.4, 3.4, 0.6, 1.2, 760);
  const m = market(t);
  const out = 1 - seg(t, tr - 0.3, tr);
  myth(m.cr[0] - 20, 430, 'mais saudável?', seg(t, tc - 0.4, tc), eo(seg(t, ms, ms + 0.3)) * out);
  myth(m.cr[0] - 20, 540, 'caipira?', seg(t, tn, tn + 0.4), eo(seg(t, tc + 0.1, tc + 0.4)) * out);
  // galinhas de raças diferentes
  const ha = eback(clamp(seg(t, tr + 0.1, tr + 0.6))), hb = eback(clamp(seg(t, tr + 0.3, tr + 0.8)));
  if (ha > 0) { const p = [130, 1085]; hen(p[0], p[1], 180 * ha, HEN_W, { peck: 0.2 * Math.max(0, Math.sin(t * 3)) }); }
  if (hb > 0) { const p = [800, 1085]; hen(p[0], p[1], 180 * hb, HEN_R, { flip: true, peck: 0.2 * Math.max(0, Math.sin(t * 3 + 1)) }); }
  const ra = eo(seg(t, rg - 0.1, rg + 0.3));
  pill('a raça da galinha', 480, 440, { alpha: ra, pop: eback(ra), size: 44, tail: false, col: COL.accent });
}

/* ================= CENA 3: dentro da galinha ================= */
const TUBE = [[300, 520], [420, 600], [560, 620], [660, 700], [690, 820], [640, 930]];
function tubePt(u) { const n = TUBE.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return [lerp(TUBE[i][0], TUBE[i + 1][0], k), lerp(TUBE[i][1], TUBE[i + 1][1], k)]; }
function bigHen(a) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = '#f2e9d8'; ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(480, 760, 330, 250, 0, 0, 7); ctx.fill(); ctx.stroke();                   // corpo
  ctx.beginPath(); ctx.moveTo(170, 700); ctx.quadraticCurveTo(110, 520, 190, 500); ctx.quadraticCurveTo(220, 620, 250, 640); ctx.closePath(); ctx.fill(); ctx.stroke(); // rabo
  ctx.beginPath(); ctx.ellipse(770, 470, 95, 105, 0, 0, 7); ctx.fill(); ctx.stroke();                    // cabeça
  ctx.fillStyle = '#d6452b'; for (const [cx, cy, r] of [[740, 365, 28], [775, 355, 32], [810, 368, 28]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#f0a326'; ctx.beginPath(); ctx.moveTo(850, 450); ctx.lineTo(905, 475); ctx.lineTo(850, 500); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2012'; ctx.beginPath(); ctx.arc(800, 445, 11, 0, 7); ctx.fill();
  // caminho do ovo
  ctx.strokeStyle = 'rgba(232,133,12,0.35)'; ctx.lineWidth = 70; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); TUBE.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  ctx.restore();
}
function scene3(t) {
  const td = T('c_dentro'), ud = VOP('c_dentro', 1), tg = T('c_gema'), cl = VOP('c_gema', 1), tb = T('c_branca'), cb = VOP('c_branca', 1);
  bigHen(eo(seg(t, 18.0, 18.5)));
  const tClara = lerp(tg, cl, 0.0) + 0.0, tCasca = cl + 0.9;
  const u = eio(seg(t, tg - 0.2, tb + 0.2));
  const [ex, ey] = tubePt(u);
  const gy = eback(clamp(seg(t, tg - 0.1, tg + 0.4)));
  const cy = eo(seg(t, cl - 0.1, cl + 0.5)), sh = eo(seg(t, tCasca - 0.1, tCasca + 0.4));
  if (gy > 0) {
    if (cy > 0) { ctx.save(); ctx.globalAlpha = 0.8 * cy * (1 - sh * 0.6); ctx.beginPath(); ctx.ellipse(ex, ey, 58 * cy, 66 * cy, 0, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill(); ctx.restore(); }
    if (sh > 0) { egg(ex, ey + 8, 50, EW, { alpha: sh, shadow: false }); }
    ctx.save(); ctx.globalAlpha = 1 - sh; ctx.beginPath(); ctx.arc(ex, ey, 30 * gy, 0, 7); ctx.fillStyle = '#f5b020'; ctx.fill(); ctx.restore();
  }
  // etiquetas da formação
  [['gema', tg, cl], ['clara', cl, tCasca], ['casca', tCasca, tb]].forEach(([l, a0, a1]) => { const a = eo(seg(t, a0, a0 + 0.3)) * (1 - seg(t, a1 - 0.1, a1 + 0.2)); pill(l, ex, ey - 95, { alpha: a, pop: eback(a), size: 36, col: COL.accent }); });
  // relógio ~24 h
  const ca = eo(seg(t, ud - 0.2, ud + 0.2)) * (1 - seg(t, tg - 0.3, tg));
  clock(480, 450, 110, 6 + 24 * eio(seg(t, ud, tg - 0.3)), ca);
  pill('cerca de 24 horas', 480, 620, { alpha: ca, size: 34, tail: false });
  const ba = eo(seg(t, cb - 0.1, cb + 0.3));
  pill('todo ovo começa branco', 480, 420, { alpha: ba, pop: eback(ba), size: 42, tail: false, col: COL.accent });
  const da = eo(seg(t, td + 0.1, td + 0.5)) * (1 - seg(t, ud - 0.3, ud));
  pill('dentro da galinha', 480, 420, { alpha: da * (1 - seg(t, ud - 0.6, ud - 0.3)), pop: eback(da), size: 40, tail: false });
}

/* ================= CENA 4: a tinta ================= */
function pedestal(x, y) { worldT(); const c = { x, y }; box(x - 1.1, y - 1.1, 0, 2.2, 2.2, 1.2, '#cbb48a', { edgeCol: 'rgba(80,60,30,0.25)', top: '#e3d0aa' }); screenT(); }
const PL = [0.8, 4.6], PR = [6.0, -0.8];
function twoEggs(t, paintL, o = {}) {
  camOn(3.4, 1.8, 1.2, 1.15, 820); worldT(); box(-1.5, -2.5, -0.3, 10, 9, 0.3, '#cdb994', { edgeCol: 'rgba(80,60,30,0.15)' }); screenT();
  pedestal(PR[0], PR[1]); pedestal(PL[0], PL[1]);
  const l = S(PL[0], PL[1], 1.2), r = S(PR[0], PR[1], 1.2);
  return { l: [l[0], l[1] - 75], r: [r[0], r[1] - 75] };
}
function brush(x, y, a, t) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(-0.6 + Math.sin(t * 9) * 0.15);
  ctx.fillStyle = '#9a6a3a'; rrect(-8, -150, 16, 110, 8); ctx.fill(); ctx.fillStyle = '#c9ccd2'; ctx.fillRect(-14, -45, 28, 18); ctx.fillStyle = ER; ctx.beginPath(); ctx.moveTo(-14, -27); ctx.lineTo(14, -27); ctx.lineTo(8, 5); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill(); ctx.restore(); }
function scene4(t) {
  const tf = T('c_final'), tp = T('c_pigmento'), tt = VOP('c_pigmento', 1), tb = T('c_branco'), cb = VOP('c_branco', 1);
  const paint = eio(seg(t, tp + 0.2, tt + 0.6));
  const { l, r } = twoEggs(t);
  egg(l[0], l[1] - 10, 72, EW, { paint }); egg(r[0], r[1] - 10, 72, EW);
  brush(l[0] + 70, l[1] - 110 + paint * 160, seg(t, tp, tp + 0.3) * (1 - seg(t, tt + 0.6, tt + 1.0)), t);
  const fa = eo(seg(t, tf + 0.2, tf + 0.6));
  pill(['raça de', 'ovo vermelho'], l[0], l[1] + 160, { alpha: fa, size: 28, subSize: 28, tail: false, subCol: '#fff' });
  const ba = eo(seg(t, tb + 0.1, tb + 0.5));
  pill(['raça de', 'ovo branco'], r[0], r[1] + 160, { alpha: ba, size: 28, subSize: 28, tail: false, subCol: '#fff' });
  const pa = eo(seg(t, tp + 0.1, tp + 0.5)) * (1 - seg(t, tt - 0.2, tt));
  pill('camada de pigmento', 480, 420, { alpha: pa, pop: eback(pa), size: 42, tail: false, col: COL.accent });
  const ta = eo(seg(t, tt, tt + 0.4)) * (1 - seg(t, tb - 0.2, tb));
  pill('como uma tinta', 480, 420, { alpha: ta, pop: eback(ta), size: 42, tail: false, col: COL.accent });
  const ca = eo(seg(t, cb, cb + 0.4));
  pill('continua branca', 480, 420, { alpha: ca, pop: eback(ca), size: 42, tail: false });
  if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; check(r[0] + 90, r[1] - 90, 22, COL.green, 9); ctx.restore(); }
}

/* ================= CENA 5: por dentro ================= */
function pan(x, y, w) { ctx.save(); ctx.fillStyle = '#2e2a28'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#45403c'; ctx.beginPath(); ctx.ellipse(x, y - 6, w * 0.9, w * 0.43, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2e2a28'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - w * 0.95, y + w * 0.1); ctx.lineTo(x - w * 1.45, y + w * 0.4); ctx.stroke(); ctx.restore(); }
function fried(x, y, w, u) { if (u <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
  ctx.fillStyle = '#fbfaf5'; ctx.beginPath(); for (let i = 0; i <= 12; i++) { const an = i / 12 * 6.283, rr = w * (0.62 + 0.08 * Math.sin(i * 2.7)); i ? ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * 0.5) : ctx.moveTo(Math.cos(an) * rr, Math.sin(an) * rr * 0.5); } ctx.closePath(); ctx.fill();
  const g = ctx.createRadialGradient(-w * 0.06, -w * 0.08, 2, 0, -w * 0.04, w * 0.22); g.addColorStop(0, '#ffd35a'); g.addColorStop(1, '#f39c12'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -w * 0.04, w * 0.2, w * 0.14, 0, 0, 7); ctx.fill(); ctx.restore(); }
function shellHalf(x, y, r, col, side, u) { ctx.save(); ctx.translate(x + side * u * r * 1.6, y - u * r * 0.8); ctx.rotate(side * u * 0.8); ctx.beginPath(); ctx.rect(side < 0 ? -r * 1.3 : 0, -r * 1.6, r * 1.3, r * 3); ctx.clip(); egg(0, 0, r, col, { shadow: false }); ctx.restore(); }
function scene5(t) {
  const tp = T('c_prova'), tq = T('c_quebrar'), ig = VOP('c_quebrar', 1), tn = T('c_nutri'), pm = VOP('c_nutri', 1);
  const xs = [270, 690], pyy = 860;
  xs.forEach(x => pan(x, pyy, 190));
  const crack = eio(seg(t, tq + 0.1, tq + 0.7)), fall = eo(seg(t, tq + 0.5, tq + 1.1));
  xs.forEach((x, i) => { const col = i ? EW : ER; const ey = 560;
    if (crack < 1) { if (crack <= 0) egg(x, ey + 20 * Math.sin(t * 3 + i), 70, col); else { shellHalf(x, ey, 70, col, -1, crack); shellHalf(x, ey, 70, col, 1, crack); } }
    else { ctx.save(); ctx.globalAlpha = 1 - seg(t, tq + 1.0, tq + 1.4); shellHalf(x, ey, 70, col, -1, 1); shellHalf(x, ey, 70, col, 1, 1); ctx.restore(); }
    if (crack > 0.6 && fall < 1) { ctx.beginPath(); ctx.arc(x, lerp(ey + 40, pyy - 20, fall), 26, 0, 7); ctx.fillStyle = '#f5b020'; ctx.fill(); }
    fried(x, pyy - 12, 230, eback(clamp(seg(t, tq + 1.0, tq + 1.5)))); });
  const sa = eo(seg(t, tp + 0.1, tp + 0.5)) * (1 - seg(t, tq - 0.2, tq + 0.1));
  pill('é só tinta', 480, 420, { alpha: sa, pop: eback(sa), size: 46, tail: false, col: COL.accent });
  const ea = eo(seg(t, ig, ig + 0.3));
  if (ea > 0) { ctx.save(); ctx.globalAlpha = ea * (1 - seg(t, pm - 0.3, pm)); ctx.translate(480, 860); ctx.scale(eback(ea), eback(ea)); ctx.fillStyle = '#3a2816'; rrect(-36, -30, 72, 18, 9); ctx.fill(); rrect(-36, 12, 72, 18, 9); ctx.fill(); ctx.restore(); }
  pill('iguais por dentro', 480, 420, { alpha: ea * (1 - seg(t, tn - 0.2, tn)), size: 42, tail: false, col: COL.accent });
  // selo
  const la = eo(seg(t, pm - 0.1, pm + 0.4));
  if (la > 0) { ctx.save(); ctx.globalAlpha = la; ctx.translate(480, 460); const k = eback(la); ctx.scale(k, k); ctx.rotate(-0.05);
    ctx.beginPath(); ctx.arc(0, 0, 135, 0, 7); ctx.fillStyle = COL.accent; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 112, 0, 7); ctx.fillStyle = '#3a2816'; ctx.fill();
    txt('MESMO', 0, -40, 34, '#fff', { w: 900, ls: 2 }); txt('VALOR', 0, 2, 34, '#fff', { w: 900, ls: 2 }); txt('NUTRICIONAL', 0, 44, 26, COL.accent, { w: 900, ls: 1 }); ctx.restore(); }
}

/* ================= CENA 6: o preço ================= */
function scene6(t) {
  const tc = T('c_caro'), tm = T('c_maiores'), cm = VOP('c_maiores', 1), tq = T('c_que'), tp = T('c_paga'), cr = VOP('c_paga', 1);
  const sw = eio(seg(t, tm - 0.3, tm + 0.3));
  if (sw < 1) { ctx.save(); ctx.globalAlpha = 1 - sw; camOn(4.4, 3.4, 0.6, 1.2, 760); const m = market(t, { hlTag: seg(t, tc + 0.3, tc + 0.8) });
    const ca = eo(seg(t, VOP('c_caro', 1) - 0.1, VOP('c_caro', 1) + 0.3)); pill('mais caro?', m.pr[0], m.pr[1] - 50, { alpha: ca, pop: eback(ca), size: 38, col: COL.accent }); ctx.restore(); }
  if (sw > 0) {
    ctx.save(); ctx.globalAlpha = sw;
    camOn(4, 3, 0, 1, 800); worldT(); box(-2, -2, -0.3, 12, 10, 0.3, '#cdb994', { edgeCol: 'rgba(80,60,30,0.15)' }); screenT();
    // galinha grande (ovo vermelho) com saco grande; pequena (ovo branco) com saco pequeno
    const bigU = eo(seg(t, cm - 0.2, cm + 0.4));
    sack(250, 960, lerp(140, 230, bigU), lerp(150, 260, bigU));
    hen(420, 1000, lerp(190, 260, eback(clamp(seg(t, tm + 0.2, tm + 0.7)))), HEN_R, { flip: true, peck: Math.max(0, Math.sin(t * 6)) * bigU });
    sack(650, 960, 120, 120, seg(t, tq - 0.2, tq + 0.2));
    hen(800, 1000, 170, HEN_W, { flip: true, peck: Math.max(0, Math.sin(t * 5 + 1)) * 0.7, alpha: seg(t, tq - 0.2, tq + 0.2) });
    const ma = eo(seg(t, tm + 0.3, tm + 0.7)) * (1 - seg(t, tp - 0.2, tp));
    pill(['maiores', 'e comem mais ração'], 480, 450, { alpha: ma, pop: eback(ma), size: 42, subSize: 34, tail: false, col: COL.accent, subCol: '#fff' });
    // etiquetas e seta
    priceTag(250, 560, 3, eo(seg(t, tp - 0.1, tp + 0.3)), 1); priceTag(650, 560, 2, eo(seg(t, tp, tp + 0.4)));
    arrow(250, 690, 250, 610, eio(seg(t, tp + 0.2, tp + 0.7)), COL.accent, 10);
    const pa = eo(seg(t, cr - 0.1, cr + 0.3));
    pill('você paga a ração, não a cor', 480, 430, { alpha: pa, pop: eback(pa), size: 38, tail: false, col: COL.accent });
    ctx.restore();
  }
}

/* ================= CENA 7: o ovo pintado ================= */
function scene7(t) {
  const to = T('c_ouseja'), bp = VOP('c_ouseja', 1), tc = T('c_comenta');
  const fade = 1 - seg(t, tc - 0.3, tc + 0.2);
  if (fade > 0) {
    ctx.save(); ctx.globalAlpha = fade;
    const spin = t * 3.2, sx = Math.cos(spin); const paint = eio(seg(t, bp - 0.2, bp + 0.8));
    ctx.save(); ctx.translate(480, 720); ctx.scale(0.35 + 0.65 * Math.abs(sx), 1); egg(0, 0, 150, EW, { paint, shadow: false }); ctx.restore();
    ctx.save(); ctx.globalAlpha *= 0.25; ellipse(480, 900, 140, 26, '#3a2816'); ctx.restore();
    const pa = eo(seg(t, bp, bp + 0.4));
    pill('ovo branco pintado', 480, 420, { alpha: pa, pop: eback(pa), size: 46, tail: false, col: COL.accent });
    ctx.restore();
  }
  if (t > tc - 0.2) { ctx.save(); ctx.globalAlpha = seg(t, tc - 0.2, tc + 0.2); egg(480, 760, 110, ER, { paint: 0 }); ctx.restore(); }
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) { // botão de seguir
    const on = t > VOP('c_comenta', 1) - 0.1, pr = seg(t, VOP('c_comenta', 1) - 0.2, VOP('c_comenta', 1));
    ctx.save(); ctx.translate(480, 450); const kk = eback(b) * (1 - 0.08 * Math.sin(pr * Math.PI)); ctx.scale(kk, kk);
    rrect(-190, -60, 380, 120, 60); ctx.fillStyle = on ? '#3a2816' : COL.accent; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; ctx.stroke();
    if (on) { check(-132, 0, 20, COL.accent, 9); txt('SEGUINDO', 22, 3, 42, COL.accent, { w: 900, ls: 1 }); }
    else { ctx.fillStyle = '#3a2816'; ctx.fillRect(-128, -6, 44, 12); ctx.fillRect(-112, -22, 12, 44); txt('SEGUIR', 30, 3, 48, '#3a2816', { w: 900, ls: 2 }); }
    // mãozinha tocando
    const hx = 120 + 40 * (1 - eo(seg(t, tc + 0.3, VOP('c_comenta', 1) - 0.2))), hy = 50 + 40 * (1 - eo(seg(t, tc + 0.3, VOP('c_comenta', 1) - 0.2))) - 10 * pr;
    ctx.globalAlpha *= seg(t, tc + 0.3, tc + 0.6); ctx.fillStyle = '#e2d3c3'; ctx.beginPath(); ctx.ellipse(hx + 30, hy + 55, 34, 40, -0.3, 0, 7); ctx.fill(); rrect(hx - 4, hy, 22, 60, 11); ctx.fill();
    ctx.restore();
    sparkles(480, 450, 230, t, seg(t, VOP('c_comenta', 1), VOP('c_comenta', 1) + 0.4));
  }
}

/* ---------- títulos ---------- */
const TITLES = [['O MITO', 's2'], ['COMO O OVO SE FORMA', 's3'], ['A TINTA', 's4'], ['POR DENTRO', 's5'], ['O PREÇO', 's6']];
function sceneTitle(t) {
  for (const [s, id] of TITLES) {
    const sc = SCENES.find(x => x.id === id);
    const al = win(t, sc.start + 0.1, sc.start + 0.5, sc.end - 0.4, sc.end);
    if (al <= 0) continue;
    txt(s, 480, 250, 34, COL.capHl, { w: 900, ls: 3, alpha: al });
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(COL.capHl, 0.6);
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
  g.addColorStop(0, '#e6d6b6'); g.addColorStop(0.55, '#d4c19b'); g.addColorStop(1, '#b8a27a');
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
  g.addColorStop(0, 'rgba(246,238,222,0)'); g.addColorStop(0.35, 'rgba(246,238,222,0.86)'); g.addColorStop(0.8, 'rgba(246,238,222,0.86)'); g.addColorStop(1, 'rgba(246,238,222,0)');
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
        ctx.shadowColor = 'rgba(255,255,255,0.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
        ctx.font = `${p.hl ? 800 : 700} ${CAP.size}px ${FONT}`;
        ctx.fillStyle = p.hl ? COL.capHl : COL.capText; ctx.fillText(p.s, x, y);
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
  g.addColorStop(0, 'rgba(246,238,222,0)'); g.addColorStop(0.4, 'rgba(246,238,222,0.6)'); g.addColorStop(1, 'rgba(246,238,222,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(60,44,26,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
