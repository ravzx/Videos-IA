'use strict';
/* ================================================================
   "Por que o Brasil usa uma tomada de 3 pinos?"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 100;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  accent: '#ffc933', text: '#f4f6f8', muted: '#a3adb8', red: '#ff5a5a', green: '#5fe39a', blue: '#4aa3ff',
  bg0: '#0b0e13', bg1: '#161c25', plate: '#eef1f4', hole: '#1a1d22', metal: '#c9d1d9', dark: '#0f1319',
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
  ctx.fillStyle = o.bg || 'rgba(4,24,30,0.9)'; ctx.fill();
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
   Cenas
   ================================================================ */
const FX = 480, FY = 740;   // centro do palco (área segura)

/* ---------- tomadas (vista de frente) ---------- */
function holeC(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = COL.hole; ctx.fill(); }
function slot(x, y, w, h, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); rrect(-w / 2, -h / 2, w, h, Math.min(w, h) / 2.5); ctx.fillStyle = COL.hole; ctx.fill(); ctx.restore();
}
// desenha uma tomada centrada em (cx,cy), placa de lado s
function socket(type, cx, cy, s, o = {}) {
  ctx.save(); ctx.translate(cx, cy);
  const plate = o.plate || COL.plate;
  if (o.depth !== false) { // espessura (falso 3D)
    rrect(-s / 2 + s * 0.035, -s / 2 + s * 0.05, s, s, s * 0.16); ctx.fillStyle = shade(plate, -0.45); ctx.fill();
  }
  rrect(-s / 2, -s / 2, s, s, s * 0.16);
  const g = ctx.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, shade(plate, 0.05)); g.addColorStop(1, shade(plate, -0.12));
  ctx.fillStyle = g; ctx.fill();
  if (o.ring) { ctx.lineWidth = s * 0.05; ctx.strokeStyle = o.ring; ctx.stroke(); }
  const k = s;
  const recess = (r, hex) => {
    ctx.beginPath();
    if (hex) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    else ctx.arc(0, 0, r, 0, 7);
    ctx.closePath();
    const rg = ctx.createRadialGradient(0, -r * 0.3, r * 0.2, 0, 0, r);
    rg.addColorStop(0, shade(plate, -0.08)); rg.addColorStop(1, shade(plate, -0.35));
    ctx.fillStyle = rg; ctx.fill();
  };
  switch (type) {
    case 'N': recess(k * 0.34); holeC(-k * 0.12, k * 0.04, k * 0.042); holeC(k * 0.12, k * 0.04, k * 0.042); holeC(0, -k * 0.1, k * 0.042); break;
    case 'A': slot(-k * 0.09, 0, k * 0.045, k * 0.17); slot(k * 0.09, 0, k * 0.045, k * 0.17); break;
    case 'B': slot(-k * 0.09, -k * 0.05, k * 0.045, k * 0.16); slot(k * 0.09, -k * 0.05, k * 0.045, k * 0.16); holeC(0, k * 0.13, k * 0.045); break;
    case 'C': holeC(-k * 0.1, 0, k * 0.04); holeC(k * 0.1, 0, k * 0.04); break;
    case 'F': recess(k * 0.34); holeC(-k * 0.11, 0, k * 0.045); holeC(k * 0.11, 0, k * 0.045);
      ctx.fillStyle = COL.metal; ctx.fillRect(-k * 0.05, -k * 0.33, k * 0.1, k * 0.05); ctx.fillRect(-k * 0.05, k * 0.28, k * 0.1, k * 0.05); break;
    case 'G': slot(0, -k * 0.13, k * 0.05, k * 0.14); slot(-k * 0.12, k * 0.08, k * 0.13, k * 0.045); slot(k * 0.12, k * 0.08, k * 0.13, k * 0.045); break;
    case 'I': slot(-k * 0.1, -k * 0.04, k * 0.045, k * 0.15, 0.55); slot(k * 0.1, -k * 0.04, k * 0.045, k * 0.15, -0.55); slot(0, k * 0.14, k * 0.045, k * 0.12); break;
    case 'D': holeC(-k * 0.12, k * 0.08, k * 0.05); holeC(k * 0.12, k * 0.08, k * 0.05); holeC(0, -k * 0.12, k * 0.065); break;
    case 'L': holeC(-k * 0.15, 0, k * 0.04); holeC(0, 0, k * 0.04); holeC(k * 0.15, 0, k * 0.04); break;
    case 'J': recess(k * 0.33, true); holeC(-k * 0.12, 0, k * 0.04); holeC(k * 0.12, 0, k * 0.04); holeC(0, k * 0.1, k * 0.04); break;
    case 'H': slot(-k * 0.1, -k * 0.06, k * 0.045, k * 0.13, 0.5); slot(k * 0.1, -k * 0.06, k * 0.045, k * 0.13, -0.5); slot(0, k * 0.12, k * 0.045, k * 0.13); break;
  }
  ctx.restore();
}

/* ---------- globo ---------- */
const CONT = [
  [[-168, 65], [-140, 70], [-95, 72], [-80, 63], [-60, 55], [-52, 47], [-67, 44], [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-97, 18], [-87, 15], [-83, 9], [-78, 8], [-92, 15], [-105, 20], [-117, 32], [-124, 40], [-125, 49], [-135, 58], [-150, 60], [-165, 62]],
  [[-45, 60], [-20, 70], [-25, 82], [-60, 82], [-70, 76], [-55, 65]],
  [[-78, 8], [-60, 10], [-50, 0], [-35, -6], [-39, -14], [-48, -26], [-58, -34], [-62, -40], [-66, -48], [-70, -54], [-75, -50], [-72, -35], [-71, -20], [-76, -14], [-81, -5], [-80, 1]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 61], [12, 66], [20, 70], [30, 70], [40, 67], [45, 55], [40, 47], [28, 41], [22, 37], [15, 40], [12, 44], [8, 44], [3, 42], [-5, 36]],
  [[-17, 15], [-17, 21], [-10, 30], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [27, -34], [18, -35], [12, -17], [13, -5], [8, 4], [-8, 5], [-13, 8]],
  [[28, 41], [40, 47], [45, 55], [40, 67], [60, 70], [80, 73], [105, 78], [140, 72], [170, 68], [180, 66], [160, 60], [143, 52], [140, 40], [127, 35], [122, 30], [120, 22], [108, 20], [106, 10], [100, 13], [98, 8], [104, 1], [95, 16], [90, 22], [80, 15], [77, 8], [72, 20], [66, 25], [57, 25], [52, 27], [48, 30], [44, 13], [35, 28], [35, 36]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -26], [150, -37], [141, -38], [131, -31], [116, -35], [114, -26]],
  [[-5, 50], [-3, 58], [-6, 58], [-5, 54]],
];
const BR = [[-73.9, -7.4], [-73, -9.4], [-70.5, -11], [-69.5, -10.9], [-66.6, -9.9], [-65.3, -10.9], [-64.3, -12.5], [-61, -13.5], [-60, -15.1], [-58.2, -16.3], [-58.3, -17.5], [-57.5, -18.2], [-58, -20], [-57.8, -22.1], [-55.6, -22.6], [-54.6, -25.6], [-53.6, -26.2], [-53.8, -27.2], [-55.8, -28.2], [-57.6, -30.2], [-56, -30.9], [-53.4, -33.7], [-52, -32.2], [-50.5, -30], [-48.6, -28.2], [-48.4, -26], [-46.5, -24], [-44, -23], [-41.9, -22.9], [-41, -21.6], [-39.7, -19.5], [-39, -17.5], [-39, -14], [-38.5, -13], [-37, -11], [-35.2, -9], [-34.8, -7.1], [-35.2, -5.4], [-37.5, -4.7], [-40, -2.9], [-43.5, -2.4], [-44.3, -2.5], [-47, -0.7], [-48.5, -1], [-50, -0.3], [-50.5, 1.8], [-51.2, 4], [-51.6, 4.4], [-52.9, 2.2], [-54, 2.3], [-56, 1.9], [-58, 1.6], [-59.6, 1.7], [-59.8, 2.9], [-60, 4.5], [-60.7, 5.2], [-62, 4], [-63, 3.9], [-64.6, 4.1], [-64, 2.2], [-66.8, 1.2], [-67.3, 2], [-69.8, 1.1], [-69.5, -1], [-69.9, -4.2], [-72.9, -5.2]];
const PINS = [[-98, 39, 'A'], [-100, 57, 'B'], [-64, -36, 'I'], [-71, -30, 'L'], [-2, 53, 'G'], [2, 46, 'F'], [12, 43, 'L'], [25, -29, 'D'], [8, 9, 'G'], [30, 26, 'C'], [-74, 4, 'A'], [45, 25, 'G'], [-90, 15, 'B']];
function ortho(lon, lat, lon0, lat0, R) {
  const d = Math.PI / 180, L = (lon - lon0) * d, p = lat * d, p0 = lat0 * d;
  const x = R * Math.cos(p) * Math.sin(L);
  const y = -R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(L));
  const c = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(L);
  return [x, y, c];
}
function globePoly(pts, lon0, lat0, R) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    for (let k = 0; k < n; k++) {
      let [x, y, c] = ortho(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), lon0, lat0, R);
      if (c < 0) { const m = Math.hypot(x, y) || 1; x = x / m * R; y = y / m * R; }
      out.push([x, y]);
    }
  }
  return out;
}
function globe(cx, cy, R, lon0, lat0, o = {}) {
  ctx.save(); ctx.translate(cx, cy);
  // halo
  const hg = ctx.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 1.25);
  hg.addColorStop(0, rgba(COL.accent, 0.12 * (o.halo ?? 1))); hg.addColorStop(1, rgba(COL.accent, 0));
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, R * 1.25, 0, 7); ctx.fill();
  const og = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R);
  og.addColorStop(0, '#1d2836'); og.addColorStop(1, '#0c1119');
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fillStyle = og; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.clip();
  // graticula
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
  for (let lo = -180; lo < 180; lo += 30) { ctx.beginPath(); let f = true; for (let la = -90; la <= 90; la += 5) { const [x, y, c] = ortho(lo, la, lon0, lat0, R); if (c < 0) { f = true; continue; } f ? ctx.moveTo(x, y) : ctx.lineTo(x, y); f = false; } ctx.stroke(); }
  for (let la = -60; la <= 60; la += 30) { ctx.beginPath(); let f = true; for (let lo = -180; lo <= 180; lo += 5) { const [x, y, c] = ortho(lo, la, lon0, lat0, R); if (c < 0) { f = true; continue; } f ? ctx.moveTo(x, y) : ctx.lineTo(x, y); f = false; } ctx.stroke(); }
  const land = o.land || '#2b3746';
  for (const c of CONT) { path(globePoly(c, lon0, lat0, R)); ctx.fillStyle = land; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3e4d60'; ctx.stroke(); }
  // Brasil
  const br = o.brazil ?? 0;
  path(globePoly(BR, lon0, lat0, R));
  ctx.fillStyle = br > 0 ? mix(land, COL.accent, br) : land; ctx.fill();
  if (br > 0) { ctx.save(); ctx.shadowColor = rgba(COL.accent, 0.9 * br); ctx.shadowBlur = 40 * br; ctx.fill(); ctx.restore(); }
  ctx.lineWidth = 3; ctx.strokeStyle = rgba(COL.accent, Math.max(o.brOutline ?? 0, br)); ctx.stroke();
  ctx.restore();
  // borda
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = rgba('#ffffff', 0.1); ctx.stroke();
  ctx.restore();
}
function globePin(cx, cy, R, lon0, lat0, lon, lat, type, s, a, ring) {
  const [x, y, c] = ortho(lon, lat, lon0, lat0, R);
  if (c < 0.15 || a <= 0) return null;
  const px = cx + x, py = cy + y;
  ctx.save(); ctx.globalAlpha *= a * clamp((c - 0.15) / 0.2);
  ctx.translate(px, py); const sc = eback(clamp(a)); ctx.scale(sc, sc);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, -22); ctx.lineTo(10, -22); ctx.closePath(); ctx.fillStyle = ring || '#e9edf1'; ctx.fill();
  socket(type, 0, -22 - s / 2, s, { ring: ring || null, depth: false });
  ctx.restore();
  return [px, py];
}

/* ---------- iso: casas, fábrica, loja ---------- */
function setCam(px, py, z, fx = FX, fy = FY) { CAM.px = px; CAM.py = py; CAM.z = z; CAM.fx = fx; CAM.fy = fy; }
function house(x, y, w, d, h, col, type, hl) {
  box(x, y, 0, w, d, h, col, { edgeCol: 'rgba(255,255,255,0.15)' });
  const r = 0.95, o = 0.15;
  poly([P(x + w + o, y - o, h), P(x + w + o, y + d + o, h), P(x + w + o, y + d / 2, h + r)], shade(col, -0.2));
  poly([P(x - o, y + d / 2, h + r), P(x + w + o, y + d / 2, h + r), P(x + w + o, y + d + o, h - 0.05), P(x - o, y + d + o, h - 0.05)], '#3b2f2a');
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(...P(x - o, y + d / 2, h + r)); ctx.lineTo(...P(x + w + o, y + d / 2, h + r)); ctx.stroke();
  // janela na face direita
  face('R', x + w, y + d, h - 0.4, () => { ctx.fillStyle = 'rgba(255,220,140,0.35)'; ctx.fillRect(d * 0.3, 0.1, d * 0.4, 0.55); });
  // tomada na face da frente
  face('L', x, y + d, h, () => {
    ctx.save(); ctx.scale(0.01, 0.01);
    const s = 105, cx = w * 50, cy = h * 50 + 10;
    if (hl > 0) { ctx.beginPath(); ctx.arc(cx, cy, s * 0.95, 0, 7); ctx.fillStyle = rgba(COL.accent, 0.35 * hl); ctx.fill(); }
    socket(type, cx, cy, s * (1 + 0.12 * hl), { ring: hl > 0.05 ? rgba(COL.accent, hl) : null });
    ctx.restore();
  });
}
function factory(x, y, s, col) {
  box(x, y, 0, 2.6 * s, 1.8 * s, 1.2 * s, col);
  for (let i = 0; i < 3; i++) { const xx = x + i * 0.86 * s; poly([P(xx, y, 1.2 * s), P(xx + 0.86 * s, y, 1.2 * s), P(xx + 0.86 * s, y + 1.8 * s, 1.2 * s), P(xx, y + 1.8 * s, 1.2 * s)], shade(col, 0.1)); poly([P(xx + 0.86 * s, y, 1.2 * s), P(xx + 0.86 * s, y + 1.8 * s, 1.2 * s), P(xx + 0.86 * s, y + 1.8 * s, 1.75 * s), P(xx + 0.86 * s, y, 1.75 * s)], shade(col, -0.25)); poly([P(xx, y, 1.2 * s), P(xx + 0.86 * s, y, 1.75 * s), P(xx + 0.86 * s, y + 1.8 * s, 1.75 * s), P(xx, y + 1.8 * s, 1.2 * s)], shade(col, 0.2)); }
  box(x + 0.2 * s, y + 0.2 * s, 1.2 * s, 0.35 * s, 0.35 * s, 1.3 * s, '#6b7480');
}
function store(x, y, s, col) {
  box(x, y, 0, 2.4 * s, 1.8 * s, 1.5 * s, col);
  face('L', x, y + 1.8 * s, 1.5 * s, () => {
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f4f6f8' : COL.accent; ctx.fillRect(i * 0.4 * s, 0.05 * s, 0.4 * s, 0.3 * s); }
    ctx.fillStyle = 'rgba(180,220,255,0.35)'; ctx.fillRect(0.3 * s, 0.55 * s, 1.0 * s, 0.75 * s);
    ctx.fillStyle = shade(col, -0.5); ctx.fillRect(1.5 * s, 0.55 * s, 0.55 * s, 0.95 * s);
  });
}

/* ---------- ícones ---------- */
function bolt(x, y, s, col) {
  ctx.beginPath(); ctx.moveTo(x + 0.1 * s, y - 0.5 * s); ctx.lineTo(x - 0.3 * s, y + 0.08 * s); ctx.lineTo(x - 0.02 * s, y + 0.08 * s);
  ctx.lineTo(x - 0.12 * s, y + 0.5 * s); ctx.lineTo(x + 0.3 * s, y - 0.1 * s); ctx.lineTo(x + 0.02 * s, y - 0.1 * s); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}
function flame(x, y, s, t) {
  const f = 1 + 0.08 * Math.sin(t * 20);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, f);
  ctx.beginPath(); ctx.moveTo(0, -0.55 * s); ctx.bezierCurveTo(0.45 * s, -0.1 * s, 0.4 * s, 0.45 * s, 0, 0.45 * s); ctx.bezierCurveTo(-0.4 * s, 0.45 * s, -0.45 * s, -0.05 * s, -0.12 * s, -0.25 * s); ctx.bezierCurveTo(-0.1 * s, -0.05 * s, 0.05 * s, -0.25 * s, 0, -0.55 * s); ctx.fillStyle = '#ff7a2f'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -0.1 * s); ctx.bezierCurveTo(0.22 * s, 0.1 * s, 0.2 * s, 0.4 * s, 0, 0.4 * s); ctx.bezierCurveTo(-0.2 * s, 0.4 * s, -0.22 * s, 0.15 * s, 0, -0.1 * s); ctx.fillStyle = COL.accent; ctx.fill();
  ctx.restore();
}
function xmark(x, y, s, col, lw) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke(); ctx.restore();
}
function check(x, y, s, col, lw) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - s * 0.9, y); ctx.lineTo(x - s * 0.25, y + s * 0.65); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore();
}
function iconChip(kind, label, x, y, a, t) { // ícone + texto, centrado em x
  if (a <= 0) return;
  const w = measure(label, 42, 800) + 96;
  ctx.save(); ctx.globalAlpha *= a; const s = eback(clamp(a)); ctx.translate(x, y); ctx.scale(s, s);
  rrect(-w / 2, -40, w, 80, 40); ctx.fillStyle = 'rgba(12,15,20,0.92)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = kind === 'fire' ? '#ff7a2f' : COL.accent; ctx.stroke();
  if (kind === 'bolt') bolt(-w / 2 + 44, 0, 52, COL.accent); else flame(-w / 2 + 44, 4, 52, t);
  txt(label, -w / 2 + 80, 3, 42, '#fff', { w: 800, align: 'left' });
  ctx.restore();
}
function stamp(text, x, y, rot, size, col, u, a = 1) { // u: 0..1 progresso da batida
  if (u <= 0 || a <= 0) return;
  const s = lerp(1.9, 1, eo(clamp(u)));
  ctx.save(); ctx.globalAlpha *= clamp(u * 3) * a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const w = measure(text, size, 900) + size * 1.1, h = size * 1.7;
  rrect(-w / 2, -h / 2, w, h, 14); ctx.lineWidth = size * 0.11; ctx.strokeStyle = col; ctx.stroke();
  rrect(-w / 2 + size * 0.18, -h / 2 + size * 0.18, w - size * 0.36, h - size * 0.36, 8); ctx.lineWidth = size * 0.035; ctx.stroke();
  txt(text, 0, size * 0.05, size, col, { w: 900, ls: 2 });
  ctx.restore();
}
function rnd(seed) { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }

/* ================= CENA 1: close + globo ================= */
const GL = { cx: 480, cy: 760, R: 330 };
function scene1(t) {
  const z = seg(t, 2.3, 3.8);              // transição close -> globo
  const lon0 = -40 + t * 2.2, lat0 = 8;
  const gA = eo(seg(t, 2.4, 3.6));
  if (gA > 0) {
    ctx.save(); ctx.globalAlpha = gA; ctx.translate(GL.cx, GL.cy); const s = lerp(0.6, 1, eo(z)); ctx.scale(s, s); ctx.translate(-GL.cx, -GL.cy);
    globe(GL.cx, GL.cy, GL.R, lon0, lat0, { brOutline: 1 });
    PINS.forEach((p, i) => globePin(GL.cx, GL.cy, GL.R, lon0, lat0, p[0], p[1], p[2], 64, seg(t, 3.4 + i * 0.12, 3.8 + i * 0.12)));
    ctx.restore();
  }
  // tomada brasileira (close) -> encolhe até o pino do Brasil
  const brP = ortho(-50, -12, lon0, lat0, GL.R);
  const tx = GL.cx + brP[0], ty = GL.cy + brP[1] - 22 - 44;
  const k = eio(z);
  const s = lerp(560, 88, k), x = lerp(FX, tx, k), y = lerp(FY - 20, ty, k);
  if (k > 0.98) {
    globePin(GL.cx, GL.cy, GL.R, lon0, lat0, -50, -12, 'N', 88, 1, COL.accent);
  } else {
    const push = t < 2.3 ? 1 + 0.04 * seg(t, 0, 2.3) : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(push, push);
    if (k < 0.5) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, rgba(COL.accent, 0.18 * (1 - k * 2))); g.addColorStop(1, rgba(COL.accent, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill(); }
    socket('N', 0, 0, s, { ring: k > 0.4 ? rgba(COL.accent, k) : null });
    ctx.restore();
    // "3 pinos" — destaque dos furos
    const h3 = win(t, 0.6, 1.0, 2.0, 2.4);
    if (h3 > 0) {
      ctx.save(); ctx.globalAlpha = h3; ctx.strokeStyle = COL.accent; ctx.lineWidth = 6;
      for (const [hx, hy] of [[-0.12, 0.04], [0.12, 0.04], [0, -0.1]]) { ctx.beginPath(); ctx.arc(x + hx * s, y + hy * s, 0.075 * s, 0, 7); ctx.stroke(); }
      ctx.restore();
      pill(['3 pinos'], x, y - s / 2 - 30, { size: 44, border: COL.accent, alpha: h3, tail: false });
    }
  }
}

/* ================= CENA 2: casas + benjamins ================= */
const HOUSE_T = ['A', 'C', 'G', 'F', 'I', 'B', 'L', 'D'];
const HOUSE_C = ['#5d6b7d', '#7a6a5a', '#5f7a6b', '#7b5f6a', '#6a6f86', '#86765a', '#5c7480', '#7a6878'];
function scene2(t) {
  const cA = 1 - eio(seg(t, T('c_benj') - 0.1, T('c_benj') + 0.6));   // casas saem
  if (cA > 0) {
    ctx.save(); ctx.globalAlpha = cA;
    const zoomIn = 1 + 1.2 * eio(seg(t, T('c_benj') - 0.1, T('c_benj') + 0.6));
    setCam(...P(6.3, 3.8, 1.0), 1.22 * zoomIn * (1 + 0.03 * seg(t, 6, 15)), FX, 830);
    worldT();
    poly([P(-2, -2), P(15, -2), P(15, 9), P(-2, 9)], '#121821');
    const items = [];
    HOUSE_T.forEach((ty, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      const x = col * 3.3, y = row * 3.6;
      const pop = eback(seg(t, 6.2 + i * 0.12, 6.7 + i * 0.12));
      const hl = win(t, T('c_casa') + i * 0.28, T('c_casa') + i * 0.28 + 0.2, T('c_casa') + i * 0.28 + 0.7, T('c_casa') + i * 0.28 + 1.1);
      items.push({ k: x + y, f: () => { if (pop > 0.01) { ctx.save(); const c = P(x + 1.2, y + 1, 0); ctx.translate(c[0], c[1]); ctx.scale(pop, pop); ctx.translate(-c[0], -c[1]); house(x, y, 2.4, 2.0, 2.0, HOUSE_C[i], ty, hl); ctx.restore(); } } });
    });
    items.sort((a, b) => a.k - b.k).forEach(i => i.f());
    screenT(); ctx.restore();
    // contadores
    const a1 = win(t, T('c_80') + 0.6, T('c_80') + 1.0, T('c_benj') - 0.3, T('c_benj') + 0.2);
    const a2 = win(t, T('c_80') + 2.6, T('c_80') + 3.0, T('c_benj') - 0.3, T('c_benj') + 0.2);
    counterCard(270, 400, '12', 'tipos de plugue', a1, t, T('c_80') + 0.6);
    counterCard(690, 400, '8', 'tipos de tomada', a2, t, T('c_80') + 2.6);
  }
  // benjamins
  const bA = eio(seg(t, T('c_benj') + 0.1, T('c_benj') + 0.8));
  if (bA > 0) {
    ctx.save(); ctx.globalAlpha = bA * (1 - seg(t, 19.7, 20.2));
    setCam(...P(0.4, 0, 3.4), 2.1 * lerp(1.3, 1, eo(bA)), FX, 800);
    worldT();
    screenT(); ctx.fillStyle = '#202833'; ctx.fillRect(0, 300, W, 900); worldT();
    
    face('L', -0.2, -0.6, 2.2, () => { ctx.save(); ctx.scale(0.01, 0.01); socket('C', 60, 60, 110); ctx.restore(); });
    const t0 = T('c_benj') + 0.7;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const u = seg(t, t0 + i * 0.36, t0 + i * 0.36 + 0.3); if (u <= 0) continue;
      const x = 0.05 + (i % 2 ? 0.28 : -0.12) + Math.sin(i * 1.7) * 0.06, y = -0.55 + i * 0.07, z = 1.3 + i * 0.6 + (1 - eback(u)) * 0.9;
      box(x, y, z, 0.9, 0.62, 0.62, '#e9edf1', { edgeCol: 'rgba(0,0,0,0.15)' });
      face('R', x + 0.9, y + 0.62, z + 0.62, () => { ctx.fillStyle = COL.hole; ctx.beginPath(); ctx.arc(0.2, 0.3, 0.05, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0.42, 0.3, 0.05, 0, 7); ctx.fill(); });
      face('L', x, y + 0.62, z + 0.62, () => { ctx.fillStyle = COL.hole; ctx.beginPath(); ctx.arc(0.3, 0.3, 0.05, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0.6, 0.3, 0.05, 0, 7); ctx.fill(); });
      if (i % 2 === 1) { // fio pendurado
        const a = P(x + 0.9, y + 0.3, z + 0.3); ctx.strokeStyle = '#2b2f36'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(a[0] + 40, a[1] + 60, a[0] + 30 + i * 6, a[1] + 140); ctx.stroke();
      }
    }
    screenT(); ctx.restore();
    pill(['benjamim'], 480, 420, { size: 46, border: COL.accent, alpha: bA * (1 - seg(t, 19.7, 20.2)), tail: false, pop: eback(seg(t, T('c_benj') + 1.4, T('c_benj') + 1.8)) });
  }
}
function counterCard(x, y, num, label, a, t, t0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + (1 - eo(a)) * 20);
  rrect(-190, -80, 380, 160, 26); ctx.fillStyle = 'rgba(12,15,20,0.92)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = rgba(COL.accent, 0.8); ctx.stroke();
  const v = Math.round(+num * eo(seg(t, t0, t0 + 0.8)));
  txt(String(v), 0, -18, 84, COL.accent, { w: 900 });
  txt(label, 0, 50, 34, '#fff', { w: 700 });
  ctx.restore();
}

/* ================= CENA 3: plugue frouxo ================= */
function scene3(t) {
  const loose = 1;
  const wob = Math.sin(t * 9) * 4 + Math.sin(t * 23) * 2;
  const pull = 95 + 12 * Math.sin(t * 1.3);
  const zoom = 1.22 + 0.06 * seg(t, 20, 32);
  ctx.save(); ctx.translate(FX, FY); ctx.scale(zoom, zoom); ctx.translate(-FX, -FY);
  // parede (corte)
  const wx = 230;
  ctx.fillStyle = '#2a323d'; ctx.fillRect(60, 330, wx - 60, 820);
  ctx.save(); ctx.beginPath(); ctx.rect(60, 330, wx - 60, 820); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 4;
  for (let i = -20; i < 40; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 40, 330); ctx.lineTo(60 + i * 40 - 400, 1150); ctx.stroke(); } ctx.restore();
  // espelho da tomada antiga
  rrect(wx - 10, 600, 40, 300, 10); ctx.fillStyle = '#d8dde3'; ctx.fill();
  rrect(wx + 22, 600, 8, 300, 4); ctx.fillStyle = '#aeb5be'; ctx.fill();
  // pinos de metal à mostra
  const px = wx + 30, plugX = px + pull + wob;
  for (const py of [700, 800]) {
    const g = ctx.createLinearGradient(0, py - 12, 0, py + 12); g.addColorStop(0, '#f4f6f8'); g.addColorStop(0.5, '#aab2bb'); g.addColorStop(1, '#6f7882');
    rrect(px - 40, py - 11, plugX - px + 50, 22, 10); ctx.fillStyle = g; ctx.fill();
  }
  // corpo do plugue
  ctx.save(); ctx.translate(plugX, 750); ctx.rotate(wob * 0.004);
  rrect(0, -120, 230, 240, 40); const pg = ctx.createLinearGradient(0, -120, 0, 120); pg.addColorStop(0, '#3a414b'); pg.addColorStop(1, '#1c2128'); ctx.fillStyle = pg; ctx.fill();
  rrect(200, -50, 90, 100, 24); ctx.fillStyle = '#2a3038'; ctx.fill();
  ctx.restore();
  // cabo
  ctx.strokeStyle = '#20252c'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(plugX + 280, 750); ctx.bezierCurveTo(plugX + 420, 760, 720, 960, 700, 1150); ctx.stroke();
  // faíscas + fumaça
  const sp = seg(t, T('c_choque') - 0.4, 32);
  if (sp > 0) {
    for (let i = 0; i < 26; i++) {
      const ph = ((t * 2.2 + rnd(i) * 3) % 1);
      if (rnd(i + 50) > 0.5 + 0.4 * Math.sin(t * 13 + i)) continue;
      const ang = rnd(i + 9) * Math.PI * 2, dist = ph * (60 + rnd(i + 3) * 140);
      const sx = px + 20 + (i % 2) * 20, sy = (i % 2 ? 700 : 800);
      ctx.strokeStyle = rgba(i % 3 ? COL.accent : '#ffffff', 1 - ph); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(ang) * dist, sy + Math.sin(ang) * dist); ctx.lineTo(sx + Math.cos(ang) * (dist + 22), sy + Math.sin(ang) * (dist + 22)); ctx.stroke();
    }
    const fl = Math.max(0, Math.sin(t * 31)) * 0.5 * sp;
    const g = ctx.createRadialGradient(px + 30, 750, 0, px + 30, 750, 260); g.addColorStop(0, rgba('#fff3c4', fl)); g.addColorStop(1, rgba('#ffc933', 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px + 30, 750, 260, 0, 7); ctx.fill();
  }
  const sm = seg(t, T('c_frouxo') + 1.5, 32);
  for (let i = 0; i < 14 && sm > 0; i++) {
    const ph = ((t * 0.35 + rnd(i + 70)) % 1);
    const r = 30 + ph * 90, x = px + 40 + Math.sin(ph * 6 + i) * 40 + ph * 60, y = 700 - ph * 330;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = `rgba(150,155,165,${0.18 * (1 - ph) * sm})`; ctx.fill();
  }
  ctx.restore();
  // rótulos
  const p2 = VOP('c_frouxo', 1);
  pill(['frouxo'], 420, 600, { size: 44, border: COL.accent, alpha: win(t, T('c_frouxo') + 0.1, T('c_frouxo') + 0.5, 31.6, 32), tail: true });
  pill(['metal pra fora'], 360, 1060, { size: 44, border: COL.red, alpha: win(t, p2 - 0.1, p2 + 0.3, 31.6, 32), tail: false });
  const c2 = VOP('c_choque', 0), i2 = c2 + 0.9;
  iconChip('bolt', 'choque', 290, 390, win(t, c2 + 0.2, c2 + 0.5, 31.6, 32), t);
  iconChip('fire', 'incêndio', 670, 390, win(t, i2, i2 + 0.3, 31.6, 32), t);
}

/* ================= CENA 4: padrão mundial ================= */
const REFUSE = ['A', 'G', 'F', 'I', 'L', 'D'];
function blueprint(cx, cy, w, h, t, draw, gray, rot = -0.03) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  const bg = mix('#1b4f8f', '#4a4f57', gray);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  rrect(-w / 2, -h / 2, w, h, 12); ctx.fillStyle = bg; ctx.fill(); ctx.restore();
  ctx.save(); rrect(-w / 2, -h / 2, w, h, 12); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1.5;
  for (let x = -w / 2; x < w / 2; x += 24) { ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x, h / 2); ctx.stroke(); }
  for (let y = -h / 2; y < h / 2; y += 24) { ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.stroke(); }
  ctx.restore();
  const k = w / 640, lc = mix('#e8f2ff', '#c9ccd1', gray);
  ctx.strokeStyle = lc; ctx.fillStyle = lc; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
  txt('COMISSÃO INTERNACIONAL', 0, -h / 2 + 40 * k, 26 * k, lc, { w: 800, ls: 3 });
  // desenho progressivo
  const L = (u0, u1, fn) => { const u = clamp((draw - u0) / (u1 - u0)); if (u <= 0) return; ctx.save(); ctx.globalAlpha *= u; fn(u); ctx.restore(); };
  L(0, 0.25, u => { rrect(-150 * k, -150 * k + 20 * k, 300 * k, 300 * k, 40 * k); ctx.setLineDash([1200 * k]); ctx.lineDashOffset = 1200 * k * (1 - u); ctx.stroke(); ctx.setLineDash([]); });
  L(0.2, 0.45, u => { ctx.beginPath(); ctx.arc(0, 20 * k, 105 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u); ctx.stroke(); });
  L(0.4, 0.65, () => { for (const [x, y] of [[-38, 33], [38, 33], [0, -12]]) { ctx.beginPath(); ctx.arc(x * k, (y + 20) * k - 20 * k, 13 * k, 0, 7); ctx.stroke(); } });
  L(0.6, 0.9, () => { // cotas sem números
    ctx.lineWidth = 2 * k;
    ctx.beginPath(); ctx.moveTo(-150 * k, 200 * k); ctx.lineTo(150 * k, 200 * k); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 150 * k, 190 * k); ctx.lineTo(s * 150 * k, 210 * k); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(195 * k, -130 * k); ctx.lineTo(195 * k, 170 * k); ctx.stroke();
    for (const s of [-130, 170]) { ctx.beginPath(); ctx.moveTo(185 * k, s * k); ctx.lineTo(205 * k, s * k); ctx.stroke(); }
    ctx.setLineDash([8 * k, 8 * k]); ctx.beginPath(); ctx.moveTo(-230 * k, 20 * k); ctx.lineTo(230 * k, 20 * k); ctx.moveTo(0, -150 * k); ctx.lineTo(0, 190 * k); ctx.stroke(); ctx.setLineDash([]);
  });
  ctx.restore();
}
function scene4(t) {
  const drawU = seg(t, T('c_comissao') + 0.2, T('c_mundo') - 0.1);
  const mv = eio(seg(t, T('c_recusa') - 0.2, T('c_recusa') + 0.6));
  const gray = eio(seg(t, T('c_papel'), T('c_papel') + 0.8));
  const cx = 480, cy = lerp(700, 480, mv), sc = lerp(1, 0.52, mv);
  const enter = eo(seg(t, 32, 32.8));
  ctx.save(); ctx.globalAlpha = enter; ctx.translate(cx, cy + (1 - enter) * 60); ctx.scale(sc, sc);
  blueprint(0, 0, 640, 560, t, drawU, gray);
  stamp('PADRÃO MUNDIAL', 20, 60, -0.18, 62, gray > 0 ? mix(COL.accent, '#9aa0a8', gray) : COL.accent, seg(t, T('c_mundo') + 0.15, T('c_mundo') + 0.45));
  ctx.restore();
  // países recusando
  const ra = seg(t, T('c_recusa') + 0.2, T('c_recusa') + 0.7);
  if (ra > 0) {
    REFUSE.forEach((ty, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 220 + col * 260, y = 760 + row * 200;
      const app = eback(seg(t, T('c_recusa') + 0.2 + i * 0.06, T('c_recusa') + 0.6 + i * 0.06));
      const tN = T('c_recusa') + 0.9 + i * 0.42;
      const shake = (t > tN && t < tN + 0.45) ? Math.sin((t - tN) * 50) * 10 * (1 - (t - tN) / 0.45) : 0;
      ctx.save(); ctx.translate(x + shake, y); ctx.scale(app, app);
      ctx.beginPath(); ctx.arc(0, 0, 92, 0, 7); ctx.fillStyle = 'rgba(12,15,20,0.92)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.stroke();
      socket(ty, 0, 0, 120, { depth: false });
      const nx = seg(t, tN, tN + 0.2);
      if (nx > 0) { ctx.globalAlpha = nx; ctx.beginPath(); ctx.arc(0, 0, 92, 0, 7); ctx.lineWidth = 7; ctx.strokeStyle = COL.red; ctx.stroke(); xmark(62, -62, 18 * eback(nx), COL.red, 10); }
      ctx.restore();
    });
  }
  const pa = win(t, T('c_papel') + 0.3, T('c_papel') + 0.7, 47.6, 48.1);
  pill(['ficou no papel'], 480, 1140, { size: 40, border: '#9aa0a8', alpha: pa, tail: false });
}

/* ================= CENA 5: padrão brasileiro + linha do tempo ================= */
const MAP5 = { cx: 480, cy: 560, k: 9.2, lonC: -54.4, latC: -14.2 };
const mxy = (lon, lat) => [MAP5.cx + (lon - MAP5.lonC) * MAP5.k, MAP5.cy + (MAP5.latC - lat) * MAP5.k];
function scene5(t) {
  const ap = eo(seg(t, 48, 48.8));
  const fillU = eio(seg(t, 49.4, 50.4));
  const up = eio(seg(t, T('c_2010') - 0.3, T('c_2010') + 0.5));
  ctx.save(); ctx.globalAlpha = ap;
  const sc = lerp(1, 0.78, up), oy = lerp(80, -40, up);
  ctx.translate(MAP5.cx, MAP5.cy + oy); ctx.scale(sc, sc); ctx.translate(-MAP5.cx, -MAP5.cy);
  path(BR.map(p => mxy(...p)));
  ctx.fillStyle = mix('#2b3746', COL.accent, fillU * 0.85); ctx.fill();
  if (fillU > 0) { ctx.save(); ctx.shadowColor = rgba(COL.accent, 0.6 * fillU); ctx.shadowBlur = 50; ctx.fill(); ctx.restore(); }
  ctx.lineWidth = 4; ctx.strokeStyle = COL.accent; ctx.stroke();
  // onda saindo do centro
  const wv = seg(t, 49.3, 50.6);
  if (wv > 0 && wv < 1) { ctx.save(); path(BR.map(p => mxy(...p))); ctx.clip(); ctx.beginPath(); ctx.arc(...mxy(-50, -12), wv * 420, 0, 7); ctx.lineWidth = 20; ctx.strokeStyle = rgba('#ffffff', 0.4 * (1 - wv)); ctx.stroke(); ctx.restore(); }
  // tomada BR no mapa
  const so = eback(seg(t, 50.2, 50.7));
  if (so > 0) { ctx.save(); const [x, y] = mxy(-49, -12); ctx.translate(x, y); ctx.scale(so, so); socket('N', 0, 0, 120, { ring: '#1a1d22' }); ctx.restore(); }
  ctx.restore();
  // a planta voando até o mapa
  const fly = seg(t, 48.0, 49.5);
  if (fly < 1) {
    const u = eio(fly), [tx, ty] = mxy(-50, -12);
    ctx.save(); ctx.globalAlpha = 1 - seg(t, 49.2, 49.6); ctx.translate(lerp(480, tx, u), lerp(380, ty + 80, u)); ctx.scale(lerp(0.4, 0.12, u), lerp(0.4, 0.12, u));
    blueprint(0, 0, 640, 560, t, 1, 0); ctx.restore();
  }
  const pb = VOP('c_pegou', 1);
  pill(['padrão brasileiro'], 480, 360 + lerp(0, -10, up), { size: 44, border: COL.accent, alpha: win(t, pb, pb + 0.4, T('c_2010') - 0.4, T('c_2010')), tail: false, pop: eback(seg(t, pb, pb + 0.4)) });
  // linha do tempo
  const la = seg(t, T('c_2010') - 0.2, T('c_2010') + 0.5);
  if (la > 0) {
    const y = 760, x0 = 120, x1 = 840;
    ctx.save(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, eo(la)), y); ctx.stroke();
    ctx.restore();
    node(270, y, '2010', seg(t, T('c_2010') + 0.1, T('c_2010') + 0.5), 'factory', ['fábricas:', 'só plugue novo'], t);
    node(690, y, '2011', seg(t, T('c_2011') + 0.1, T('c_2011') + 0.5), 'store', ['lojas:', 'sem o antigo'], t);
  }
}
function node(x, y, year, a, kind, lines, t) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(x, y, 16 * eback(a), 0, 7); ctx.fillStyle = COL.accent; ctx.fill();
  txt(year, x, y - 52, 54, COL.accent, { w: 900 });
  // ícone isométrico
  setCam(0, 0, 0.95, x, y + 165);
  ctx.save(); worldT();
  if (kind === 'factory') factory(-1.3, -0.9, 1, '#5b6676'); else store(-1.2, -0.9, 1, '#4d5a6b');
  screenT(); ctx.restore();
  if (kind === 'store') { // plugue antigo riscado
    ctx.save(); ctx.translate(x + 120, y + 100); ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fillStyle = 'rgba(12,15,20,0.95)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.red; ctx.stroke();
    socket('C', 0, 0, 52, { depth: false }); ctx.beginPath(); ctx.moveTo(-28, 28); ctx.lineTo(28, -28); ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
  } else {
    ctx.save(); ctx.translate(x + 120, y + 100); ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fillStyle = 'rgba(12,15,20,0.95)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = COL.green; ctx.stroke();
    socket('N', 0, 0, 52, { depth: false }); ctx.restore();
  }
  txt(lines[0], x, y + 300, 36, COL.muted, { w: 700 });
  txt(lines[1], x, y + 346, 40, '#fff', { w: 800 });
  ctx.restore();
}

/* ================= CENA 6: corte lateral ================= */
// geometria do corte (px)
const CS = { wall0: 70, wall1: 300, cup0: 215, top: 600, bot: 860, pins: [665, 730, 795] };
function cutWall(xray = 0) {
  const { wall0, wall1, cup0, top, bot } = CS;
  ctx.fillStyle = mix('#3a4350', '#123a5a', xray); ctx.fillRect(wall0, 320, wall1 - wall0, 830);
  ctx.save(); ctx.beginPath(); ctx.rect(wall0, 320, wall1 - wall0, 830); ctx.clip(); ctx.strokeStyle = rgba('#ffffff', 0.07); ctx.lineWidth = 4;
  for (let i = -10; i < 40; i++) { ctx.beginPath(); ctx.moveTo(wall0 + i * 36, 320); ctx.lineTo(wall0 + i * 36 - 500, 1150); ctx.stroke(); } ctx.restore();
  // caixa da tomada (copo afundado)
  ctx.fillStyle = '#dfe4ea'; ctx.fillRect(cup0 - 18, top - 18, wall1 - cup0 + 18 + 26, bot - top + 36);
  ctx.fillStyle = '#20262e'; ctx.fillRect(cup0, top + 20, wall1 - cup0 + 26, bot - top - 40); // vão (afundado)
  ctx.fillStyle = '#c3cad2'; ctx.fillRect(wall1, top - 40, 26, 40); ctx.fillRect(wall1, bot, 26, 40); // espelho
  // contatos
  for (const py of CS.pins) { ctx.fillStyle = '#b08a3a'; ctx.fillRect(cup0 - 60, py - 14, 60, 28); }
}
function plugSide(x, inserted, glowMid) {
  const { pins } = CS;
  // pinos
  pins.forEach((py, i) => {
    const len = i === 1 ? 150 : 140;
    const g = ctx.createLinearGradient(0, py - 10, 0, py + 10); g.addColorStop(0, '#f2f4f6'); g.addColorStop(1, '#8a939c');
    rrect(x - len, py - 9, len + 10, 18, 8); ctx.fillStyle = i === 1 && glowMid ? mix('#d0d6dc', COL.accent, glowMid) : g; ctx.fill();
  });
  // corpo (a frente entra no copo)
  rrect(x - 5, CS.top + 32, 110, CS.bot - CS.top - 64, 16); ctx.fillStyle = '#2c333c'; ctx.fill();
  rrect(x + 90, CS.top - 20, 200, CS.bot - CS.top + 40, 36); const pg = ctx.createLinearGradient(0, CS.top, 0, CS.bot); pg.addColorStop(0, '#454d58'); pg.addColorStop(1, '#22282f'); ctx.fillStyle = pg; ctx.fill();
}
function scene6(t) {
  const enter = eo(seg(t, 65, 65.7));
  ctx.save(); ctx.globalAlpha = enter;
  cutWall(0);
  const ins = eio(seg(t, T('c_formato') + 0.3, T('c_afundada') + 0.6));
  const plugX = lerp(560, CS.wall1 - 92, ins);
  const terraA = seg(t, T('c_terra'), T('c_terra') + 0.6);
  // fio-terra dentro da parede até o chão
  if (terraA > 0) {
    ctx.save(); ctx.strokeStyle = mix('#3f8a4a', COL.accent, 0.3); ctx.lineWidth = 12; ctx.lineJoin = 'round';
    const pts = [[CS.cup0 - 60, CS.pins[1]], [130, CS.pins[1]], [130, 1060]];
    const L = (CS.cup0 - 60 - 130) + (1060 - CS.pins[1]);
    ctx.setLineDash([L, L]); ctx.lineDashOffset = L * (1 - eo(terraA));
    ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.stroke(); ctx.restore();
    // símbolo de terra
    ctx.save(); ctx.globalAlpha = eo(terraA); ctx.strokeStyle = COL.accent; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(130 - 44 + i * 14, 1070 + i * 18); ctx.lineTo(130 + 44 - i * 14, 1070 + i * 18); ctx.stroke(); }
    ctx.restore();
  }
  plugSide(plugX, ins, terraA);
  // cabo até o aparelho
  ctx.strokeStyle = '#20252c'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(plugX + 290, 730); ctx.bezierCurveTo(plugX + 420, 740, 640, 860, 700, 900); ctx.stroke();
  // aparelho (iso)
  const ap = seg(t, T('c_defeito') - 0.4, T('c_defeito') + 0.2);
  setCam(0, 0, 1, 740, 1010); ctx.save(); worldT();
  box(-1.6, -1.6, 0, 2.6, 2.2, 2.6, '#cfd5db', { edgeCol: 'rgba(0,0,0,0.2)' });
  face('L', -1.6, 0.6, 2.6, () => { ctx.beginPath(); ctx.arc(1.3, 1.4, 0.7, 0, 7); ctx.fillStyle = '#2b333d'; ctx.fill(); ctx.lineWidth = 0.08; ctx.strokeStyle = '#9aa3ad'; ctx.stroke(); });
  screenT(); ctx.restore();
  const fault = (t > T('c_defeito') && t < 82) ? Math.max(0, Math.sin(t * 25)) : 0;
  if (ap > 0 && fault > 0) { ctx.save(); ctx.globalAlpha = fault; bolt(760, 860, 90, COL.red); ctx.restore(); }
  // corrente: aparelho -> cabo -> pino do meio -> fio -> chão
  const cur = seg(t, VOP('c_defeito', 1) - 0.3, 82);
  if (cur > 0) {
    const route = [[700, 900], [640, 830], [plugX + 290, 730], [CS.cup0 - 60, CS.pins[1]], [130, CS.pins[1]], [130, 1060]];
    const lens = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1])); const tot = lens.reduce((a, b) => a + b);
    for (let j = 0; j < 14; j++) {
      let d = ((t * 380 + j * tot / 14) % tot), i = 0; while (d > lens[i]) { d -= lens[i]; i++; }
      const u = d / lens[i], x = lerp(route[i][0], route[i + 1][0], u), y = lerp(route[i][1], route[i + 1][1], u);
      ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fillStyle = rgba(COL.accent, 0.95 * clamp(cur * 3)); ctx.fill();
    }
  }
  ctx.restore();
  // dedo bloqueado (tomada afundada)
  const fA = win(t, VOP('c_afundada', 1) - 0.2, VOP('c_afundada', 1) + 0.3, T('c_terra') - 0.2, T('c_terra') + 0.2);
  if (fA > 0) {
    const fx = CS.wall1 + 80, fy = 470 + 40 * eo(fA);
    ctx.save(); ctx.globalAlpha = fA; ctx.translate(fx, fy); ctx.rotate(0.5);
    rrect(-30, -170, 60, 200, 30); ctx.fillStyle = '#e2b088'; ctx.fill(); rrect(-20, -10, 40, 34, 14); ctx.fillStyle = '#f3d2b8'; ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = fA; ctx.beginPath(); ctx.arc(fx + 120, fy - 40, 36, 0, 7); ctx.fillStyle = COL.green; ctx.fill(); check(fx + 120, fy - 38, 18, '#fff', 7); ctx.restore();
  }
  pill(['tomada afundada'], 470, 440, { size: 40, border: COL.accent, alpha: win(t, T('c_afundada') + 0.1, T('c_afundada') + 0.5, T('c_terra') - 0.2, T('c_terra') + 0.2), tail: false });
  pill(['fio-terra'], 300, 470, { size: 44, border: COL.accent, alpha: win(t, T('c_terra') + 0.3, T('c_terra') + 0.7, 81.6, 82), tail: false });
  const dA = win(t, VOP('c_defeito', 1) + 0.2, VOP('c_defeito', 1) + 0.5, 81.6, 82);
  pill(['pro chão'], 330, 1060, { size: 40, border: COL.accent, alpha: dA, tail: false });
  const bA = win(t, VOP('c_defeito', 2), VOP('c_defeito', 2) + 0.4, 81.6, 82);
  if (bA > 0) { pill(['não pro seu corpo'], 640, 470, { size: 40, border: COL.green, col: COL.green, alpha: bA, tail: false }); }
}

/* ================= CENA 7: raio-x ================= */
function scene7(t) {
  const a = eo(seg(t, 82, 82.7));
  ctx.save(); ctx.globalAlpha = a;
  // parede em raio-x (vista de frente)
  ctx.fillStyle = '#0c2236'; rrect(90, 330, 780, 800, 24); ctx.fill();
  ctx.save(); rrect(90, 330, 780, 800, 24); ctx.clip();
  ctx.strokeStyle = 'rgba(120,200,255,0.08)'; ctx.lineWidth = 2;
  for (let y = 330; y < 1130; y += 40) { ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(870, y); ctx.stroke(); }
  // eletroduto + fios
  const cx = 480, cy = 760, s = 330;
  ctx.fillStyle = 'rgba(120,200,255,0.12)'; ctx.fillRect(cx - 60, 330, 120, cy - 330 - s * 0.35);
  const wire = (x2, y2, col) => { ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + (x2 > cx ? 24 : -24), 330); ctx.bezierCurveTo(cx + (x2 > cx ? 24 : -24), cy - 250, x2, cy - 160, x2, y2); ctx.stroke(); };
  wire(cx - 0.12 * s, cy + 0.04 * s, '#ff5a5a');
  wire(cx + 0.12 * s, cy + 0.04 * s, '#4aa3ff');
  // varredura
  const sw = seg(t, 82.2, 84.2);
  if (sw > 0 && sw < 1) { const y = lerp(330, 1130, sw); const g = ctx.createLinearGradient(0, y - 60, 0, y + 6); g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(1, 'rgba(160,230,255,0.5)'); ctx.fillStyle = g; ctx.fillRect(90, y - 60, 780, 66); }
  ctx.restore();
  // tomada fantasma
  ctx.save(); ctx.globalAlpha *= 0.85;
  rrect(cx - s / 2, cy - s / 2, s, s, s * 0.16); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(190,235,255,0.8)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, s * 0.34, 0, 7); ctx.stroke();
  for (const [hx, hy] of [[-0.12, 0.04], [0.12, 0.04]]) { ctx.beginPath(); ctx.arc(cx + hx * s, cy + hy * s, 0.042 * s, 0, 7); ctx.fillStyle = 'rgba(190,235,255,0.9)'; ctx.fill(); }
  ctx.restore();
  // furo do meio vazio
  const hx = cx, hy = cy - 0.1 * s;
  const em = seg(t, VOP('c_buraco', 1) - 0.2, VOP('c_buraco', 1) + 0.3);
  ctx.save(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 20; ctx.lineWidth = 5; ctx.strokeStyle = em > 0 ? COL.red : 'rgba(190,235,255,0.9)';
  ctx.beginPath(); ctx.arc(hx, hy, 0.042 * s + (em > 0 ? 10 + 4 * Math.sin(t * 6) : 0), 0, 7); ctx.stroke(); ctx.restore();
  if (em > 0) { ctx.save(); ctx.globalAlpha = em; ctx.setLineDash([12, 10]); ctx.strokeStyle = rgba(COL.red, 0.7); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx, hy - 30); ctx.lineTo(hx, 360); ctx.stroke(); ctx.restore(); xmark(hx + 70, 420, 22 * eback(em), COL.red, 10); }
  // pino entrando
  const pin = eio(seg(t, T('c_naoexiste') + 0.1, T('c_naoexiste') + 0.9));
  if (pin > 0) {
    ctx.save(); ctx.globalAlpha = pin; const sc = lerp(1.8, 1, pin);
    ctx.translate(hx, hy); ctx.scale(sc, sc); ctx.beginPath(); ctx.arc(0, 0, 0.04 * s, 0, 7); ctx.fillStyle = COL.accent; ctx.fill(); ctx.restore();
  }
  ctx.restore();
  pill(['sem fio nenhum'], 640, 520, { size: 40, border: COL.red, col: '#ffb3b3', alpha: win(t, VOP('c_buraco', 1) + 0.2, VOP('c_buraco', 1) + 0.5, T('c_naoexiste') + 0.6, T('c_naoexiste') + 1.0), tail: false });
  pill(['fio-terra: não existe'], 480, 1060, { size: 42, border: COL.red, col: '#ffb3b3', alpha: win(t, VOP('c_naoexiste', 1), VOP('c_naoexiste', 1) + 0.4, 91.6, 92), tail: false });
}

/* ================= CENA 8: só o Brasil acende ================= */
function scene8(t) {
  const lon0 = -62 + (t - 92) * 1.6, lat0 = -2;
  const a = eo(seg(t, 92, 92.8));
  const br = eio(seg(t, VOP('c_fim', 1) - 0.4, VOP('c_fim', 1) + 0.6));
  ctx.save(); ctx.globalAlpha = a;
  globe(GL.cx, GL.cy, GL.R, lon0, lat0, { brazil: br, land: '#222b36', brOutline: 0.6, halo: 0.4 });
  PINS.forEach(p => globePin(GL.cx, GL.cy, GL.R, lon0, lat0, p[0], p[1], p[2], 64, 1 - seg(t, 92.6, 93.8)));
  globePin(GL.cx, GL.cy, GL.R, lon0, lat0, -50, -12, 'N', 88, 1, COL.accent);
  ctx.restore();
  // balão de comentário
  const b = seg(t, T('c_comenta'), T('c_comenta') + 0.5);
  if (b > 0) {
    ctx.save(); ctx.translate(690, 430); const s = eback(b); ctx.scale(s, s);
    rrect(-150, -85, 300, 170, 40); ctx.fillStyle = COL.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-130, 140); ctx.lineTo(-30, 80); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 12; ctx.beginPath(); ctx.arc(-60 + i * 60, -bob, 20, 0, 7); ctx.fillStyle = '#1a1d22'; ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- títulos ---------- */
const TITLES = [['ANOS 80', 's2'], ['O PERIGO', 's3'], ['O PADRÃO DO MUNDO', 's4'], ['O PADRÃO BRASILEIRO', 's5'], ['POR QUE ESSE FORMATO', 's6'], ['O PROBLEMA', 's7']];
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
  MAIN.save(); MAIN.globalAlpha = alpha; MAIN.translate(FX, FY); MAIN.scale(scale, scale); MAIN.translate(-FX, -FY); MAIN.drawImage(c, 0, 0); MAIN.restore();
}
const TR = 0.45;
function background() {
  const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 80, W * 0.45, H * 0.45, H * 0.85);
  g.addColorStop(0, '#1a212c'); g.addColorStop(0.55, '#10151d'); g.addColorStop(1, '#07090d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// posição (no tempo do roteiro) de um pedaço de legenda da narração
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
  g.addColorStop(0, 'rgba(7,9,13,0)'); g.addColorStop(0.35, 'rgba(7,9,13,0.72)'); g.addColorStop(0.8, 'rgba(7,9,13,0.72)'); g.addColorStop(1, 'rgba(7,9,13,0)');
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
  g.addColorStop(0, 'rgba(7,9,13,0)'); g.addColorStop(0.4, 'rgba(7,9,13,0.5)'); g.addColorStop(1, 'rgba(7,9,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(7,9,13,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
