'use strict';
/* ================================================================
   "Como vender um vinho de 10 mil reais?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#e8b84a', text: '#f6f1ea', muted: '#c4aeb4', red: '#ff4d4d', green: '#5fe39a', blue: '#4aa3ff',
  wine: '#7a0f26', glass: '#1f3a2c', label: '#e6d3a0', ink: '#4a2e14', wood: '#6b4630', marble: '#e8e1d6', velvet: '#8c1830', suit: '#2a2c38',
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
  ctx.fillStyle = o.bg || 'rgba(26,6,12,0.93)'; ctx.fill();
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
   Cenas — "Como vender um vinho de 10 mil reais?"
   Bonecos genéricos (sem rosto), garrafas e rótulos inventados.
   ================================================================ */
const FX = 480, FY = 740;
const SERIF = "Georgia, 'Times New Roman', serif";
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function camOn(x, y, z, zoom, fy = FY) { const p = P(x, y, z); setCam(p[0], p[1], zoom, FX, fy); }
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }
const S = (x, y, z) => toScreen(x, y, z);

/* ---------- sprites (coordenadas de tela) ---------- */
// garrafa: (x, yb) = centro da base; h = altura em px
function bottle(x, yb, h, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const w = h * 0.3, nw = w * 0.34;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, yb); if (o.rot) ctx.rotate(o.rot); if (o.sc) ctx.scale(o.sc, o.sc);
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(-w / 2, -h * 0.04); ctx.quadraticCurveTo(-w / 2, 0, -w / 2 + 6, 0); ctx.lineTo(w / 2 - 6, 0); ctx.quadraticCurveTo(w / 2, 0, w / 2, -h * 0.04);
    ctx.lineTo(w / 2, -h * 0.6); ctx.bezierCurveTo(w / 2, -h * 0.7, nw / 2, -h * 0.7, nw / 2, -h * 0.78); ctx.lineTo(nw / 2, -h);
    ctx.lineTo(-nw / 2, -h); ctx.lineTo(-nw / 2, -h * 0.78); ctx.bezierCurveTo(-nw / 2, -h * 0.7, -w / 2, -h * 0.7, -w / 2, -h * 0.6); ctx.closePath();
  };
  shape();
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0), gc = o.glass || COL.glass, see = o.empty ? 0.55 : 1;
  g.addColorStop(0, shade(gc, -0.45)); g.addColorStop(0.3, shade(gc, 0.18)); g.addColorStop(0.42, shade(gc, 0.05)); g.addColorStop(1, shade(gc, -0.55));
  ctx.save(); ctx.globalAlpha *= see; ctx.fillStyle = g; ctx.fill(); ctx.restore();
  if (o.empty) { // dá pra ver o nível do vinho
    ctx.save(); shape(); ctx.clip(); const lv = o.fill ?? 0;
    if (lv > 0) { const top = -h * 0.92 * lv; ctx.fillStyle = '#5a0a1c'; ctx.fillRect(-w, top, 2 * w, -top); }
    ctx.restore();
    shape(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // brilho
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-w * 0.28, -h * 0.58, w * 0.08, h * 0.5);
  // cápsula
  if (o.foil !== false) { ctx.fillStyle = o.foil || '#7a1022'; ctx.fillRect(-nw / 2 - 1, -h, nw + 2, h * 0.14); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(-nw / 2, -h, nw * 0.3, h * 0.14); }
  else if (o.cork) { ctx.fillStyle = '#c9a26b'; ctx.fillRect(-nw / 2 + 2, -h - (o.corkUp || 0) * h * 0.3, nw - 4, h * 0.08); }
  // rótulo
  if (o.label) {
    const lw = w * 0.86, lh = h * 0.3, ly = -h * 0.5;
    ctx.save(); ctx.globalAlpha *= o.labelA ?? 1;
    ctx.fillStyle = o.labelCol || COL.label; ctx.fillRect(-lw / 2, ly, lw, lh);
    ctx.strokeStyle = o.fancy ? COL.accent : 'rgba(90,60,20,0.6)'; ctx.lineWidth = Math.max(1.5, h * 0.008); ctx.strokeRect(-lw / 2 + 4, ly + 4, lw - 8, lh - 8);
    if (o.aged) { ctx.fillStyle = 'rgba(120,80,20,0.25)'; for (let i = 0; i < 6; i++) ellipse(-lw / 2 + rnd(i) * lw, ly + rnd(i + 3) * lh, 6 + rnd(i + 5) * 10, 4 + rnd(i + 7) * 6, 'rgba(120,80,20,0.22)'); }
    if (o.label !== true) txt(o.label, 0, ly + lh * 0.55, h * 0.085, COL.ink, { w: 700 });
    if (o.label === true || o.orn) { ctx.strokeStyle = COL.ink; ctx.lineWidth = Math.max(1, h * 0.006); for (const k of [0.25, 0.8]) { ctx.beginPath(); ctx.moveTo(-lw * 0.3, ly + lh * k); ctx.lineTo(lw * 0.3, ly + lh * k); ctx.stroke(); } }
    ctx.restore();
  }
  if (o.dust) for (let i = 0; i < 40; i++) ellipse((rnd(i) - 0.5) * w * 0.9, -rnd(i + 11) * h * 0.95, 1.5 + rnd(i + 2) * 2.5, 1.5 + rnd(i + 2) * 2, 'rgba(220,205,180,0.45)');
  ctx.restore();
}
function labelOn(ctx_, txt_) { }
// taça
function wglass(x, yb, s, fill = 0.5, o = {}) {
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1; ctx.translate(x, yb); if (o.rot) ctx.rotate(o.rot);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(2, s * 0.035);
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.28, s * 0.07, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.45); ctx.stroke();
  const bowl = () => { ctx.beginPath(); ctx.moveTo(-s * 0.3, -s); ctx.bezierCurveTo(-s * 0.34, -s * 0.55, -s * 0.1, -s * 0.45, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.1, -s * 0.45, s * 0.34, -s * 0.55, s * 0.3, -s); };
  if (fill > 0) { ctx.save(); bowl(); ctx.closePath(); ctx.clip(); ctx.fillStyle = '#8e1230'; ctx.fillRect(-s, -s * (0.45 + 0.5 * fill), 2 * s, s); ctx.restore(); }
  bowl(); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
// boneco genérico (manequim sem rosto). Retorna posições das mãos.
function puppet(x, yb, s, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return {};
  const body = o.col || '#c9b8a6', skin = o.skin || '#e2d3c3';
  ctx.save(); ctx.globalAlpha *= a;
  const sh = [x - s * 0.2, yb - s * 0.72], sh2 = [x + s * 0.2, yb - s * 0.72];
  const arm = (p, tgt, ang) => {
    let hx, hy; const L = s * 0.42;
    if (tgt) { const dx = tgt[0] - p[0], dy = tgt[1] - p[1], d = Math.hypot(dx, dy), k = Math.min(1, L / d); hx = p[0] + dx * k; hy = p[1] + dy * k; }
    else { hx = p[0] + Math.sin(ang || 0) * L; hy = p[1] + Math.cos(ang || 0) * L; }
    ctx.strokeStyle = shade(body, -0.15); ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, s * 0.06, 0, 7); ctx.fillStyle = skin; ctx.fill(); return [hx, hy];
  };
  // pernas
  ctx.fillStyle = shade(body, -0.3); rrect(x - s * 0.17, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill(); rrect(x + s * 0.03, yb - s * 0.36, s * 0.14, s * 0.36, s * 0.05); ctx.fill();
  const back = [];
  const hl = arm(sh, o.handL, o.angL ?? -0.15), hr = o.front ? null : arm(sh2, o.handR, o.angR ?? 0.15);
  // tronco
  rrect(x - s * 0.24, yb - s * 0.8, s * 0.48, s * 0.48, s * 0.12);
  const g = ctx.createLinearGradient(x - s * 0.24, 0, x + s * 0.24, 0); g.addColorStop(0, shade(body, 0.12)); g.addColorStop(1, shade(body, -0.2)); ctx.fillStyle = g; ctx.fill();
  if (o.tie) { ctx.fillStyle = o.tie; ctx.beginPath(); ctx.moveTo(x - s * 0.035, yb - s * 0.78); ctx.lineTo(x + s * 0.035, yb - s * 0.78); ctx.lineTo(x + s * 0.05, yb - s * 0.52); ctx.lineTo(x, yb - s * 0.46); ctx.lineTo(x - s * 0.05, yb - s * 0.52); ctx.closePath(); ctx.fill(); }
  // pescoço e cabeça (sem rosto)
  ctx.fillStyle = skin; ctx.fillRect(x - s * 0.05, yb - s * 0.86, s * 0.1, s * 0.08);
  const hg = ctx.createRadialGradient(x - s * 0.05, yb - s * 1.0, s * 0.02, x, yb - s * 0.96, s * 0.16); hg.addColorStop(0, shade(skin, 0.2)); hg.addColorStop(1, shade(skin, -0.15));
  ctx.beginPath(); ctx.arc(x, yb - s * 0.97, s * 0.14, 0, 7); ctx.fillStyle = hg; ctx.fill();
  let hr2 = hr; if (o.front) hr2 = arm(sh2, o.handR, o.angR ?? 0.15);
  if (o.ring) { ctx.beginPath(); ctx.arc(x, yb - s * 0.6, s * 0.62, 0, 7); ctx.strokeStyle = rgba(COL.accent, o.ring); ctx.lineWidth = 4; ctx.stroke(); }
  ctx.restore();
  return { hl, hr: hr2, head: [x, yb - s * 0.97] };
}
// caixinha de vinho (pseudo-3D, pode girar)
function carton(x, y, s, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const w = s * 0.62, h = s, d = s * 0.28;
  ctx.fillStyle = '#b9a27a'; ctx.beginPath(); ctx.moveTo(w / 2, -h / 2); ctx.lineTo(w / 2 + d, -h / 2 - d * 0.55); ctx.lineTo(w / 2 + d, h / 2 - d * 0.55); ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e6d9bd'; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-w / 2 + d, -h / 2 - d * 0.55); ctx.lineTo(w / 2 + d, -h / 2 - d * 0.55); ctx.lineTo(w / 2, -h / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#efe4cc'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#7a1630'; ctx.fillRect(-w / 2, -h * 0.05, w, h * 0.3);
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-w * 0.1 + (i % 3) * w * 0.1, -h * 0.28 + Math.floor(i / 3) * w * 0.1, w * 0.07, 0, 7); ctx.fillStyle = '#6a2a8a'; ctx.fill(); }
  txt('VINHO', 0, h * 0.1, s * 0.13, '#fff', { w: 900 });
  ctx.fillStyle = '#333'; ctx.fillRect(-w * 0.1, h / 2 - 2, w * 0.2, s * 0.07);
  ctx.restore();
}
function funnel(x, y, s) { // y = ponta
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(-s * 0.08, 0); ctx.lineTo(-s * 0.08, -s * 0.35); ctx.lineTo(-s * 0.5, -s * 0.9); ctx.lineTo(s * 0.5, -s * 0.9); ctx.lineTo(s * 0.08, -s * 0.35); ctx.lineTo(s * 0.08, 0); ctx.closePath();
  const g = ctx.createLinearGradient(-s / 2, 0, s / 2, 0); g.addColorStop(0, '#8d97a3'); g.addColorStop(0.4, '#dde3ea'); g.addColorStop(1, '#6b7480'); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -s * 0.9, s * 0.5, s * 0.08, 0, 0, 7); ctx.fillStyle = '#4a525c'; ctx.fill();
  ctx.restore();
}
function stream(x0, y0, x1, y1, a = 1, w = 10) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#8e1230'; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.1, x1, y1); ctx.stroke(); ctx.restore();
}
function priceTag(x, y, s, text, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(0.12 + Math.sin(Date.now ? 0 : 0) * 0);
  const w = measure(text, s, 900) + s * 1.1;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.5, -s * 0.7); ctx.lineTo(w, -s * 0.7); ctx.lineTo(w, s * 0.7); ctx.lineTo(s * 0.5, s * 0.7); ctx.closePath();
  ctx.fillStyle = COL.accent; ctx.fill(); ctx.beginPath(); ctx.arc(s * 0.45, 0, s * 0.13, 0, 7); ctx.fillStyle = '#2a0a12'; ctx.fill();
  txt(text, s * 0.65 + (w - s * 0.65) / 2, 2, s, '#2a0a12', { w: 900 });
  ctx.restore();
}
function stampTxt(text, x, y, rot, size, col, u, a = 1) {
  if (u <= 0 || a <= 0) return;
  const s = lerp(1.9, 1, eo(clamp(u)));
  ctx.save(); ctx.globalAlpha *= clamp(u * 3) * a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const w = measure(text, size, 900) + size * 1.1, h = size * 1.7;
  rrect(-w / 2, -h / 2, w, h, 14); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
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
function spot(x, y0, y1, w, a) { // cone de luz
  if (a <= 0) return;
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(255,230,170,${0.0})`); g.addColorStop(1, `rgba(255,230,170,${0.18 * a})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 30, y0); ctx.lineTo(x + 30, y0); ctx.lineTo(x + w, y1); ctx.lineTo(x - w, y1); ctx.closePath(); ctx.fill();
  ellipse(x, y1, w, w * 0.25, `rgba(255,230,170,${0.16 * a})`);
}
function paddle(x, y, s, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + s * 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, s * 0.42, 0, 7); ctx.fillStyle = COL.accent; ctx.fill(); ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#2a0a12'; ctx.beginPath(); ctx.moveTo(x, y - s * 0.22); ctx.lineTo(x + s * 0.18, y + s * 0.02); ctx.lineTo(x - s * 0.18, y + s * 0.02); ctx.closePath(); ctx.fill(); ctx.fillRect(x - s * 0.06, y, s * 0.12, s * 0.2);
  ctx.restore();
}
function bubble(x, y, w, h, a, draw) { // balão de pensamento
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); const s = eback(clamp(a)); ctx.scale(s, s);
  rrect(-w / 2, -h / 2, w, h, 30); ctx.fillStyle = 'rgba(250,244,232,0.96)'; ctx.fill();
  ctx.beginPath(); ctx.arc(-w * 0.25, h / 2 + 18, 13, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-w * 0.32, h / 2 + 44, 8, 0, 7); ctx.fill();
  draw(); ctx.restore();
}
function check(x, y, s, col, lw) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore(); }

/* ---------- mesas isométricas ---------- */
function counter(x, y, w, d, h, o = {}) {
  box(x, y, 0, w, d, h - 0.3, o.base || COL.wood, { edgeCol: 'rgba(255,255,255,0.12)' });
  box(x - 0.1, y - 0.1, h - 0.3, w + 0.2, d + 0.2, 0.3, o.top || COL.marble, { edgeCol: 'rgba(255,255,255,0.3)' });
}

/* ================= CENA 1: tutorial sarcástico ================= */
const K1 = { bx: 6.2, by: 1.5 };
function kitchen1(t) {
  camOn(4.6, 1.5, 3, 1.15, 800);
  worldT();
  // parede/armário no fundo
  box(-1, -2.2, 0, 11, 0.4, 7.5, '#3a1420', { edgeCol: 'rgba(255,255,255,0.08)' });
  for (let i = 0; i < 3; i++) box(0.2 + i * 3.2, -1.8, 4.8, 2.8, 0.6, 1.6, '#4c1c2a', { edgeCol: 'rgba(255,255,255,0.12)' });
  screenT();
  const tc = T('c_caixa'), p1 = VOP('c_garrafa', 0), p2 = VOP('c_garrafa', 1);
  const bp = S(K1.bx, K1.by, 3);
  // carton: aparece no balcão, sobe e vira em cima do funil
  const cIn = eback(clamp(seg(t, tc, tc + 0.45)));
  const lift = eio(seg(t, tc + 0.6, tc + 1.4)), tilt = eio(seg(t, tc + 1.2, tc + 1.7)) * (1 - eio(seg(t, p1 + 0.6, p1 + 1.1)));
  const back = eio(seg(t, p1 + 0.9, p1 + 1.5));
  const c0 = S(2.6, K1.by, 3), c1 = [bp[0] - 120, bp[1] - 380];
  const cx = lerp(lerp(c0[0], c1[0], lift), c0[0], back), cy = lerp(lerp(c0[1] - 60, c1[1], lift), c0[1] - 60, back);
  const pour = tilt > 0.8 && t < p1 + 0.6;
  // boneco atrás do balcão
  const lab = eio(seg(t, p2 - 0.3, p2 + 0.5));
  const lh = [lerp(bp[0] - 260, bp[0], lab), lerp(bp[1] - 250, bp[1] - 120, lab)];
  puppet(S(2.6, -0.9, 0)[0], S(2.6, -0.9, 0)[1], 330, { col: '#8a6f5c', handR: cIn > 0 ? [cx - 40, cy + 20] : null, angR: 0.2, handL: t > p2 - 0.6 ? lh : null, angL: -0.2 });
  worldT(); counter(0, 0, 9, 3, 3); screenT();
  if (cIn > 0) { ctx.save(); ctx.translate(cx, cy); ctx.scale(cIn, cIn); carton(0, 0, 150, -1.9 * tilt); ctx.restore(); }
  // garrafa + funil
  const fill = eio(seg(t, tc + 1.6, p1 + 0.6));
  bottle(bp[0], bp[1], 290, { empty: true, fill, dust: true, foil: false, label: t > p2 + 0.4 ? '1945' : null, labelCol: '#d9c48a', aged: true, labelA: eo(seg(t, p2 + 0.3, p2 + 0.6)) });
  const fa = 1 - seg(t, p1 + 0.8, p1 + 1.2);
  if (fa > 0) { ctx.save(); ctx.globalAlpha = fa; funnel(bp[0], bp[1] - 270, 120); ctx.restore(); }
  if (pour) { const [sx, sy] = [cx - 95 * Math.cos(-1.9) * 0 - 70, cy + 20]; stream(sx, sy, bp[0], bp[1] - 340, 1, 12); }
  // rótulo voando na mão
  if (t > p2 - 0.6 && t < p2 + 0.45) { ctx.save(); ctx.translate(lh[0], lh[1]); ctx.rotate(-0.2 * (1 - lab)); ctx.fillStyle = '#d9c48a'; ctx.fillRect(-38, -24, 76, 48); txt('1945', 0, 2, 22, COL.ink, { w: 700 }); ctx.restore(); }
  return bp;
}
function scene1(t) {
  const bp = kitchen1(t);
  // badge TUTORIAL
  const ba = eo(seg(t, 0.2, 0.7));
  if (ba > 0) { ctx.save(); ctx.globalAlpha = ba; const x = 480, y = 340; rrect(x - 150, y - 34, 300, 68, 34); ctx.fillStyle = 'rgba(26,6,12,0.9)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = COL.accent; ctx.beginPath(); ctx.moveTo(x - 112, y - 15); ctx.lineTo(x - 86, y); ctx.lineTo(x - 112, y + 15); ctx.closePath(); ctx.fill(); txt('TUTORIAL', x + 18, y + 2, 34, '#fff', { w: 900, ls: 3 }); ctx.restore(); }
  priceTag(bp[0] + 30, bp[1] - 230, 34, 'R$ 10 mil', eo(seg(t, VOP('c_como', 1) - 0.1, VOP('c_como', 1) + 0.4)));
  const fu = seg(t, T('c_facil'), T('c_facil') + 0.4);
  stampTxt('FÁCIL.', 330, 470, -0.08, 64, COL.accent, fu, 1 - seg(t, T('c_caixa') + 0.3, T('c_caixa') + 0.7));
  sparkles(330, 470, 150, t, fu * (1 - seg(t, T('c_caixa'), T('c_caixa') + 0.5)));
}

/* ================= CENA 2: congela, vai pro leilão ================= */
function auction(t, o = {}) {
  camOn(4, 2, 1.5, 0.95, 640);
  worldT();
  box(-4, -3, -0.3, 16, 12, 0.3, '#2a0b14', { edgeCol: 'rgba(255,255,255,0.06)' });
  // cortina de fundo
  box(-4, -3, 0, 16, 0.3, 9, '#5a0f22', { edgeCol: 'rgba(255,255,255,0.06)' });
  face('L', -4, -2.7, 9, () => { for (let i = 0; i < 32; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.04)'; ctx.fillRect(i * 0.5, 0, 0.5, 9); } });
  // púlpito do leiloeiro
  screenT();
  const lp = S(0.5, 0.2, 0);
  const gav = o.gavel ? Math.max(0, Math.sin(t * 7)) : 0;
  puppet(lp[0], lp[1] - 10, 260, { col: '#1d1e26', handR: [lp[0] + 70, lp[1] - 190 - gav * 30], tie: COL.accent });
  worldT(); box(-0.4, 0.6, 0, 1.8, 1.2, 2.4, '#3d1a10'); face('L', -0.4, 1.8, 2.4, () => { ctx.fillStyle = COL.accent; ctx.fillRect(0.2, 0.3, 1.4, 0.08); });
  // mesa de veludo com a garrafa
  counter(3, 1.2, 3, 2.2, 2.4, { base: '#4a0d1c', top: COL.velvet });
  screenT();
  const bp = S(4.5, 2.3, 2.4);
  spot(bp[0], 200, bp[1] + 10, 130, 1);
  bottle(bp[0], bp[1], 250, { dust: true, foil: '#4a0d1c', label: '1945', labelCol: '#d9c48a', aged: true, alpha: o.bottleA ?? 1 });
  if (o.ring) { ctx.save(); ctx.globalAlpha = o.ring; ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(bp[0], bp[1] - 125, 80, 150, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  return bp;
}
function bidders(t, t0, a) { // fila da frente, de costas, levantando plaquinhas
  if (a <= 0) return;
  const cols = ['#3a3d52', '#4b2a3a', '#2f4a44', '#5a4a3a'];
  for (let i = 0; i < 4; i++) {
    const x = 150 + i * 190, yb = 1200, up = t > t0 ? Math.max(0, Math.sin((t - t0) * 2.2 - i * 1.3)) : 0;
    const hand = [x + 50, 930 - up * 110];
    ctx.save(); ctx.globalAlpha *= a;
    puppet(x, yb, 270, { col: cols[i], handR: up > 0.05 ? hand : null, angR: 0.2 });
    if (up > 0.05) paddle(hand[0], hand[1] - 30, 70, clamp(up * 3));
    ctx.restore();
  }
}
function scene2(t) {
  const tf = T('c_homem'), x = eio(seg(t, tf - 0.2, tf + 0.6));
  if (x < 1) { // congela
    ctx.save(); ctx.globalAlpha = 1 - x; ctx.filter = 'grayscale(0.85) brightness(0.8)'; kitchen1(11.8); ctx.filter = 'none'; screenT();
    const pa = eo(seg(t, 12.0, 12.25));
    ctx.globalAlpha *= pa; ctx.fillStyle = '#fff'; rrect(420, 400, 40, 120, 8); ctx.fill(); rrect(500, 400, 40, 120, 8); ctx.fill();
    ctx.restore();
  }
  if (x > 0) {
    ctx.save(); ctx.globalAlpha = x;
    auction(t, { gavel: t > VOP('c_milhoes', 0), ring: eo(seg(t, T('c_nome') + 0.2, T('c_nome') + 0.6)) * 0 });
    bidders(t, VOP('c_homem', 0) + 0.8, 1);
    const ma = eo(seg(t, VOP('c_milhoes', 0) + 0.2, VOP('c_milhoes', 0) + 0.7));
    pill(['milhões de dólares', 'em vinho falso'], 480, 440, { alpha: ma * (1 - seg(t, T('c_nome') - 0.3, T('c_nome'))), pop: eback(ma), size: 46, tail: false, col: COL.accent });
    const na = eo(seg(t, T('c_nome') + 0.1, T('c_nome') + 0.6));
    if (na > 0) {
      ctx.save(); ctx.globalAlpha *= na; const s = eback(na); ctx.translate(480, 440); ctx.scale(s, s);
      rrect(-250, -62, 500, 124, 16); ctx.fillStyle = 'rgba(26,6,12,0.94)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3; ctx.stroke();
      txt('Rudy Kurniawan', 0, -8, 50, '#fff', { w: 900 }); txt('o vendedor', 0, 36, 26, COL.muted, { w: 600 });
      ctx.restore();
    }
    ctx.restore();
  }
}

/* ================= CENA 3: jantares ================= */
const DIN = [[1.2, '#4b2a3a'], [3.6, COL.suit], [6.0, '#2f4a44']];
function scene3(t) {
  camOn(3.8, 1.2, 2.4, 1.1, 760);
  screenT();
  const sip = eio(seg(t, VOP('c_gole', 0) + 0.2, VOP('c_gole', 0) + 0.9)) * (1 - eio(seg(t, VOP('c_gole', 1) + 0.6, VOP('c_gole', 1) + 1.2)));
  const toast = eio(seg(t, 22.4, 23.2)) * (1 - eio(seg(t, 25.0, 25.8)));
  const hands = [];
  DIN.forEach(([x, c], i) => {
    const p = S(x + 0.6, -1.0, 0), g = S(x + 0.6, 0.5, 2.6);
    let hand = [lerp(p[0] + 40, 480 + (i - 1) * 46, toast), lerp(p[1] - 190, 520, toast)];
    if (i === 1 && sip > 0) hand = [lerp(hand[0], p[0] + 10, sip), lerp(hand[1], p[1] - 300, sip)];
    const r = puppet(p[0], p[1], 340, { col: c, tie: i === 1 ? COL.accent : null, handR: hand, ring: i === 1 ? eo(seg(t, VOP('c_anos', 1), VOP('c_anos', 1) + 0.5)) * (1 - seg(t, T('c_jantares') - 0.3, T('c_jantares'))) : 0 });
    hands.push(r.hr);
  });
  worldT();
  box(0, 0, 0, 8.6, 2.8, 2.3, '#e8e0d2', { edgeCol: 'rgba(255,255,255,0.3)' });
  box(-0.1, -0.1, 2.3, 8.8, 3.0, 0.15, '#f4efe6', { edgeCol: 'rgba(255,255,255,0.4)' });
  screenT();
  // taças nas mãos
  hands.forEach((h, i) => { if (h) wglass(h[0], h[1] + 30, 70, 0.5, { rot: i === 1 ? -0.5 * sip : 0 }); });
  if (toast > 0.9) { ctx.save(); ctx.globalAlpha = seg(t, 23.1, 23.3) * (1 - seg(t, 23.8, 24.3)); sparkles(480, 480, 70, t, 1); ctx.restore(); }
  // garrafas abrindo em sequência
  const j0 = VOP('c_jantares', 1) - 0.3;
  for (let i = 0; i < 5; i++) {
    const p = S(1.0 + i * 1.6, 2.0, 2.45), op = seg(t, j0 + i * 0.45, j0 + i * 0.45 + 0.4);
    const ap = eback(clamp(seg(t, j0 - 0.8 + i * 0.15, j0 - 0.4 + i * 0.15)));
    if (ap <= 0) continue;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(ap, ap);
    bottle(0, 0, 190, { foil: op > 0 ? false : '#5c0c1e', cork: op > 0 && op < 1, corkUp: op * 2, label: true, labelCol: '#e9dcb6', dust: true, aged: true });
    if (op > 0 && op < 1) { ctx.save(); ctx.globalAlpha = 1 - op; ctx.fillStyle = '#c9a26b'; ctx.fillRect(-8, -190 - op * 120, 16, 18); ctx.restore(); }
    ctx.restore();
  }
  const aa = eo(seg(t, T('c_anos'), T('c_anos') + 0.5));
  pill('anos 2000', 480, 350, { alpha: aa * (1 - seg(t, VOP('c_anos', 1) - 0.3, VOP('c_anos', 1))), pop: eback(aa), size: 42, tail: false, col: COL.accent });
  const ca = eo(seg(t, VOP('c_anos', 1), VOP('c_anos', 1) + 0.5)) * (1 - seg(t, T('c_jantares') - 0.3, T('c_jantares')));
  { const h = S(4.2, -1.0, 0); pill(['um dos maiores', 'colecionadores do mundo'], h[0], h[1] - 380, { alpha: ca, pop: eback(ca), size: 34, subSize: 30, col: '#fff', subCol: COL.accent }); }
  const ga = eo(seg(t, VOP('c_gole', 1) - 0.1, VOP('c_gole', 1) + 0.4));
  { const h = S(4.2, -1.0, 0);
    bubble(h[0] + 170, h[1] - 400, 220, 110, ga, () => { txt('safra', -22, 2, 34, '#2a0a12', { w: 800 }); check(62, 0, 18, '#2c9a5a', 9); }); }
}

/* ================= CENA 4: a cozinha ================= */
const K4 = { cheap: [1.0, 2.0], jug: 3.6, fancy: [5.4, 6.6, 7.8] };
function scene4(t) {
  const tL = T('c_leilao'), conv = eio(seg(t, tL - 0.2, tL + 1.6));
  camOn(4.4, 1.5, 3, 1.0, 780);
  worldT();
  box(-4, -2.2, 0, 13.5, 0.4, 7.5, '#3a1420', { edgeCol: 'rgba(255,255,255,0.08)' });
  // prateleiras cheias de garrafas no fundo
  for (let r = 0; r < 2; r++) box(-3.5, -1.8, 4.2 + r * 1.6, 12.5, 0.7, 0.15, '#6b4630');
  screenT();
  for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const p = S(-3.2 + i * 0.82, -1.45, 4.35 + r * 1.6); bottle(p[0], p[1], 66, { glass: i % 3 ? COL.glass : '#3a2a1a', foil: i % 2 ? '#5c0c1e' : '#222', label: i % 4 !== 1, labelCol: '#e6d3a0' }); }
  worldT();
  // esteira saindo pra esquerda (até o leilão)
  box(-5.5, 1.0, 0, 5.4, 1.0, 2.4, '#2a2d36', { edgeCol: 'rgba(255,255,255,0.12)' });
  face('T', -5.5, 1.0, 2.4, () => { ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 0.05; for (let i = 0; i < 12; i++) { const u = ((i * 0.5 - t * 1.2 * (conv > 0 ? 1 : 0)) % 6 + 6) % 6; ctx.beginPath(); ctx.moveTo(u, 0.05); ctx.lineTo(u, 0.95); ctx.stroke(); } });
  counter(0, 0, 9, 3, 3);
  screenT();
  const m0 = T('c_misturava'), s0 = T('c_sabor'), v0 = T('c_vazias'), r0 = T('c_rolha'), r1 = VOP('c_rolha', 1);
  // pilha de rótulos e saco de rolhas
  { const p = S(8.0, 0.5, 3); for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#e6d3a0' : '#efe0b8'; ctx.save(); ctx.translate(p[0] + 40, p[1] - 8 - i * 7); ctx.rotate((rnd(i) - 0.5) * 0.15); ctx.fillRect(-45, -6, 90, 12); ctx.restore(); }
    const q = S(1.0, 0.4, 3); ctx.fillStyle = '#b89a6a'; ctx.beginPath(); ctx.moveTo(q[0] - 50, q[1]); ctx.quadraticCurveTo(q[0] - 60, q[1] - 90, q[0] - 20, q[1] - 100); ctx.lineTo(q[0] + 20, q[1] - 100); ctx.quadraticCurveTo(q[0] + 60, q[1] - 90, q[0] + 50, q[1]); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#c9a26b'; ctx.fillRect(q[0] - 28 + (i % 3) * 18, q[1] - 112 - Math.floor(i / 3) * 10, 14, 18); } }
  // garrafas baratas despejando na jarra
  const jp = S(K4.jug, 1.5, 3), jf = eio(seg(t, m0 + 0.4, VOP('c_misturava', 0) + 2.4)) * (1 - 0.7 * eio(seg(t, v0 + 0.5, VOP('c_vazias', 1) + 1.2)));
  K4.cheap.forEach((x, i) => {
    const p = S(x, 1.6, 3), u = eio(seg(t, m0 + 0.2 + i * 0.3, m0 + 0.8 + i * 0.3)) * (1 - eio(seg(t, s0 - 0.3, s0 + 0.2)));
    const bx = lerp(p[0], jp[0] - 70 + i * 30, u), by = lerp(p[1], jp[1] - 190 - i * 20, u);
    bottle(bx, by, 170, { rot: -2.0 * u * (i ? -1 : 1) * -1, glass: '#3d5a3a', foil: '#444', label: true, labelCol: '#cfd6c4' });
    if (u > 0.9) stream(bx + (i ? -60 : 60) * 0 + 60 * Math.sin(2.0 * u) * 1.2, by - 10, jp[0], jp[1] - 120, 1, 8);
  });
  // jarra
  { ctx.save(); ctx.translate(jp[0], jp[1]); ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-58, -120); ctx.lineTo(58, -120); ctx.lineTo(50, 0); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#7a0f26'; ctx.fillRect(-60, -120 * jf, 120, 120 * jf); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(62, -60, 28, -1.3, 1.3); ctx.stroke(); ctx.restore(); }
  // taças de teste
  for (let i = 0; i < 3; i++) { const p = S(4.8 + i * 0.5, 2.6, 3); wglass(p[0], p[1], 64, eio(seg(t, s0 + 0.2 + i * 0.3, s0 + 0.6 + i * 0.3)) * 0.6); }
  // garrafas caras vazias enchendo, rolha, rótulo; depois a esteira
  K4.fancy.forEach((x, i) => {
    const f = eio(seg(t, v0 + 0.4 + i * 0.55, v0 + 0.9 + i * 0.55));
    const ck = seg(t, r0 + 0.1 + i * 0.25, r0 + 0.4 + i * 0.25), lb = seg(t, r1 + i * 0.25, r1 + 0.3 + i * 0.25);
    const ap = eback(clamp(seg(t, v0 - 0.3 + i * 0.1, v0 + 0.1 + i * 0.1)));
    if (ap <= 0) return;
    // na esteira: anda pra esquerda (−x)
    const cx = x - conv * (x + 3.6 + i * 0.1), onBelt = conv > 0;
    const p = onBelt ? S(Math.max(cx, -5.2), 1.5, conv > 0.05 && cx < 0 ? 2.4 : 3) : S(x, 1.4, 3);
    if (onBelt && cx < -5.0) return;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(ap, ap);
    bottle(0, 0, 190, { empty: true, fill: f * 0.85, foil: lb > 0.5 ? '#5c0c1e' : false, cork: ck > 0, label: lb > 0 ? true : null, labelA: lb, fancy: true, labelCol: '#efe0b8', dust: lb > 0.5 });
    if (ck > 0 && ck < 1) { ctx.fillStyle = '#c9a26b'; ctx.fillRect(-8, -190 - (1 - eo(ck)) * 60, 16, 18); }
    ctx.restore();
    if (f > 0 && f < 1) { const jj = S(K4.jug, 1.5, 3); stream(jj[0] + 60, jj[1] - 120, p[0], p[1] - 200, 1, 8); }
  });
  // balão: sabor parecido com o de um vinho raro
  const sa = eo(seg(t, VOP('c_sabor', 1) - 0.2, VOP('c_sabor', 1) + 0.3)) * (1 - seg(t, v0 - 0.2, v0 + 0.2));
  if (sa > 0) { ctx.save(); ctx.globalAlpha = sa; const x = 480, y = 400, s = eback(sa); ctx.translate(x, y); ctx.scale(s, s);
    rrect(-200, -95, 400, 190, 30); ctx.fillStyle = 'rgba(250,244,232,0.96)'; ctx.fill();
    wglass(-100, 60, 110, 0.6); txt('≈', 0, 0, 80, '#2a0a12', { w: 900 }); bottle(100, 75, 140, { label: true, fancy: true, labelCol: '#efe0b8', dust: true }); ctx.restore(); }
  const ta = eo(seg(t, T('c_misturava') + 0.4, T('c_misturava') + 0.9)) * (1 - seg(t, s0 - 0.3, s0));
  pill('vinhos mais baratos', S(1.5, 1.6, 3)[0], S(1.5, 1.6, 3)[1] - 230, { alpha: ta, size: 34, tail: false });
  const ra = eo(seg(t, r1, r1 + 0.4)) * (1 - seg(t, tL - 0.2, tL));
  pill('rótulo falso', S(6.6, 1.4, 3)[0], S(6.6, 1.4, 3)[1] - 240, { alpha: ra, pop: eback(ra), size: 38, col: COL.red });
  const la = eo(seg(t, tL + 0.2, tL + 0.7));
  { const p = S(-5.0, 1.5, 2.4); pill('LEILÃO', p[0] + 20, p[1] - 140, { alpha: la, pop: eback(la), size: 44, col: COL.accent }); }
}

/* ================= CENA 5: o erro ================= */
const TL = { x0: 110, x1: 850, y0: 1940, y1: 1995 };
const yx = y => TL.x0 + (y - TL.y0) / (TL.y1 - TL.y0) * (TL.x1 - TL.x0);
function catalog(x, y, s, t, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  rrect(-300, -250, 600, 500, 14); ctx.fillStyle = '#f5eedf'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.stroke();
  txt('CATÁLOGO DE LEILÃO', 0, -200, 30, '#2a0a12', { w: 900, ls: 2 });
  txt('Nova York · 2008', 0, -155, 30, '#7a0f26', { w: 800 });
  ctx.fillStyle = 'rgba(42,10,18,0.25)'; ctx.fillRect(-250, -125, 500, 3);
  const la = eo(seg(t, T('c_safras') - 0.1, T('c_safras') + 0.4));
  [['1945', -130], ['1971', 130]].forEach(([y, xx], i) => {
    bottle(xx, 150, 230, { label: y, labelCol: '#d9c48a', aged: true, dust: true, foil: '#4a0d1c' });
    ctx.save(); ctx.globalAlpha *= clamp(la * 2 - i * 0.5); txt('safra ' + y, xx, 200, 32, '#2a0a12', { w: 800 }); ctx.restore();
  });
  txt('vinho francês', 0, 238, 24, '#7a5a40', { w: 700 });
  ctx.restore();
}
function plane(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#e8e3dc';
  rrect(-s, -s * 0.14, 2 * s, s * 0.28, s * 0.14); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s * 0.1, 0); ctx.lineTo(-s * 0.45, s * 0.6); ctx.lineTo(-s * 0.25, s * 0.6); ctx.lineTo(s * 0.3, 0); ctx.closePath(); ctx.fillStyle = '#c9c2b8'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s * 0.85, -s * 0.1); ctx.lineTo(-s * 1.0, -s * 0.5); ctx.lineTo(-s * 0.75, -s * 0.5); ctx.lineTo(-s * 0.55, -s * 0.1); ctx.closePath(); ctx.fillStyle = COL.accent; ctx.fill();
  ctx.fillStyle = '#4a6a8a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-s * 0.4 + i * s * 0.2, -s * 0.03, s * 0.04, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(s, 0); ctx.quadraticCurveTo(s * 1.15, -s * 0.05, s, -s * 0.14); ctx.fillStyle = '#e8e3dc'; ctx.fill();
  ctx.restore();
}
function scene5(t) {
  const tp = T('c_problema'), td = T('c_dono');
  const xA = eio(seg(t, tp - 0.3, tp + 0.5)), xB = eio(seg(t, td - 0.3, td + 0.5));
  // A: catálogo
  if (xA < 1) catalog(480, 700, lerp(0.85, 1, eo(seg(t, 56, 56.8))), t, (1 - xA) * eo(seg(t, 56, 56.5)));
  // B: linha do tempo
  if (xA > 0 && xB < 1) {
    ctx.save(); ctx.globalAlpha = xA * (1 - xB);
    const y = 760;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(TL.x0, y); ctx.lineTo(TL.x1, y); ctx.stroke();
    const ex = eio(seg(t, VOP('c_problema', 1) - 0.1, VOP('c_problema', 1) + 0.8));
    // a partir de 1982: o vinho existe
    ctx.fillStyle = COL.accent; ctx.fillRect(yx(1982), y - 9, (TL.x1 - yx(1982)) * ex, 18);
    ctx.save(); ctx.globalAlpha *= ex; txt('o vinho existe', (yx(1982) + TL.x1) / 2, y + 60, 32, COL.accent, { w: 800 }); txt('a partir daqui', (yx(1982) + TL.x1) / 2, y + 98, 28, COL.muted, { w: 600 }); ctx.restore();
    for (const [yr, col, lab] of [[1945, '#fff', 1], [1971, '#fff', 1], [1982, COL.accent, ex]]) {
      ctx.save(); ctx.globalAlpha *= lab; const x = yx(yr);
      ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fillStyle = col; ctx.fill();
      txt(String(yr), x, y - 50, 44, col, { w: 900 }); ctx.restore();
    }
    // garrafas do leilão em cima de 1945 e 1971
    for (const yr of [1945, 1971]) bottle(yx(yr), y - 90, 170, { label: String(yr), labelCol: '#d9c48a', aged: true, foil: '#4a0d1c' });
    const xa = seg(t, VOP('c_problema', 1) + 0.7, VOP('c_problema', 1) + 1.3), xb = seg(t, VOP('c_problema', 1) + 1.1, VOP('c_problema', 1) + 1.7);
    xmark(yx(1945), y - 175, 90, COL.red, 18, xa);
    xmark(yx(1971), y - 175, 60, COL.red, 13, xb);
    ctx.restore();
  }
  // C: o dono pega um avião e vai ao leilão
  if (xB > 0) {
    ctx.save(); ctx.globalAlpha = xB;
    camOn(4, 2, 1, 1, 780); worldT();
    box(-6, -3, -0.3, 18, 12, 0.3, '#2a0b14', { edgeCol: 'rgba(255,255,255,0.06)' });
    // prédio do leilão
    box(4, -1.5, 0, 5, 3.5, 5.2, '#d9cdb8');
    face('L', 4, 2.0, 5.2, () => { ctx.fillStyle = '#5a0f22'; ctx.fillRect(1.9, 3.0, 1.2, 2.2); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#f0e8d8'; ctx.fillRect(0.4 + i * 1.3, 0.9, 0.3, 3.8); } });
    faceText('L', 4, 2.0, 5.2, 'LEILÃO', 2.5, 0.45, 0.6, '#5a0f22', 900);
    screenT();
    const ld = eio(seg(t, td - 0.2, td + 1.4));
    const wk = eio(seg(t, T('c_aviao') - 0.2, VOP('c_aviao', 1) - 0.1));
    ctx.save(); ctx.globalAlpha *= 1 - seg(wk, 0.4, 0.8); plane(lerp(-200, 230, ld), lerp(380, 600, ld), 150); ctx.restore();
    const pa = S(lerp(-1.5, 5.5, wk), lerp(4.5, 2.4, wk), 0);
    if (t > td + 1.2) puppet(pa[0], pa[1], 230, { col: '#6c6f7c', alpha: 1 - seg(wk, 0.92, 1), angL: Math.sin(t * 8) * 0.3, angR: -Math.sin(t * 8) * 0.3 });
    const oa = eo(seg(t, td + 1.3, td + 1.8)) * (1 - seg(wk, 0.9, 1));
    pill('dono da vinícola', pa[0], pa[1] - 250, { alpha: oa, size: 34 });
    // garrafas retiradas do leilão
    const rm = seg(t, VOP('c_aviao', 1) + 0.3, VOP('c_aviao', 1) + 1.6);
    if (rm > 0) {
      const c = [260, 1000]; for (let i = 0; i < 3; i++) { const u = eo(clamp(rm * 2 - i * 0.3)); bottle(c[0] - 80 + i * 80, c[1] - u * 60, 130, { label: '1945', labelCol: '#d9c48a', aged: true, foil: '#4a0d1c', alpha: 1 - u * 0.6 }); }
      ctx.save(); ctx.globalAlpha = eo(rm); xmark(c[0], c[1] - 120, 110, COL.red, 14, rm); pill('fora do leilão', c[0], c[1] - 300, { size: 40, col: COL.red, tail: false }); ctx.restore();
    }
    ctx.restore();
  }
}

/* ================= CENA 6: a queda ================= */
function counterCard(x, y, label, val, a, pop) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(pop, pop);
  rrect(-360, -95, 720, 190, 24); ctx.fillStyle = 'rgba(26,6,12,0.95)'; ctx.fill(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.stroke();
  txt(val, 0, -10, 60, COL.accent, { w: 900 }); txt(label, 0, 58, 28, COL.muted, { w: 700 });
  ctx.restore();
}
function scene6(t) {
  const tc = T('c_condenada'), tp = T('c_pena');
  const xA = eio(seg(t, tc - 0.3, tc + 0.4)), xB = eio(seg(t, tp - 0.3, tp + 0.4));
  if (xA < 1) { // dossiê
    ctx.save(); ctx.globalAlpha = (1 - xA) * eo(seg(t, 76, 76.5));
    ctx.translate(480, 700); ctx.rotate(-0.06);
    ctx.fillStyle = '#c9a86a'; rrect(-260, -300, 200, 60, 12); ctx.fill();
    rrect(-280, -260, 560, 520, 16); ctx.fillStyle = '#d8bc84'; ctx.fill();
    ctx.fillStyle = '#f5eedf'; ctx.fillRect(-230, -210, 460, 420);
    ctx.fillStyle = 'rgba(42,10,18,0.35)'; for (let i = 0; i < 9; i++) ctx.fillRect(-190, -170 + i * 40, 380 - (i % 3) * 70, 8);
    ctx.fillStyle = '#7a0f26'; ctx.fillRect(-190, -40, 140, 140);
    bottle(-120, 90, 120, { label: '1945', labelCol: '#d9c48a', aged: true, foil: '#4a0d1c' });
    txt('INVESTIGAÇÃO', 60, -235, 30, '#2a0a12', { w: 900, ls: 2 });
    ctx.restore();
    stampTxt('FBI', 570, 820, -0.18, 86, COL.red, seg(t, VOP('c_fbi', 1) + 0.1, VOP('c_fbi', 1) + 0.4), 1 - xA);
  }
  if (xA > 0 && xB < 1) { // martelo
    ctx.save(); ctx.globalAlpha = xA * (1 - xB);
    camOn(0, 0, 0, 1, 820); worldT();
    box(-2.5, -1.5, 0, 5, 3, 0.8, '#4a2a18');
    box(-1.0, -0.6, 0.8, 2, 1.2, 0.5, '#6b4630');
    screenT();
    const hits = [tc + 0.4, VOP('c_condenada', 1), VOP('c_condenada', 2)];
    let ang = -0.9; for (const h of hits) { const u = seg(t, h - 0.25, h); const v = seg(t, h, h + 0.35); if (t > h - 0.25 && t < h + 0.35) ang = u < 1 ? lerp(-0.9, 0.05, eio(u)) : lerp(0.05, -0.9, eio(v)); }
    const pv = S(1.6, 0, 1.3);
    ctx.save(); ctx.translate(pv[0] + 140, pv[1] - 40); ctx.rotate(ang);
    ctx.fillStyle = '#7a4a28'; ctx.fillRect(-190, -10, 190, 20);
    rrect(-250, -48, 110, 96, 18); ctx.fillStyle = '#8a5530'; ctx.fill(); ctx.fillStyle = COL.accent; ctx.fillRect(-212, -48, 14, 96);
    ctx.restore();
    for (const h of hits) { const k = seg(t, h, h + 0.4); if (k > 0 && k < 1) { ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = COL.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(pv[0] - 70, pv[1] - 30, 60 + k * 120, 20 + k * 40, 0, 0, 7); ctx.stroke(); ctx.restore(); } }
    const pa = eo(seg(t, tc + 0.3, tc + 0.8));
    pill(['primeira pessoa condenada', 'por falsificar vinho'], 480, 440, { alpha: pa, pop: eback(pa), size: 42, subSize: 34, tail: false, col: '#fff', subCol: COL.accent });
    const fa = eo(seg(t, VOP('c_condenada', 1), VOP('c_condenada', 1) + 0.4));
    txt('tribunal federal dos EUA', 480, 560, 32, COL.muted, { w: 700, alpha: fa });
    ctx.restore();
  }
  if (xB > 0) { // contadores
    ctx.save(); ctx.globalAlpha = xB;
    const c1 = eio(seg(t, tp + 0.2, tp + 1.4)), c2 = eio(seg(t, VOP('c_pena', 2) - 0.2, VOP('c_pena', 2) + 1.2));
    const a2 = eo(seg(t, VOP('c_pena', 2) - 0.3, VOP('c_pena', 2) + 0.1));
    counterCard(480, 560, 'de prisão', `${Math.round(10 * c1)} ANOS`, 1, eback(clamp(xB)));
    counterCard(480, 830, 'devolvidos', `US$ ${(28.4 * c2).toFixed(1).replace('.', ',')} MILHÕES`.replace('US$ 28,4 MILHÕES', 'US$ 28,4 MILHÕES'), a2, eback(a2));
    ctx.restore();
  }
}

/* ================= CENA 7: errou na data ================= */
function scene7(t) {
  const z = eio(seg(t, 92, 93.6));
  const s = lerp(1.0, 2.1, z);
  ctx.save(); ctx.translate(480, 700); ctx.scale(s, s); ctx.translate(0, lerp(110, -30, z));
  bottle(0, 260, 520, { label: '1945', labelCol: '#d9c48a', aged: true, dust: true, foil: '#4a0d1c' });
  // risco vermelho no ano
  const rk = eio(seg(t, T('c_data') - 0.1, T('c_data') + 0.4));
  if (rk > 0) { ctx.strokeStyle = COL.red; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-60, 260 - 520 * 0.5 + 520 * 0.3 * 0.55 + 6); ctx.lineTo(-60 + 120 * rk, 260 - 520 * 0.5 + 520 * 0.3 * 0.55 - 10 * rk + 6); ctx.stroke(); }
  ctx.restore();
  const ea = eo(seg(t, VOP('c_ouseja', 1) - 0.2, VOP('c_ouseja', 1) + 0.3)) * (1 - seg(t, T('c_comenta') - 0.3, T('c_comenta')));
  pill('os maiores especialistas do mundo', 480, 360, { alpha: ea * (1 - seg(t, T('c_data') - 0.2, T('c_data'))), size: 36, tail: false });
  const da = eo(seg(t, T('c_data') + 0.2, T('c_data') + 0.6)) * (1 - seg(t, T('c_comenta') - 0.3, T('c_comenta')));
  pill('errou na data', 480, 360, { alpha: da, pop: eback(da), size: 48, tail: false, col: COL.red });
  const b = seg(t, T('c_comenta'), T('c_comenta') + 0.5);
  if (b > 0) {
    ctx.save(); ctx.translate(690, 420); const k = eback(b); ctx.scale(k, k);
    rrect(-150, -85, 300, 170, 40); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-130, 140); ctx.lineTo(-30, 80); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 12; ctx.beginPath(); ctx.arc(-60 + i * 60, -bob, 20, 0, 7); ctx.fillStyle = '#2a0a12'; ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- títulos ---------- */
const TITLES = [['A VIRADA', 's2'], ['QUEM ERA ELE', 's3'], ['COMO ELE FAZIA', 's4'], ['O ERRO', 's5'], ['A QUEDA', 's6']];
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
  // palco some antes da faixa da legenda e do título
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'destination-out';
  const mk = g.createLinearGradient(0, 0, 0, H); mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(150 / H, 'rgba(0,0,0,1)'); mk.addColorStop(290 / H, 'rgba(0,0,0,0)');
  mk.addColorStop(1100 / H, 'rgba(0,0,0,0)'); mk.addColorStop(1215 / H, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = mk; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  MAIN.save(); MAIN.globalAlpha = alpha; MAIN.translate(FX, FY); MAIN.scale(scale, scale); MAIN.translate(-FX, -FY); MAIN.drawImage(c, 0, 0); MAIN.restore();
}
const TR = 0.45;
function background() {
  const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 80, W * 0.45, H * 0.45, H * 0.85);
  g.addColorStop(0, '#3e1020'); g.addColorStop(0.55, '#240913'); g.addColorStop(1, '#0e0307');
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
  g.addColorStop(0, 'rgba(14,3,7,0)'); g.addColorStop(0.35, 'rgba(14,3,7,0.72)'); g.addColorStop(0.8, 'rgba(14,3,7,0.72)'); g.addColorStop(1, 'rgba(14,3,7,0)');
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
  g.addColorStop(0, 'rgba(14,3,7,0)'); g.addColorStop(0.4, 'rgba(14,3,7,0.5)'); g.addColorStop(1, 'rgba(14,3,7,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(14,3,7,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
