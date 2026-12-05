'use strict';
/* ================================================================
   "O que acontece entre você apertar 'pagar' e o Pix cair"
   Animação 1080x1920, 30 fps, totalmente determinística: render(t).
   ================================================================ */
const W = 1080, H = 1920, FPS = 30, DUR = 115;
const U = 40, C30 = 0.8660254;
const BASE_FX = 480, BASE_FY = 760;           // ponto focal (área segura)
const SAFE = { x0: 60, x1: 900, y0: 300, y1: 1150 }; // área pra textos do palco
const FONT = "Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COL = {
  bg0: '#041a20', bg1: '#0c3640', ground: '#0e3b45', groundSide: '#082a32',
  grid: 'rgba(62,240,208,0.06)', road: '#0a2a32', accent: '#3ef0d0',
  money: '#22c47a', text: '#eef8f7', muted: '#9cc3c7', blue: '#3b7ff0',
  yellow: '#f0bf2c', bc: '#d3e2e6', amber: '#ffb31f', red: '#ff4f62',
  steel: '#55737c', skin: '#e9bb93', dark: '#0a1d23',
};

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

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

/* ---------------- mundo: posições ---------------- */
const BLUE = { x: 1, y: 9, w: 3, d: 3, h: 3.2 };
const YEL = { x: 9, y: 1, w: 3, d: 3, h: 3.2 };
const BCB = { x: 0, y: 0, w: 5, d: 5, h: 3.4 };
const DICT = { x: -6.6, y: 0.8, w: 2.6, d: 3.2, h: 4.8 };
const VAULT = i => ({ x: 0.45 + i * 0.86, y: 0.35, w: 0.74, d: 0.8, h: 1.3 });
function youPos(t) { return t > 90 ? [1.7, 14.2] : [2.5, 14.5]; }
function friendPos(t) { return t > 90 ? [3.6, 14.0] : [14.5, 2.5]; }
function phoneProj(who, t) {
  const [x, y] = who === 'you' ? youPos(t) : friendPos(t);
  const p = P(x, y, 0);
  return [p[0] + 0.34 * U, p[1] - 1.2 * U];
}

/* ---------------- bloquinho R$ 50 ---------------- */
const blockPath = makePath([
  K(0, 2.5, 14.5, 1.2, { s: 0, v: 0 }),
  K(1.45, 2.5, 14.5, 1.2, { s: 0.15, v: 0 }),
  K(1.75, 2.5, 14.5, 1.4, { s: 0.35, v: 1 }),
  K(3.1, 2.5, 14.2, 2.5, { s: 1 }),
  K(6.9, 2.5, 14.2, 2.5),
  K(8.6, 2.5, 12.9, 0.35, { arc: 0.8 }),
  K(25.0, 2.5, 12.9, 0.35),
  K(26.2, 2.5, 11.4, 0.42),
  K(27.0, 2.5, 10.5, 0.42),
  K(35.3, 2.5, 10.5, 0.42),
  K(36.7, 2.5, 8.75, 0.32),
  K(39.0, 2.5, 8.3, 0.32),
  K(41.3, 2.5, 7.0, 0.32),
  K(42.4, 2.5, 7.0, 0.32),
  K(44.2, 2.5, 4.7, 0.4),
  K(45.6, 2.5, 3.85, 0.85),
  K(59.2, 2.5, 3.85, 0.85),
  K(60.6, 1.82, 0.75, 1.62, { arc: 0.7 }),
  K(65.6, 1.82, 0.75, 1.62),
  K(67.9, 3.54, 0.75, 1.62, { arc: 1.1 }),
  K(72.3, 3.54, 0.75, 1.62),
  K(73.4, 5.7, 2.5, 0.35, { arc: 0.6 }),
  K(74.5, 8.4, 2.5, 0.35),
  K(74.75, 9.3, 2.5, 0.35, { v: 0 }),
  K(75.05, 11.7, 2.5, 0.35, { v: 0 }),
  K(75.3, 12.5, 2.5, 0.35, { v: 1 }),
  K(76.2, 14.5, 2.5, 1.2, { s: 0.2, v: 0, arc: 0.7 }),
  K(101.5, 1.7, 14.2, 1.2, { s: 0, v: 0 }),
  K(101.9, 1.7, 14.2, 1.5, { s: 0.45, v: 1 }),
  K(103.3, 1.95, 10.45, 0.5, { s: 1, arc: 1.3 }),
  K(105.4, 1.95, 10.45, 0.5),
  K(107.5, 3.15, 10.45, 0.5, { arc: 1.0 }),
  K(110.0, 3.15, 10.45, 0.5),
  K(110.8, 3.15, 10.45, 1.5),
  K(111.2, 3.15, 10.45, 1.7, { v: 0, s: 1.4 }),
]);
function blockHost(p) {
  const [x, y] = p;
  const inR = (b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.d;
  if (inR(BLUE)) return 'blue';
  if (inR(BCB)) return 'bc';
  if (inR(YEL)) return 'yellow';
  if (x > 2 && x < 3 && y >= 5 && y <= 9) return 'tunnel';
  return null;
}
function drawBlock(t, b) {
  if (!b || b.v <= 0.01 || b.s <= 0.01) return;
  const [x, y, z] = b.p, s = b.s;
  const bob = (t > 3 && t < 7) ? Math.sin(t * 3) * 0.06 : 0;
  const w = 0.9 * s, h = 0.42 * s;
  const X = x - w / 2, Y = y - w / 2, Z = z + bob;
  ctx.save(); ctx.globalAlpha *= b.v;
  // halo
  const c = P(x, y, Z + h / 2);
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 1.4 * U * s);
  g.addColorStop(0, 'rgba(62,240,208,0.45)'); g.addColorStop(1, 'rgba(62,240,208,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], 1.4 * U * s, 0, 7); ctx.fill();
  box(X, Y, Z, w, w, h, COL.money, { top: '#3fe29a', left: '#1fb06c', right: '#13814e', edgeCol: 'rgba(220,255,235,0.6)' });
  faceText('T', X, Y, Z + h, 'R$ 50', w / 2, w / 2, 0.3 * s, '#06331f', 900);
  // lacre (certificado)
  const seal = win(t, 41.4, 41.9, 74.4, 74.7);
  if (seal > 0) {
    const sp = P(X + w, Y + w, Z + h);
    const r = 0.26 * U * s * (t < 41.9 ? eback(seg(t, 41.4, 41.9)) : 1);
    ctx.globalAlpha = b.v * seal;
    ctx.beginPath(); ctx.arc(sp[0], sp[1] - 2, r, 0, 7); ctx.fillStyle = '#ffd34d'; ctx.fill();
    ctx.lineWidth = r * 0.18; ctx.strokeStyle = '#a0730c'; ctx.stroke();
    // cadeado
    ctx.fillStyle = '#6b4b00';
    ctx.fillRect(sp[0] - r * 0.38, sp[1] - 2 - r * 0.05, r * 0.76, r * 0.55);
    ctx.beginPath(); ctx.arc(sp[0], sp[1] - 2 - r * 0.08, r * 0.26, Math.PI, 0); ctx.lineWidth = r * 0.14; ctx.strokeStyle = '#6b4b00'; ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- personagens / celulares ---------------- */
function person(x, y, shirt, t, who, alpha = 1) {
  const [px, py] = P(x, y, 0);
  ctx.save(); ctx.globalAlpha *= alpha;
  ellipse(px, py, 0.6 * U, 0.3 * U, 'rgba(0,0,0,0.28)');
  // pernas
  ctx.fillStyle = '#1b3440';
  rrect(px - 0.28 * U, py - 0.75 * U, 0.22 * U, 0.75 * U, 0.08 * U); ctx.fill();
  rrect(px + 0.06 * U, py - 0.75 * U, 0.22 * U, 0.75 * U, 0.08 * U); ctx.fill();
  // tronco
  const g = ctx.createLinearGradient(px - 0.4 * U, 0, px + 0.4 * U, 0);
  g.addColorStop(0, shade(shirt, 0.15)); g.addColorStop(1, shade(shirt, -0.3));
  ctx.fillStyle = g; rrect(px - 0.4 * U, py - 1.65 * U, 0.8 * U, 1.0 * U, 0.3 * U); ctx.fill();
  // cabeça
  ctx.beginPath(); ctx.arc(px, py - 2.0 * U, 0.33 * U, 0, 7); ctx.fillStyle = COL.skin; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py - 2.06 * U, 0.34 * U, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 0.16 * U;
  ctx.strokeStyle = who === 'you' ? '#2a1d17' : '#5a3a1e'; ctx.stroke();
  // braço
  ctx.strokeStyle = shade(shirt, -0.1); ctx.lineWidth = 0.18 * U; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px + 0.3 * U, py - 1.45 * U); ctx.lineTo(px + 0.36 * U, py - 1.05 * U); ctx.stroke();
  ctx.restore();
  drawPhone(who, t, alpha);
}

const PH_W = 0.36 * U, PH_H = PH_W * 740 / 360;
function drawPhone(who, t, alpha = 1) {
  let [cx, cy] = phoneProj(who, t);
  // vibração do celular do amigo
  let vib = 0;
  if (who === 'friend') vib = win(t, 75.5, 75.7, 77.6, 78.2);
  if (vib > 0) cx += Math.sin(t * 90) * 0.35 * vib;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.translate(cx - PH_W / 2, cy - PH_H / 2);
  const k = PH_W / 360; ctx.scale(k, k);
  // corpo
  rrect(0, 0, 360, 740, 52); ctx.fillStyle = '#0d171b'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#2d4750'; ctx.stroke();
  const onScreen = CAM.z * PH_W;
  ctx.save(); rrect(14, 14, 332, 712, 40); ctx.clip();
  ctx.fillStyle = '#0f2a31'; ctx.fillRect(0, 0, 360, 740);
  if (onScreen > 70) phoneUI(who, t); else { ctx.fillStyle = rgba(COL.accent, 0.35); ctx.fillRect(14, 14, 332, 712); }
  ctx.restore();
  // mão
  ctx.beginPath(); ctx.ellipse(170, 735, 120, 60, 0, Math.PI, 0); ctx.fillStyle = COL.skin; ctx.fill();
  if (vib > 0) { // ondas de vibração
    ctx.strokeStyle = rgba(COL.accent, 0.8 * vib); ctx.lineWidth = 10; ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) for (let i = 0; i < 2; i++) {
      const xx = sgn < 0 ? -30 - i * 30 : 390 + i * 30;
      ctx.beginPath(); ctx.arc(sgn < 0 ? 40 : 320, 300, Math.abs(xx - (sgn < 0 ? 40 : 320)), sgn < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, sgn < 0 ? Math.PI * 1.2 : Math.PI * 0.2); ctx.stroke();
    }
  }
  ctx.restore();
}
function uiText(s, x, y, size, col, w = 800, align = 'left') {
  ctx.font = `${w} ${size}px ${FONT}`; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function uiButton(label, y, pressed, col = COL.money) {
  const s = pressed ? 0.94 : 1;
  ctx.save(); ctx.translate(180, y + 45); ctx.scale(s, s);
  rrect(-140, -45, 280, 90, 45); ctx.fillStyle = pressed ? shade(col, -0.25) : col; ctx.fill();
  uiText(label, 0, 2, 38, '#05261a', 900, 'center');
  ctx.restore();
}
function phoneUI(who, t) {
  if (who === 'friend') {
    uiText('14:32', 180, 150, 76, '#dff4f2', 300, 'center');
    uiText('sexta-feira', 180, 215, 26, COL.muted, 600, 'center');
    const n = seg(t, 75.5, 76.0);
    if (n > 0) {
      ctx.save(); ctx.translate(0, (1 - eo(n)) * -260); ctx.globalAlpha *= n;
      rrect(30, 280, 300, 210, 28); ctx.fillStyle = 'rgba(230,250,247,0.96)'; ctx.fill();
      rrect(52, 302, 52, 52, 14); ctx.fillStyle = COL.money; ctx.fill();
      uiText('R$', 78, 329, 22, '#04301b', 900, 'center');
      uiText('Pix recebido', 118, 328, 28, '#2c5a5f', 700);
      uiText('Você recebeu', 52, 395, 33, '#082228', 700);
      uiText('R$ 50,00', 52, 445, 44, '#0a7c4b', 900);
      ctx.restore();
    }
    return;
  }
  // seu celular
  if (t < 7) {
    uiText('Pix', 180, 80, 34, '#dff4f2', 800, 'center');
    uiText('Valor', 44, 165, 28, COL.muted, 600);
    uiText('R$ 50,00', 44, 225, 62, COL.accent, 900);
    uiText('Para', 44, 315, 28, COL.muted, 600);
    uiText('João S.', 44, 365, 44, '#f2fbfa', 800);
    const pressed = t > 0.75 && t < 1.15;
    if (t < 1.15) uiButton('Pagar', 590, pressed);
    else {
      rrect(40, 590, 280, 90, 45); ctx.fillStyle = '#16424b'; ctx.fill();
      uiText('Enviando', 180, 637, 34, '#bfe9e2', 800, 'center');
    }
    // dedo
    const fin = t < 0.75 ? 1 - eo(seg(t, 0.15, 0.75)) : t < 1.15 ? 0 : eo(seg(t, 1.15, 1.7));
    if (t < 1.75) {
      ctx.save(); ctx.translate(205 + fin * 160, 640 + fin * 260); ctx.rotate(-0.45);
      rrect(-46, -10, 92, 420, 46); ctx.fillStyle = '#e2b088'; ctx.fill();
      rrect(-30, 4, 60, 70, 26); ctx.fillStyle = '#f3d2b8'; ctx.fill();
      ctx.restore();
      if (pressed) { ctx.beginPath(); ctx.arc(180, 635, 70 + (t - 0.75) * 240, 0, 7); ctx.strokeStyle = rgba(COL.accent, 1 - (t - 0.75) / 0.4); ctx.lineWidth = 8; ctx.stroke(); }
    }
    return;
  }
  if (t < 22.1) {
    uiText('Confira o Pix', 180, 80, 34, '#dff4f2', 800, 'center');
    uiText('R$ 50,00', 44, 170, 58, COL.accent, 900);
    const n = eo(seg(t, 18.5, 19.2));
    uiText('Para', 44, 255, 28, COL.muted, 600);
    if (n > 0) {
      ctx.save(); ctx.globalAlpha *= n; ctx.translate((1 - n) * 40, 0);
      rrect(30, 280, 300, 230, 24); ctx.fillStyle = rgba(COL.accent, 0.12 + 0.1 * Math.sin(t * 5) ** 2); ctx.fill();
      uiText('João S.', 50, 325, 46, '#ffffff', 900);
      ctx.beginPath(); ctx.arc(62, 392, 11, 0, 7); ctx.fillStyle = COL.yellow; ctx.fill();
      uiText('Banco do', 84, 392, 28, '#d9efed', 600);
      uiText('seu amigo', 84, 428, 28, '#d9efed', 600);
      uiText('Conta 12345-6', 50, 478, 28, COL.muted, 600);
      ctx.restore();
    } else {
      rrect(30, 280, 300, 230, 24); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    }
    uiButton('Confirmar', 590, false);
    return;
  }
  // senha
  uiText('Digite sua senha', 180, 90, 32, '#dff4f2', 800, 'center');
  const nd = Math.floor(clamp((t - 22.3) / 1.3) * 6.999);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(70 + i * 44, 190, 14, 0, 7);
    if (i < nd) { ctx.fillStyle = COL.accent; ctx.fill(); } else { ctx.lineWidth = 4; ctx.strokeStyle = COL.muted; ctx.stroke(); }
  }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const kx = 80 + c * 100, ky = 300 + r * 95;
    ctx.beginPath(); ctx.arc(kx, ky, 38, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    const lab = r < 3 ? String(r * 3 + c + 1) : (c === 1 ? '0' : '');
    if (lab) uiText(lab, kx, ky + 2, 34, '#dff4f2', 600, 'center');
  }
  if (t > 23.7) {
    ctx.fillStyle = 'rgba(8,40,46,0.92)'; ctx.fillRect(0, 0, 360, 740);
    uiText('Analisando…', 180, 370, 34, COL.accent, 800, 'center');
  }
}

/* ---------------- prédios ---------------- */
function windows(kind, X, Y, Z, cols, rows, faceW, faceH, col) {
  const mw = faceW / cols, mh = faceH / rows;
  face(kind, X, Y, Z, () => {
    ctx.fillStyle = col;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      ctx.fillRect(c * mw + mw * 0.22, r * mh + mh * 0.25, mw * 0.56, mh * 0.5);
  });
}
function bank(B, base, open, t, inner, dim = 0) {
  const col = dim ? mix(base, '#23414a', dim) : base;
  const fl = 0.2;
  box(B.x - 0.15, B.y - 0.15, 0, B.w + 0.3, B.d + 0.3, fl, shade(col, -0.35), { edge: false, top: mix(col, '#0c2830', 0.75) });
  if (open > 0.001 && inner) inner();
  const lift = eio(open) * 3.2, a = 1 - eio(clamp(open * 1.4));
  if (a > 0.003) {
    ctx.save(); ctx.globalAlpha *= a;
    const Z = fl + lift, h = B.h - fl;
    box(B.x, B.y, Z, B.w, B.d, h, col, { left: shade(col, -0.05), right: shade(col, -0.38), top: shade(col, 0.2) });
    windows('L', B.x, B.y + B.d, Z + h - 0.25, 3, 3, B.w, h - 1.0, rgba('#e8f6ff', dim ? 0.12 : 0.45));
    windows('R', B.x + B.w, B.y + B.d, Z + h - 0.25, 3, 3, B.d, h - 1.0, rgba('#e8f6ff', dim ? 0.08 : 0.28));
    // porta
    faceRect('L', B.x, B.y + B.d, Z + 0.95, B.w / 2 - 0.35, 0, 0.7, 0.95, shade(col, -0.55));
    faceRect('R', B.x + B.w, B.y + B.d, Z + 0.95, B.d / 2 - 0.35, 0, 0.7, 0.95, shade(col, -0.6));
    // telhado
    box(B.x - 0.1, B.y - 0.1, Z + h, B.w + 0.2, B.d + 0.2, 0.22, shade(col, 0.25), { edgeCol: 'rgba(255,255,255,0.35)' });
    ctx.restore();
  }
}
function bcBuilding(open, t, inner, dim = 0) {
  const B = BCB, col = dim ? mix(COL.bc, '#2a464e', dim) : COL.bc;
  box(B.x - 0.4, B.y - 0.4, 0, B.w + 0.8, B.d + 0.8, 0.14, shade(col, -0.45), { edge: false, top: mix(col, '#0c2830', 0.6) });
  box(B.x - 0.2, B.y - 0.2, 0.14, B.w + 0.4, B.d + 0.4, 0.12, shade(col, -0.3), { edge: false, top: mix(col, '#0c2830', 0.45) });
  const fl = 0.26;
  if (open > 0.001 && inner) {
    // paredes baixas do fundo
    box(B.x, B.y, fl, 0.15, B.d, 1.0, shade(col, -0.25), { edge: false });
    box(B.x, B.y, fl, B.w, 0.15, 1.0, shade(col, -0.2), { edge: false });
    inner();
  }
  const lift = eio(open) * 3.2, a = 1 - eio(clamp(open * 1.4));
  if (a > 0.003) {
    ctx.save(); ctx.globalAlpha *= a;
    const Z = fl + lift, h = B.h - fl;
    box(B.x, B.y, Z, B.w, B.d, h, col, { left: shade(col, -0.08), right: shade(col, -0.4), top: shade(col, 0.15) });
    // colunas
    face('L', B.x, B.y + B.d, Z + h - 0.55, () => {
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = rgba('#ffffff', dim ? 0.15 : 0.55); ctx.fillRect(0.3 + i * 0.68, 0.1, 0.28, h - 0.65);
        ctx.fillStyle = rgba('#0a2a33', dim ? 0.2 : 0.35); ctx.fillRect(0.58 + i * 0.68, 0.1, 0.4, h - 0.65);
      }
    });
    face('R', B.x + B.w, B.y + B.d, Z + h - 0.55, () => {
      for (let i = 0; i < 7; i++) { ctx.fillStyle = rgba('#0a2a33', dim ? 0.15 : 0.3); ctx.fillRect(0.58 + i * 0.68, 0.1, 0.4, h - 0.65); }
    });
    box(B.x - 0.12, B.y - 0.12, Z + h - 0.5, B.w + 0.24, B.d + 0.24, 0.5, shade(col, 0.1), { edgeCol: 'rgba(255,255,255,0.4)' });
    box(B.x + 1.3, B.y + 1.3, Z + h, 2.4, 2.4, 0.5, shade(col, 0.05));
    box(B.x + 1.9, B.y + 1.9, Z + h + 0.5, 1.2, 1.2, 0.35, dim ? shade(col, 0) : COL.accent, { top: dim ? undefined : '#7ff7e2' });
    ctx.restore();
  }
}
function dictCabinet(t) {
  const D = DICT;
  box(D.x, D.y, 0, D.w, D.d, D.h, '#2e5862', { left: '#3a6b76', right: '#244852', top: '#4f8590' });
  const hl = win(t, 12.6, 13.2, 17.5, 18.5);
  const rows = 16, colsL = 9, colsR = 11;
  const shimmer = (i, j) => hl * (0.5 + 0.5 * Math.sin(t * 6 + i * 1.7 + j * 2.3));
  face('L', D.x, D.y + D.d, D.h - 0.75, () => {
    const mw = D.w / colsL, mh = (D.h - 0.95) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < colsL; c++) {
      ctx.fillStyle = `rgba(${lerp(170, 62, shimmer(r, c))},${lerp(215, 240, shimmer(r, c))},${lerp(220, 208, shimmer(r, c))},${0.22 + 0.4 * shimmer(r, c)})`;
      ctx.fillRect(c * mw + 0.03, r * mh + 0.03, mw - 0.06, mh - 0.06);
      ctx.fillStyle = 'rgba(10,35,42,0.6)'; ctx.fillRect(c * mw + mw * 0.38, r * mh + mh * 0.42, mw * 0.24, mh * 0.16);
    }
  });
  face('R', D.x + D.w, D.y + D.d, D.h - 0.75, () => {
    const mw = D.d / colsR, mh = (D.h - 0.95) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < colsR; c++) {
      ctx.fillStyle = `rgba(150,200,205,${0.12 + 0.3 * shimmer(r + 3, c)})`;
      ctx.fillRect(c * mw + 0.03, r * mh + 0.03, mw - 0.06, mh - 0.06);
    }
  });
  faceText('L', D.x, D.y + D.d, D.h, 'DICT', D.w / 2, 0.38, 0.5, '#e8fffb', 900);
  // gaveta que abre
  const o = eio(seg(t, 15.0, 15.8)) * (1 - eio(seg(t, 19.5, 20.5)));
  if (o > 0) {
    const mw = D.w / colsL, mh = (D.h - 0.95) / rows;
    const gx = D.x + 4 * mw, gz = D.h - 0.75 - 9 * mh;
    box(gx, D.y + D.d, gz - mh, mw, 0.9 * o, mh, '#3ef0d0', { top: '#a9fff0', left: '#2cc4a8', right: '#1d8e7a' });
  }
}
function vault(i, t, kind) {
  const V = VAULT(i);
  const col = kind === 'blue' ? '#2f5f8a' : kind === 'yellow' ? '#7d6a26' : COL.steel;
  const glowCol = kind === 'blue' ? COL.blue : kind === 'yellow' ? COL.yellow : null;
  box(V.x, V.y, 0.26, V.w, V.d, V.h, col);
  face('L', V.x, V.y + V.d, 0.26 + V.h, () => {
    // porta redonda
    ctx.beginPath(); ctx.arc(V.w / 2, 0.78, 0.26, 0, 7); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
    ctx.lineWidth = 0.05; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
    // visor
    ctx.fillStyle = glowCol ? glowCol : 'rgba(160,200,205,0.35)'; ctx.fillRect(0.1, 0.12, V.w - 0.2, 0.22);
  });
  if (glowCol) {
    const c = P(V.x + V.w / 2, V.y + V.d / 2, 0.26 + V.h);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 1.1 * U);
    g.addColorStop(0, rgba(glowCol, 0.25 + 0.1 * pulse)); g.addColorStop(1, rgba(glowCol, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], 1.1 * U, 0, 7); ctx.fill(); ctx.restore();
  }
}

/* ---------------- câmera ---------------- */
const BLK = t => { const b = blockPath(t); return P(b.p[0], b.p[1], b.p[2] + 0.2); };
const W3 = (x, y, z) => () => P(x, y, z);
const PH = who => t => phoneProj(who, t);
const NUM = t => { const n = numPath(t); return P(n.p[0], n.p[1], n.p[2]); };
const ENV = t => { const n = envPath(t); return P(n.p[0], n.p[1], n.p[2]); };
const ZPH = 860 / PH_H; // zoom do close no celular
const CK = [];
const ck = (t, f, z, ox = 0, oy = 0) => CK.push({ t, f, z, ox, oy });
ck(0, PH('you'), ZPH * 1.04, 0, -20);
ck(1.4, PH('you'), ZPH, 0, -20);
ck(3.0, BLK, 3.2, 0, 60);
ck(6.0, W3(6.2, 7.2, 0.8), 0.78, 0, 40);
ck(6.9, W3(6.2, 7.2, 0.8), 0.76, 0, 40);
ck(8.7, W3(2.5, 12.2, 1.0), 1.75, 0, 60);
ck(11.3, W3(2.5, 11.6, 1.6), 1.85, 0, 80);
ck(12.8, W3(-4.4, 3.2, 2.6), 1.65, 0, -40);
ck(18.1, W3(-4.6, 3.4, 2.5), 1.62, 0, -40);
ck(19.6, PH('you'), ZPH, 0, -20);
ck(23.5, PH('you'), ZPH, 0, -20);
ck(25.3, W3(2.5, 10.8, 0.6), 3.0, 0, 190);
ck(34.9, W3(2.5, 10.6, 0.6), 3.05, 0, 190);
ck(37.0, W3(1.2, 7.3, 0.6), 1.45, 0, 120);
ck(39.0, W3(1.4, 7.6, 0.6), 1.5, 0, 120);
ck(42.4, BLK, 2.0, 0, 120);
ck(45.2, W3(2.4, 2.9, 0.8), 2.3, 0, 220);
ck(60.6, W3(2.4, 2.4, 0.8), 2.4, 0, 250);
ck(62.2, W3(6.6, 2.0, 1.6), 1.15, 0, 260);
ck(64.4, W3(6.6, 2.0, 1.6), 1.15, 0, 260);
ck(65.8, W3(2.4, 2.4, 0.8), 2.4, 0, 250);
ck(72.0, W3(2.4, 2.4, 0.8), 2.35, 0, 250);
ck(73.3, BLK, 1.7, 0, 100);
ck(75.0, W3(12.5, 2.6, 1.0), 1.9, 0, 100);
ck(76.6, PH('friend'), ZPH, 0, -20);
ck(77.5, PH('friend'), ZPH * 0.96, 0, -20);
ck(78.8, W3(14.5, 2.5, 1.4), 3.1, 0, 260);
ck(83.6, W3(14.5, 2.5, 1.4), 3.0, 0, 260);
ck(86.2, W3(6.2, 7.2, 0.8), 0.07, 95, 271);
ck(97.6, W3(6.2, 7.2, 0.8), 0.07, 95, 271);
ck(100.3, W3(2.6, 11.5, 1.0), 1.55, 0, 120);
ck(101.4, W3(2.6, 11.8, 1.0), 1.6, 0, 120);
ck(103.0, W3(2.5, 10.8, 0.6), 2.6, 0, 150);
ck(109.6, W3(2.6, 10.7, 0.6), 2.65, 0, 150);
ck(111.0, BLK, 4.2, 0, 120);
ck(115, BLK, 4.4, 0, 120);

function camRaw(t) {
  let i = 0;
  while (i < CK.length - 2 && t >= CK[i + 1].t) i++;
  const a = CK[i], b = CK[i + 1];
  const u = eio(seg(t, a.t, b.t));
  const A = a.f(t), B = b.f(t);
  const lz0 = Math.log(a.z), lz1 = Math.log(b.z);
  const z = Math.exp(lerp(lz0, lz1, u));
  let up = u;
  if (Math.abs(lz1 - lz0) > 0.25) up = (1 / a.z - 1 / z) / (1 / a.z - 1 / b.z);
  return { px: lerp(A[0], B[0], up), py: lerp(A[1], B[1], up), z, ox: lerp(a.ox, b.ox, u), oy: lerp(a.oy, b.oy, u) };
}
function updateCamera(t) {
  // média móvel curta -> movimento contínuo, sem trancos
  const N = 5, span = 0.3;
  let px = 0, py = 0, lz = 0, ox = 0, oy = 0;
  for (let k = 0; k < N; k++) {
    const tt = clamp(t + (k / (N - 1) - 0.5) * span, 0, DUR);
    const c = camRaw(tt); px += c.px; py += c.py; lz += Math.log(c.z); ox += c.ox; oy += c.oy;
  }
  CAM.px = px / N; CAM.py = py / N; CAM.z = Math.exp(lz / N) * (1 + 0.012 * Math.sin(t * 0.7));
  CAM.fx = BASE_FX + ox / N; CAM.fy = BASE_FY + oy / N;
}

/* ---------------- outros objetos móveis ---------------- */
const numPath = makePath([
  K(7.3, 2.5, 14.5, 1.3, { s: 0, v: 0 }),
  K(7.7, 2.5, 14.3, 2.6, { s: 1, v: 1 }),
  K(8.7, 2.5, 12.4, 2.4),
  K(9.4, 2.6, 10.6, 4.2),
  K(11.4, 2.6, 10.6, 4.2),
  K(12.7, -5.0, 4.6, 3.2, { arc: 1.4 }),
  K(13.2, -5.0, 4.4, 2.4, { v: 0, s: 0.6 }),
]);
const envPath = makePath([
  K(60.9, 2.5, 3.85, 1.6, { s: 0, v: 0 }),
  K(61.2, 2.5, 3.6, 2.4, { s: 1, v: 1 }),
  K(62.9, 10.5, 2.5, 4.0, { arc: 1.2 }),
  K(64.2, 10.5, 2.5, 4.0),
  K(65.4, 2.8, 2.6, 2.4, { arc: 1.2 }),
  K(65.7, 2.8, 2.6, 2.2, { v: 0 }),
]);
function drawSprites(t) {
  // número de celular (chip)
  const n = numPath(t);
  if (n.v > 0.01 && t > 7.2 && t < 13.3) {
    const [sx, sy] = toScreen(...n.p);
    pill(['(11) 9••••-4321'], sx, sy, { size: 38, border: COL.blue, alpha: n.v, pop: n.s, tail: false });
  }
  // "?" sobre o banco
  const q = win(t, 9.2, 9.6, 11.2, 11.6);
  if (q > 0) {
    const [sx, sy] = toScreen(2.6, 10.6, 4.2);
    const bounce = 1 + 0.06 * Math.sin(t * 8);
    ctx.save(); ctx.globalAlpha = q; ctx.translate(sx + 235, sy + 20); ctx.scale(bounce * eback(seg(t, 9.2, 9.6)), bounce * eback(seg(t, 9.2, 9.6)));
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fillStyle = 'rgba(4,24,30,0.9)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = COL.amber; ctx.stroke();
    txt('?', 0, 3, 64, COL.amber, { w: 900 }); ctx.restore();
  }
  // envelope / resposta
  const e = envPath(t);
  if (e.v > 0.01 && t > 60.9 && t < 65.8) {
    const [sx, sy] = toScreen(...e.p);
    ctx.save(); ctx.globalAlpha = e.v; ctx.translate(sx, sy); ctx.scale(e.s, e.s);
    if (t < 64.2) {
      rrect(-46, -32, 92, 64, 8); ctx.fillStyle = '#f2fbfa'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = COL.accent; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-44, -28); ctx.lineTo(0, 6); ctx.lineTo(44, -28); ctx.strokeStyle = '#2a6f74'; ctx.lineWidth = 5; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fillStyle = COL.money; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#d8ffe9'; ctx.stroke(); check(0, 2, 22, '#ffffff', 8);
    }
    ctx.restore();
  }
}
function check(x, y, s, col, lw) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - s * 0.9, y); ctx.lineTo(x - s * 0.25, y + s * 0.65); ctx.lineTo(x + s, y - s * 0.7); ctx.stroke(); ctx.restore();
}

/* ---------------- cenário ---------------- */
const roadDecals = [
  [2.1, 12.1, 0.8, 2.6], [12.1, 2.1, 2.6, 0.8], [5.2, 2.1, 3.7, 0.8],
];
function groundAndRoads(t) {
  // plataforma
  const gx0 = -9, gy0 = -4, gx1 = 18, gy1 = 18;
  box(gx0, gy0, -0.7, gx1 - gx0, gy1 - gy0, 0.7, COL.ground, { top: COL.ground, left: '#0a3038', right: '#072329', edge: false });
  ctx.strokeStyle = COL.grid; ctx.lineWidth = 0.8; ctx.beginPath();
  for (let x = gx0; x <= gx1; x++) { const a = P(x, gy0), b = P(x, gy1); ctx.moveTo(...a); ctx.lineTo(...b); }
  for (let y = gy0; y <= gy1; y++) { const a = P(gx0, y), b = P(gx1, y); ctx.moveTo(...a); ctx.lineTo(...b); }
  ctx.stroke();
  for (const [x, y, w, d] of roadDecals) poly([P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], '#0a2c34');
  // rodovia "internet comum"
  const hx = -2.5, hw = 1.7;
  poly([P(hx, gy0), P(hx + hw, gy0), P(hx + hw, gy1), P(hx, gy1)], '#13262c');
  ctx.save(); ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 4; ctx.strokeStyle = 'rgba(230,230,200,0.25)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(...P(hx + hw / 2, gy0)); ctx.lineTo(...P(hx + hw / 2, gy1)); ctx.stroke(); ctx.restore();
  // rota pontilhada (cena 1)
  const r = win(t, 6.0, 6.5, 7.4, 8.2);
  if (r > 0) {
    const pts = [[2.5, 14.5], [2.5, 10.5], [2.5, 2.5], [10.5, 2.5], [14.5, 2.5]];
    ctx.save(); ctx.globalAlpha = r; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 30;
    ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const prog = eo(seg(t, 6.0, 6.9)) * (pts.length - 1);
    ctx.beginPath(); ctx.moveTo(...P(...pts[0], 0.05));
    for (let i = 1; i < pts.length; i++) {
      const u = clamp(prog - (i - 1)); if (u <= 0) break;
      ctx.lineTo(...P(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u), 0.05));
    }
    ctx.stroke(); ctx.restore();
  }
}
const CAR_ICONS = ['play', 'heart', 'mail', 'img', 'chat'];
function cars(t) {
  const list = [];
  const hl = win(t, 36.4, 37.2, 46, 47.5);
  for (let i = 0; i < 18; i++) {
    const lane = i % 2;
    const base = -4 + ((i * 1.37) % 22);
    // anda-e-para (engarrafado)
    const prog = (t * 0.22 + Math.max(0, Math.sin(t * 1.3 + i)) * 0.25 + base) % 22;
    const y = -4 + prog;
    const x = -2.5 + 0.15 + lane * 0.8;
    list.push({ k: x + y + 0.3, f: () => {
      const col = ['#5b6f78', '#6a7b83', '#4d6470', '#73858c'][i % 4];
      box(x, y, 0, 0.6, 0.85, 0.32, col, { edge: false });
      const ic = CAR_ICONS[i % 5];
      face('T', x, y, 0.32, () => {
        ctx.fillStyle = hl > 0 ? `rgba(255,${200 - 80 * hl},${120 - 60 * hl},0.85)` : 'rgba(220,230,232,0.7)';
        ctx.lineWidth = 0.05; ctx.strokeStyle = ctx.fillStyle;
        const cx = 0.3, cy = 0.42;
        if (ic === 'play') { ctx.beginPath(); ctx.moveTo(cx - 0.1, cy - 0.15); ctx.lineTo(cx + 0.15, cy); ctx.lineTo(cx - 0.1, cy + 0.15); ctx.fill(); }
        else if (ic === 'heart') { ctx.beginPath(); ctx.arc(cx - 0.07, cy - 0.04, 0.08, 0, 7); ctx.arc(cx + 0.07, cy - 0.04, 0.08, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - 0.15, cy); ctx.lineTo(cx, cy + 0.17); ctx.lineTo(cx + 0.15, cy); ctx.fill(); }
        else if (ic === 'mail') { ctx.strokeRect(cx - 0.16, cy - 0.11, 0.32, 0.22); ctx.beginPath(); ctx.moveTo(cx - 0.16, cy - 0.11); ctx.lineTo(cx, cy + 0.02); ctx.lineTo(cx + 0.16, cy - 0.11); ctx.stroke(); }
        else if (ic === 'img') { ctx.strokeRect(cx - 0.16, cy - 0.13, 0.32, 0.26); ctx.beginPath(); ctx.moveTo(cx - 0.14, cy + 0.1); ctx.lineTo(cx - 0.03, cy - 0.03); ctx.lineTo(cx + 0.14, cy + 0.1); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(cx, cy, 0.14, 0, 7); ctx.fill(); }
      });
    } });
  }
  return list;
}
function tunnel(t, part) {
  const vis = clamp(seg(t, 36.0, 37.5)) * (1 - seg(t, 46.5, 48.5)) + (t > 4 && t < 34 ? 0.35 : 0) + (t > 48.5 && t < 84 ? 0.35 : 0);
  if (vis <= 0.01) return;
  const hl = win(t, 38.6, 39.3, 44.5, 46);
  const x = 2, y = 5, w = 1, d = 4, h = 1.0;
  ctx.save(); ctx.globalAlpha *= Math.min(1, vis);
  if (part === 'floor') {
    poly([P(x, y, 0.02), P(x + w, y, 0.02), P(x + w, y + d, 0.02), P(x, y + d, 0.02)], '#0b4a50');
    // luzes no chão
    ctx.fillStyle = rgba(COL.accent, 0.3 + 0.5 * hl);
    for (let i = 0; i < 8; i++) { const yy = y + ((i * 0.5 + t * 1.5 * hl) % d); poly([P(x + 0.45, yy, 0.03), P(x + 0.55, yy, 0.03), P(x + 0.55, yy + 0.2, 0.03), P(x + 0.45, yy + 0.2, 0.03)], ctx.fillStyle); }
  } else {
    // paredes translúcidas (arco)
    const a = 0.28 + 0.25 * hl;
    poly([P(x, y + d, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x, y + d, h)], rgba(COL.accent, 0)); // boca
    poly([P(x + w, y, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x + w, y, h)], rgba('#1fb7a0', a));
    poly([P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h)], rgba('#5cf5dc', a * 0.9));
    ctx.strokeStyle = rgba(COL.accent, 0.5 + 0.5 * hl); ctx.lineWidth = 1.2;
    for (let i = 0; i <= 8; i++) { const yy = y + i * d / 8; ctx.beginPath(); ctx.moveTo(...P(x + w, yy, 0)); ctx.lineTo(...P(x + w, yy, h)); ctx.lineTo(...P(x, yy, h)); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(...P(x + w, y, h)); ctx.lineTo(...P(x + w, y + d, h)); ctx.stroke();
  }
  ctx.restore();
}
function scannerAndConveyor(t) {
  const fl = 0.2;
  poly([P(2.15, 9.05, fl + 0.01), P(2.85, 9.05, fl + 0.01), P(2.85, 11.95, fl + 0.01), P(2.15, 11.95, fl + 0.01)], '#0d2c33');
  ctx.strokeStyle = 'rgba(62,240,208,0.25)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 12; i++) { const yy = 9.05 + ((i * 0.25 + t * 0.4) % 2.9); ctx.beginPath(); ctx.moveTo(...P(2.15, yy, fl + 0.02)); ctx.lineTo(...P(2.85, yy, fl + 0.02)); ctx.stroke(); }
  // estado da luz: verde -> amarelo (análise) -> verde
  const amber = win(t, 30.9, 31.3, 32.9, 33.4);
  const on = t > 26.6 ? 1 : 0.25;
  const lc = mix('#3ef0d0', '#ffb31f', amber);
  // pilares + viga
  const P1 = [1.75, 10.35], P2 = [3.05, 10.35];
  box(P1[0], P1[1], fl, 0.2, 0.3, 1.5, '#365a63');
  // feixe
  const sweep = (Math.sin(t * 3) * 0.5 + 0.5) * 1.3;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  poly([P(1.95, 10.5, fl), P(3.05, 10.5, fl), P(3.05, 10.5, fl + 1.5), P(1.95, 10.5, fl + 1.5)], rgba(lc, 0.12 * on));
  poly([P(1.95, 10.5, fl + sweep), P(3.05, 10.5, fl + sweep), P(3.05, 10.5, fl + sweep + 0.1), P(1.95, 10.5, fl + sweep + 0.1)], rgba(lc, 0.7 * on));
  ctx.restore();
  return () => {
    box(P2[0], P2[1], fl, 0.2, 0.3, 1.5, '#365a63');
    box(P1[0], P1[1], fl + 1.5, 1.5, 0.3, 0.22, '#456d77');
    // lâmpada
    const c = P(2.5, 10.5, fl + 1.85);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 1.0 * U);
    g.addColorStop(0, rgba(lc, 0.9 * on)); g.addColorStop(1, rgba(lc, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], U, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(c[0], c[1], 0.16 * U, 0, 7); ctx.fillStyle = lc; ctx.fill();
  };
}
function drawers(t) {
  const fl = 0.2;
  for (const [x, lab] of [[1.45, 'A'], [2.65, 'B']]) {
    box(x, 10.0, fl, 1.0, 0.9, 0.25, '#2f5f8a', { top: '#1b3b57' });
    box(x, 10.0, fl, 1.0, 0.08, 0.5, '#4b86bb');
    box(x, 10.0, fl, 0.08, 0.9, 0.5, '#4b86bb');
  }
  return () => {
    for (const x of [1.45, 2.65]) {
      box(x + 0.92, 10.0, fl, 0.08, 0.9, 0.5, '#4b86bb');
      box(x, 10.82, fl, 1.0, 0.08, 0.5, '#5c97cc');
    }
  };
}

function drawWorld(t) {
  const b = blockPath(t);
  const host = blockHost(b.p);
  const dimS8 = win(t, 98.6, 100.5, 200, 201);
  groundAndRoads(t);
  tunnel(t, 'floor');
  if (host === 'tunnel') drawBlock(t, b);
  const items = cars(t);
  // DICT
  items.push({ k: -2.7, f: () => dictCabinet(t) });
  // Banco Central
  const bcOpen = clamp(seg(t, 42.6, 44.0)) * (1 - seg(t, 72.3, 73.6));
  items.push({ k: 5, f: () => bcBuilding(bcOpen, t, () => {
    for (let i = 0; i < 5; i++) vault(i, t, i === 1 ? 'blue' : i === 3 ? 'yellow' : null);
    // console SPI
    box(1.9, 3.4, 0.26, 1.2, 0.9, 0.5, '#1e4650', { top: '#2a6b72' });
    const glow = 0.5 + 0.5 * Math.sin(t * 5);
    faceRect('L', 1.9, 4.3, 0.7, 0.15, 0.08, 0.9, 0.25, rgba(COL.accent, 0.5 + 0.4 * glow));
    // feixe de leitura SPI -> cofre azul
    const sc = win(t, 53.2, 53.6, 55.8, 56.2);
    if (sc > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = P(2.5, 3.85, 0.9), c = P(1.82, 0.75, 1.6);
      ctx.strokeStyle = rgba(COL.accent, 0.8 * sc); ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...c); ctx.stroke(); ctx.restore();
    }
    if (host === 'bc') drawBlock(t, b);
  }, dimS8 * 0.85) });
  // banco azul
  const blueOpen = clamp(seg(t, 24.0, 25.3)) * (1 - seg(t, 36.9, 38.2)) + clamp(seg(t, 101.0, 102.3));
  items.push({ k: 13, f: () => bank(BLUE, COL.blue, blueOpen, t, () => {
    let after = null;
    if (t < 90) after = scannerAndConveyor(t); else after = drawers(t);
    if (host === 'blue') drawBlock(t, b);
    if (after) after();
  }) });
  // banco amarelo
  items.push({ k: 13.01, f: () => bank(YEL, COL.yellow, 0, t, null, dimS8 * 0.85) });
  // tunel (paredes)
  items.push({ k: 11.5, f: () => tunnel(t, 'walls') });
  // pessoas
  const [yx, yy] = youPos(t), [fx, fy] = friendPos(t);
  items.push({ k: yx + yy, f: () => person(yx, yy, '#1aa6a0', t, 'you') });
  items.push({ k: fx + fy + 0.01, f: () => person(fx, fy, '#e0702f', t, 'friend') });
  // bloco livre
  if (!host) items.push({ k: b.p[0] + b.p[1] + 0.5 + (b.p[2] > 1 ? 4 : 0), f: () => drawBlock(t, b) });
  items.sort((a, c) => a.k - c.k).forEach(it => it.f());
}

/* ---------------- fundo ---------------- */
function background(t) {
  const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 100, W * 0.45, H * 0.45, H * 0.85);
  g.addColorStop(0, '#0f4450'); g.addColorStop(0.55, '#08303a'); g.addColorStop(1, '#031419');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

/* ---------------- mapa do Brasil (cena 7) ---------------- */
const BR = [[-73.9, -7.4], [-73, -9.4], [-70.5, -11], [-69.5, -10.9], [-66.6, -9.9], [-65.3, -10.9], [-64.3, -12.5], [-61, -13.5], [-60, -15.1], [-58.2, -16.3], [-58.3, -17.5], [-57.5, -18.2], [-58, -20], [-57.8, -22.1], [-55.6, -22.6], [-54.6, -25.6], [-53.6, -26.2], [-53.8, -27.2], [-55.8, -28.2], [-57.6, -30.2], [-56, -30.9], [-53.4, -33.7], [-52, -32.2], [-50.5, -30], [-48.6, -28.2], [-48.4, -26], [-46.5, -24], [-44, -23], [-41.9, -22.9], [-41, -21.6], [-39.7, -19.5], [-39, -17.5], [-39, -14], [-38.5, -13], [-37, -11], [-35.2, -9], [-34.8, -7.1], [-35.2, -5.4], [-37.5, -4.7], [-40, -2.9], [-43.5, -2.4], [-44.3, -2.5], [-47, -0.7], [-48.5, -1], [-50, -0.3], [-50.5, 1.8], [-51.2, 4], [-51.6, 4.4], [-52.9, 2.2], [-54, 2.3], [-56, 1.9], [-58, 1.6], [-59.6, 1.7], [-59.8, 2.9], [-60, 4.5], [-60.7, 5.2], [-62, 4], [-63, 3.9], [-64.6, 4.1], [-64, 2.2], [-66.8, 1.2], [-67.3, 2], [-69.8, 1.1], [-69.5, -1], [-69.9, -4.2], [-72.9, -5.2]];
const MAP = { cx: 470, cy: 905, k: 13.5, lonC: -54.4, latC: -14.2 };
const mapXY = (lon, lat) => [MAP.cx + (lon - MAP.lonC) * MAP.k, MAP.cy + (MAP.latC - lat) * MAP.k];
function inPoly(lon, lat) {
  let ins = false;
  for (let i = 0, j = BR.length - 1; i < BR.length; j = i++) {
    const [xi, yi] = BR[i], [xj, yj] = BR[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
const CITIES = [[-46.6, -23.5, 3], [-43.2, -22.9, 2], [-47.9, -15.8, 1.5], [-43.9, -19.9, 1.5], [-38.5, -12.97, 1.2], [-34.9, -8.05, 1.2], [-38.5, -3.7, 1.2], [-49.3, -25.4, 1.2], [-51.2, -30.0, 1.2], [-60.0, -3.1, 1], [-48.5, -1.45, 1], [-49.25, -16.7, 1], [-35.2, -5.8, 0.8], [-44.3, -2.5, 0.8], [-54.6, -20.4, 0.8], [-56.1, -15.6, 0.8], [-48.5, -27.6, 0.8], [-40.3, -20.3, 0.8], [-42.8, -5.1, 0.7], [-63.9, -8.76, 0.6], [-67.8, -9.97, 0.5], [-51.1, 0.03, 0.5], [-60.7, 2.8, 0.5], [-48.3, -10.2, 0.6], [-37.1, -10.9, 0.7], [-35.7, -9.65, 0.7], [-36.6, -7.1, 0.6]];
const STREAKS = (() => {
  const r = rng(7); const pick = () => {
    if (r() < 0.75) { // perto de cidades
      const tot = CITIES.reduce((s, c) => s + c[2], 0); let v = r() * tot;
      for (const c of CITIES) { v -= c[2]; if (v <= 0) return [c[0] + (r() - 0.5) * 1.2, c[1] + (r() - 0.5) * 1.2]; }
    }
    for (;;) { const lon = -74 + r() * 40, lat = -34 + r() * 39; if (inPoly(lon, lat)) return [lon, lat]; }
  };
  const out = [];
  for (let i = 0; i < 260; i++) out.push({ a: pick(), b: pick(), off: r() * 3, dur: 0.9 + r() * 1.4 });
  return out;
})();
function drawMap(t) {
  const a = win(t, 84.6, 85.8, 97.4, 98.6);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  // escurece o mundo atrás
  ctx.fillStyle = 'rgba(3,22,27,0.9)'; ctx.fillRect(0, 0, W, H);
  // dia/noite
  const dn = t > 93.6 ? 0.5 - 0.5 * Math.cos((t - 93.6) / 1.4 * Math.PI * 2) : 0;
  // contorno
  path(BR.map(p => mapXY(...p)));
  ctx.fillStyle = mix('#0f4d57', '#0a2340', dn); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = rgba(COL.accent, 0.75); ctx.stroke();
  // cidades
  for (const c of CITIES) {
    const [x, y] = mapXY(c[0], c[1]);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 10 + 9 * c[2]);
    g.addColorStop(0, rgba('#9dffe9', 0.6)); g.addColorStop(1, rgba('#3ef0d0', 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 10 + 9 * c[2], 0, 7); ctx.fill();
  }
  // bloquinhos riscando o país
  const sa = seg(t, 85.6, 88.5);
  const nShow = Math.floor(STREAKS.length * eo(sa));
  ctx.lineCap = 'round';
  for (let i = 0; i < nShow; i++) {
    const s = STREAKS[i];
    const u = ((t - 85.6 + s.off) % s.dur) / s.dur;
    const A = mapXY(...s.a), B = mapXY(...s.b);
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2 - Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.25;
    const q = (uu) => [(1 - uu) * (1 - uu) * A[0] + 2 * (1 - uu) * uu * mx + uu * uu * B[0], (1 - uu) * (1 - uu) * A[1] + 2 * (1 - uu) * uu * my + uu * uu * B[1]];
    const p1 = q(u), p0 = q(Math.max(0, u - 0.18));
    ctx.strokeStyle = rgba('#3ef0d0', 0.35 * (1 - u)); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke();
    ctx.fillStyle = '#3fe29a'; ctx.fillRect(p1[0] - 4, p1[1] - 4, 8, 8);
  }
  ctx.restore();
  // painel de números
  const yTop = 330;
  const dA = win(t, T('c_dia') - 0.1, T('c_dia') + 0.4, 97.4, 98.4);
  pill(['6 de novembro de 2026'], 480, yTop + 50, { size: 38, border: COL.accent, alpha: dA, tail: false });
  const cA = win(t, T('c_milhoes') - 0.2, T('c_milhoes') + 0.3, 97.4, 98.4);
  if (cA > 0) {
    const u = eo(seg(t, T('c_milhoes'), T('c_milhoes') + 2.2));
    const val = u >= 1 ? 319700000 : Math.floor(319700000 * u / 1000) * 1000;
    const s = val.toLocaleString('pt-BR');
    txt(s, 480, yTop + 130, 100, '#ffffff', { w: 900, alpha: cA, glow: rgba(COL.accent, 0.6), glowB: 24 });
    txt('Pix num dia só', 480, yTop + 205, 42, COL.accent, { w: 800, alpha: cA });
  }
  const bA = win(t, T('c_bilhoes') - 0.1, T('c_bilhoes') + 0.4, 97.4, 98.4);
  txt('mais de R$ 180 bilhões', 480, yTop + 265, 44, '#ffffff', { w: 800, alpha: bA });
  // relógio
  const kA = win(t, T('c_naofecha') - 0.2, T('c_naofecha') + 0.3, 97.4, 98.4);
  if (kA > 0) {
    const cx = 200, cy = 1050, R = 62;
    ctx.save(); ctx.globalAlpha = kA;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fillStyle = mix('#123f49', '#0a1d3a', dn); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = COL.accent; ctx.stroke();
    for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * R * 0.8, cy + Math.sin(an) * R * 0.8); ctx.lineTo(cx + Math.cos(an) * R * 0.92, cy + Math.sin(an) * R * 0.92); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke(); }
    const an = (t - 93.6) / 1.4 * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * R * 0.72, cy + Math.sin(an) * R * 0.72); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke();
    // sol / lua
    const ix = cx + 108, iy = cy;
    if (dn < 0.5) { ctx.beginPath(); ctx.arc(ix, iy, 22, 0, 7); ctx.fillStyle = '#ffd34d'; ctx.fill(); for (let i = 0; i < 8; i++) { const a2 = i * Math.PI / 4 + t; ctx.beginPath(); ctx.moveTo(ix + Math.cos(a2) * 30, iy + Math.sin(a2) * 30); ctx.lineTo(ix + Math.cos(a2) * 40, iy + Math.sin(a2) * 40); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.stroke(); } }
    else { ctx.beginPath(); ctx.arc(ix, iy, 24, 0, 7); ctx.fillStyle = '#e8eefc'; ctx.fill(); ctx.beginPath(); ctx.arc(ix + 11, iy - 7, 21, 0, 7); ctx.fillStyle = mix('#123f49', '#0a1d3a', dn); ctx.fill(); }
    ctx.restore();
    const words = [['madrugada', T('c_madrugada') - 0.05], ['domingo', T('c_madrugada') + 0.7], ['Natal', T('c_madrugada') + 1.4]];
    let cur = null; for (const w of words) if (t >= w[1]) cur = w;
    if (cur) txt(cur[0], cx, cy + R + 42, 36, '#ffffff', { w: 800, alpha: kA * eo(seg(t, cur[1], cur[1] + 0.25)) });
    else txt('24 h', cx, cy + R + 42, 36, COL.muted, { w: 800, alpha: kA });
  }
}

/* ---------------- HUD por cena ---------------- */
function row(icon, label, y, a, state) { // state: 0 pendente, 1 ok, 2 analisando
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate((1 - eo(a)) * -40, 0);
  const x = 110;
  ctx.beginPath(); ctx.arc(x, y, 28, 0, 7);
  ctx.fillStyle = state === 1 ? COL.money : state === 2 ? COL.amber : 'rgba(255,255,255,0.12)'; ctx.fill();
  if (state === 1) check(x, y + 1, 14, '#fff', 6);
  else if (state === 2) { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 12 + i * 12, y, 4, 0, 7); ctx.fillStyle = '#3a2600'; ctx.fill(); } }
  txt(label, x + 50, y + 2, 44, '#ffffff', { w: 800, align: 'left' });
  ctx.restore();
}
function hud(t) {
  // ---- cena 1: tempo pausado
  const fr = win(t, 1.15, 1.5, 6.6, 7.2);
  if (fr > 0) {
    ctx.save(); ctx.globalAlpha = fr * 0.55;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(1, 'rgba(120,220,255,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    if (t < 2.2) { // onda do congelamento
      const u = seg(t, 1.15, 2.2);
      ctx.save(); ctx.globalAlpha = (1 - u) * 0.8; ctx.beginPath(); ctx.arc(BASE_FX, 740, 80 + u * 900, 0, 7); ctx.lineWidth = 10; ctx.strokeStyle = '#bff3ff'; ctx.stroke(); ctx.restore();
    }
    // chip "tempo pausado"
    ctx.save(); ctx.globalAlpha = fr;
    const w = measure('TEMPO PAUSADO', 34, 900) + 110;
    rrect(480 - w / 2, 300, w, 66, 33); ctx.fillStyle = 'rgba(4,24,30,0.9)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#bff3ff'; ctx.stroke();
    ctx.fillStyle = '#bff3ff'; ctx.fillRect(480 - w / 2 + 30, 318, 9, 30); ctx.fillRect(480 - w / 2 + 46, 318, 9, 30);
    txt('TEMPO PAUSADO', 480 + 22, 334, 34, '#bff3ff', { w: 900, ls: 3 });
    ctx.restore();
  }
  // ---- cena 2: ficha do DICT
  const fa = win(t, 16.0, 16.6, 18.4, 19.0);
  if (fa > 0) {
    const s = eback(seg(t, 16.0, 16.6));
    const x = 120, y = 820, w = 720, h = 300;
    ctx.save(); ctx.globalAlpha = fa; ctx.translate(480, y + h / 2); ctx.scale(s, s); ctx.rotate(-0.02); ctx.translate(-480, -(y + h / 2));
    rrect(x, y, w, h, 22); ctx.fillStyle = '#f4fbf9'; ctx.fill();
    ctx.fillStyle = COL.accent; rrect(x, y, w, 16, 8); ctx.fill();
    txt('FICHA DA CHAVE', x + 40, y + 58, 30, '#3b7277', { w: 900, align: 'left', ls: 2 });
    const rows = [['Nome', 'João S.'], ['Banco', 'Banco do seu amigo'], ['Conta', '12345-6']];
    rows.forEach(([k, v], i) => {
      const yy = y + 120 + i * 62, a = eo(seg(t, 16.4 + i * 0.35, 16.8 + i * 0.35));
      ctx.save(); ctx.globalAlpha *= a;
      txt(k, x + 40, yy, 32, '#5f8d90', { w: 700, align: 'left' });
      txt(v, x + 200, yy, 40, '#08262c', { w: 900, align: 'left' });
      ctx.restore();
    });
    ctx.restore();
  }
  // ---- cena 3: checagens
  const ca = win(t, 26.8, 27.2, 34.6, 35.3);
  if (ca > 0) {
    ctx.save(); ctx.globalAlpha = ca;
    row('', 'Saldo', 350, eo(seg(t, 27.0, 27.4)), t > 27.6 ? 1 : 0);
    row('', 'Limite', 440, eo(seg(t, 28.1, 28.5)), t > 28.7 ? 1 : 0);
    const gState = t < 30.0 ? 0 : t < 31.0 ? 0 : t < 33.3 ? 2 : 1;
    row('', 'Golpe?', 530, eo(seg(t, 29.2, 29.6)), gState);
    ctx.restore();
    const am = win(t, 31.0, 31.3, 33.0, 33.3);
    if (am > 0) pill(['EM ANÁLISE'], 650, 470, { size: 46, col: COL.amber, border: COL.amber, alpha: am, tail: false, pop: 1 + 0.04 * Math.sin(t * 10) });
    const lib = win(t, 33.3, 33.6, 34.6, 35.3);
    if (lib > 0) pill(['LIBERADO'], 650, 470, { size: 46, col: '#5ff0a0', border: COL.money, alpha: lib, tail: false, pop: eback(seg(t, 33.3, 33.7)) });
  }
  // ---- cena 5: contas no Banco Central
  const pa = win(t, T('c_contas') + 0.2, T('c_contas') + 0.8, 71.8, 72.6);
  if (pa > 0) {
    const blueV = 1000050 - 50 * eio(seg(t, 66.0, 67.6));
    const yelV = 2000000 + 50 * eio(seg(t, 68.4, 70.0));
    const fmt = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
    const blueSub = t > 66.0 ? ['− R$ 50', COL.red] : t > T('c_separa') ? ['R$ 50 reservado', COL.accent] : t > 55.4 ? ['tem saldo', '#5ff0a0'] : ['conta no BC', COL.muted];
    const yelSub = t > 68.4 ? ['+ R$ 50', '#5ff0a0'] : t > T('c_existe') ? ['conta existe', '#5ff0a0'] : ['conta no BC', COL.muted];
    card(60, 300, 405, 'Seu banco', COL.blue, fmt(blueV), blueSub, pa, t > T('c_separa') && t < 66 ? 1 : 0, t);
    card(495, 300, 405, 'Banco do amigo', COL.yellow, fmt(yelV), yelSub, pa, 0, t);
    const na = win(t, T('c_negativo') + 0.1, T('c_negativo') + 0.5, T('c_separa') + 0.2, T('c_separa') + 0.6);
    if (na > 0) pill(['saldo nunca abaixo de R$ 0,00'], 480, 612, { size: 36, col: COL.amber, border: COL.amber, alpha: na, tail: false });
  }
  const st = seg(t, 70.5, 70.85);
  const stA = win(t, 70.5, 70.6, 71.9, 72.5);
  if (stA > 0) {
    const s = lerp(1.8, 1, eo(st));
    ctx.save(); ctx.globalAlpha = stA; ctx.translate(480, 1010); ctx.rotate(-0.1); ctx.scale(s, s);
    const w = measure('LIQUIDADO', 92, 900) + 80;
    rrect(-w / 2, -70, w, 140, 20); ctx.lineWidth = 10; ctx.strokeStyle = '#5ff0a0'; ctx.stroke();
    rrect(-w / 2 + 14, -56, w - 28, 112, 12); ctx.lineWidth = 3; ctx.stroke();
    txt('LIQUIDADO', 0, 4, 92, '#5ff0a0', { w: 900, ls: 4 });
    ctx.restore();
  }
  // ---- cena 6: cronômetro
  const ta = win(t, 78.4, 78.9, 83.7, 84.4);
  if (ta > 0) {
    ctx.save(); ctx.globalAlpha = ta;
    rrect(60, 305, 840, 320, 26); ctx.fillStyle = 'rgba(4,24,30,0.9)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = rgba(COL.accent, 0.5); ctx.stroke();
    const x0 = 110, x1 = 790, y = 525;
    const secs = Math.min(3, Math.floor(seg(t, 78.8, 79.8) * 3 + 0.0001 + (t >= 79.8 ? 3 : 0)));
    // cronômetro
    const cx = 138, cy = 385;
    ctx.beginPath(); ctx.arc(cx, cy, 40, 0, 7); ctx.lineWidth = 7; ctx.strokeStyle = COL.accent; ctx.stroke();
    ctx.fillStyle = COL.accent; ctx.fillRect(cx - 9, cy - 62, 18, 14);
    const an = seg(t, 78.8, 79.8) * Math.PI * 2 * 3 / 40 * 4 - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * 28, cy + Math.sin(an) * 28); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    txt(secs + ' s', 196, cy + 4, 78, '#ffffff', { w: 900, align: 'left' });
    if (t > 79.9) txt('chegou', 196 + measure(secs + ' s', 78, 900) + 24, cy + 6, 44, '#5ff0a0', { w: 800, align: 'left', alpha: eo(seg(t, 79.9, 80.3)) });
    // trilho
    rrect(x0, y - 9, x1 - x0, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    const px = x0 + (x1 - x0) * 3 / 40 * eo(seg(t, 78.8, 79.8));
    rrect(x0, y - 9, Math.max(18, px - x0), 18, 9); ctx.fillStyle = COL.money; ctx.fill();
    ctx.beginPath(); ctx.arc(px, y, 16, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    for (const s of [0, 10, 20, 30]) txt(s + ' s', x0 + (x1 - x0) * s / 40, y + 50, 30, COL.muted, { w: 700 });
    const ra = eo(seg(t, T('c_40') - 0.1, T('c_40') + 0.4));
    ctx.globalAlpha = ta * ra;
    ctx.fillStyle = COL.red; ctx.fillRect(x1 - 4, y - 75, 8, 100);
    txt('40 s', x1, y + 50, 32, COL.red, { w: 900 });
    txt('cancela aqui', 870, y - 105, 40, COL.red, { w: 900, align: 'right' });
    ctx.restore();
  }
  // ---- cena 9: balão de comentário
  const ba = seg(t, 110.6, 111.6);
  if (ba > 0) {
    const s = eback(ba);
    const bp = blockPath(110.8).p, bs = toScreen(bp[0], bp[1], bp[2]);
    const mv = eio(seg(t, 110.6, 111.8));
    ctx.save(); ctx.translate(lerp(bs[0], 480, mv), lerp(bs[1], 720, mv)); ctx.scale(s, s);
    rrect(-300, -150, 600, 300, 60); ctx.fillStyle = COL.money; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-150, 140); ctx.lineTo(-210, 240); ctx.lineTo(-60, 140); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#7ff0b8'; rrect(-300, -150, 600, 300, 60); ctx.stroke();
    const fadeR = 1 - seg(t, 111.2, 111.8);
    if (fadeR > 0) txt('R$ 50', 0, 4, 120, '#06331f', { w: 900, alpha: fadeR });
    const dA = seg(t, 111.6, 112.0);
    for (let i = 0; i < 3; i++) {
      const bob = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 18;
      ctx.globalAlpha = dA; ctx.beginPath(); ctx.arc(-110 + i * 110, -bob, 30, 0, 7); ctx.fillStyle = '#06331f'; ctx.fill();
    }
    ctx.restore();
  }
}
function card(x, y, w, title, col, value, sub, a, glow, t) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - eo(a)) * -30);
  const h = 220;
  rrect(x, y, w, h, 24); ctx.fillStyle = 'rgba(4,24,30,0.92)'; ctx.fill();
  ctx.lineWidth = glow ? 5 : 3; ctx.strokeStyle = glow ? rgba(col, 0.6 + 0.4 * Math.sin(t * 6)) : rgba(col, 0.8); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 40, y + 48, 13, 0, 7); ctx.fillStyle = col; ctx.fill();
  txt(title, x + 64, y + 50, 34, '#ffffff', { w: 800, align: 'left' });
  txt(value, x + 28, y + 118, 50, '#ffffff', { w: 900, align: 'left' });
  txt(sub[0], x + 28, y + 180, 34, sub[1], { w: 800, align: 'left' });
  ctx.restore();
}

/* ---------------- etiquetas do mundo ---------------- */
function labels(t) {
  const L = (lines, wx, wy, wz, a, o) => { if (a > 0.01) wpill(lines, wx, wy, wz, { alpha: a, ...o }); };
  // cena 1 (mapa)
  const m = win(t, 4.0, 4.5, 6.9, 7.4);
  L(['Banco Central'], 2.5, 2.5, 4.4, m, { border: COL.accent, pop: eback(seg(t, 4.0, 4.5)) });
  L(['Seu banco'], 2.5, 10.5, 3.7, m, { border: COL.blue });
  L(['Banco do', 'seu amigo'], 10.5, 2.5, 3.7, m, { border: COL.yellow, subCol: COL.text, subSize: 40 });
  const p = win(t, 5.4, 5.8, 6.9, 7.4);
  L(['Você'], 2.5, 14.5, 2.7, p, { size: 36, border: '#1aa6a0' });
  L(['Seu amigo'], 14.5, 2.5, 2.7, p, { size: 36, border: '#e0702f' });
  // cena 2
  L(['Seu banco'], 2.5, 10.5, 3.6, win(t, 7.8, 8.4, 11.2, 11.6), { border: COL.blue });
  L(['DICT', 'cadastro de chaves Pix'], -5.3, 2.4, 5.0, win(t, 12.2, 12.8, 17.6, 18.3), { border: COL.accent, size: 46 });
  // cena 3
  L(['Seu banco'], 2.5, 10.5, 3.9, win(t, 25.2, 25.7, 26.6, 27.0), { border: COL.blue });
  // cena 4
  L(['internet comum'], -1.65, 5.6, 0.6, win(t, 36.8, 37.3, 38.8, 39.4), { border: '#8a9aa0', col: '#e6eef0' });
  L(['rede fechada', 'do sistema financeiro'], 2.5, 6.8, 1.3, win(t, 38.9, 39.4, 41.2, 41.6), { border: COL.accent, subCol: COL.text });
  L(['certificado digital'], 2.5, 7.0, 1.5, win(t, 41.6, 42.0, 43.4, 43.8), { border: '#ffd34d' });
  L(['SPI', 'sistema de pagamentos do BC'], 2.5, 3.85, 1.6, win(t, T('c_spi'), T('c_spi') + 0.5, 47.6, 48.2), { border: COL.accent, size: 50, subCol: COL.text });
  // cena 5
  L(['essa conta existe'], 10.5, 2.5, 4.6, win(t, T('c_existe') - 0.1, T('c_existe') + 0.3, 65.0, 65.5), { border: COL.money, col: '#5ff0a0' });
  L(['Banco do', 'seu amigo'], 10.5, 2.5, 3.5, win(t, 61.2, 61.7, 63.6, 64.0), { border: COL.yellow, subCol: COL.text, subSize: 40 });
  // cena 6
  L(['Seu amigo'], 14.5, 2.5, 2.7, win(t, 74.0, 74.5, 75.6, 76.0), { size: 36, border: '#e0702f' });
  // cena 8
  const s8 = win(t, 99.6, 100.1, 101.2, 101.6);
  L(['Você'], 1.7, 14.2, 3.5, s8, { size: 36, border: '#1aa6a0' });
  L(['Seu amigo'], 3.6, 14.0, 2.7, s8, { size: 36, border: '#e0702f' });
  L(['Mesmo banco'], 2.5, 10.5, 3.7, s8, { border: COL.blue });
  L(['Banco Central'], 2.5, 2.5, 4.3, win(t, 101.6, 102.1, 109.2, 109.8), { border: '#56727a', col: '#9db3b8', subCol: '#9db3b8' });
  const dA = win(t, 102.8, 103.3, 109.4, 109.9);
  L(['sua conta'], 1.95, 10.45, 2.0, dA, { size: 34, border: '#1aa6a0' });
  L(['conta do amigo'], 3.15, 10.45, 1.0, dA, { size: 34, border: '#e0702f' });
}

/* ---------------- título da cena ---------------- */
const TITLES = [
  ['PASSO 1 · A CHAVE', 7.15, 21.9], ['PASSO 2 · SEU BANCO CONFERE', 22.1, 34.9], ['PASSO 3 · A ESTRADA', 35.1, 47.9],
  ['PASSO 4 · O SEGREDO', 48.1, 71.9], ['PASSO 5 · CHEGOU', 72.1, 83.9], ['ESCALA', 84.1, 97.9], ['E SE FOR O MESMO BANCO?', 98.1, 109.9],
];
function sceneTitle(t) {
  const g = ctx.createLinearGradient(0, 120, 0, 360);
  g.addColorStop(0, 'rgba(3,18,22,0)'); g.addColorStop(0.4, 'rgba(3,18,22,0.55)'); g.addColorStop(0.75, 'rgba(3,18,22,0.4)'); g.addColorStop(1, 'rgba(3,18,22,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  for (const [s, a, b] of TITLES) {
    const al = win(t, a, a + 0.4, b - 0.4, b);
    if (al <= 0) continue;
    // nas cenas com painel no topo, o título fica mais alto
    txt(s, 480, 250, 34, COL.accent, { w: 900, ls: 3, alpha: al });
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(COL.accent, 0.6);
    const w = measure(s, 34, 900) + s.length * 3; ctx.fillRect(480 - w / 2, 274, w * eo(seg(t, a, a + 0.6)), 3); ctx.restore();
  }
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
  g.addColorStop(0, 'rgba(3,18,22,0)'); g.addColorStop(0.35, 'rgba(3,18,22,0.72)'); g.addColorStop(0.8, 'rgba(3,18,22,0.72)'); g.addColorStop(1, 'rgba(3,18,22,0)');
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
        ctx.fillStyle = p.hl ? '#5fe6cf' : '#ffffff'; ctx.fillText(p.s, x, y);
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        x += ctx.measureText(p.s).width;
      }
    });
    y += CAP.lh;
  }
  ctx.restore();
}

/* ---------------- render ---------------- */
// Com narração (vo.js): o tempo do vídeo é remapeado para que cada fala
// caia exatamente no momento visual correspondente do roteiro original.
const HAS_VO = typeof VO !== 'undefined' && !/[?&]novo/.test(location.search);
const TOTAL = HAS_VO ? VO.total : DUR;
function warp(tn) {
  const k = VO.knots;
  if (tn <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0]));
  }
  return k[k.length - 1][1];
}
function render(tn) {
  tn = clamp(tn, 0, TOTAL);
  const t = HAS_VO ? warp(tn) : tn;
  screenT(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  updateCamera(t);
  background(t);
  worldT();
  drawWorld(t);
  screenT();
  drawSprites(t);
  drawMap(t);
  labels(t);
  hud(t);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  // fade de entrada/saída
  const f = Math.max(1 - seg(tn, 0, 0.15), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(3,18,22,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
