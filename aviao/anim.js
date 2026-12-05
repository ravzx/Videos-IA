'use strict';
/* ================================================================
   "O que é aquele risco branco que o avião deixa no céu?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#f2f6fa', text: '#f4f7fb', muted: '#a9c2d6', red: '#ff5d5d', green: '#5fe39a', blue: '#4aa3ff', hl: '#4fd1c5', salt: '#f2f6fa', water: '#2f7fc1', fresh: '#5bb8e8',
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
  ctx.fillStyle = o.bg || 'rgba(6,22,44,0.95)'; ctx.fill();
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
   Cenas — "O que é aquele risco branco que o avião deixa no céu?"
   3D cartoon limpo. Avião genérico branco, sem logo. Comandante Carla:
   uma única função de desenho (carla) usada em todas as cenas.
   ================================================================ */
const FX = 480, FY = 740;
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const PANEL = 'rgba(6,22,44,0.95)';
const SKIN = '#c98e6b', HAIR = '#2b1a12', NAVY = '#1b2a4a', GOLD = '#f0c24f', YEL = '#ffcc33', HEAT = '#ff5d4d', ICE = '#e9f6ff';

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
function cloud(x, y, s, a = 1, dark = 0) {
  if (a <= 0.01 || s <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createLinearGradient(0, -95, 0, 60); g.addColorStop(0, mix('#ffffff', '#a9b8c8', dark)); g.addColorStop(1, mix('#cfdbe7', '#71859c', dark)); ctx.fillStyle = g;
  ctx.beginPath(); for (const [cx, cy, r] of [[-85, 10, 50], [-35, -28, 66], [35, -20, 58], [88, 14, 46]]) { ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, 7); }
  ctx.fill(); rrect(-135, 0, 270, 60, 30); ctx.fill(); ctx.restore();
}
// boneco genérico sem rosto (cena 1)
function puppet(x, yb, s, o = {}) {
  const body = o.col || '#d0643a', skin = '#e2c0a0';
  ctx.save();
  const arm = (p, ang) => { const L = s * 0.42, hx = p[0] + Math.sin(ang) * L, hy = p[1] + Math.cos(ang) * L;
    ctx.strokeStyle = shade(body, -0.15); ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, s * 0.06, 0, 7); ctx.fillStyle = skin; ctx.fill(); };
  ctx.fillStyle = '#34405a'; rrect(x - s * 0.17, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill(); rrect(x + s * 0.03, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill();
  arm([x - s * 0.2, yb - s * 0.72], -0.15);
  rrect(x - s * 0.25, yb - s * 0.8, s * 0.5, s * 0.48, s * 0.12); const g = ctx.createLinearGradient(x - s * 0.25, 0, x + s * 0.25, 0); g.addColorStop(0, shade(body, 0.12)); g.addColorStop(1, shade(body, -0.2)); ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = skin; ctx.fillRect(x - s * 0.07, yb - s * 0.88, s * 0.14, s * 0.1);
  ctx.beginPath(); ctx.arc(x + s * 0.02, yb - s * 0.98, s * 0.14, 0, 7); ctx.fillStyle = skin; ctx.fill();
  ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.arc(x + s * 0.0, yb - s * 1.0, s * 0.145, Math.PI * 0.75, Math.PI * 2.05); ctx.fill();
  arm([x + s * 0.2, yb - s * 0.72], o.angR ?? 0.15);
  ctx.restore();
}

/* ---------- comandante Carla (sempre a mesma) ---------- */
// (x,y) = centro da cabeça; s = raio da cabeça em px. o: lx/ly (olhar), worry 0..1, smile -1..1, yoke
function carla(x, y, s, t, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); const k = s / 50; ctx.scale(k, k);
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(0, -64, 22, 0, 7); ctx.fill();                                    // coque
  const tg = ctx.createLinearGradient(-110, 0, 110, 0); tg.addColorStop(0, shade(NAVY, 0.18)); tg.addColorStop(1, shade(NAVY, -0.3));
  ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(-118, 240); ctx.lineTo(-112, 118); ctx.quadraticCurveTo(-104, 72, -50, 62); ctx.lineTo(50, 62); ctx.quadraticCurveTo(104, 72, 112, 118); ctx.lineTo(118, 240); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f6f9'; ctx.beginPath(); ctx.moveTo(-30, 62); ctx.lineTo(0, 128); ctx.lineTo(30, 62); ctx.closePath(); ctx.fill();          // camisa
  ctx.fillStyle = '#101a30'; ctx.beginPath(); ctx.moveTo(-7, 68); ctx.lineTo(7, 68); ctx.lineTo(10, 112); ctx.lineTo(0, 126); ctx.lineTo(-10, 112); ctx.closePath(); ctx.fill(); // gravata
  ctx.strokeStyle = shade(NAVY, -0.45); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, 62); ctx.lineTo(-8, 150); ctx.moveTo(30, 62); ctx.lineTo(8, 150); ctx.stroke();
  ctx.fillStyle = GOLD; for (const yy of [168, 204]) for (const sx of [-14, 14]) { ctx.beginPath(); ctx.arc(sx, yy, 5, 0, 7); ctx.fill(); }   // botões
  for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 80, 78); ctx.rotate(sx * 0.3); ctx.fillStyle = shade(NAVY, -0.25); rrect(-27, -9, 54, 18, 5); ctx.fill();
    ctx.fillStyle = GOLD; for (let i = 0; i < 3; i++) ctx.fillRect(-14 + i * 11, -7, 5, 14); ctx.restore(); }                        // dragonas
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(-62, 122, 20, 4, -0.08, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-62, 122, 5.5, 0, 7); ctx.fill(); // asas
  if (o.yoke) {
    ctx.strokeStyle = shade(NAVY, -0.1); ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-98, 132); ctx.lineTo(-84, 206); ctx.moveTo(98, 132); ctx.lineTo(84, 206); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.fillRect(-100, 190, 32, 5); ctx.fillRect(68, 190, 32, 5);
    ctx.fillStyle = '#2a2f38'; rrect(-12, 222, 24, 60, 6); ctx.fill(); rrect(-96, 214, 192, 18, 9); ctx.fill(); rrect(-100, 192, 24, 52, 11); ctx.fill(); rrect(76, 192, 24, 52, 11); ctx.fill();
    ctx.fillStyle = '#3d4450'; ctx.beginPath(); ctx.arc(0, 223, 13, 0, 7); ctx.fill();
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(-88, 214, 17, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(88, 214, 17, 0, 7); ctx.fill();
  }
  ctx.fillStyle = shade(SKIN, -0.14); rrect(-16, 30, 32, 38, 8); ctx.fill();                                             // pescoço
  ctx.fillStyle = shade(SKIN, -0.06); ctx.beginPath(); ctx.ellipse(-46, 6, 9, 13, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(46, 6, 9, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(-47, 21, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(47, 21, 3, 0, 7); ctx.fill();   // brincos
  const hg = ctx.createRadialGradient(-14, -14, 6, 0, 0, 62); hg.addColorStop(0, shade(SKIN, 0.16)); hg.addColorStop(1, shade(SKIN, -0.12));
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, 0, 46, 54, 0, 0, 7); ctx.fill();                                    // cabeça
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.moveTo(-47, 6); ctx.bezierCurveTo(-55, -48, -22, -62, 2, -58); ctx.bezierCurveTo(34, -58, 57, -34, 47, 6);
  ctx.bezierCurveTo(43, -20, 28, -32, 8, -34); ctx.bezierCurveTo(-12, -30, -36, -22, -47, 6); ctx.closePath(); ctx.fill();        // cabelo puxado
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-6, -10, 44, -2.4, -1.7); ctx.stroke();
  ctx.fillStyle = GOLD; rrect(-11, -62, 22, 6, 3); ctx.fill();                                                          // prendedor
  const lx = o.lx || 0, ly = o.ly || 0, bl = ((t + 0.7) % 3.4) < 0.11 ? 0.12 : 1, wr = o.worry || 0, sm = o.smile ?? 1;
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#1c120c'; ctx.beginPath(); ctx.ellipse(sx * 17 + lx, 7 + ly, 5.5, 7.5 * bl, 0, 0, 7); ctx.fill();
    if (bl === 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx * 17 + lx + 1.8, 4 + ly, 1.9, 0, 7); ctx.fill(); }
    ctx.strokeStyle = HAIR; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx * 27, -8 + wr * 1); ctx.lineTo(sx * 9, -11 - wr * 6); ctx.stroke();
    ctx.fillStyle = 'rgba(225,105,100,0.25)'; ctx.beginPath(); ctx.ellipse(sx * 28, 25, 8, 5, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = shade(SKIN, -0.32); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-3, 21); ctx.quadraticCurveTo(0, 25, 4, 21); ctx.stroke();
  ctx.strokeStyle = '#7a3b2e'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-12, 34); ctx.quadraticCurveTo(0, 34 + 9 * sm, 12, 34); ctx.stroke();
  ctx.restore();
}

/* ---------- avião genérico (de lado, apontando pra direita) ---------- */
function plane(x, y, s, o = {}) {
  const rot = o.rot || 0, k = s / 100, a = o.alpha ?? 1;
  if (a > 0.01) {
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
    const body = ctx.createLinearGradient(0, -9, 0, 9); body.addColorStop(0, '#ffffff'); body.addColorStop(0.6, '#e4ebf2'); body.addColorStop(1, '#a9b8c8');
    ctx.fillStyle = '#b5c3d1'; ctx.beginPath(); ctx.moveTo(6, -3); ctx.lineTo(-12, -20); ctx.lineTo(-5, -20); ctx.lineTo(18, -3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, -3); ctx.lineTo(-51, -11); ctx.lineTo(-46, -11); ctx.lineTo(-33, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-51, -4); ctx.lineTo(-47, -30); ctx.lineTo(-40, -30); ctx.lineTo(-30, -5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-52, -5); ctx.lineTo(36, -8); ctx.quadraticCurveTo(52, -7, 53, 1); ctx.quadraticCurveTo(51, 8, 36, 8); ctx.lineTo(-34, 8); ctx.quadraticCurveTo(-48, 6, -52, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,80,100,0.25)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#35587c'; for (let i = -30; i <= 30; i += 4.5) { ctx.beginPath(); ctx.arc(i, -2, 1.1, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(41, -5); ctx.lineTo(48, -5); ctx.lineTo(50.5, -2); ctx.lineTo(42, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#dfe7ef'; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(-52, 7); ctx.lineTo(-46, 8); ctx.lineTo(-32, 2); ctx.closePath(); ctx.fill();
    const wg = ctx.createLinearGradient(0, 0, 0, 26); wg.addColorStop(0, '#f4f7fa'); wg.addColorStop(1, '#c3cfdb');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(10, 3); ctx.lineTo(-14, 26); ctx.lineTo(-6, 26); ctx.lineTo(24, 4); ctx.closePath(); ctx.fill();
    const eg = ctx.createLinearGradient(0, 10, 0, 18); eg.addColorStop(0, '#f2f5f8'); eg.addColorStop(1, '#97a5b3');
    ctx.fillStyle = eg; rrect(-2, 10, 17, 8, 4); ctx.fill(); ctx.fillStyle = '#4a5866'; ctx.beginPath(); ctx.ellipse(15, 14, 1.6, 4, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  const ex = -3, ey = 14;
  return [x + (ex * Math.cos(rot) - ey * Math.sin(rot)) * k, y + (ex * Math.sin(rot) + ey * Math.cos(rot)) * k];
}
// risco (rastro) saindo do motor na direção ang
function trail(x, y, ang, len, o = {}) {
  if (len <= 1) return; const step = 5, n = Math.floor(len / step);
  const r0 = o.r0 ?? 3, grow = o.grow ?? 5, gap = o.gap ?? 12, A = o.a ?? 0.9, ca = Math.cos(ang), sa = Math.sin(ang);
  ctx.save(); ctx.fillStyle = o.col || '#ffffff';
  for (let i = 0; i < n; i++) { const d = i * step; if (d < gap) continue; const u = d / (o.full || len);
    const r = r0 + u * grow, wob = Math.sin(d * 0.035 + (o.seed || 0)) * u * (o.wob ?? 4);
    ctx.globalAlpha = A * clamp((d - gap) / 25) * (o.fade ? clamp(1 - u * o.fade) : 1) * (o.soft ? 0.35 : 1);
    ctx.beginPath(); ctx.arc(x + ca * d - sa * wob, y + sa * d + ca * wob, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
function flake(x, y, r, rot, a) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = ICE; ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, 0); ctx.moveTo(r * 0.55, 0); ctx.lineTo(r * 0.8, -r * 0.22); ctx.moveTo(r * 0.55, 0); ctx.lineTo(r * 0.8, r * 0.22); ctx.stroke(); }
  ctx.restore();
}

/* ---------- céu: escurece com a altitude ---------- */
function altAt(t) {
  const Kf = [[0, 0.05], [6, 0.15], [T('c_frio') + 0.3, 0.2], [VOP('c_frio', 1) + 0.4, 0.85], [24, 0.8], [56.2, 0.85], [56.8, 1], [75.8, 1], [76.4, 0.85], [106, 0.8], [106.6, 0.5], [130, 0.5]];
  for (let i = 0; i < Kf.length - 1; i++) if (t < Kf[i + 1][0]) return lerp(Kf[i][1], Kf[i + 1][1], eio(seg(t, Kf[i][0], Kf[i + 1][0])));
  return Kf[Kf.length - 1][1];
}
function background(t) {
  const al = altAt(t);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix('#3f9be0', '#030b22', al)); g.addColorStop(0.5, mix('#8fcaf2', '#0f3266', al)); g.addColorStop(1, mix('#d6efff', '#285a95', al));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const st = clamp((al - 0.75) * 4); if (st > 0) { ctx.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { ctx.globalAlpha = st * (0.3 + 0.5 * rnd(i * 3.3)) * (0.7 + 0.3 * Math.sin(t * 2 + i)); ctx.fillRect(rnd(i) * W, rnd(i * 7.1) * H * 0.6, 2.5, 2.5); } ctx.globalAlpha = 1; }
}
function skyRect(x, y, w, h, al) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mix('#3f9be0', '#030b22', al)); g.addColorStop(1, mix('#bfe3fb', '#2a5c96', al)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }

/* ================= CENA 1: gancho ================= */
function scene1(t) {
  const v1 = VOP('c_risco', 1);
  // chão
  const gg = ctx.createLinearGradient(0, 960, 0, 1120); gg.addColorStop(0, '#6cbf6a'); gg.addColorStop(1, '#3f8a4c'); ctx.fillStyle = gg;
  ctx.beginPath(); ctx.moveTo(0, 1000); ctx.quadraticCurveTo(300, 950, 620, 985); ctx.quadraticCurveTo(860, 1005, W, 975); ctx.lineTo(W, 1200); ctx.lineTo(0, 1200); ctx.closePath(); ctx.fill();
  cloud(760, 860, 0.7, 0.9); cloud(140, 800, 0.5, 0.8);
  // avião riscando o céu
  const u = seg(t, 0, 6), px = lerp(260, 720, u), py = lerp(470, 430, u);
  const e = plane(px, py, 130, { rot: -0.08 });
  trail(e[0], e[1], Math.PI - 0.08, e[0] + 60, { r0: 3, grow: 5, gap: 14, a: 0.95 });
  puppet(330, 1080, 230, { angR: 2.55 });
  const ta = eo(seg(t, 0.6, 1.1));
  lbl('risco branco?', 300, 560, ta, { size: 40, col: '#fff' });
  const q = eo(seg(t, v1, v1 + 0.4)); if (q > 0) txt('?', 470, 840, 110 * eback(q), '#ffffff', { w: 900, alpha: q });
}

/* ================= CENA 2: não é fumaça ================= */
function bigEngine(x, y, w, t, a) {
  if (a <= 0.01) return [x, y]; const k = w / 400; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(k, k);
  const wgr = ctx.createLinearGradient(0, -200, 0, -120); wgr.addColorStop(0, '#f4f7fa'); wgr.addColorStop(1, '#b6c3d0');
  ctx.fillStyle = wgr; ctx.beginPath(); ctx.moveTo(-320, -200); ctx.lineTo(320, -175); ctx.lineTo(320, -130); ctx.lineTo(-320, -150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c4cfda'; ctx.beginPath(); ctx.moveTo(-90, -145); ctx.lineTo(70, -137); ctx.lineTo(40, -80); ctx.lineTo(-100, -80); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8e9aa6'; ctx.beginPath(); ctx.moveTo(-170, -58); ctx.lineTo(-235, -44); ctx.lineTo(-235, 44); ctx.lineTo(-170, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f6a76'; ctx.beginPath(); ctx.moveTo(-235, -28); ctx.lineTo(-292, 0); ctx.lineTo(-235, 28); ctx.closePath(); ctx.fill();
  const bg = ctx.createLinearGradient(0, -90, 0, 90); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.45, '#dbe3eb'); bg.addColorStop(1, '#7f8e9d');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-175, -70); ctx.lineTo(170, -90); ctx.lineTo(170, 90); ctx.lineTo(-175, 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-150, -62, 300, 10);
  ctx.fillStyle = '#e8edf2'; ctx.beginPath(); ctx.ellipse(172, 0, 40, 92, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#26303b'; ctx.beginPath(); ctx.ellipse(176, 0, 29, 76, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7d8996'; ctx.lineWidth = 6; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + t * 9; ctx.beginPath(); ctx.moveTo(176, 0); ctx.lineTo(176 + Math.cos(an) * 26, Math.sin(an) * 72); ctx.stroke(); }
  ctx.fillStyle = '#c9d2db'; ctx.beginPath(); ctx.ellipse(178, 0, 9, 20, 0, 0, 7); ctx.fill();
  ctx.restore();
  return [x - 292 * k, y];
}
function thermo(x, y, h, lvl, a) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a;
  const col = mix('#ff6b5b', '#5bb8ff', 1 - lvl);
  rrect(x - 20, y - h, 40, h, 20); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 25, 0, 7); ctx.fill(); const top = y - 20 - (h - 40) * lvl; rrect(x - 9, top, 18, y - top, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(30,50,80,0.5)'; ctx.lineWidth = 3; for (let i = 1; i < 6; i++) { const yy = y - 20 - (h - 40) * i / 6; ctx.beginPath(); ctx.moveTo(x + 22, yy); ctx.lineTo(x + 34, yy); ctx.stroke(); }
  ctx.restore();
}
function scene2(t) {
  const t0 = 6, tf = T('c_fumaca'), tm = T('c_motor'), vm = VOP('c_motor', 1), tr = T('c_frio'), fr = VOP('c_frio', 1), tc = T('c_congela'), cc = VOP('c_congela', 1), tn = T('c_nuvem'), nn = VOP('c_nuvem', 1);
  const ea = eo(seg(t, t0, t0 + 0.6));
  const ex = bigEngine(640, 680, 360, t, ea);
  // vapor quente saindo e virando gelo
  const ice = eio(seg(t, tc + 0.2, cc + 0.4)), va = eo(seg(t, tm + 0.3, tm + 1.0));
  for (let i = 0; i < 26; i++) {
    const u = (t * 0.35 + i / 26) % 1, x = ex[0] - 20 - u * 480, y = ex[1] + Math.sin(u * 7 + i) * 26 * u + (rnd(i) - 0.5) * 40 * u, r = 16 + u * 46;
    if (va > 0) { ctx.save(); ctx.globalAlpha = va * (1 - u) * 0.55 * (1 - ice * 0.75); ctx.fillStyle = mix('#fff4ea', '#ffffff', ice); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); }
    if (ice > 0 && u > 0.12) flake(x + (rnd(i * 3) - 0.5) * r, y + (rnd(i * 5) - 0.5) * r, 10 + rnd(i * 7) * 10, t * 0.8 + i, ice * (1 - u * 0.6));
  }
  if (ice > 0) sparkles(200, 680, 120, t, ice * 0.8, ICE);
  // "fumaça?" leva um X
  const fa = eo(seg(t, t0 + 0.05, t0 + 0.4)) * (1 - seg(t, tm - 0.1, tm + 0.2));
  lbl('fumaça?', 480, 420, fa, { col: '#fff', size: 48 });
  if (fa > 0) { ctx.save(); ctx.globalAlpha = fa; xmark(480, 385, 58, COL.red, 12, seg(t, t0 + 0.4, tf + 0.9)); ctx.restore(); }
  lbl('vapor de água quente', 330, 470, eo(seg(t, vm - 0.1, vm + 0.3)) * (1 - seg(t, tr - 0.2, tr)), { size: 38, col: '#ffd9b0' });
  // altitude e termômetro
  const ha = eo(seg(t, tr - 0.1, tr + 0.3)) * (1 - seg(t, tc + 0.3, tc + 0.7));
  lbl(['10 km', 'de altura'], 700, 930, ha, { size: 44, subSize: 30, col: '#fff' });
  const tha = eo(seg(t, tr + 0.2, tr + 0.6)) * (1 - seg(t, tc + 0.3, tc + 0.7)), lv = 1 - eio(seg(t, fr - 0.4, fr + 0.8));
  thermo(170, 1000, 290, 0.15 + 0.75 * lv, tha);
  const ma = eo(seg(t, fr + 0.4, fr + 0.8)) * tha;
  lbl('-40 °C', 380, 860, ma, { size: 56, col: '#8fd3ff' });
  lbl('cristais de gelo', 480, 420, eo(seg(t, cc - 0.1, cc + 0.3)) * (1 - seg(t, tn - 0.2, tn)), { col: ICE });
  // fumaça? -> nuvem de gelo
  const n1 = eo(seg(t, tn - 0.1, tn + 0.2)) * (1 - seg(t, nn - 0.3, nn));
  lbl('fumaça?', 480, 420, n1, { col: '#fff', size: 48 });
  if (n1 > 0) { ctx.save(); ctx.globalAlpha = n1; xmark(480, 385, 58, COL.red, 12, seg(t, tn + 0.1, tn + 0.5)); ctx.restore(); }
  const n2 = eo(seg(t, nn - 0.1, nn + 0.3));
  lbl('nuvem de gelo', 480, 420, n2, { col: COL.hl, size: 52 });
  if (n2 > 0) sparkles(480, 380, 200, t, n2, ICE);
}

/* ================= CENA 3: a comandante Carla ================= */
function cockpit(t, alert) {
  const g = ctx.createLinearGradient(0, 280, 0, 1120); g.addColorStop(0, '#2d3949'); g.addColorStop(1, '#141b25'); ctx.fillStyle = g; ctx.fillRect(0, 280, W, 840);
  for (const x0 of [60, 600]) {
    ctx.save(); rrect(x0, 340, 420, 300, 46); ctx.clip(); skyRect(x0, 340, 420, 300, 0.75);
    for (let i = 0; i < 5; i++) { const cx = x0 - 120 + (((i * 190 - t * 130) % 950) + 950) % 950; cloud(cx, 620 - (i % 2) * 20, 0.75, 0.95); }
    ctx.restore(); ctx.lineWidth = 16; ctx.strokeStyle = '#0d1219'; rrect(x0, 340, 420, 300, 46); ctx.stroke();
  }
}
function panel(t, alert, y = 950) {
  const g = ctx.createLinearGradient(0, y, 0, y + 200); g.addColorStop(0, '#1e2631'); g.addColorStop(1, '#0c1118'); ctx.fillStyle = g; rrect(-30, y, W + 60, 260, 34); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, y + 8, W, 4);
  const xs = [150, 395, 640];
  xs.forEach((x, i) => { rrect(x, y + 26, 210, 120, 14); ctx.fillStyle = '#081a33'; ctx.fill(); ctx.strokeStyle = '#2f3b4b'; ctx.lineWidth = 4; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(x, y + 26, 210, 120); ctx.clip();
    if (i === 1 && alert > 0) { const bl = 0.55 + 0.45 * Math.sin(t * 12); ctx.fillStyle = rgba(YEL, alert * (0.35 + 0.5 * bl)); ctx.fillRect(x, y + 26, 210, 120);
      ctx.globalAlpha = alert; ctx.fillStyle = YEL; ctx.beginPath(); ctx.moveTo(x + 50, y + 108); ctx.lineTo(x + 75, y + 60); ctx.lineTo(x + 100, y + 108); ctx.closePath(); ctx.fill(); txt('!', x + 75, y + 92, 30, '#2a2000', { w: 900 });
      txt('AVISO', x + 155, y + 88, 30, YEL, { w: 900 }); }
    else { ctx.strokeStyle = i === 0 ? '#4fd1c5' : '#8fb6dd'; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k <= 20; k++) { const xx = x + 10 + k * 9.5, yy = y + 90 + Math.sin(k * 0.6 + t * (i + 1)) * 18; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
    ctx.restore(); });
}
function scene3(t) {
  const t0 = 24, tcl = T('c_carla'), tv = T('c_voo'), vv = VOP('c_voo', 1), tt = T('c_tudo'), av = VOP('c_tudo', 1);
  cockpit(t);
  const alert = eo(seg(t, av - 0.1, av + 0.2)), worry = eio(seg(t, av + 0.1, av + 0.5));
  carla(480, 735, 64, t, { lx: lerp(0, 0, worry), ly: worry * 4, worry, smile: lerp(1, -0.2, worry), alpha: eo(seg(t, t0, t0 + 0.4)) });
  panel(t, alert);
  lbl('Comandante Carla', 480, 890, eo(seg(t, tcl + 0.1, tcl + 0.5)) * (1 - seg(t, tv - 0.2, tv)), { size: 40, col: '#fff' });
  // rota São Paulo -> Salvador
  const ra = eo(seg(t, tv - 0.1, tv + 0.3)) * (1 - seg(t, av - 0.4, av - 0.1));
  card(480, 420, 680, 140, ra, COL.accent, () => {
    txt('SÃO PAULO', -195, -18, 34, '#fff', { w: 900 }); txt('SALVADOR', 205, -18, 34, '#fff', { w: 900 });
    ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-260, 28); ctx.lineTo(260, 28); ctx.stroke(); ctx.setLineDash([]);
    plane(lerp(-240, 240, eio(seg(t, tv, av))), 28, 70);
    txt('voo lotado', 0, -18, 24, COL.muted, { w: 700, alpha: seg(t, vv - 0.2, vv + 0.2) });
  });
}

/* ================= CENA 4: o aviso ================= */
function navDisplay(t, a, draw, o = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; const s = 0.94 + 0.06 * eo(a); ctx.translate(480, 600); ctx.scale(s, s); ctx.translate(-480, -600);
  const x0 = 90, y0 = 350, w = 780, h = 500;
  rrect(x0 - 18, y0 - 18, w + 36, h + 36, 36); ctx.fillStyle = '#10151c'; ctx.fill();
  rrect(x0, y0, w, h, 22); const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#071a33'); g.addColorStop(1, '#0b2548'); ctx.fillStyle = g; ctx.fill();
  ctx.save(); rrect(x0, y0, w, h, 22); ctx.clip();
  ctx.strokeStyle = 'rgba(120,180,255,0.08)'; ctx.lineWidth = 2; for (let x = x0; x < x0 + w; x += 60) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + h); ctx.stroke(); } for (let y = y0; y < y0 + h; y += 60) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke(); }
  // faixa de ar úmido
  const ba = o.band ?? 1;
  if (ba > 0) { ctx.save(); ctx.globalAlpha *= ba; ctx.fillStyle = 'rgba(40,110,230,0.5)'; ctx.fillRect(o.bandX ?? 390, 580, 520, 120);
    ctx.beginPath(); ctx.rect(o.bandX ?? 390, 580, 520, 120); ctx.clip(); ctx.strokeStyle = 'rgba(160,210,255,0.25)'; ctx.lineWidth = 5; for (let k = -10; k < 30; k++) { const xx = (o.bandX ?? 390) + k * 34 + (t * 20) % 34; ctx.beginPath(); ctx.moveTo(xx, 700); ctx.lineTo(xx + 120, 580); ctx.stroke(); }
    ctx.restore(); txt('AR ÚMIDO', 640, 642, 44, '#dcecff', { w: 900, ls: 3, alpha: ba }); }
  draw && draw();
  ctx.restore();
  if (o.warn > 0) { const bl = 0.6 + 0.4 * Math.sin(t * 10); ctx.save(); ctx.globalAlpha *= o.warn * bl; ctx.fillStyle = YEL; ctx.beginPath(); ctx.moveTo(130, 420); ctx.lineTo(155, 376); ctx.lineTo(180, 420); ctx.closePath(); ctx.fill(); txt('!', 155, 406, 26, '#2a2000', { w: 900 }); ctx.restore(); txt('AVISO', 200, 400, 32, YEL, { w: 900, align: 'left', alpha: o.warn }); }
  ctx.restore();
}
function scene4(t) {
  const t0 = 36, tu = T('c_umido'), uu = VOP('c_umido', 1), ts = T('c_sumir'), ss = VOP('c_sumir', 1), th = T('c_horas'), hh = VOP('c_horas', 1);
  const sw = eio(seg(t, ts - 0.3, ts + 0.2));
  if (sw < 1) navDisplay(t, (1 - sw) * eo(seg(t, t0, t0 + 0.5)), () => { plane(240, 640, 120); }, { warn: 1, band: eo(seg(t, uu - 0.3, uu + 0.2)) });
  lbl('muito úmido', 640, 540, eo(seg(t, uu, uu + 0.3)) * (1 - sw), { size: 40, col: COL.hl });
  if (sw > 0) {
    ctx.save(); ctx.globalAlpha = sw;
    for (let i = 0; i < 6; i++) { const cx = (((i * 230 - (t - t0) * 160) % 1380) + 1380) % 1380 - 150; cloud(cx, 1050 - (i % 2) * 30, 0.9, 0.85, 0.15); }
    const spread = eio(seg(t, th, hh + 1.2)), e = plane(640, 560, 230);
    trail(e[0], e[1], Math.PI, e[0] + 80, { r0: 4, grow: 8 + 34 * spread, gap: 16, a: 0.95 - spread * 0.25, wob: 4 + 30 * spread, full: 500 });
    if (spread > 0) for (let j = 0; j < 4; j++) trail(e[0] - 120, e[1] + (j - 1.5) * 26 * spread, Math.PI, e[0] - 40, { r0: 10 * spread, grow: 50 * spread, gap: 0, a: 0.5 * spread, soft: true, wob: 40, seed: j * 3, full: 500 });
    ctx.restore();
  }
  lbl('não vai sumir', 480, 420, eo(seg(t, ss - 0.1, ss + 0.3)) * (1 - seg(t, th - 0.2, th)), { col: '#fff' });
  lbl('fica horas no céu', 480, 420, eo(seg(t, th + 0.1, th + 0.5)) * (1 - seg(t, hh - 0.2, hh)), { col: COL.hl });
  lbl('vira uma nuvem de verdade', 480, 420, eo(seg(t, hh, hh + 0.4)), { col: COL.accent, size: 40 });
}

/* ================= CENA 5: o problema ================= */
const EC = [480, 1260], ER = 520;
function earth(warm, t) {
  ctx.save();
  const ag = ctx.createRadialGradient(EC[0], EC[1], ER * 0.95, EC[0], EC[1], ER * 1.12); ag.addColorStop(0, 'rgba(120,200,255,0.45)'); ag.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(EC[0], EC[1], ER * 1.12, 0, 7); ctx.fill();
  const og = ctx.createRadialGradient(EC[0] - 150, EC[1] - 300, 50, EC[0], EC[1], ER); og.addColorStop(0, mix('#4aa3e6', '#f0a050', warm * 0.6)); og.addColorStop(1, mix('#1a5c9e', '#b8562a', warm * 0.6));
  ctx.fillStyle = og; ctx.beginPath(); ctx.arc(EC[0], EC[1], ER, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(EC[0], EC[1], ER, 0, 7); ctx.clip();
  ctx.fillStyle = mix('#58a86a', '#d8963c', warm * 0.75);
  for (const [dx, dy, rx, ry, r] of [[-260, -400, 140, 70, 0.3], [40, -470, 120, 55, -0.2], [250, -380, 110, 80, 0.5], [-80, -300, 90, 50, 0.1], [180, -250, 60, 40, 0]]) { ctx.beginPath(); ctx.ellipse(EC[0] + dx, EC[1] + dy, rx, ry, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = `rgba(255,140,40,${0.3 * warm})`; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
const CLOUDS5 = [[-2.35, -1.95], [-1.82, -1.36], [-1.12, -0.78]];
function scene5(t) {
  const t0 = 56, tp = T('c_problema'), tc = T('c_cobertor'), cb = VOP('c_cobertor', 1), tq = T('c_calor'), qq = VOP('c_calor', 1), to = T('c_onu'), tt = T('c_terco'), te = VOP('c_terco', 1);
  const warm = eio(seg(t, tq, te + 1.0));
  const ea = eo(seg(t, t0, t0 + 0.7));
  ctx.save(); ctx.globalAlpha = ea; earth(warm, t);
  // nuvens dos aviões em volta do planeta (cobertor)
  const ca = eo(seg(t, t0 + 0.2, t0 + 1.0)), glow = seg(t, tc, cb + 0.6);
  CLOUDS5.forEach(([a0, a1], i) => { for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(EC[0], EC[1], ER + 82 + k * 9, a0 + 0.02 * k, a1 - 0.02 * k); ctx.strokeStyle = `rgba(255,255,255,${(0.28 + 0.2 * glow) * ca})`; ctx.lineWidth = 20 - k * 4; ctx.lineCap = 'round'; ctx.stroke(); } });
  // calor saindo e voltando
  const ha = eo(seg(t, tq - 0.1, tq + 0.4));
  if (ha > 0) [-2.15, -1.6, -0.95, -1.24].forEach((an, i) => {
    const pass = i === 3, u = ((t - tq) * 0.7 + i * 0.27) % 1;
    const out = pass ? u : Math.min(u * 2, 1), back = pass ? 0 : clamp(u * 2 - 1);
    const p0 = [EC[0] + Math.cos(an) * (ER + 6), EC[1] + Math.sin(an) * (ER + 6)], rTop = pass ? ER + 200 : ER + 70;
    ctx.save(); ctx.globalAlpha = ha * (1 - (pass ? seg(u, 0.7, 1) : seg(u, 0.85, 1)));
    const p1 = [EC[0] + Math.cos(an) * lerp(ER + 6, rTop, out), EC[1] + Math.sin(an) * lerp(ER + 6, rTop, out)];
    if (back <= 0) arrow(p0[0], p0[1], p1[0], p1[1], 1, HEAT, 7);
    else { const b2 = an + 0.12, q0 = [EC[0] + Math.cos(an) * rTop, EC[1] + Math.sin(an) * rTop], q1 = [EC[0] + Math.cos(b2) * lerp(rTop, ER + 10, back), EC[1] + Math.sin(b2) * lerp(rTop, ER + 10, back)];
      ctx.strokeStyle = HEAT; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(q0[0], q0[1]); ctx.stroke(); arrow(q0[0], q0[1], q1[0], q1[1], 1, HEAT, 7); }
    ctx.restore(); });
  ctx.restore();
  lbl('um problema', 480, 430, eo(seg(t, tp + 0.2, tp + 0.6)) * (1 - seg(t, tc - 0.2, tc)), { col: '#fff' });
  lbl('um cobertor em volta do planeta', 480, 430, eo(seg(t, tc + 0.1, tc + 0.5)) * (1 - seg(t, tq - 0.2, tq)), { col: COL.accent, size: 38 });
  lbl('segura o calor', 480, 430, eo(seg(t, tq + 0.1, tq + 0.5)) * (1 - seg(t, to - 0.2, to)), { col: '#ff8a7a' });
  const oa = eo(seg(t, to - 0.1, to + 0.3));
  card(480, 470, 640, 210, oa, COL.accent, () => {
    const p = seg(t, tt, tt + 0.6);
    if (p <= 0) { txt('ONU', 0, -30, 70, '#fff', { w: 900, ls: 4 }); txt('Organização das Nações Unidas', 0, 46, 30, COL.muted, { w: 700 }); return; }
    ctx.save(); ctx.globalAlpha *= eo(p);
    const cx = -200, r = 72; ctx.beginPath(); ctx.arc(cx, 0, r, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.arc(cx, 0, r, -Math.PI / 2, -Math.PI / 2 + 6.283 / 3 * eio(p)); ctx.closePath(); ctx.fillStyle = COL.accent; ctx.fill();
    txt('cerca de 1/3', 70, -46, 48, COL.accent, { w: 900 }); txt('do aquecimento', 70, 10, 30, COL.muted, { w: 700 }); txt('causado pelos aviões', 70, 50, 30, COL.muted, { w: 700 });
    txt('segundo a ONU', -200, 90, 20, COL.muted, { w: 700, alpha: 0 });
    ctx.restore();
  });
}

/* ================= CENA 6: a saída ================= */
function routeUp(u) { // curva por cima da faixa, coordenadas de tela do display
  const x = lerp(250, 880, u); let y = 640;
  if (x > 300 && x < 820) y = 640 - 175 * Math.sin(clamp((x - 300) / 520) * Math.PI) ** 0.6; return [x, y];
}
function scene6(t) {
  const t0 = 76, ts = T('c_saida'), tm = T('c_mudar'), mm = VOP('c_mudar', 1), tc = T('c_comb'), cc = VOP('c_comb', 1), tg = T('c_gasto'), gg = VOP('c_gasto', 1);
  const da = eo(seg(t, t0, t0 + 0.5));
  const ru = eio(seg(t, tm, tm + 0.8)), pu = eio(seg(t, tm + 0.3, mm + 1.6));
  navDisplay(t, da, () => {
    // rota reta (atravessa o ar úmido)
    ctx.save(); ctx.setLineDash([16, 12]); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(250, 640); ctx.lineTo(880, 640); ctx.stroke();
    // rota desviando por cima
    if (ru > 0) { ctx.setLineDash([]); ctx.strokeStyle = COL.hl; ctx.lineWidth = 7; ctx.beginPath(); for (let k = 0; k <= 60 * ru; k++) { const p = routeUp(k / 60); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
    ctx.restore();
    const p = routeUp(pu * 0.75), p2 = routeUp(pu * 0.75 + 0.01), rot = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
    // risco do avião no display: some rápido fora da faixa
    for (let k = 1; k < 30; k++) { const q = routeUp(Math.max(0, pu * 0.75 - k * 0.006)), inBand = q[1] > 590; ctx.globalAlpha = clamp(1 - k / (inBand ? 30 : 6)) * 0.8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0] - 20, q[1] + 4, 3 + k * 0.15, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; plane(p[0], p[1], 110, { rot });
  }, { band: 1 });
  lbl('tem uma saída', 480, 410, eo(seg(t, ts + 0.1, ts + 0.4)) * (1 - seg(t, tm - 0.1, tm + 0.2)), { col: COL.hl });
  lbl('mudar a altitude', 480, 410, eo(seg(t, tm + 0.2, tm + 0.5)) * (1 - seg(t, mm - 0.2, mm)), { col: '#fff', size: 38 });
  lbl('o risco some rápido', 480, 410, eo(seg(t, mm + 0.4, mm + 0.8)) * (1 - seg(t, tc - 0.2, tc)), { col: COL.hl, size: 38 });
  // combustível
  const fa = eo(seg(t, tc - 0.2, tc + 0.3));
  card(480, 985, 760, 150, fa, COL.accent, () => {
    const d = seg(t, tc, cc + 1.5);
    const row = (y, label, lvl, col) => { txt(label, -350, y, 26, COL.muted, { w: 700, align: 'left' }); rrect(-150, y - 13, 470, 26, 13); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); rrect(-150, y - 13, Math.max(26, 470 * lvl), 26, 13); ctx.fillStyle = col; ctx.fill(); };
    txt('COMBUSTÍVEL', -350, -50, 22, COL.accent, { w: 900, align: 'left', ls: 2 });
    row(-8, 'rota reta', 0.85 - 0.12 * d, '#8fb6dd'); row(40, 'desvio', 0.85 - 0.5 * d, COL.hl);
  });
  const c1 = eo(seg(t, tg + 0.6, tg + 1.0)), c2 = eo(seg(t, gg - 0.1, gg + 0.3));
  lbl('+ CUSTO', 300, 410, c1, { col: YEL, size: 44 });
  lbl('+ POLUIÇÃO', 650, 410, c2, { col: '#ff8a7a', size: 44 });
}

/* ================= CENA 7: a escolha ================= */
function scene7(t) {
  const t0 = 94, tm = T('c_minutos'), t1 = T('c_op1'), o1 = VOP('c_op1', 1), t2 = T('c_op2'), o2 = VOP('c_op2', 1);
  const la = eo(seg(t, t1 - 0.3, t1 + 0.2)), rb = eo(seg(t, t2 - 0.3, t2 + 0.2));
  const side = (x0, a, num, draw) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 40);
    rrect(x0, 330, 410, 470, 26); ctx.save(); ctx.clip(); skyRect(x0, 330, 410, 470, 0.8); draw(); ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; rrect(x0, 330, 410, 470, 26); ctx.stroke();
    txt(num, x0 + 58, 405, 96, COL.accent, { w: 900 }); ctx.restore(); };
  side(60, la, '1', () => {
    const u = eio(seg(t, t1, o1 + 1.2)), x = lerp(170, 360, u), y = lerp(690, 520, u);
    const e = plane(x, y, 150, { rot: -0.35 * Math.min(1, u * 3) * (1 - seg(u, 0.85, 1) * 0.6) });
    trail(e[0], e[1], Math.PI - 0.35, 120, { r0: 3, grow: 3, gap: 12, a: 0.8, fade: 1.6 });
    const lv = 0.85 - 0.5 * u; txt('combustível', 90, 740, 24, COL.muted, { w: 700, align: 'left' });
    rrect(240, 728, 190, 24, 12); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill(); rrect(240, 728, 190 * lv, 24, 12); ctx.fillStyle = COL.hl; ctx.fill();
  });
  side(490, rb, '2', () => {
    const s = eio(seg(t, t2, o2 + 1.2)), e = plane(780, 560, 160);
    trail(e[0], e[1], Math.PI, 330, { r0: 4, grow: 10 + 40 * s, gap: 14, a: 0.9, wob: 6 + 30 * s, full: 330 });
    for (let j = 0; j < 4; j++) trail(e[0] - 90, e[1] + (j - 1.5) * 34 * s, Math.PI, 260, { r0: 12 * s, grow: 60 * s, gap: 0, a: 0.55 * s, soft: true, wob: 40, seed: j * 3, full: 260 });
  });
  const ca = eo(seg(t, t0, t0 + 0.4));
  carla(480, 880, 44, t, { yoke: true, alpha: ca, smile: 0.3 });
  const ma = eo(seg(t, tm + 0.1, tm + 0.5)) * (1 - seg(t, t1 - 0.3, t1));
  if (ma > 0) { ctx.save(); ctx.globalAlpha = ma; const cx = 480, cy = 560, r = 110; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = PANEL; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - seg(t, tm, t1))); ctx.strokeStyle = YEL; ctx.stroke(); txt('poucos', cx, cy - 16, 34, '#fff', { w: 900 }); txt('minutos', cx, cy + 24, 30, COL.muted, { w: 700 }); ctx.restore(); }
}

/* ================= CENA 8: comenta 1 ou 2 + chamada ================= */
function cbubble(x, y, r, label, a, k) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = COL.accent; rrect(-r, -r * 0.8, 2 * r, 1.6 * r, r * 0.45); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.7); ctx.lineTo(-r * 0.6, r * 1.15); ctx.lineTo(-r * 0.05, r * 0.75); ctx.closePath(); ctx.fill();
  txt(label, 0, 6, r * 1.1, '#0b2540', { w: 900 }); ctx.restore();
}
function scene8(t) {
  const t0 = 106, ta = T('c_agora'), aa = VOP('c_agora', 1), tp = T('c_parte2'), pp = VOP('c_parte2', 1), tv = T('c_verdade'), tc = T('c_comenta'), cv = VOP('c_comenta', 1);
  const ba = eo(seg(t, aa - 0.2, aa + 0.2)), up = eio(seg(t, tc - 0.3, tc + 0.3));
  const by = lerp(640, 690, up), br = lerp(105, 80, up);
  cbubble(lerp(320, 360, up), by, br, '1', ba, eback(ba) * (1 + 0.07 * Math.max(0, Math.sin(t * 6))));
  cbubble(lerp(640, 600, up), by, br, '2', ba, eback(ba) * (1 + 0.07 * Math.max(0, Math.sin(t * 6 + Math.PI))));
  const ia = eo(seg(t, ta + 0.1, ta + 0.4)) * (1 - seg(t, aa - 0.3, aa));
  lbl('agora é com vocês', 480, 450, ia, { col: '#fff' });
  lbl('comenta 1 ou 2', 480, 450, eo(seg(t, aa - 0.1, aa + 0.3)) * (1 - seg(t, tp - 0.2, tp)), { col: COL.hl, size: 46 });
  lbl('vai acontecer na PARTE 2', 480, 450, eo(seg(t, pp - 0.2, pp + 0.2)) * (1 - seg(t, tv - 0.2, tv)), { col: COL.accent, size: 42 });
  lbl('o que acontece de verdade', 480, 450, eo(seg(t, tv + 0.1, tv + 0.5)) * (1 - seg(t, tc - 0.3, tc)), { col: COL.hl, size: 40 });
  // avião genérico passando ao fundo
  const pa = seg(t, t0, tc); plane(lerp(-100, 1000, pa), 880, 120, { alpha: 0.6 * (1 - up) });
  // texto final
  const fa = eo(seg(t, tc + 0.1, tc + 0.5));
  card(480, 905, 780, 160, fa, COL.accent, () => { txt('COMENTA 1 OU 2', 0, -28, 54, COL.accent, { w: 900, ls: 2 }); txt('SEGUE PRA VER A PARTE 2', 0, 38, 38, COL.hl, { w: 900, ls: 1 }); });
  const b = seg(t, tc, tc + 0.5);
  if (b > 0) {
    const on = t > cv - 0.1, pr = seg(t, cv - 0.2, cv);
    ctx.save(); ctx.translate(480, 450); const kk = eback(b) * (1 - 0.08 * Math.sin(pr * Math.PI)); ctx.scale(kk, kk);
    rrect(-190, -60, 380, 120, 60); ctx.fillStyle = on ? '#0b2540' : COL.accent; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; ctx.stroke();
    if (on) { check(-132, 0, 20, COL.accent, 9); txt('SEGUINDO', 22, 3, 42, COL.accent, { w: 900, ls: 1 }); }
    else { ctx.fillStyle = '#0b2540'; ctx.fillRect(-128, -6, 44, 12); ctx.fillRect(-112, -22, 12, 44); txt('SEGUIR', 30, 3, 48, '#0b2540', { w: 900, ls: 2 }); }
    const hm = 1 - eo(seg(t, tc + 0.3, cv - 0.2)), hx = 120 + 40 * hm, hy = 50 + 40 * hm - 10 * pr;
    ctx.globalAlpha *= seg(t, tc + 0.3, tc + 0.6); ctx.fillStyle = '#e2c0a0'; ctx.beginPath(); ctx.ellipse(hx + 30, hy + 55, 34, 40, -0.3, 0, 7); ctx.fill(); rrect(hx - 4, hy, 22, 60, 11); ctx.fill();
    ctx.restore();
    sparkles(480, 450, 230, t, seg(t, cv, cv + 0.4));
  }
}

/* ---------- títulos ---------- */
const TITLES = [['NÃO É FUMAÇA', 's2'], ['A COMANDANTE CARLA', 's3'], ['O AVISO', 's4'], ['O PROBLEMA', 's5'], ['A SAÍDA', 's6'], ['A ESCOLHA', 's7']];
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
  g.addColorStop(0, 'rgba(2,10,24,0)'); g.addColorStop(0.35, 'rgba(2,10,24,0.72)'); g.addColorStop(0.8, 'rgba(2,10,24,0.72)'); g.addColorStop(1, 'rgba(2,10,24,0)');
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
        ctx.fillStyle = p.hl ? COL.hl : '#ffffff'; ctx.fillText(p.s, x, y);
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
  background(t);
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
  g.addColorStop(0, 'rgba(2,10,24,0)'); g.addColorStop(0.4, 'rgba(2,10,24,0.5)'); g.addColorStop(1, 'rgba(2,10,24,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(2,10,24,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
