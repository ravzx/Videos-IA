// ===== base: canvas, tempo, câmera com parallax, estilo cartoon (contorno, sombra, luz de recorte, textura) =====
const W = 1080, H = 1920, FPS = 30, DUR = 120;
window.DUR = DUR; window.FPS = FPS;
const CV = document.getElementById('c');
let ctx = CV.getContext('2d');
const FONT = 'Inter, "DejaVu Sans", sans-serif';
const OL = '#1b1418';             // cor do contorno
const TAU = Math.PI * 2;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = x => (x = clamp(x), 1 - Math.pow(1 - x, 3));
const ei = x => (x = clamp(x), x * x * x);
const sm = x => (x = clamp(x), x * x * (3 - 2 * x));
const back = x => { x = clamp(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const hs = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const sn = (t, k = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hs(i + k * 57.3), hs(i + 1 + k * 57.3), u) * 2 - 1; };
const wob = (t, k = 0, sp = 0.35) => sn(t * sp, k) * .6 + sn(t * sp * 2.3, k + 9) * .4;   // deriva orgânica -1..1

// keyframes [[t, a, b, ...], ...] com aceleração e desaceleração suaves entre chaves
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], k = eio((t - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
  }
  return keys[keys.length - 1].slice(1);
}

// ---------- cores ----------
const _hex = {};
function rgb(h) { if (_hex[h]) return _hex[h]; const n = parseInt(h.slice(1), 16); return (_hex[h] = [n >> 16, (n >> 8) & 255, n & 255]); }
const _mix = {};
function mix(a, b, k) {
  const key = a + b + k.toFixed(3); if (_mix[key]) return _mix[key];
  const A = rgb(a), B = rgb(b);
  return (_mix[key] = '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''));
}
function rgba(h, a) { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// ---------- luz da cena ----------
// LIGHT: direção (unitária) para onde está a luz; SHADE: cor da sombra; RIM: cor da luz de recorte
const LT = { x: -.8, y: -.6, shade: '#2a2140', sk: .38, rim: '#ffe2b0', rk: .55, so: 7, ro: 3 };
function setLight(o) { Object.assign(LT, o); const m = Math.hypot(LT.x, LT.y) || 1; LT.x /= m; LT.y /= m; }

function cs() { const m = ctx.getTransform(); return Math.hypot(m.a, m.b) || 1; }
const px = n => n / cs();

// preenche um Path2D com cor chapada + sombra suave do lado oposto à luz + recorte de luz + contorno fino
function sh(p, col, o = {}) {
  const s = cs();
  ctx.fillStyle = col; ctx.fill(p);
  if (o.flat !== true) {
    const so = (o.so ?? LT.so) / s, ro = (o.ro ?? LT.ro) / s;
    ctx.save(); ctx.clip(p);
    if ((o.sk ?? LT.sk) > 0) {                         // sombra: tudo menos a forma deslocada em direção à luz
      ctx.fillStyle = mix(col, o.shade || LT.shade, o.sk ?? LT.sk); ctx.fill(p);
      ctx.translate(LT.x * so, LT.y * so); ctx.fillStyle = col; ctx.fill(p); ctx.translate(-LT.x * so, -LT.y * so);
    }
    if (o.rim !== false && (o.rk ?? LT.rk) > 0) {       // recorte: forma menos a forma deslocada para longe da luz
      ctx.translate(-LT.x * ro, -LT.y * ro);
      ctx.globalCompositeOperation = 'source-atop';
      const tmp = new Path2D(); tmp.rect(-1e5, -1e5, 2e5, 2e5); tmp.addPath(p);
      ctx.fillStyle = mix(col, o.rim || LT.rim, o.rk ?? LT.rk);
      ctx.fill(tmp, 'evenodd');
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
  if (o.ol !== false) { ctx.lineWidth = (o.lw || 2.6) / s; ctx.strokeStyle = o.olc || OL; ctx.lineJoin = 'round'; ctx.stroke(p); }
}
// formas prontas
function R(x, y, w, h, r = 0) { const p = new Path2D(); if (r) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h); return p; }
function C(x, y, r) { const p = new Path2D(); p.arc(x, y, Math.max(.01, r), 0, TAU); return p; }
function E(x, y, rx, ry, a = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), a, 0, TAU); return p; }
function poly(pts, close = true) { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (close) p.closePath(); return p; }
function smoothPoly(pts) {      // curva fechada suave passando pelos pontos médios
  const p = new Path2D(), n = pts.length, m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  const s = m(n - 1); p.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const e = m(i); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
  p.closePath(); return p;
}
// várias circunferências unidas com um só contorno (cabelo, nuvens, fumaça)
function blob(circs, col, o = {}) {
  const s = cs(), lw = (o.lw || 2.6) / s;
  const p = new Path2D(); circs.forEach(([x, y, r]) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); });
  if (o.ol !== false) { ctx.lineWidth = lw * 2; ctx.strokeStyle = OL; ctx.stroke(p); }
  sh(p, col, { ...o, ol: false });
  return p;
}
// traço grosso com contorno (braços, pernas, cabos)
function limb(pts, w, col, o = {}) {
  const s = cs(), p = new Path2D();
  pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = w + 2 * (o.lw || 2.6) / s; ctx.strokeStyle = OL; ctx.stroke(p);
  ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(p);
  if (o.shade !== false) {          // faixa de sombra ao longo do membro
    ctx.save(); ctx.translate(-LT.x * w * .22, -LT.y * w * .22);
    ctx.lineWidth = w * .45; ctx.strokeStyle = mix(col, LT.shade, LT.sk * .8); ctx.globalAlpha = .9; ctx.stroke(p); ctx.restore();
  }
}
function glow(x, y, r, col, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function vgrad(y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, c]) => g.addColorStop(k, c)); return g; }
function txt(s, x, y, size, col, o = {}) {
  ctx.save(); ctx.font = `${o.w || 800} ${size}px ${FONT}`; ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle';
  if (o.ol) { ctx.lineWidth = o.ol; ctx.strokeStyle = o.olc || OL; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
}

// ---------- câmera com parallax ----------
// CAM = {x, y, z, r}; layer(d, fn): d = profundidade (0 = infinito, 1 = plano principal, >1 = primeiro plano)
let CAM = { x: 0, y: 0, z: 1, r: 0 };
function layer(d, fn) {
  ctx.save(); ctx.translate(540, 960);
  if (CAM.r) ctx.rotate(CAM.r * Math.min(1, d));
  ctx.scale(Math.pow(CAM.z, d), Math.pow(CAM.z, d)); ctx.translate(-CAM.x * d, -CAM.y * d);
  fn(); ctx.restore();
}

// ---------- textura de papel / granulação ----------
const GRAIN = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (hs(i * .37) - .5) * 120 + (hs(Math.floor(i / 3) * 1.3) - .5) * 40; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
})();
function finish(t, vig = .55) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .09;
  ctx.fillStyle = ctx.createPattern(GRAIN, 'repeat'); ctx.translate((Math.floor(t * 12) * 73) % 256, (Math.floor(t * 12) * 151) % 256);
  ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(540, 900, 380, 540, 960, 1250);
  g.addColorStop(0, 'rgba(10,6,14,0)'); g.addColorStop(1, `rgba(10,6,14,${vig})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function bg(stops) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = vgrad(0, H, stops); ctx.fillRect(0, 0, W, H); ctx.restore(); }
// partículas de poeira/luz em tela (parallax por profundidade)
function dust(t, n, col, a, seed = 0, d = .5, sz = 3) {
  for (let i = 0; i < n; i++) {
    const k = hs(i + seed), dd = d * (.6 + k * .8);
    layer(dd, () => {
      const x = (hs(i * 3.1 + seed) - .5) * 2600 + Math.sin(t * .3 + i) * 30 + CAM.x * dd * .0;
      const y = (hs(i * 7.7 + seed) - .5) * 3600 + ((t * (8 + k * 14)) % 300) - 150;
      ctx.globalAlpha = a * (.4 + .6 * (.5 + .5 * Math.sin(t * 1.3 + i * 2)));
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + CAM.x * dd, y + CAM.y * dd, sz * (.5 + k), 0, TAU); ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}
