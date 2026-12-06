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
// ===== Gabriel: um único personagem, desenhado sempre por esta função =====
// unidades: 100 = altura em pé. (x, y) = chão entre os pés. s = pixels por unidade.
// o.wear 0..1 = desgaste (sujeira, mais magro, barba maior); rosto e roupa nunca mudam.
const GAB = {
  skin: '#c08a68', hair: '#271e18', jacket: '#5e6741', jacketD: '#4a5233', pants: '#3e3c37', boot: '#4a3527',
  pack: '#1c1c1f', eyeW: '#f1ece4', iris: '#3a2618',
};
function blinkAt(t, seed = 0) {
  let k = 0;
  for (let j = -1; j <= 1; j++) {
    const n = Math.floor(t / 3.4) + j, bt = n * 3.4 + hs(n * 1.7 + seed) * 2.4;
    const d = Math.abs(t - bt); if (d < .09) k = Math.max(k, 1 - d / .09);
  }
  return k;
}
function ik(sx, sy, tx, ty, a, b, side) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const dn = Math.max(Math.min(d, a + b - .01), Math.abs(a - b) + .01);
  if (d > dn) { tx = sx + dx / d * dn; ty = sy + dy / d * dn; d = dn; } else if (d < 1e-3) d = 1e-3;
  const ang = Math.atan2(ty - sy, tx - sx), c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), e = ang + side * Math.acos(c);
  return [sx + Math.cos(e) * a, sy + Math.sin(e) * a, tx, ty];
}
function smudges(n, seed, x0, y0, w, h, a, col = '#3a2a1c') {
  if (a <= 0) return;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rgba(col, a * (.4 + .6 * hs(seed + i * 3.1)));
    ctx.beginPath(); ctx.ellipse(x0 + hs(seed + i) * w, y0 + hs(seed + i * 7.3) * h, .8 + hs(seed + i * 2.2) * 2.4, .6 + hs(seed + i * 5.5) * 1.6, hs(i) * 3, 0, TAU); ctx.fill();
  }
}

function gabriel(x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const W_ = o.wear || 0, th = 1 - .12 * W_;                       // magreza
  const br = Math.sin(t * TAU / 4.2 + (o.ph || 0)), lift = br * .4;
  const wk = o.walk != null ? o.walk : null;                        // fase do passo
  const bob = wk != null ? -Math.abs(Math.sin(wk)) * 1.4 : 0;
  const kneel = !!o.kneel, D = kneel ? 25 : 0;
  // ---------- pernas ----------
  if (!o.bust) {
    if (kneel) {
      sh(R(-12, -20, 10, 19, 3), GAB.pants); sh(R(-12.5, -4, 11, 5, 2), mix(GAB.pants, '#000000', .2));      // joelho no chão
      sh(R(-11, -1.5, 9, 3, 1.5), GAB.boot, { sk: .3 });
      sh(R(2, -20, 10.5, 8, 3), mix(GAB.pants, '#ffffff', .06)); sh(R(2.5, -14, 9, 10, 3), GAB.pants); sh(R(1.5, -4.5, 12, 4.5, 2), GAB.boot);
    } else {
      for (const sd of [-1, 1]) {
        const up = wk != null ? Math.max(0, Math.sin(wk) * sd) * 3.2 : 0, fw = wk != null ? Math.sin(wk) * sd * 1.2 : 0;
        ctx.save(); ctx.translate(0, bob - up);
        const p = sd < 0 ? poly([[-12 * th, -44], [-1, -44], [-1.6, -4], [-10.8, -4]]) : poly([[1, -44], [12 * th, -44], [10.8, -4], [1.6, -4]]);
        sh(p, GAB.pants); smudges(6, 40 + sd, sd < 0 ? -11 : 2, -30, 9, 24, W_ * .5, '#6a5a44');
        sh(R(sd * 6.2 - 6 + fw * .3, -5, 12 + Math.abs(fw), 5.2, 2.2), GAB.boot, { sk: .3 });
        ctx.restore();
      }
    }
  }
  ctx.save(); ctx.translate(0, D + bob);
  const back = !!o.back;
  // ---------- criança nas costas (parte de trás) ----------
  if (o.carry) { ctx.save(); ctx.translate(11, -97); sofiaHead(t, { s: .8, look: [-.4, .2], sad: .4 }); ctx.restore(); }
  // ---------- mochila (aparece dos lados, de frente) ----------
  if (!back) sh(R(-15.5 * th, -73 - lift, 31 * th, 32, 5), GAB.pack, { sk: .2 });
  // ---------- tronco (jaqueta) ----------
  const tor = new Path2D(), sw = 15 * th, hw = 13.5 * th;
  tor.moveTo(-sw, -64 - lift); tor.quadraticCurveTo(-sw, -72 - lift, -8, -72.5 - lift); tor.lineTo(8, -72.5 - lift);
  tor.quadraticCurveTo(sw, -72 - lift, sw, -64 - lift); tor.lineTo(hw, -44); tor.quadraticCurveTo(hw, -41.5, hw - 2.5, -41.5);
  tor.lineTo(-hw + 2.5, -41.5); tor.quadraticCurveTo(-hw, -41.5, -hw, -44); tor.closePath();
  ctx.save(); ctx.translate(0, -42); ctx.scale(1, 1 + br * .01); ctx.translate(0, 42);
  sh(tor, GAB.jacket);
  ctx.save(); ctx.clip(tor); smudges(14, 7, -14, -70, 28, 28, W_ * .55);
  ctx.fillStyle = rgba('#000000', .08 * W_); ctx.fillRect(-16, -73, 32, 33); ctx.restore();
  sh(R(-hw, -45, 2 * hw, 3.6, 1.5), GAB.jacketD, { sk: .1 });
  if (!back) {
    ctx.strokeStyle = rgba('#2b301c', .9); ctx.lineWidth = px(1.6); ctx.beginPath(); ctx.moveTo(0, -70 - lift); ctx.lineTo(0, -45); ctx.stroke();      // zíper
    sh(R(-11.5 * th, -64, 7, 6, 1), GAB.jacketD, { sk: .1, lw: 1.8 }); sh(R(4.5 * th, -64, 7, 6, 1), GAB.jacketD, { sk: .1, lw: 1.8 });     // bolsos
    sh(poly([[-6, -73 - lift], [0, -69 - lift], [-1, -65 - lift], [-8.5, -70 - lift]]), GAB.jacketD); sh(poly([[6, -73 - lift], [0, -69 - lift], [1, -65 - lift], [8.5, -70 - lift]]), GAB.jacketD); // gola
    for (const sd of [-1, 1]) sh(poly([[sd * 7.5, -72.5 - lift], [sd * 11, -72 - lift], [sd * 11.5 * th, -50], [sd * 8.5 * th, -50]]), GAB.pack, { sk: .1, rk: .3 });   // alças da mochila
  } else {
    sh(R(-13 * th, -72 - lift, 26 * th, 30, 5), GAB.pack, { rk: .35 });                    // mochila de costas
    sh(R(-11 * th, -72 - lift, 22 * th, 9, 4), mix(GAB.pack, '#ffffff', .06), { sk: .1 });
    sh(R(-7, -58, 14, 10, 2), mix(GAB.pack, '#ffffff', .05), { sk: .1, lw: 1.8 });
    ctx.save(); ctx.clip(R(-13, -72, 26, 30)); smudges(8, 19, -12, -72, 24, 28, W_ * .5, '#5a4a36'); ctx.restore();
  }
  ctx.restore();
  // ---------- pescoço + cabeça ----------
  sh(R(-3.6 * th, -79 - lift, 7.2 * th, 8, 2), mix(GAB.skin, '#3a1f12', .2), { rim: false });
  ctx.save();
  ctx.translate(0, -76 - lift + br * .3); ctx.rotate((o.tilt || 0) + wob(t, 7, .3) * .02 + (wk != null ? Math.sin(wk) * .02 : 0)); ctx.translate(0, 76);
  if (back) headBack(t, o, W_); else headG(t, o, W_, th);
  ctx.restore();
  // ---------- braços ----------
  const SH = [[-13.5 * th, -69 - lift], [13.5 * th, -69 - lift]];
  [o.armL || 'down', o.armR || 'down'].forEach((a, i) => {
    const sd = i ? 1 : -1;
    let tx, ty;
    if (a === 'down') { const sw_ = wk != null ? Math.sin(wk) * -sd * 2.5 : 0; tx = sd * 16 * th + Math.sin(t * .9 + i) * .3; ty = -42 + sw_; }
    else { tx = a[0]; ty = a[1] - D; }
    const [ex, ey, hx, hy] = ik(SH[i][0], SH[i][1], tx, ty, 15, 14, sd > 0 ? -1 : 1);
    limb([SH[i], [ex, ey], [hx, hy]], 6.6, GAB.jacket);
    const itm = i ? o.itemR : o.itemL;
    if (itm) { ctx.save(); ctx.translate(hx, hy); itm(); ctx.restore(); }
    sh(C(hx, hy, 3.3), GAB.skin); smudges(3, 70 + i, hx - 3, hy - 3, 6, 6, W_ * .6);
  });
  // ---------- criança nas costas (braços por cima dos ombros) ----------
  if (o.carry) {
    limb([[12, -74], [6, -66], [-4, -64]], 5, SOF.hood); sh(C(-4.5, -64, 2.6), SOF.skin);
    limb([[-10, -73], [-5, -66], [3, -63]], 5, SOF.hood); sh(C(3.5, -63, 2.6), SOF.skin);
    for (const sd of [-1, 1]) { limb([[sd * 13, -50], [sd * 20, -44], [sd * 19, -34]], 5.4, SOF.pants); sh(R(sd * 19 - 3.5, -35, 7, 4, 1.6), SOF.shoe); }
  }
  ctx.restore();
  ctx.restore();
}
function headG(t, o, W_, th) {
  const cx = 0, cy = -89, turn = (o.turn || 0) + wob(t, 3, .25) * .05, fx = turn * 3.6, hd = o.down || 0, fy = hd * 2.6;
  const rx = 12.5 - W_ * .9;
  sh(E(cx - rx + fx * .4, cy + 1, 2.6 * (1 + Math.min(0, turn) * .6), 3.6), GAB.skin);
  sh(E(cx + rx + fx * .4, cy + 1, 2.6 * (1 - Math.max(0, turn) * .6), 3.6), GAB.skin);
  const face = E(cx + fx * .15, cy, rx, 14);
  sh(face, GAB.skin, { so: 6, ro: 2.5 });
  ctx.save(); ctx.clip(face);
  // barba: por fazer no início, cresce com o desgaste
  const bd = .3 + W_ * .7;
  ctx.fillStyle = rgba('#2a1d15', .18 + .32 * bd); ctx.beginPath(); ctx.ellipse(cx + fx * .6, cy + 9 + fy * .4, rx * .98, 8 + bd * 2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(GAB.skin, .7 - .45 * bd); ctx.beginPath(); ctx.ellipse(cx + fx * .7, cy + 4 + fy * .5, 6, 2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba('#1d130c', .3 + .3 * bd);
  for (let i = 0; i < 40 + 60 * bd; i++) { const a = Math.PI * (.05 + hs(i * 2.1) * .9), r = 7 + hs(i * 5.3) * 6; ctx.fillRect(cx + fx * .6 + Math.cos(a) * r, cy + 3 + fy * .4 + Math.sin(a) * r * .8, px(1.4), px(1.4)); }
  if (W_ > .2) {                                                     // rosto mais magro: maçãs fundas e olheiras
    ctx.strokeStyle = rgba('#5a3422', .5 * W_); ctx.lineWidth = px(1.4);
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + sd * 8 + fx, cy + 3 + fy, 4, sd > 0 ? 2.2 : -.3 + Math.PI * 0, sd > 0 ? 3.3 : .9); ctx.stroke(); }
    ctx.fillStyle = rgba('#4a2a2a', .25 * W_); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sd * 4.8 + fx, cy + 2.4 + fy, 3, 1.3, 0, 0, TAU); ctx.fill(); }
  }
  smudges(9, 3, cx - 10, cy - 8, 20, 18, W_ * .5);
  ctx.restore();
  if (bd > .5) {                                                     // barba cheia (cresce com os dias)
    const k = (bd - .5) / .5, p = new Path2D(); p.ellipse(cx + fx * .6, cy + 6.5 + fy * .4, rx + .3, 7.5 + 2.6 * k, 0, 0, Math.PI); p.closePath();
    ctx.save(); ctx.globalAlpha = .35 + .4 * k; ctx.fillStyle = GAB.hair; ctx.fill(p); ctx.restore();
    ctx.save(); ctx.globalAlpha = .5 * k; ctx.lineWidth = px(1.6); ctx.strokeStyle = OL; ctx.beginPath(); ctx.ellipse(cx + fx * .6, cy + 6.5 + fy * .4, rx + .3, 7.5 + 2.6 * k, 0, .25, Math.PI - .25); ctx.stroke(); ctx.restore();
  }
  // cabelo curto escuro
  const hair = new Path2D(); hair.moveTo(cx - rx - .6, cy - 1); hair.quadraticCurveTo(cx - rx - 1.6, cy - 15, cx + fx * .2, cy - 15.6); hair.quadraticCurveTo(cx + rx + 1.6, cy - 15, cx + rx + .6, cy - 1);
  hair.lineTo(cx + rx - 1.2, cy - 4); hair.quadraticCurveTo(cx + 4 + fx * .5, cy - 9.4 + W_ * .5, cx - 3 + fx * .5, cy - 8.6); hair.quadraticCurveTo(cx - rx + 2, cy - 9, cx - rx + 1.2, cy - 4); hair.closePath();
  sh(hair, GAB.hair, { rim: '#7a5a40', rk: .35, sk: .1, lw: 2 });
  // olhos
  const blink = Math.max(blinkAt(t, o.seed || 0), o.blink || 0), lid = Math.max(blink, clamp((o.lid || 0) + hd * .4 + W_ * .12));
  const L = o.look || [0, 0], lx = L[0] + wob(t, 11, .8) * .1, ly = L[1];
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 4.8 + fx, ey = cy + 0 + fy, erx = 2.9 * (1 - sd * turn * .2) * (o.wide ? 1.12 : 1), ery = 2.15 * (o.wide ? 1.35 : 1);
    const eye = E(ex, ey, erx, ery);
    ctx.fillStyle = GAB.eyeW; ctx.fill(eye);
    ctx.save(); ctx.clip(eye);
    const ix = ex + lx * 1.3, iy = ey + ly * 1.1;
    ctx.fillStyle = GAB.iris; ctx.beginPath(); ctx.arc(ix, iy, 1.65, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ix - .5, iy - .6, .5, 0, TAU); ctx.fill();
    if (lid > .01) { const ly0 = ey - ery - 1, ly1 = ey - ery + 2 * ery * lid; ctx.fillStyle = mix(GAB.skin, '#3a1f12', .15); ctx.fillRect(ex - erx - 1, ly0, 2 * erx + 2, ly1 - ly0); }
    ctx.restore();
    ctx.lineWidth = px(1.6); ctx.strokeStyle = OL; ctx.stroke(eye);
  }
  // sobrancelhas
  const B = o.brow || {}, up = (B.up || 0), sad = B.sad || 0, ang = B.ang || 0;
  ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const bx = cx + fx, by = cy - 4.6 + fy * .7 - up * 1.4;
    const inY = by - sad * 1.6 + ang * 1.4, outY = by + sad * .6 - ang * .4;
    const p = new Path2D(); p.moveTo(bx + sd * 1.8, inY); p.quadraticCurveTo(bx + sd * 5, Math.min(inY, outY) - 1.1, bx + sd * 8.2, outY + .6);
    ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.stroke(p); ctx.lineWidth = 1.7; ctx.strokeStyle = GAB.hair; ctx.stroke(p);
  }
  // nariz e boca
  ctx.strokeStyle = rgba('#5a3020', .85); ctx.lineWidth = px(1.5);
  ctx.beginPath(); ctx.moveTo(cx + fx * 1.2, cy + 1 + fy); ctx.lineTo(cx + fx * 1.2 + 1.4, cy + 5.6 + fy); ctx.lineTo(cx + fx * 1.2 - .6, cy + 6 + fy); ctx.stroke();
  const mx = cx + fx * 1.05, my = cy + 9.2 + fy * .7, m = o.mouth || 0;
  ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = px(1.8);
  if (o.open) { ctx.fillStyle = '#2a1410'; ctx.beginPath(); ctx.ellipse(mx, my + .3, 2.2, 1.3 * o.open, 0, 0, TAU); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(mx - 3.2, my - m * .5); ctx.quadraticCurveTo(mx, my + m * 1.2, mx + 3.2, my - m * .5); ctx.stroke(); }
}
function headBack(t, o, W_) {
  const cx = 0, cy = -89, turn = o.turn || 0;
  sh(E(cx - 12.6, cy + 1, 2.6, 3.6), GAB.skin); sh(E(cx + 12.6, cy + 1, 2.6, 3.6), GAB.skin);
  sh(E(cx, cy, 12.5, 14), GAB.skin);
  const hair = new Path2D(); hair.ellipse(cx, cy - 2, 13.4, 13.4, 0, Math.PI * .95, Math.PI * 2.05); hair.quadraticCurveTo(cx, cy + 12, cx - 13.3, cy);
  sh(hair, GAB.hair, { rim: '#7a5a40', rk: .35, sk: .1, lw: 2 });
  if (turn) { ctx.save(); ctx.clip(E(cx, cy, 12.5, 14)); ctx.fillStyle = GAB.skin; ctx.beginPath(); ctx.ellipse(cx + turn * 12, cy + 4, 5, 9, 0, 0, TAU); ctx.fill(); ctx.restore(); }
}

// ===== Sofia (8 anos): sempre igual =====
const SOF = { skin: '#d6a07c', hair: '#5a3824', hood: '#8e4b3d', pants: '#6c7784', shoe: '#d9d4cc', bunny: '#a39d93' };
function sofiaHead(t, o = {}) {
  const k = o.s || 1; ctx.save(); ctx.scale(k, k);
  blob([[0, -2, 12.5], [-8, 3, 7], [8, 3, 7]], SOF.hair, { rk: .3, sk: .1, lw: 2.2 });                          // cabelo atrás
  sh(C(10, 10, 5), SOF.hair, { lw: 2 });                                                                         // rabo de cavalo
  sh(E(0, 1, 10.5, 11), SOF.skin, { so: 5 });
  const fr = new Path2D(); fr.moveTo(-10.6, 0); fr.quadraticCurveTo(-10, -11, 0, -11.2); fr.quadraticCurveTo(10, -11, 10.6, 0); fr.quadraticCurveTo(4, -6, -2, -4.5); fr.quadraticCurveTo(-7, -4, -10.6, 0);
  sh(fr, SOF.hair, { rk: .3, lw: 2 });
  const bl = blinkAt(t, 9), L = o.look || [0, 0];
  for (const sd of [-1, 1]) {
    const ex = sd * 4.2, ey = 2.2, eye = E(ex, ey, 2.4, 2.6 * (1 - bl * .9));
    ctx.fillStyle = '#f3eee6'; ctx.fill(eye); ctx.save(); ctx.clip(eye);
    ctx.fillStyle = '#3b2617'; ctx.beginPath(); ctx.arc(ex + L[0] * 1, ey + L[1] * 1, 1.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + L[0] - .5, ey + L[1] - .6, .5, 0, TAU); ctx.fill(); ctx.restore();
    ctx.lineWidth = px(1.4); ctx.strokeStyle = OL; ctx.stroke(eye);
    ctx.strokeStyle = SOF.hair; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ex - sd * 1.6, -1.2 - (o.sad || 0) * 1.2); ctx.lineTo(ex + sd * 2.6, -.6); ctx.stroke();
  }
  ctx.strokeStyle = '#6a3424'; ctx.lineWidth = px(1.3); ctx.beginPath(); ctx.moveTo(-2, 7.5); ctx.quadraticCurveTo(0, 6.8 + (o.sad ? -.6 : .4), 2, 7.5); ctx.stroke();
  ctx.fillStyle = rgba('#5a4030', .25); ctx.beginPath(); ctx.ellipse(-5, 6, 2, 1, 0, 0, TAU); ctx.fill();               // sujeira leve
  ctx.restore();
}
// pose 'hug': encolhida abraçando as pernas e a pelúcia; pose 'sit': sentada com as pernas para fora
function sofia(x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const br = Math.sin(t * TAU / 3.2) * .4;
  if (o.pose === 'sit') {
    for (const sd of [-1, 1]) { limb([[sd * 4, -2], [sd * 5, 6], [sd * 5.5, 18]], 6, SOF.pants); }
    sh(R(-9.5, 17, 8, 4.5, 2), SOF.shoe);
    sh(E(5.5, 16, 3.8, 3.4), mix(SOF.skin, '#7a4a6a', .35), { sk: .2 });                                         // tornozelo inchado (sem tênis)
    sh(E(5.5, 20, 3.6, 2), SOF.skin, { sk: .1 });
  }
  sh(R(-9, -24 + br, 18, 24, 5), SOF.hood);                                                                       // moletom
  sh(R(-6, -27 + br, 12, 5, 2), mix(SOF.hood, '#000000', .2));
  if (o.pose !== 'sit') {
    sh(E(-4, -6, 5, 8), SOF.pants); sh(E(4, -6, 5, 8), SOF.pants);                                                  // joelhos dobrados
    sh(R(-9, -1, 8, 4, 2), SOF.shoe); sh(R(1, -1, 8, 4, 2), SOF.shoe);
  }
  // pelúcia (coelhinho cinza)
  ctx.save(); ctx.translate(o.pose === 'sit' ? -3 : 0, o.pose === 'sit' ? -10 : -13);
  sh(E(-2.5, -9, 1.6, 4.5, -.2), SOF.bunny); sh(E(2.5, -9, 1.6, 4.5, .2), SOF.bunny);
  sh(C(0, -3, 4.6), SOF.bunny); sh(E(0, 4, 5, 5), SOF.bunny);
  ctx.fillStyle = '#2a2420'; ctx.fillRect(-1.8, -4, px(2.4), px(2.4)); ctx.fillRect(1.4, -4, px(2.4), px(2.4));
  ctx.restore();
  limb([[-8, -20 + br], [-6, -10], [-1, -9]], 4.5, SOF.hood); limb([[8, -20 + br], [6, -10], [1, -9]], 4.5, SOF.hood);
  sh(C(-1, -9, 2.3), SOF.skin); sh(C(1, -9, 2.3), SOF.skin);
  ctx.save(); ctx.translate(0, -36 + br); ctx.rotate(o.tilt || 0); sofiaHead(t, o); ctx.restore();
  ctx.restore();
}
// pessoas correndo (silhuetas genéricas, cena do mercado)
function runner(x, y, s, t, ph, col, bag) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const p = t * 9 + ph, b = -Math.abs(Math.sin(p)) * 2;
  for (const sd of [-1, 1]) limb([[sd * 3, -42 + b], [sd * 3 + Math.sin(p) * sd * 8, -22 + b], [sd * 3 + Math.sin(p) * sd * 12, -2]], 6, mix(col, '#000000', .2), { shade: false });
  sh(R(-8, -70 + b, 16, 30, 6), col, { sk: .2 });
  sh(C(0, -78 + b, 7), mix(col, '#d0a080', .35), { sk: .2 });
  limb([[-6, -66 + b], [-8 - Math.sin(p) * 6, -54 + b], [-6 - Math.sin(p) * 9, -44 + b]], 5, col, { shade: false });
  limb([[6, -66 + b], [9, -55 + b], [11, -46 + b]], 5, col, { shade: false });
  if (bag) sh(R(7, -47 + b, 10, 13, 2), bag, { sk: .2 });
  ctx.restore();
}
// ===== cenários e cenas (t = tempo do roteiro, em segundos) =====
const BUF = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
let DEPTH = 0;
function offscreen(fn) { const c = BUF[DEPTH++], sv = ctx; ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; fn(); ctx = sv; DEPTH--; return c; }
function xfade(k, fa, fb) { if (k <= 0) return fa(); if (k >= 1) return fb(); fa(); const c = offscreen(fb); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(c, 0, 0); ctx.restore(); }
function setCam(k) { CAM = { x: k[0], y: k[1], z: k[2], r: k[3] || 0 }; }
function screenFix(fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(); ctx.restore(); }
function addGlow(fn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(); ctx.restore(); }
// converte um ponto do mundo para as coordenadas de um personagem (para mirar mãos)
const G2L = (wx, wy, gx, gy, s) => [(wx - gx) / s, (wy - gy) / s];
// poeira no ar (tela inteira, parallax leve)
function airDust(t, n, col, a, seed = 0) {
  screenFix(() => addGlow(() => { for (let i = 0; i < n; i++) { const k = hs(i * 1.7 + seed), x = ((hs(i + seed) * 1300 + t * (12 + k * 30) - CAM.x * .15 * k) % 1300 + 1300) % 1300 - 110, y = ((hs(i * 7.3 + seed) * 2100 + Math.sin(t * .4 + i) * 40 - CAM.y * .1 * k) % 2100 + 2100) % 2100 - 90;
    ctx.globalAlpha = a * (.3 + .7 * k) * (.6 + .4 * Math.sin(t * 1.1 + i)); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 1.2 + k * 3.2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }));
}
function shaft(x0, y0, x1, y1, w0, w1, col, a) {        // facho de luz
  addGlow(() => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g;
    const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, c = Math.cos(ang), s = Math.sin(ang);
    ctx.beginPath(); ctx.moveTo(x0 - c * w0, y0 - s * w0); ctx.lineTo(x0 + c * w0, y0 + s * w0); ctx.lineTo(x1 + c * w1, y1 + s * w1); ctx.lineTo(x1 - c * w1, y1 - s * w1); ctx.fill(); });
}
// ---------- carro genérico (lateral, virado para a direita) ----------
function car(x, y, s, col, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const body = new Path2D();
  body.moveTo(-225, -36); body.quadraticCurveTo(-230, -74, -200, -80); body.lineTo(-140, -84); body.quadraticCurveTo(-104, -132, -55, -134);
  body.lineTo(50, -134); body.quadraticCurveTo(92, -132, 130, -88); body.lineTo(200, -80); body.quadraticCurveTo(228, -74, 228, -40); body.lineTo(224, -20); body.lineTo(-222, -20); body.closePath();
  sh(body, col);
  const win = poly([[-128, -90], [-98, -122], [-8, -124], [-8, -90]]), win2 = poly([[2, -124], [70, -122], [112, -90], [2, -90]]);
  for (const w of [win, win2]) { sh(w, o.win || '#2e3438', { sk: .15, rk: .3 }); ctx.save(); ctx.clip(w); ctx.fillStyle = rgba('#ffffff', .12); ctx.beginPath(); ctx.moveTo(-110, -90); ctx.lineTo(-80, -125); ctx.lineTo(-66, -125); ctx.lineTo(-96, -90); ctx.fill(); ctx.restore(); }
  if (o.inside) { ctx.save(); ctx.clip(win); o.inside(); ctx.restore(); }
  ctx.strokeStyle = rgba(OL, .5); ctx.lineWidth = px(1.8); ctx.beginPath(); ctx.moveTo(-4, -88); ctx.lineTo(-4, -26); ctx.moveTo(-222, -54); ctx.lineTo(224, -54); ctx.stroke();
  if (o.rust) { ctx.save(); ctx.clip(body); ctx.fillStyle = rgba('#7a3f1e', .55 * o.rust); for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse(-210 + hs(i * 3 + (o.seed || 0)) * 420, -120 + hs(i * 7 + (o.seed || 0)) * 100, 6 + hs(i) * 18, 4 + hs(i * 2) * 9, hs(i * 5), 0, TAU); ctx.fill(); }
    ctx.fillStyle = rgba('#5a4a38', .35 * o.rust); ctx.fillRect(-240, -140, 480, 130); ctx.restore(); }
  sh(R(200, -72, 24, 11, 4), o.lights ? '#fff2c8' : '#d6d0c4', { sk: .1 }); sh(R(-228, -72, 14, 11, 4), o.blink ? '#ffb347' : '#8a2a22', { sk: .1 });
  if (o.lights) addGlow(() => glow(240, -66, 160, '#fff1c2', .5 * o.lights));
  if (o.blink) addGlow(() => { glow(-222, -66, 160, '#ffb347', .7 * o.blink); glow(212, -66, 160, '#ffb347', .7 * o.blink); });
  for (const wx of [-145, 140]) { sh(C(wx, -20, 36), '#1b1b1e', { rk: .2 }); sh(C(wx, -20, 20), o.rust ? '#6a625a' : '#a6a9ae', { sk: .3 }); sh(C(wx, -20, 6), '#4a4a4e', { sk: 0 }); }
  ctx.restore();
}
function building(x, w, h, col, seed, lit, o = {}) {
  sh(R(x, -h, w, h), col, { so: 8, lw: o.lw || 2.6 });
  const cols = Math.max(2, Math.floor(w / 64)), rows = Math.floor((h - 50) / 80);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = lit && lit(i, j, hs(seed + i * 7 + j * 13));
    const wx = x + 18 + i * (w - 36) / cols, wy = -h + 34 + j * 80, ww = (w - 36) / cols - 16;
    ctx.fillStyle = on ? '#ffc977' : mix(col, '#0c0c12', .38); ctx.fillRect(wx, wy, ww, 44);
    if (on && o.glow !== false) addGlow(() => glow(wx + ww / 2, wy + 22, 50, '#ffb64a', .14));
  }
}

function jug(x, y, s, fill = .45, cap = 1, r = 0) {        // galão de água
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s);
  const p = R(-14, -36, 28, 36, 6); sh(p, '#a8c0c8', { rim: '#ffffff', sk: .2 });
  ctx.save(); ctx.clip(p); ctx.fillStyle = rgba('#4a7a9a', .55); ctx.fillRect(-14, -36 * fill, 28, 36); ctx.restore();
  sh(R(-5, -42, 10, 7, 2), '#a8c0c8'); if (cap) sh(R(-6, -46 + (1 - cap) * -6, 12, 5, 2), '#3a6a9a');
  sh(R(-12, -32, 6, 14, 3), rgba('#ffffff', .25), { ol: false, flat: true });
  ctx.restore();
}
const NUMY = 400;
function ui8(t) {
  if (t < 100.8) return;
  const nk = back(seg(t, 100.8, 101.4)), half = (W - 12) / 2;
  for (const [s, x, ph, tt] of [['1', half / 2, 0, 102], ['2', half + 12 + half / 2, .4, 106]]) {
    const hi = t > tt && t < tt + 3.6 ? 1.12 : 1, pp = t > 110 ? 1 + .1 * Math.max(0, Math.sin((t - 110 - ph) * TAU * 1.1)) : 1;
    screenFix(() => { ctx.translate(x, NUMY); const k = nk * pp * hi; ctx.scale(k, k);
      ctx.font = `900 250px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.lineWidth = 14; ctx.strokeStyle = '#140e0c'; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0);
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#f2e8d8'; ctx.fillText(s, 0, 0); });
  }
  // escurece no fim para o texto final
  const dk = eio(seg(t, 115.4, 116.2));
  if (dk > 0) screenFix(() => { ctx.fillStyle = `rgba(8,6,6,${.62 * dk})`; ctx.fillRect(0, 600, W, H); });
  const tk = back(seg(t, 111.2, 111.7));
  if (tk > 0) screenFix(() => {
    ctx.translate(540, 700); ctx.scale(tk, tk);
    const p = new Path2D(); p.roundRect(-400, -96, 800, 192, 30);
    ctx.fillStyle = 'rgba(12,9,8,.88)'; ctx.fill(p); ctx.lineWidth = 4; ctx.strokeStyle = '#f2e8d8'; ctx.stroke(p);
    txt('COMENTA 1 OU 2', 0, -34, 70, '#f2e8d8', { w: 900 });
    txt('ME SEGUE PRA VER A PARTE 2', 0, 44, 42, '#4fd1c5', { w: 800 });
  });
  // CTA padrão: + SEGUIR → ✓ SEGUINDO
  const bk = seg(t, 116.1, 116.45);
  if (bk > 0) screenFix(() => {
    const TAP = 116.95, on = t >= TAP, pr = seg(t, TAP - .18, TAP) * (1 - seg(t, TAP, TAP + .15));
    ctx.translate(540, 1110); const kk = back(bk) * (1 - .07 * pr); ctx.scale(kk, kk);
    const p = new Path2D(); p.roundRect(-200, -62, 400, 124, 62);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = on ? '#0d1a1c' : '#4fd1c5'; ctx.fill(p); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 5; ctx.strokeStyle = '#4fd1c5'; ctx.stroke(p);
    if (on) { ctx.strokeStyle = '#4fd1c5'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-136, 14); ctx.lineTo(-110, -16); ctx.stroke(); txt('SEGUINDO', 25, 3, 46, '#4fd1c5', { w: 900 }); }
    else { ctx.fillStyle = '#0d1a1c'; ctx.fillRect(-148, -6, 44, 12); ctx.fillRect(-132, -22, 12, 44); txt('SEGUIR', 30, 3, 52, '#0d1a1c', { w: 900 }); }
    const hm = 1 - eo(seg(t, 116.4, TAP - .2)), ha = seg(t, 116.35, 116.6) * (1 - seg(t, TAP + .5, TAP + .8));
    if (ha > 0) { ctx.globalAlpha = ha; const hx = 110 + 90 * hm, hy = 22 + 120 * hm - 10 * pr; limb([[hx + 40, hy + 160], [hx + 10, hy + 70]], 64, GAB.skin, { shade: false }); limb([[hx, hy + 60], [hx - 8, hy]], 24, GAB.skin, { shade: false }); ctx.globalAlpha = 1; }
    const sp = seg(t, TAP, TAP + .7);
    if (sp > 0 && sp < 1) addGlow(() => { for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + .3, r = 210 + sp * 90; ctx.globalAlpha = 1 - sp; ctx.fillStyle = i % 2 ? '#4fd1c5' : '#ffffff'; ctx.beginPath(); ctx.arc(Math.cos(an) * r, Math.sin(an) * r * .5, 7 * (1 - sp) + 2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
  });
}
// ===== mundo em perspectiva: a câmera fica DENTRO do lugar (metros; X direita, Y para baixo, Z para a frente) =====
let C3 = { x: 0, y: -1.6, z: 0, f: 1000, hy: 960, ox: 0 };
let FOG = { col: '#8a6a58', d: 80, a: .6 };
function cam3(k) { C3 = { x: k[0], y: k[1], z: k[2], hy: k[3] ?? 960, f: k[4] || 1000, ox: C3.ox || 0 }; CAM = { x: 0, y: 0, z: 1, r: 0 }; }
function pj(X, Y, Z) { const dz = Math.max(.06, Z - C3.z), k = C3.f / dz; return [540 + C3.ox + (X - C3.x) * k, C3.hy + (Y - C3.y) * k, k]; }
const P2 = (X, Y, Z) => pj(X, Y, Z).slice(0, 2);
function fogc(col, Z) { return mix(col, FOG.col, clamp((Z - C3.z) / FOG.d, 0, 1) * FOG.a); }
function lwz(Z) { return clamp(C3.f / Math.max(.3, Z - C3.z) / 90, .5, 2.8); }
// face plana em 3D (lista de pontos); sombreado leve e contorno que afina com a distância
function face(pts, col, o = {}) {
  const zm = Math.min(...pts.map(p => p[2])); if (zm - C3.z < .07) return;
  const p = poly(pts.map(q => P2(...q))); const c = o.nofog ? col : fogc(col, pts.reduce((s, q) => s + q[2], 0) / pts.length);
  sh(p, c, { flat: true, lw: o.lw ?? lwz(zm), ol: o.ol, olc: o.olc });
  return p;
}
// recorte (personagem, carro…) em pé num ponto do mundo; u = metros por unidade do desenho
function bill(X, Y, Z, u, fn) { const [sx, sy, k] = pj(X, Y, Z); if (Z - C3.z < .1) return; ctx.save(); ctx.translate(sx, sy); ctx.scale(k * u, k * u); fn(k); ctx.restore(); }
const GU = 1.8 / 100, CU = .01;                                    // Gabriel/Sofia: 100 unidades = 1,80 m · carro: 1 unidade = 1 cm
// ponto do mundo -> coordenadas locais de um personagem (para mirar mãos)
function L3(Xw, Yw, Zw, gX, gY, gZ, u = GU) { const a = pj(Xw, Yw, Zw), b = pj(gX, gY, gZ); return [(a[0] - b[0]) / (b[2] * u), (a[1] - b[1]) / (b[2] * u)]; }
function shadow3(X, Z, r = .45, a = .35) { const [x, y, k] = pj(X, 0, Z); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, r * k, r * k * .22, 0, 0, TAU); ctx.fill(); }
function blurred(px_, fn) { ctx.save(); ctx.filter = `blur(${px_}px)`; fn(); ctx.restore(); }
function line3(a, b, col, w, sag = 0, n = 10) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const u = i / n, X = lerp(a[0], b[0], u), Y = lerp(a[1], b[1], u) + sag * 4 * u * (1 - u), Z = lerp(a[2], b[2], u); if (Z - C3.z < .1) continue; const [x, y] = pj(X, Y, Z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
}
// caixa simples (só as faces que a câmera vê)
function box3(x0, x1, y0, y1, z0, z1, col, o = {}) {
  const top = y0 < y1 ? y0 : y1, bot = y0 < y1 ? y1 : y0;
  if (C3.y < top) face([[x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1]], mix(col, '#ffffff', .08), o);      // tampa
  if (C3.y > bot) face([[x0, bot, z0], [x1, bot, z0], [x1, bot, z1], [x0, bot, z1]], mix(col, '#000000', .25), o);     // fundo
  if (C3.x < x0) face([[x0, top, z0], [x0, top, z1], [x0, bot, z1], [x0, bot, z0]], mix(col, '#000000', .18), o);
  if (C3.x > x1) face([[x1, top, z0], [x1, top, z1], [x1, bot, z1], [x1, bot, z0]], mix(col, '#000000', .18), o);
  face([[x0, top, z0], [x1, top, z0], [x1, bot, z0], [x0, bot, z0]], col, o);                                             // frente
}
// carro visto de trás / de frente (1 unidade = 1 cm; origem no chão, no meio)
function carEnd(col, o = {}) {
  const front = !!o.front;
  sh(R(-88, -34, 30, 34, 6), '#151517', { sk: 0 }); sh(R(58, -34, 30, 34, 6), '#151517', { sk: 0 });
  const body = new Path2D(); body.roundRect(-92, -112, 184, 84, 16); sh(body, col);
  const cab = poly([[-74, -110], [-58, -158], [58, -158], [74, -110]]); sh(cab, col);
  sh(poly([[-64, -114], [-52, -152], [52, -152], [64, -114]]), o.rust ? '#2a2826' : '#2e3438', { sk: .1, rk: .3 });
  if (o.inside) { ctx.save(); ctx.clip(poly([[-64, -114], [-52, -152], [52, -152], [64, -114]])); o.inside(); ctx.restore(); }
  sh(R(-94, -46, 188, 16, 5), mix(col, '#000000', .35));
  const lc = front ? (o.lights ? '#fff2c8' : '#d8d2c4') : (o.blink ? '#ffb347' : '#8a2a22');
  sh(R(-86, -96, 34, 16, 5), lc, { sk: .1 }); sh(R(52, -96, 34, 16, 5), lc, { sk: .1 });
  sh(R(-22, -72, 44, 16, 2), front ? '#3a3a3c' : '#d8d2c0', { sk: .1 });                         // placa sem nada escrito / grade
  if (o.rust) { ctx.save(); ctx.clip(body); ctx.fillStyle = rgba('#7a3f1e', .5 * o.rust); for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(-90 + hs(i * 3 + (o.seed || 0)) * 180, -110 + hs(i * 7 + (o.seed || 0)) * 80, 6 + hs(i) * 14, 4 + hs(i * 2) * 8, hs(i * 5), 0, TAU); ctx.fill(); } ctx.restore(); }
  if (front && o.lights) addGlow(() => { glow(-69, -88, 120, '#fff1c2', .55 * o.lights); glow(69, -88, 120, '#fff1c2', .55 * o.lights); });
  if (!front && o.lights) addGlow(() => { glow(-69, -88, 70, '#ff4a3a', .35 * o.lights); glow(69, -88, 70, '#ff4a3a', .35 * o.lights); });
  if (o.blink) addGlow(() => { glow(-69, -88, 220, '#ffb347', .8 * o.blink); glow(69, -88, 220, '#ffb347', .8 * o.blink); });
}
function sky(stops) { bg(stops); }
function sun(x, y, r, a = 1) { addGlow(() => { glow(x, y, r * 7, '#ffb060', .45 * a); glow(x, y, r * 2.2, '#ffd8a0', .5 * a); }); ctx.fillStyle = rgba('#ffe2b0', a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function mountains(hy, col, amp, seed, par = 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-100, hy + 4); for (let i = 0; i <= 26; i++) { const x = -100 + i * 50 - par; ctx.lineTo(x, hy - amp * (.35 + .65 * Math.abs(Math.sin(i * .55 + seed))) - hs(i + seed) * amp * .25); } ctx.lineTo(1300, hy + 4); ctx.fill(); }

// ------------------------------------------------------------ CENAS 1–2: a rua vista do alto do poste (0–26 s)
const SW = 7.5;                                                                          // meia-largura da rua até as fachadas
const BLD = (() => { const a = []; for (const sd of [-1, 1]) { let z = -8, i = 0; while (z < 150) { const len = 8 + hs(i * 3 + sd) * 10, h = 11 + hs(i * 7 + sd * 2) * 20;
  a.push({ sd, z0: z, z1: z + len, h, col: ['#7a6a58', '#6a6e70', '#7e705e', '#6e625a', '#5e6266', '#86705a'][(i + (sd > 0 ? 3 : 0)) % 6], i, sb: hs(i * 5 + sd) > .75 ? 1.4 : 0 });
  z += len + (hs(i * 11 + sd) > .78 ? 3.5 : 0); i++; } } return a.sort((p, q) => q.z0 - p.z0); })();
const offAt3 = z => 19.3 + clamp((120 - z) / 120, 0, 1) * 1.9;                              // as luzes apagam de longe para perto
function cityStreet(t, o) {
  const dusk = o.dusk || 0, au = o.aurora || 0, lights = o.lights;
  FOG = { col: mix('#c9b79c', '#4a3a40', dusk), d: 130, a: .75 };
  setLight({ x: -.6, y: -.7, rim: dusk > .5 ? '#ffb070' : '#ffe2b8', rk: .45, shade: '#2a2228', sk: .4, so: 6, ro: 3 });
  sky([[0, mix('#7f9db4', '#262438', dusk)], [.45, mix('#c4c6bb', '#6a4a4a', dusk)], [.62, mix('#e2cfa6', '#a0604a', dusk)], [1, mix('#cdb89a', '#3a2a2e', dusk)]]);
  const ay = (C3.hy - 960) * .5;
  if (au > 0) addGlow(() => { for (let b = 0; b < 3; b++) { ctx.globalAlpha = Math.min(1, au * (1.1 - b * .2));
    for (let i = 0; i < 70; i++) { const u = i / 70, x = -100 + u * 1300, y = 160 + ay + b * 140 + Math.sin(u * 7 + t * .7 + b * 2) * 80 + Math.sin(u * 17 - t * 1.3) * 25;
      const g = ctx.createLinearGradient(x, y - 280, x, y + 40), c = b === 1 ? '255,70,80' : '90,255,150';
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.75, `rgba(${c},.24)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x, y - 280, 20, 320); } } ctx.globalAlpha = 1; });
  if (!lights && dusk < .3) { ctx.strokeStyle = rgba('#2a2a2a', .7); ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const x = -100 + ((t * 70 + i * 230) % 1300), y = 260 + ay + i * 36 + Math.sin(t * 2 + i) * 18, f = Math.sin(t * 12 + i) * 9; ctx.beginPath(); ctx.moveTo(x - 14, y + f); ctx.lineTo(x, y + 5); ctx.lineTo(x + 14, y + f); ctx.stroke(); } }
  // chão: rua, calçadas, faixas
  const zn = C3.z + .3;
  face([[-5, 0, zn], [5, 0, zn], [5, 0, 160], [-5, 0, 160]], mix('#5a5650', '#26242a', dusk), { ol: false });
  for (const sd of [-1, 1]) { face([[sd * 5, -.15, zn], [sd * SW, -.15, zn], [sd * SW, -.15, 160], [sd * 5, -.15, 160]], mix('#8a8274', '#3c3634', dusk), { ol: false });
    face([[sd * 5, 0, zn], [sd * 5, -.15, zn], [sd * 5, -.15, 160], [sd * 5, 0, 160]], mix('#6a645a', '#2a2628', dusk), { ol: false }); }
  for (let z = Math.ceil(zn / 7) * 7; z < 150; z += 7) face([[-.08, 0, z], [.08, 0, z], [.08, 0, z + 3.2], [-.08, 0, z + 3.2]], rgba('#e8dcae', 1), { ol: false });
  // prédios dos dois lados, do fundo para a frente
  for (const b of BLD) {
    if (b.z1 < C3.z + .4) continue;
    const X = b.sd * (SW + b.sb), z0 = Math.max(b.z0, C3.z + .4), on = lights && t < offAt3(b.z0);
    face([[X, 0, b.z0], [X + b.sd * 14, 0, b.z0], [X + b.sd * 14, -b.h, b.z0], [X, -b.h, b.z0]], mix(b.col, '#000000', .12));
    const wall = face([[X, 0, z0], [X, -b.h, z0], [X, -b.h, b.z1], [X, 0, b.z1]], mix(b.col, '#1a1418', dusk * .6));
    if (!wall) continue;
    face([[X - b.sd * .02, -b.h, z0], [X - b.sd * .35, -b.h, z0], [X - b.sd * .35, -b.h - .5, b.z1], [X - b.sd * .02, -b.h - .5, b.z1]].map(q => [q[0], q[1] + .5 * (q[2] === z0 ? 1 : 0), q[2]]), mix(b.col, '#000000', .3), { ol: false });
    const Xw = X - b.sd * .03, dz = 2.6;
    for (let zz = b.z0 + 1; zz < b.z1 - 1.2; zz += dz) { if (zz < C3.z + .5) continue;
      for (let y = -4.2, j = 0; y > -b.h + 1.6; y -= 3.1, j++) {
        const r = hs(b.i * 17 + zz * 3.1 + j * 7 + b.sd), lit = on && r > .42, c = lit ? (r > .8 ? '#ffd28a' : '#f0b86a') : mix(b.col, '#141018', .45 + dusk * .25);
        const q = face([[Xw, y, zz], [Xw, y - 1.7, zz], [Xw, y - 1.7, zz + 1.3], [Xw, y, zz + 1.3]], c, { ol: false, nofog: lit });
        if (lit && q && zz - C3.z < 60) { const [x, yy, k] = pj(Xw, y - .85, zz + .65); addGlow(() => glow(x, yy, 1.8 * k, '#ffb64a', .12)); }
      }
      if (zz - C3.z < 70) face([[Xw, -.2, zz], [Xw, -2.8, zz], [Xw, -2.8, zz + 1.8], [Xw, -.2, zz + 1.8]], mix('#2a2420', '#0c0a0c', dusk), { ol: false });    // vitrines do térreo
    }
  }
  // postes com fios, do fundo para a frente, misturados com os carros
  const items = [];
  for (let n = 0; n < 7; n++) items.push({ z: 3 + n * 24, f: () => pole3(3 + n * 24, n === 0 ? o : null, t) });
  for (let i = 0; i < 12; i++) {
    const lane = i % 2, dir = lane ? -1 : 1, v = 7 + hs(i) * 3, ts = o.stopT || 999;
    const tt = Math.min(t, ts) + (t > ts ? (1 - Math.exp(-(t - ts) * 1.6)) / 1.6 : 0);
    const z = ((hs(i * 3.3) * 140 + dir * v * tt) % 140 + 140) % 140 + C3.z + 2.5, X = lane ? 2.3 : -2.3;
    items.push({ z, f: () => bill(X, 0, z, CU, () => carEnd(['#8a8f94', '#6e5a48', '#4e5a66', '#9a8a70', '#5a4a44', '#7a7e80'][i % 6], { front: !!lane, lights: lights && t < ts + 1.5 ? 1 : 0, seed: i })) });
  }
  for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, z = ((hs(i * 5.1) * 120 + (i % 3 ? 1 : -1) * 1.3 * Math.min(t, o.stopT || 999)) % 120 + 120) % 120 + C3.z + 3, X = sd * (5.8 + hs(i) * 1.2);
    items.push({ z, f: () => bill(X, -.15, z, GU * .95, () => runner(0, 0, 1, t * (t > (o.stopT || 999) ? .2 : .45), i * 2, ['#4a3e38', '#3e4248', '#5a4636', '#4e3a3a'][i % 4], i % 3 ? null : '#d8d0c0')) }); }
  items.sort((a, b) => b.z - a.z).forEach(it => it.f());
}
// poste: madeira, cruzeta, isoladores, fios até o próximo poste; o primeiro tem o transformador e o Gabriel
function pole3(z, g, t) {
  const X = 6.1, top = -9.2, arm = -8.7;
  if (z - C3.z < .3) return;
  face([[X - .15, 0, z], [X + .15, 0, z], [X + .12, top, z], [X - .12, top, z]], '#6b5440');
  face([[X - 1.3, arm, z], [X + 1.2, arm, z], [X + 1.2, arm + .16, z], [X - 1.3, arm + .16, z]], '#5c4636');
  for (const ix of [-1.1, -.4, .45, 1.05]) face([[X + ix - .05, arm - .22, z], [X + ix + .05, arm - .22, z], [X + ix + .05, arm, z], [X + ix - .05, arm, z]], '#c8c4b8');
  ctx.lineCap = 'round';
  for (const ix of [-1.1, -.4, .45, 1.05]) line3([X + ix, arm - .2, z], [X + ix, arm - .2, z + 24], '#1c1a1a', clamp(C3.f / (z - C3.z) * .03, .8, 4), .55);
  for (let j = 0; j < 7; j++) { const y = -1 - j * .9; face([[X + (j % 2 ? .12 : -.38), y, z - .02], [X + (j % 2 ? .38 : -.12), y, z - .02], [X + (j % 2 ? .38 : -.12), y + .1, z - .02], [X + (j % 2 ? .12 : -.38), y + .1, z - .02]], '#4a4a4e'); }
  if (!g) return;
  // transformador
  box3(X - .95, X - .25, -8.1, -7.0, z - .55, z - .1, '#8a8c8e');
  const sp = seg(t, g.sparkT || 999, (g.sparkT || 999) + 1.0);
  if (sp > 0 && sp < 1) addGlow(() => { const [x, y, k] = pj(X - .6, -7.6, z - .6); glow(x, y, 4.5 * k * (1 - sp * .5), '#cfe8ff', 1 - sp); for (let i = 0; i < 22; i++) { const a = hs(i * 4) * TAU, r = (.2 + sp * (1.5 + hs(i) * 2)) * k; ctx.fillStyle = rgba('#fff4c0', 1 - sp); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .8 + sp * sp * 3 * k, (.05 * (1 - sp) + .02) * k, 0, TAU); ctx.fill(); } });
  // Gabriel em pé no degrau, de cinto preso no poste, mexendo nos fios
  const gX = X - .4, gY = -6.55, gZ = z - .35, gg = g.gab || {};
  const wire = L3(X - 1.1 + Math.sin(t * 2.6) * .03, arm - .2, z, gX, gY, gZ), polep = L3(X + .02, -7.35, z, gX, gY, gZ);
  bill(gX, gY, gZ, GU, () => gabriel(0, 0, 1, t, { wear: g.wear || 0, armL: wire, armR: polep, turn: -.3, look: [-.6, -.9], ...gg,
    itemL: () => { ctx.save(); ctx.rotate(-.6); sh(R(-1, -9, 2, 9, .8), '#b8bcc0'); sh(R(-1.6, -1, 3.2, 6, 1), '#c23a2a'); ctx.restore(); } }));
  const a = pj(gX - .18, gY - .95, gZ), b = pj(X, -7.4, z); ctx.strokeStyle = '#2a2420'; ctx.lineWidth = Math.max(2, .05 * a[2]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, a[1] + .2 * a[2], b[0], b[1]); ctx.stroke();
}
function s1(t) {
  cam3(kf(t, [[0, 5.75, -8.15, 1.35], [3.4, 5.6, -8.0, .75], [7.5, 4.8, -7.6, -1.6], [12.4, 3.9, -7.1, -4.2]]));
  cityStreet(t, { dusk: 0, gab: { wear: 0 } });
  airDust(t, 40, '#ffe3b8', .16, 1);
}
function s2(t) {
  let k = kf(t, [[11.6, 3.9, -7.1, -4.2, 960], [13.2, 4.5, -7.6, -1.6, 1180], [15.6, 4.9, -7.9, -.4, 1400], [17.9, 5.0, -7.9, .3, 1300], [18.6, 4.8, -7.8, -.6, 1150], [21.4, 2.6, -9.2, -9, 1000], [26.4, 1.6, -10.5, -16, 960]]);
  const sp = seg(t, 18.2, 18.7); if (sp > 0 && sp < 1) k = [k[0] + Math.sin(sp * 70) * .06 * (1 - sp), k[1] + Math.cos(sp * 60) * .05 * (1 - sp), k[2], k[3]];
  cam3(k);
  const startle = eo(seg(t, 18.2, 18.5)) * (1 - eio(seg(t, 19.5, 21)));
  cityStreet(t, { dusk: eio(seg(t, 12, 15.5)) * .85, aurora: eio(seg(t, 12.6, 15.5)), lights: true, stopT: 19.6, sparkT: 18.2,
    wear: .05, gab: { wear: .05, look: t < 18.2 ? [-.2, -1] : [lerp(-.2, .8, eio(seg(t, 19, 20.5))), lerp(-1, .5, eio(seg(t, 19, 20.5)))], brow: { up: .6 + startle * .4, sad: .3 * seg(t, 20, 22) }, wide: startle > .2 || t < 18, open: t > 13.5 && t < 18 ? .3 : 0, turn: lerp(-.3, .1, startle), tilt: startle * .08 } });
  airDust(t, 40, '#ffe3b8', .12, 1);
}

// ------------------------------------------------------------ CENA 3: o mercado, visto de trás do carro (26–40 s)
const alarm = t => t < 27 ? 0 : (Math.sin((t - 27) * 9) > 0 ? 1 : 0) * (1 - seg(t, 29, 37));
function facadeRow(t, Zf, o = {}) {
  for (let i = -7; i <= 7; i++) {
    if (o.market && i === 0) continue;
    const x0 = i * 9 - 4.5, x1 = x0 + 9, h = 8 + hs(i * 3 + (o.seed || 1)) * 11, col = (o.cols || ['#7a6a58', '#6e625a', '#5e6266', '#86705a'])[(i + 8) % 4];
    if (x1 < C3.x - 40 || x0 > C3.x + 40) continue;
    face([[x0, 0, Zf + 1], [x1, 0, Zf + 1], [x1, -h, Zf + 1], [x0, -h, Zf + 1]], col);
    face([[x0, -h, Zf + 1], [x1, -h, Zf + 1], [x1, -h - .4, Zf + .7], [x0, -h - .4, Zf + .7]], mix(col, '#000000', .3));
    for (let y = -3.6; y > -h + 1.4; y -= 3) for (let x = x0 + 1; x < x1 - 1.4; x += 2.2) {
      const r = hs(i * 13 + x * 3 + y * 7); face([[x, y, Zf + .98], [x + 1.2, y, Zf + .98], [x + 1.2, y - 1.6, Zf + .98], [x, y - 1.6, Zf + .98]], r > .85 ? mix(col, '#e8a060', .5) : mix(col, '#141018', .55), { ol: false });
    }
    face([[x0 + .7, -.15, Zf + .97], [x1 - .7, -.15, Zf + .97], [x1 - .7, -2.8, Zf + .97], [x0 + .7, -2.8, Zf + .97]], '#5a5650');      // portas de aço
    for (let y = -.4; y > -2.7; y -= .3) line3([x0 + .7, y, Zf + .96], [x1 - .7, y, Zf + .96], rgba('#2a2826', .6), 1, 0, 1);
  }
}
function marketScene(t, shot) {
  FOG = { col: '#a06e56', d: 90, a: .6 };
  setLight({ x: -.6, y: -.75, rim: '#ffab66', rk: .5, shade: '#24181a', sk: .42, so: 7, ro: 3 });
  sky([[0, '#5a4a48'], [.4, '#a0705a'], [.6, '#c88a62'], [1, '#5a4540']]);
  addGlow(() => { for (let i = 0; i < 3; i++) { const x = 200 + i * 360 - C3.x * 30, y = 380 - i * 40; glow(x, y, 260, '#3a2a28', .0); } });
  ctx.fillStyle = rgba('#3a302e', .55); for (let i = 0; i < 2; i++) { const bx = 300 + i * 500 - C3.x * 25; ctx.beginPath(); for (let j = 0; j < 12; j++) { const y = 700 - j * 60 - (t * 20) % 60, r = 40 + j * 12; ctx.moveTo(bx + Math.sin(t * .5 + j + i) * 30 + r, y); ctx.arc(bx + Math.sin(t * .5 + j + i) * 30 + j * 6, y, r, 0, TAU); } ctx.fill(); }   // fumaça ao longe
  const zn = C3.z + .3, Zf = shot === 'A' ? 18 : 15;
  face([[-80, 0, zn], [80, 0, zn], [80, 0, 200], [-80, 0, 200]], '#4e4640', { ol: false });
  face([[-80, -.15, Zf - 3], [80, -.15, Zf - 3], [80, -.15, Zf + 1], [-80, -.15, Zf + 1]], '#7a7066', { ol: false });
  face([[-80, 0, Zf - 3], [80, 0, Zf - 3], [80, -.15, Zf - 3], [-80, -.15, Zf - 3]], '#5e564e', { ol: false });
  for (let x = -60; x < 60; x += 6) face([[x, 0, (Zf - 3 + 3) / 2 - .06], [x + 3, 0, (Zf - 3 + 3) / 2 - .06], [x + 3, 0, (Zf - 3 + 3) / 2 + .06], [x, 0, (Zf - 3 + 3) / 2 + .06]], '#c8bc94', { ol: false });
  if (shot === 'A') {
    facadeRow(t, Zf, { market: true });
    // o mercado: fachada baixa, marquise, placa só com um carrinho, vitrines quebradas e prateleiras vazias
    face([[-4.5, 0, Zf], [4.5, 0, Zf], [4.5, -6.2, Zf], [-4.5, -6.2, Zf]], '#857868');
    face([[-1.8, -4.3, Zf - .02], [1.8, -4.3, Zf - .02], [1.8, -5.7, Zf - .02], [-1.8, -5.7, Zf - .02]], '#3e3a36');
    bill(0, -5.0, Zf - .03, .01, () => { ctx.strokeStyle = '#d8cfbf'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-90, -40); ctx.lineTo(-60, -40); ctx.lineTo(-30, 20); ctx.lineTo(80, 20); ctx.lineTo(100, -20); ctx.lineTo(-50, -20); ctx.stroke(); ctx.fillStyle = '#d8cfbf'; ctx.beginPath(); ctx.arc(-20, 38, 10, 0, TAU); ctx.arc(65, 38, 10, 0, TAU); ctx.fill(); });
    for (const [a, b] of [[-4.2, -1.5], [-1.35, 1.35], [1.5, 4.2]]) {
      const win = face([[a, -.3, Zf - .01], [b, -.3, Zf - .01], [b, -3.1, Zf - .01], [a, -3.1, Zf - .01]], '#1c1816');
      ctx.save(); ctx.clip(win);
      face([[a - 2, 0, Zf + 6], [b + 2, 0, Zf + 6], [b + 2, -3.5, Zf + 6], [a - 2, -3.5, Zf + 6]], '#2a2420', { ol: false });
      for (const sy of [-.5, -1.2, -1.9, -2.6]) box3(a - .5, b + .5, sy - .05, sy, Zf + 2.6, Zf + 3.1, '#5a524a', { ol: false });
      if (a > 0) box3(a + .5, a + .8, -1.5, -1.2, Zf + 2.7, Zf + 3, '#8a6a4a', { ol: false });
      ctx.restore();
      ctx.fillStyle = rgba('#cfe0e0', .25); const p1 = P2(a, -3.1, Zf - .02), p2 = P2(a + (b - a) * .35, -3.1, Zf - .02), p3 = P2(a + (b - a) * .15, -2.0, Zf - .02), p4 = P2(a, -1.4, Zf - .02);
      ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.lineTo(...p4); ctx.fill();
    }
    box3(-4.8, 4.8, -3.55, -3.3, Zf - 1.4, Zf, '#5a5048');
    for (let i = 0; i < 70; i++) { const x = -6 + hs(i * 3) * 12, z = Zf - 4 + hs(i * 5) * 4; face([[x, -.16, z], [x + .12 + hs(i) * .15, -.16, z + .02], [x + .05, -.16, z + .1]], i % 3 ? '#cfe0e0' : '#d8ccb0', { ol: false }); }
    // carro do alarme
    bill(5.8, -.16, 11.5, CU, () => car(0, 0, 1, '#6a6e72', { blink: alarm(t), rust: .25, seed: 4 }));
  } else facadeRow(t, Zf, { cols: ['#6a5a4e', '#5e5650', '#54585c', '#6e5e4e'], seed: 7 });
  // gente correndo com sacolas, atravessando a rua
  for (let i = 0; i < 6; i++) { const dir = i % 2 ? -1 : 1, z = (shot === 'A' ? 6.5 : 6) + i * 1.1, x = ((hs(i * 2) * 50 + dir * (t * (4.5 + i * .4))) % 50 + 50) % 50 - 25;
    bill(x, 0, z, GU * .95, () => { if (dir < 0) ctx.scale(-1, 1); runner(0, 0, 1, t, i * 2, ['#4a3e38', '#3e4248', '#5a4636'][i % 3], i % 2 ? '#d8d0c0' : '#c8b890'); }); }
  if (shot === 'A') {
    // Gabriel agachado atrás do carro, de costas para a câmera
    const gX = -.75, gZ = 1.85;
    shadow3(gX, gZ, .5, .3);
    bill(gX, -.15, gZ, GU, () => gabriel(0, 0, 1, t, { wear: .15, back: true, kneel: true, turn: -.2 * Math.sin(t * .7),
      armL: L3(-1.15, -1.48, 2.85, gX, -.15, gZ), armR: L3(-.3, -1.5, 2.85, gX, -.15, gZ) }));
    bill(.4, -.16, 2.95, CU, () => car(0, 0, 1, '#6e6256', { rust: .45, seed: 9 }));
  } else {
    const gX = .2, gZ = 3.7, al = alarm(t);
    bill(gX, 0, gZ, GU, () => gabriel(0, 0, 1, t, { wear: .15, look: [-.7 + Math.sin(t * .9) * .4, 0], brow: { sad: .45, up: .35 }, wide: true, armL: L3(-.35, -1.5, 2.8, gX, 0, gZ), armR: L3(.75, -1.5, 2.8, gX, 0, gZ) }));
    if (al) addGlow(() => { const [x, y, k] = pj(gX + .1, -1.55, gZ - .1); glow(x, y, .9 * k, '#ffb347', .35 * al); });
    bill(.2, -.16, 2.8, CU, () => car(0, 0, 1, '#6e6256', { rust: .45, seed: 9, flip: true }));
    // gente passando bem perto da câmera (desfocada)
    for (const [t0, dir] of [[33.9, 1], [37.4, -1]]) { const k = seg(t, t0, t0 + .7); if (k > 0 && k < 1) blurred(14, () => bill(lerp(-2.2, 2.4, dir > 0 ? k : 1 - k) + C3.x, 0, C3.z + 1.3, GU, () => { if (dir < 0) ctx.scale(-1, 1); runner(0, 0, 1, t, 3, '#2a2220', '#3a3430'); })); }
  }
}
function s3(t) {
  if (t < 32.6) cam3(kf(t, [[25.6, -.2, -1.38, .15], [32.6, -.5, -1.42, .9]]));
  else cam3(kf(t, [[32.6, .05, -1.55, .55], [40.4, .2, -1.6, 1.35]]));
  marketScene(t, t < 32.6 ? 'A' : 'B');
  airDust(t, 60, '#ffcf9a', .22, 3);
}

// ------------------------------------------------------------ CENAS 4–5: dentro de casa (40–70 s)
const RM = { x0: -2.8, x1: 2.8, h: 2.7, z0: -1.5, z1: 6 };
const CANS = t => Math.round(lerp(9, 3, seg(t, 45.2, 49.4)));
function marks3(n, last) {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), k = i % 5, bx = -1.55 + g * .3, part = i === n - 1 ? (last ?? 1) : 1; if (part <= 0) continue;
    const w = clamp(C3.f / (RM.z1 - C3.z) * .012, 1.5, 9);
    if (k < 4) line3([bx + k * .05, -1.62, RM.z1 - .01], [bx + k * .05 + .005, lerp(-1.62, -1.4, part), RM.z1 - .01], '#1a1614', w, 0, 1);
    else line3([bx - .02, -1.58, RM.z1 - .01], [lerp(bx - .02, bx + .21, part), lerp(-1.58, -1.44, part), RM.z1 - .01], '#1a1614', w, 0, 1); }
}
function room3(t, o) {
  const night = o.night || 0, { x0, x1, h, z0, z1 } = RM;
  FOG = { col: night ? '#0c0a0c' : '#3a2c26', d: 16, a: night ? .5 : .3 };
  setLight({ x: .8, y: -.5, rim: '#ffb070', rk: .5, shade: '#20161a', sk: .45, so: 7, ro: 3 });
  bg([[0, '#100c0c'], [1, '#100c0c']]);
  const wallC = mix('#8a7c6a', '#2a2420', night * .6), floorC = mix('#5a4a3c', '#1a1410', night * .65);
  face([[x0, -h, z0], [x1, -h, z0], [x1, -h, z1], [x0, -h, z1]], mix(wallC, '#000000', .35), { ol: false });
  face([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], floorC, { ol: false });
  for (let x = x0 + .3; x < x1; x += .3) line3([x, 0, Math.max(z0, C3.z + .2)], [x, 0, z1], rgba('#000000', .25), 1, 0, 1);
  face([[x0, 0, z0], [x0, -h, z0], [x0, -h, z1], [x0, 0, z1]], mix(wallC, '#000000', .2), { ol: false });
  face([[x1, 0, z0], [x1, -h, z0], [x1, -h, z1], [x1, 0, z1]], mix(wallC, '#000000', .12), { ol: false });
  face([[x0, 0, z1], [x1, 0, z1], [x1, -h, z1], [x0, -h, z1]], wallC, { ol: false });
  for (const [a, b, c, d] of [[-2.2, -1.2, -2.2, -.9], [.4, 1.6, -2.5, -2.0]]) face([[a, c, z1 - .005], [b, c, z1 - .005], [b, d, z1 - .005], [a, d, z1 - .005]], mix(wallC, '#3a3028', .3), { ol: false });   // manchas
  // janela pregada com tábuas (parede da direita)
  face([[x1 - .01, -2.15, 2.4], [x1 - .01, -2.15, 3.9], [x1 - .01, -1.0, 3.9], [x1 - .01, -1.0, 2.4]], night ? '#1a2234' : '#f0b070', { ol: true });
  for (let i = 0; i < 4; i++) { const y = -2.05 + i * .3; face([[x1 - .04, y, 2.3], [x1 - .04, y, 4.0], [x1 - .04, y + .16, 4.0], [x1 - .04, y + .16, 2.3]], '#5a4532'); }
  // porta trancada com uma tábua (parede da esquerda)
  face([[x0 + .01, 0, 1.0], [x0 + .01, -2.05, 1.0], [x0 + .01, -2.05, 2.0], [x0 + .01, 0, 2.0]], mix('#6a4e36', '#1a1410', night * .7));
  face([[x0 + .03, -1.0, .9], [x0 + .03, -1.2, .9], [x0 + .03, -1.05, 2.1], [x0 + .03, -.85, 2.1]], mix('#5a4532', '#1a1410', night * .7));
  marks3(o.marks || 0, o.lastMark);
  // prateleira com latas (parede do fundo, à direita)
  for (const sy of [-1.65, -1.05]) box3(.5, 2.3, sy, sy + .04, z1 - .32, z1, '#5a4532');
  const cans = o.cans ?? 0;
  for (let i = 0; i < cans; i++) { const row = i < 5 ? 0 : 1, kk = row ? i - 5 : i, X = .65 + kk * .33, Y = row ? -1.05 : -1.65;
    bill(X, Y, z1 - .16, .01, () => { sh(R(-5, -12, 10, 12, 1.5), ['#a8a090', '#8a7a62', '#9a8e7c'][i % 3], { rim: '#ffd0a0', lw: 1.4 }); sh(R(-5, -9, 10, 4, .5), ['#7a4a32', '#5a6a48', '#6a5a7a'][i % 3], { sk: .2, lw: 1 }); }); }
  if (cans > 4) bill(2.0, -1.05, z1 - .16, .01, () => sh(R(-9, -18, 18, 18, 3), '#d9ccb0', { sk: .2, lw: 1.4 }));
  // colchão no chão e galões
  box3(-2.75, -1.35, -.22, 0, 3.3, 5.7, mix('#7a6e62', '#1e1a18', night * .7));
  const items = (o.items || []).concat([
    { z: 5.1, f: () => bill(2.25, 0, 5.1, .014, () => jug(0, 0, 1, .2)) },
    { z: 5.35, f: () => bill(2.5, 0, 5.35, .014, () => jug(0, 0, 1, .1)) },
  ]);
  items.sort((a, b) => b.z - a.z).forEach(it => it.f());
  if (!night) {   // fachos de sol entrando pelas frestas das tábuas
    addGlow(() => { for (let i = 0; i < 3; i++) { const y0 = -1.9 + i * .3, d = [-1, .78, .35];
      const A = [x1, y0, 2.5], B = [x1, y0, 3.8], sA = -y0 / d[1], Af = [x1 + d[0] * sA, 0, 2.5 + d[2] * sA], Bf = [x1 + d[0] * sA, 0, 3.8 + d[2] * sA];
      const pA = P2(...A), pB = P2(...B), pC = P2(...Bf), pD = P2(...Af); const g = ctx.createLinearGradient(pA[0], pA[1], pD[0], pD[1]);
      g.addColorStop(0, rgba('#ffb070', .2)); g.addColorStop(1, rgba('#ffb070', .03)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(...pA); ctx.lineTo(...pB); ctx.lineTo(...pC); ctx.lineTo(...pD); ctx.fill();
      const q = [Af, Bf, [Bf[0], 0, Bf[2]], [Af[0], 0, Af[2]]]; ctx.fillStyle = rgba('#ffb070', .12); ctx.beginPath(); [Af, Bf, [Bf[0] + .5, 0, Bf[2]], [Af[0] + .5, 0, Af[2]]].forEach((p, j) => { const s = P2(...p); j ? ctx.lineTo(...s) : ctx.moveTo(...s); }); ctx.fill(); } });
  }
}
function s4(t) {
  if (t < 45.2) cam3(kf(t, [[39.6, -.42, -1.62, 4.25], [43.6, -.55, -1.6, 4.05], [45.2, 0, -1.58, .5]]));
  else if (t < 49.3) cam3(kf(t, [[45.2, 1.0, -1.45, 3.4], [49.3, 1.4, -1.35, 4.6]]));
  else cam3(kf(t, [[49.3, .05, -1.5, 1.5], [54.4, .15, -1.52, 2.2]]));
  const mark = eio(seg(t, 41.4, 43.2)), items = [];
  if (t < 45.2) { const gX = -.85, gZ = 5.45, tgt = L3(-1.55 + .6 + .05, lerp(-1.62, -1.4, mark), RM.z1 - .01, gX, 0, gZ);
    items.push({ z: gZ, f: () => { shadow3(gX, gZ); bill(gX, 0, gZ, GU, () => gabriel(0, 0, 1, t, { wear: .35, back: true, armR: t < 44 ? tgt : 'down', turn: .3 * seg(t, 43.6, 44.4), itemR: () => sh(R(-1.4, -3, 2.8, 5, 1), '#1a1614') })); } }); }
  else if (t >= 49.3) { const gX = .15, gZ = 3.6, drink = eio(seg(t, 49.6, 50.4)) * (1 - eio(seg(t, 51.8, 52.6))), capK = seg(t, 52.6, 53.4);
    items.push({ z: gZ, f: () => { shadow3(gX, gZ); bill(gX, 0, gZ, GU, () => gabriel(0, 0, 1, t, { wear: .38, turn: -.15, look: [0, drink > .5 ? -.6 : .6], down: drink > .5 ? -.3 : .2, tilt: drink * -.18, brow: { sad: .4 },
      armR: [lerp(10, 4, drink), lerp(-52, -82, drink)], armL: drink > .1 ? 'down' : [lerp(-6, -3, capK), -60 + Math.sin(capK * 20) * 1.2],
      itemR: () => jug(-1, 4, .62, .35, capK > .5 || (drink < .05 && t > 52.6) ? 1 : (t < 49.6 ? 1 : 0), lerp(0, 2.2, drink)) })); } }); }
  room3(t, { marks: 12, lastMark: mark, cans: CANS(t), items });
  airDust(t, 50, '#ffcf9a', .28, 7);
}
function s5(t) {
  cam3(kf(t, [[53.6, 0, -1.5, .3], [57.0, -.35, -1.3, 1.5], [59.4, -.6, -1.15, 2.1], [61.5, .25, -1.15, 1.85], [63.8, .45, -1.3, 1.95], [70.4, .5, -1.3, 2.2]]));
  const conn = eio(seg(t, 58.4, 59.6)), spark = seg(t, 59.6, 60.1), on = seg(t, 60.4, 61), lean = eio(seg(t, 62.2, 63.6));
  const T1 = [-.78, -.98, 3.12], T2 = [-.52, -.98, 3.12], gX = -.05 + .5 * lean, gY = .42 - .02 * lean, gZ = 4.0 - .45 * lean;
  const hand = (T, s) => lean ? 'down' : L3(lerp(T[0] + s * .25, T[0], conn), lerp(-.85, T[1], conn), lerp(3.4, T[2], conn), gX, gY, gZ);
  const items = [
    { z: gZ, f: () => bill(gX, gY, gZ, GU, () => gabriel(0, 0, 1, t, { wear: .6, turn: lean ? .5 : 0, tilt: lean * .3, look: lean ? [.5, .3] : [-.4, .9], down: lean ? 0 : .5, wide: lean > .5, brow: { up: lean * .7, sad: .3 }, open: lean > .6 ? .45 : 0,
      armL: hand(T1, -1), armR: lean ? L3(.4, -.85, 3.2, gX, gY, gZ) : hand(T2, 1) })) },
    { z: 3.0, f: () => {
      box3(-1.15, 1.15, -.78, 0, 2.85, 3.55, '#5a4532');
      box3(-.88, -.42, -.98, -.78, 3.0, 3.24, '#1d1e22'); box3(-.82, -.74, -1.02, -.98, 3.08, 3.16, '#3a3a3a'); box3(-.56, -.48, -1.02, -.98, 3.08, 3.16, '#c8402e');
      box3(.25, .85, -1.04, -.78, 3.05, 3.3, '#6a5440');
      bill(.55, -.91, 3.04, .01, () => { ctx.fillStyle = '#2a2420'; ctx.fillRect(-26, -11, 24, 22); ctx.fillStyle = '#4a3e34'; for (let i = 0; i < 6; i++) ctx.fillRect(-26, -10 + i * 4, 24, 1.6); sh(R(4, -9, 20, 9, 1.5), on ? '#ffcf7a' : '#3a3228', { sk: .1, lw: 1 }); sh(C(8, 5, 3), '#3a2e24', { lw: .8 }); sh(C(18, 5, 3), '#3a2e24', { lw: .8 }); });
      line3([.8, -1.04, 3.2], [1.05, -1.75, 3.35], '#6a6a6a', 3, 0, 1);
      ctx.lineCap = 'round';
      for (const [T, col] of [[T1, '#1a1a1a'], [T2, '#b0302a']]) { const end = lean ? T : [lerp(T[0] + (col === '#1a1a1a' ? -.25 : .25), T[0], conn), lerp(-.85, T[1], conn), lerp(3.4, T[2], conn)]; line3([.3, -.9, 3.2], end, col, clamp(C3.f / (3.2 - C3.z) * .012, 2, 8), .12); }
      box3(-.14, -.06, -.9, -.78, 2.95, 3.0, '#e8dcc0');
      const fl = pj(-.1, -.93 + Math.sin(t * 13) * .004, 2.97); addGlow(() => { glow(fl[0], fl[1], .25 * fl[2], '#ffd080', .9); glow(fl[0], fl[1], 1.6 * fl[2], '#ffb04a', .25 + .03 * Math.sin(t * 11)); });
      if (spark > 0 && spark < 1) addGlow(() => { const [x, y, k] = pj(...T2); glow(x, y, .5 * k, '#bfe0ff', 1 - spark); for (let i = 0; i < 14; i++) { const a = -Math.PI * hs(i * 2), r = (.03 + spark * .25 * hs(i * 5 + 1)) * k; ctx.fillStyle = rgba('#fff2b0', 1 - spark); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r + spark * spark * .1 * k, .006 * k, 0, TAU); ctx.fill(); } });
      if (on) addGlow(() => { const [x, y, k] = pj(.6, -.93, 3.04); glow(x, y, .45 * k, '#ffb04a', .4 * on); });
    } }];
  room3(t, { night: 1, marks: 30, cans: 0, items });
  // só a vela ilumina: o resto do quarto fica no escuro
  const c0 = P2(-.1, -.93, 2.97), c1 = P2(.6, -.93, 3.04), c = [lerp(c0[0], c1[0], on * .6), lerp(c0[1], c1[1], on * .6)];
  screenFix(() => { ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(c[0], c[1], 60, c[0], c[1], 1100); g.addColorStop(0, '#fff4e4'); g.addColorStop(.55, '#c8a890'); g.addColorStop(1, '#3a2c34'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; });
  airDust(t, 30, '#ffd090', .1, 7);
}

// ------------------------------------------------------------ estrada ao pôr do sol (cenas 6 e 8)
const ROADCARS = [[8, -1], [15, 1], [23, 1], [31, -1], [44, 1], [52, -1], [67, -1], [80, 1], [96, 1], [112, -1], [130, 1]];
function roadScene(t, o = {}) {
  FOG = { col: '#c07a58', d: 170, a: .85 };
  setLight({ x: -.2, y: -.9, rim: '#ff9a4a', rk: .55, shade: '#1e1418', sk: .45, so: 6, ro: 3 });
  sky([[0, '#3c3242'], [.36, '#9a5a40'], [.48, '#e0884a'], [.52, '#c06a40'], [1, '#2a2020']]);
  const hy = C3.hy - (o.horizonLift || 0);
  sun(540 + C3.ox - C3.x * 2, hy - 70, 64);
  mountains(hy, '#6a4440', 150, 1, C3.x * 3 - C3.ox); mountains(hy + 2, '#54383a', 90, 4, C3.x * 6 - C3.ox);
  const zn = C3.z + .25;
  face([[-300, 0, zn], [300, 0, zn], [300, 0, 600], [-300, 0, 600]], '#6a4e3e', { ol: false });
  face([[-3.8, 0, zn], [3.8, 0, zn], [3.8, 0, 600], [-3.8, 0, 600]], '#3c3836', { ol: false });
  for (const x of [-3.5, 3.4]) face([[x, 0, zn], [x + .12, 0, zn], [x + .12, 0, 600], [x, 0, 600]], '#b8ae96', { ol: false });
  for (let z = Math.ceil(zn / 8) * 8; z < 300; z += 8) face([[-.07, 0, z], [.07, 0, z], [.07, 0, z + 3.5], [-.07, 0, z + 3.5]], '#d8c890', { ol: false });
  for (let i = 0; i < 26; i++) { const z = hs(i * 3) * 120 + 2, x = (hs(i * 7) - .5) * 6; if (z < zn) continue; line3([x, 0, z], [x + (hs(i) - .5) * 1.2, 0, z + 1 + hs(i * 2) * 2], '#1e1c1a', Math.max(1, C3.f / (z - C3.z) * .02), 0, 3); }
  const items = [];
  for (const [z, sd] of ROADCARS) items.push({ z, f: () => bill(sd * (4.6 + hs(z) * 1.2), 0, z, CU, () => { ctx.rotate((hs(z * 3) - .5) * .12); carEnd(['#6a4a38', '#5a5a58', '#7a5a42', '#4e4a44'][z % 4], { rust: .9, seed: z }); }) });
  for (let z = 12; z < 260; z += 34) for (const sd of [-1, 1]) items.push({ z, f: () => { const X = sd * 6.2; face([[X - .1, 0, z], [X + .1, 0, z], [X + .08, -7, z], [X - .08, -7, z]], '#2a2220'); face([[X, -7, z], [X - sd * 1.6, -6.7, z], [X - sd * 1.6, -6.55, z], [X, -6.85, z]], '#2a2220'); } });
  (o.items || []).forEach(it => items.push(it));
  items.sort((a, b) => b.z - a.z).forEach(it => it.f());
}
function s6(t) {
  const Zg = 6 + (t - 70) * 1.15, k = kf(t, [[69.6, .8, -1.72, -2.0], [74.5, .45, -1.95, -3.1], [78, .1, -3.4, -8.5], [84.4, 0, -9.5, -34]]);
  cam3([k[0], k[1], Zg + k[2], 960 + (t > 78 ? 0 : 0)]);
  roadScene(t, { items: [
    { z: Zg, f: () => { shadow3(.35, Zg); bill(.35, 0, Zg, GU, () => gabriel(0, 0, 1, t, { wear: .75, back: true, walk: (t - 70) * 4.4 })); } },
    { z: 11.6, f: () => { for (let i = 0; i < 30; i++) { const x = -.8 + hs(i * 3) * 2.4, z = 10.8 + hs(i * 5) * 1.8; face([[x, -.01, z], [x + .06 + hs(i) * .08, -.01, z + .01], [x + .02, -.01, z + .07]], '#cfe0e0', { ol: false }); } } }] });
  airDust(t, 80, '#ffc890', .28, 11);
}

// ------------------------------------------------------------ CENA 7: a menina no carro (84–100 s)
function s7(t) {
  const walkEnd = 88.8, door = eio(seg(t, 88.4, 89.4)), kneel = t > 89.4;
  const wx = lerp(-12, -.4, eo(seg(t, 84, walkEnd)) * .6 + seg(t, 84, walkEnd) * .4);
  let k;
  if (t < 94.6) k = kf(t, [[83.6, -5.5, -1.5, 3.0], [88.8, -.2, -1.3, 7.2], [90.6, .7, -1.05, 9.2], [94.6, 1.0, -.92, 10.0]]);
  else if (t < 96.8) k = kf(t, [[94.6, .25, -1.12, 10.25], [96.8, .3, -1.12, 10.45]]);
  else k = kf(t, [[96.8, .85, -1.0, 9.5], [100.4, .9, -1.0, 9.8]]);
  cam3(k);
  FOG = { col: '#b87050', d: 160, a: .8 };
  setLight({ x: -.5, y: -.8, rim: '#ff9a5a', rk: .55, shade: '#1c1418', sk: .45, so: 7, ro: 3 });
  sky([[0, '#3a3040'], [.4, '#a05a40'], [.55, '#c87048'], [1, '#2a2020']]);
  sun(120 - C3.x * 20, C3.hy - 60, 50, .8);
  mountains(C3.hy, '#5a3a3a', 120, 2, C3.x * 4);
  const zn = C3.z + .25;
  face([[-200, 0, zn], [200, 0, zn], [200, 0, 400], [-200, 0, 400]], '#5a4438', { ol: false });
  face([[-200, 0, Math.max(zn, 4)], [200, 0, Math.max(zn, 4)], [200, 0, 11], [-200, 0, 11]], '#3c3836', { ol: false });
  for (let x = -60; x < 60; x += 8) face([[x, 0, 7.45], [x + 3.5, 0, 7.45], [x + 3.5, 0, 7.55], [x, 0, 7.55]], '#d8c890', { ol: false });
  bill(-9, -.16, 14, CU, () => car(0, 0, 1, '#5a5a58', { rust: .9, seed: 7 }));
  // carro da Sofia, porta de trás aberta
  bill(.6, -.16, 12.3, CU, () => car(0, 0, 1, '#6a5040', { rust: .8, seed: 2, flip: true, inside: door < 1 ? () => sofia(-60, -60, 1.6, t, { look: [-.8, 0], sad: 1 }) : null }));
  if (door > 0) {
    face([[1.0, -.36, 12.28], [1.85, -.36, 12.28], [1.85, -1.22, 12.28], [1.0, -1.22, 12.28]], '#1e1a18');
    ctx.save(); ctx.globalAlpha = door; bill(1.42, -.56, 12.2, GU, () => sofia(0, 0, 1, t, { pose: 'sit', look: kneel ? [-.7, t > 95 ? -.2 : .2] : [-.8, 0], sad: 1 })); ctx.restore();
    const a = door * 1.2, ex = 1.85 + .85 * Math.cos(a), ez = 12.28 - .85 * Math.sin(a);
    face([[1.85, -.3, 12.28], [ex, -.3, ez], [ex, -1.25, ez], [1.85, -1.25, 12.28]], '#5e4636');
  }
  const ga = { wear: .85, brow: { sad: .5, up: .25 } };
  if (!kneel) { shadow3(wx, 10.6); bill(wx, 0, 10.6, GU, () => gabriel(0, 0, 1, t, { ...ga, turn: .55, look: [.7, .4], walk: t < walkEnd ? (t - 84) * 3.4 : null })); }
  else { const gX = .45, gZ = 11.45, lookRoad = t > 94.6 && t < 96.8, turn = lookRoad ? lerp(.6, -.65, eio(seg(t, 94.6, 95.2))) : t > 96.8 ? lerp(-.65, .6, eio(seg(t, 96.8, 97.4))) : .6;
    shadow3(gX, gZ); bill(gX, 0, gZ, GU, () => gabriel(0, 0, 1, t, { ...ga, kneel: true, turn, look: lookRoad ? [-1, -.1] : [.7, .4], armR: t < 94 ? L3(1.52, -.3, 12.18, gX, 0, gZ) : 'down' })); }
  airDust(t, 50, '#ffc890', .22, 13);
}

// ------------------------------------------------------------ CENAS 8–9: tela dividida (100–120 s)
function panel3(t, carry, cx) {
  const zc = -(t - 100) * 1.1, Zg = zc + 3.6;
  C3 = { x: carry ? -.1 : .1, y: -1.35, z: zc, f: 820, hy: 900, ox: cx - 540 }; CAM = { x: 0, y: 0, z: 1, r: 0 };
  roadScene(t, { items: [
    ...(carry ? [] : [{ z: 9, f: () => bill(2.8, -.16, 9, CU, () => car(0, 0, 1, '#6a5040', { rust: .8, seed: 2, flip: true })) }]),
    { z: Zg, f: () => { shadow3(0, Zg); bill(0, 0, Zg, GU, () => gabriel(0, 0, 1, t, carry ? { wear: .88, walk: t * 4.2, carry: true, armL: [-19, -46], armR: [19, -46], look: [0, .1], brow: { sad: .3, ang: .3 } }
      : { wear: .88, walk: t * 4.2, turn: -.85, look: [-1, -.2], brow: { sad: .7, up: .2 } })); } }] });
}
function s8(t) {
  const split = eio(seg(t, 99.8, 101)), half = (W - 12) / 2;
  bg([[0, '#0c0a0c'], [1, '#050405']]);
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? 0 : half + 12, cx = x0 + half / 2 + (sd < 0 ? -1 : 1) * (1 - split) * 120;
    screenFix(() => { ctx.beginPath(); ctx.rect(x0, 0, half, H); ctx.clip(); ctx.globalAlpha = split; panel3(t, sd < 0, cx); ctx.globalAlpha = 1; });
  }
  C3.ox = 0;
  airDust(t, 40, '#ffc890', .18, 17);
}
// ===== legendas (versão com legenda): centralizadas, 50px, peso 700, palavras-chave em verde-água chapado =====
const HL = '#4fd1c5';
function capTokens(text) {
  const words = []; let cur = [];
  text.split('*').forEach((p, i) => p.split(/(\s+)/).forEach(b => {
    if (!b) return; if (/^\s+$/.test(b)) { if (cur.length) { words.push(cur); cur = []; } return; }
    cur.push({ s: b, hl: i % 2 === 1 });
  }));
  if (cur.length) words.push(cur); return words;
}
const CAP = { size: 50, lh: 64, maxW: 720, cx: 540, bottom: 1450 };
function captions(t) {
  if (window.NOCAP || typeof VO === 'undefined') return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const c = VO.cues.find(c => t >= c.start - .05 && t < c.end + .1);
  const g = ctx.createLinearGradient(0, 1170, 0, 1580);
  g.addColorStop(0, 'rgba(4,3,10,0)'); g.addColorStop(.35, 'rgba(4,3,10,.6)'); g.addColorStop(.8, 'rgba(4,3,10,.6)'); g.addColorStop(1, 'rgba(4,3,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 1170, W, 410);
  if (c) {
    const a = clamp((t - c.start + .05) / .12) * clamp((c.end + .1 - t) / .1), words = capTokens(c.text);
    ctx.font = `700 ${CAP.size}px ${FONT}`; const space = ctx.measureText(' ').width;
    const ww = words.map(w => w.reduce((s, p) => { ctx.font = `${p.hl ? 800 : 700} ${CAP.size}px ${FONT}`; return s + ctx.measureText(p.s).width; }, 0));
    const lines = []; let line = [], lw = 0;
    words.forEach((w, i) => { const add = (line.length ? space : 0) + ww[i]; if (line.length && lw + add > CAP.maxW) { lines.push([line, lw]); line = []; lw = 0; } lw += (line.length ? space : 0) + ww[i]; line.push(i); });
    if (line.length) lines.push([line, lw]);
    const pop = 1 + .04 * (1 - eo(clamp((t - c.start) / .2)));
    ctx.globalAlpha = a; ctx.translate(CAP.cx, CAP.bottom); ctx.scale(pop, pop); ctx.translate(-CAP.cx, -CAP.bottom);
    let y = CAP.bottom - (lines.length - 1) * CAP.lh - CAP.lh / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const [idx, width] of lines) {
      let x = CAP.cx - width / 2;
      idx.forEach((wi, k) => { if (k) x += space; for (const p of words[wi]) {
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
        ctx.font = `${p.hl ? 800 : 700} ${CAP.size}px ${FONT}`; ctx.fillStyle = p.hl ? HL : '#ffffff'; ctx.fillText(p.s, x, y);
        x += ctx.measureText(p.s).width; } });
      y += CAP.lh;
    }
  }
  ctx.restore();
}
// ===== composição: cenas no tempo do roteiro, correção de cor, contador de dias e legenda =====
const SC = [[0, 12, s1], [12, 26, s2], [26, 40, s3], [40, 54, s4], [54, 70, s5], [70, 84, s6], [84, 100, s7], [100, 120, s8]];
const XF = [.3, .45, .45, .5, .45, .45, .35];                                     // meia-duração das misturas (tempo do roteiro)
const VDUR = typeof VO !== 'undefined' ? VO.total : DUR;
window.DUR = VDUR;
function warpT(tv) {
  if (typeof VO === 'undefined') return tv;
  const f = tv * VO.fps, i = Math.max(0, Math.min(VO.table.length - 2, Math.floor(f)));
  return lerp(VO.table[i], VO.table[i + 1], clamp(f - i, 0, 1));
}
function drawScene(i, t) { ctx.save(); SC[i][2](t); ctx.restore(); ctx.globalAlpha = 1; }
// visual de cinema: dessaturado, puxado para marrom e ferrugem, com faixas de luz quente
function grade(t) {
  screenFix(() => {
    ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.42)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(176,104,58,.38)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(225,205,185,1)'); g.addColorStop(.5, 'rgba(255,245,232,1)'); g.addColorStop(1, 'rgba(200,180,165,1)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  });
}
// contador de dias (máquina de escrever)
const DAYS = [[12.6, 'DIA 1'], [26, 'DIA 3'], [40, 'DIA 12'], [54, 'DIA 30'], [70, 'DIA 32'], [84, 'DIA 33']];
const TYPE = 'FreeMono, "Liberation Mono", monospace';
function dayCounter(t) {
  if (t < DAYS[0][0] || t > 111) return;
  let k = 0; for (let i = 0; i < DAYS.length; i++) if (t >= DAYS[i][0]) k = i;
  const [t0, s] = DAYS[k], n = Math.min(s.length, Math.floor((t - t0 - .15) / .09) + 1), out = 1 - seg(t, 110.3, 111);
  if (n <= 0) return;
  screenFix(() => {
    ctx.globalAlpha = out; ctx.font = `700 68px ${TYPE}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    const show = s.slice(0, n), x = 64, y = 150, jit = i => (hs(i * 3.1 + k) - .5) * 3;
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    let cx = x; for (let i = 0; i < show.length; i++) { ctx.fillStyle = `rgba(238,226,206,${.88 + hs(i + k) * .12})`; ctx.fillText(show[i], cx, y + jit(i)); cx += ctx.measureText(show[i]).width; }
    ctx.shadowColor = 'transparent';
    if (n < s.length || Math.floor(t * 2.2) % 2 === 0) { ctx.fillStyle = 'rgba(238,226,206,.85)'; ctx.fillRect(cx + 6, y - 50, 30, 56); }
    ctx.fillStyle = 'rgba(238,226,206,.55)'; ctx.fillRect(x, y + 22, Math.max(0, cx - x), 3);
    ctx.globalAlpha = 1;
  });
}
function render(tv) {
  ctx = CV.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; DEPTH = 0;
  tv = clamp(tv, 0, VDUR - 1 / FPS);
  const t = clamp(warpT(tv), 0, DUR - .001);
  let done = false;
  for (let j = 1; j < SC.length; j++) {
    const b = SC[j][0], x = XF[j - 1];
    if (Math.abs(t - b) < x) { const k = eio((t - b + x) / (2 * x)); xfade(k, () => drawScene(j - 1, t), () => drawScene(j, t)); done = true; break; }
  }
  if (!done) { const i = Math.max(0, SC.findIndex(s => t < s[1])); drawScene(i, t); }
  grade(t);
  ui8(t);
  finish(tv);
  dayCounter(t);
  captions(tv);
  const fi = 1 - seg(tv, 0, .4);
  if (fi > 0) screenFix(() => { ctx.fillStyle = `rgba(0,0,0,${fi})`; ctx.fillRect(0, 0, W, H); });
}
window.render = render;
