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
// ===== Lucas: um único boneco, desenhado sempre por esta função =====
// unidades: 100 = altura em pé. (x, y) = chão entre os pés (em pé) ou ponto do assento (sentado). s = pixels por unidade.
const LUC = {
  skin: '#a8693f', hair: '#17100b', hood: '#8d939c', hoodD: '#767c86', jeans: '#3f5f8e', shoe: '#f3f0ea', sole: '#d6d1c8',
  eyeW: '#fbf6ee', iris: '#2c1a10',
};
function blinkAt(t, seed = 0) {                   // piscadas em intervalos irregulares (~2,5–4,5 s)
  let k = 0;
  for (let j = -1; j <= 1; j++) {
    const n = Math.floor(t / 3.3) + j, bt = n * 3.3 + hs(n * 1.7 + seed) * 2.2;
    const d = Math.abs(t - bt); if (d < .09) k = Math.max(k, 1 - d / .09);
  }
  return k;
}
function ik(sx, sy, tx, ty, a, b, side) {        // cotovelo de um braço de dois ossos
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const dm = Math.min(d, a + b - .01), dn = Math.max(dm, Math.abs(a - b) + .01);
  if (d > dn) { tx = sx + dx / d * dn; ty = sy + dy / d * dn; d = dn; } else if (d < 1e-3) d = 1e-3;
  const ang = Math.atan2(ty - sy, tx - sx), c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), e = ang + side * Math.acos(c);
  return [sx + Math.cos(e) * a, sy + Math.sin(e) * a, tx, ty];
}

function lucas(x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.flip) ctx.scale(-1, 1);
  const br = Math.sin(t * TAU / 3.8 + (o.ph || 0)), sit = !!o.sit;
  const turn = (o.turn || 0) + wob(t, 3, .25) * .06;
  const hd = o.down || 0;                                   // cabeça baixa 0..1
  const U = sit ? 27 : 0;                                   // deslocamento do tronco quando sentado
  const lift = br * .5;                                     // respiração: ombros sobem um pouco

  // ---------- pernas ----------
  if (!o.bust) {
    if (!sit) {
      sh(poly([[-11, -30], [-1, -30], [-2, -4], [-11, -4]]), LUC.jeans);
      sh(poly([[1, -30], [11, -30], [11, -4], [2, -4]]), LUC.jeans);
      ctx.strokeStyle = rgba('#1b2a44', .5); ctx.lineWidth = px(1.4); ctx.beginPath(); ctx.moveTo(-6.5, -22); ctx.lineTo(-6.5, -8); ctx.moveTo(6.5, -22); ctx.lineTo(6.5, -8); ctx.stroke();
      shoe(-6.5, 0, -1); shoe(6.5, 0, 1);
    } else {
      sh(R(-13, 2, 12, 9, 3), LUC.jeans); sh(R(1, 2, 12, 9, 3), LUC.jeans);           // coxas vindo para a frente
      sh(poly([[-12, 8], [-2, 8], [-3, 31], [-11, 31]]), LUC.jeans);
      sh(poly([[2, 8], [12, 8], [11, 31], [3, 31]]), LUC.jeans);
      sh(E(-7, 8, 5.5, 3), mix(LUC.jeans, '#ffffff', .08), { ol: false }); sh(E(7, 8, 5.5, 3), mix(LUC.jeans, '#ffffff', .08), { ol: false });
      shoe(-7.5, 36, -1, 1.15); shoe(7.5, 36, 1, 1.15);
    }
  }

  ctx.save(); ctx.translate(0, U);
  // ---------- capuz atrás do pescoço ----------
  sh(E(0, -57 - lift, 14, 5.5), LUC.hoodD);
  // ---------- tronco (moletom) ----------
  ctx.save(); ctx.translate(0, -27); ctx.scale(1, 1 + br * .012); ctx.translate(0, 27);
  const torso = new Path2D();
  torso.moveTo(-15.5, -50 - lift); torso.quadraticCurveTo(-15.5, -58 - lift, -8, -58.5 - lift); torso.lineTo(8, -58.5 - lift);
  torso.quadraticCurveTo(15.5, -58 - lift, 15.5, -50 - lift); torso.lineTo(14.5, -30); torso.quadraticCurveTo(14.5, -26, 11, -26);
  torso.lineTo(-11, -26); torso.quadraticCurveTo(-14.5, -26, -14.5, -30); torso.closePath();
  sh(torso, LUC.hood);
  if (o.blue) { ctx.save(); ctx.globalAlpha = .45 * o.blue; ctx.fillStyle = vgrad(-60, -26, [[0, '#7cc4ff'], [1, 'rgba(124,196,255,0)']]); ctx.fill(torso); ctx.restore(); }
  sh(R(-14.5, -30.5, 29, 4.5, 2), LUC.hoodD);                                          // barra
  if (!o.bust || o.bust === 'pocket') sh(poly([[-9, -41], [9, -41], [11, -31], [-11, -31]]), mix(LUC.hood, LUC.hoodD, .45), { sk: .2 }); // bolso canguru
  ctx.strokeStyle = '#e9e6e0'; ctx.lineWidth = px(1.8); ctx.lineCap = 'round';           // cordões
  ctx.beginPath(); ctx.moveTo(-3.5, -57); ctx.lineTo(-4 + Math.sin(t * 1.3) * .4, -48); ctx.moveTo(3.5, -57); ctx.lineTo(4 + Math.sin(t * 1.1 + 1) * .4, -47.5); ctx.stroke();
  ctx.restore();

  // ---------- pescoço + cabeça ----------
  sh(R(-4.2, -63 - lift, 8.4, 7, 2), mix(LUC.skin, '#3a1f12', .18), { rim: false });
  ctx.save();
  const bob = br * .45 + hd * 3.5;
  ctx.translate(0, -60 + bob - lift); ctx.rotate((o.tilt || 0) + wob(t, 7, .3) * .025); ctx.translate(0, 60);
  head(t, o, turn, hd);
  ctx.restore();

  // ---------- braços ----------
  const SH = [[-13.5, -54 - lift], [13.5, -54 - lift]];
  const arms = [o.armL || 'pocket', o.armR || 'pocket'];
  arms.forEach((a, i) => {
    const sd = i ? 1 : -1;
    let tx, ty;
    if (a === 'pocket') { tx = sd * 6.5; ty = -34; }
    else if (a === 'down') { tx = sd * 17 + Math.sin(t * .9 + i) * .4; ty = -27; }
    else { tx = a[0]; ty = a[1] - U; }
    const [ex, ey, hx, hy] = ik(SH[i][0], SH[i][1], tx, ty, 13, 12.5, sd > 0 ? -1 : 1);
    limb([SH[i], [ex, ey], [hx, hy]], 8, LUC.hood);
    const itm = i ? o.itemR : o.itemL;
    if (itm) { ctx.save(); ctx.translate(hx, hy); itm(); ctx.restore(); }
    if (a === 'pocket') return;
    if (o.point && i === 1) pointHand(hx, hy, o.point);
    else { sh(C(hx, hy, 4.4), LUC.skin); sh(E(hx - sd * 3, hy - 1.8, 2.2, 1.6, -.5 * sd), LUC.skin, { sk: 0 }); }
    const ov = i ? o.overR : o.overL;
    if (ov) { ctx.save(); ctx.translate(hx, hy); ov(); ctx.restore(); }
  });
  if (arms.includes('pocket') && !o.bust)                                              // mãos escondidas no bolso: bolso por cima
    sh(poly([[-9, -41], [9, -41], [11, -31], [-11, -31]]), mix(LUC.hood, LUC.hoodD, .45), { sk: .2 });
  ctx.restore();
  ctx.restore();
}

function shoe(x, y, sd, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  sh(R(-6.5 + sd * .8, -5.5, 13, 6, 3), LUC.shoe, { sk: .25 });
  sh(R(-7 + sd * .8, -1.6, 14, 2.4, 1.2), LUC.sole, { sk: 0, rim: false });
  ctx.strokeStyle = rgba('#9aa3ad', .9); ctx.lineWidth = px(1.1); ctx.beginPath(); ctx.moveTo(-2 + sd, -4.5); ctx.lineTo(2 + sd, -3.6); ctx.moveTo(-2 + sd, -3.2); ctx.lineTo(2 + sd, -2.4); ctx.stroke();
  ctx.restore();
}
function pointHand(hx, hy, k) {                   // punho com indicador apontando para a câmera (escorço)
  const r = 6 + 9 * k;
  sh(C(hx, hy, r), LUC.skin);
  sh(E(hx - r * .55, hy + r * .1, r * .42, r * .55, .3), LUC.skin, { sk: .2 });        // polegar
  ctx.strokeStyle = rgba(OL, .6); ctx.lineWidth = px(1.4);
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(hx + r * .2, hy + r * (.15 + j * .25), r * .42, -.5, .9); ctx.stroke(); }
  sh(C(hx + r * .12, hy - r * .35, r * .5), mix(LUC.skin, '#ffd7b5', .12));           // ponta do dedo vindo para a frente
  sh(E(hx + r * .12, hy - r * .45, r * .26, r * .2), '#e9b495', { sk: 0, rim: false });  // unha
}

function head(t, o, turn, hd) {
  const cx = 0, cy = -79, fx = turn * 5, fy = hd * 4.5;
  // cabelo de trás (cachos curtos)
  const back = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.02 + i * .096); back.push([cx + Math.cos(a) * 17.5 + fx * .25, cy - 2 + Math.sin(a) * 17 - hd * 1.5, 7.2 + hs(i * 3.3) * 1.6]); }
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.2 + i * .15); back.push([cx + Math.cos(a) * 9 + fx * .3, cy - 6 + Math.sin(a) * 10 - hd * 2, 8]); }
  blob(back, LUC.hair, { rk: .35, rim: '#8a5a3a', sk: .1 });
  // orelhas
  sh(E(cx - 20.5 + fx * .4, cy + 1, 4.2 * (1 + Math.min(0, turn) * .5 + Math.max(0, turn) * .2), 5.2), LUC.skin);
  sh(E(cx + 20.5 + fx * .4, cy + 1, 4.2 * (1 - Math.max(0, turn) * .5 + Math.max(0, -turn) * .2), 5.2), LUC.skin);
  // rosto
  const face = E(cx + fx * .15, cy, 20.5, 20);
  sh(face, LUC.skin, { so: 9, ro: 3.5 });
  // barba rala
  ctx.save(); ctx.clip(face);
  ctx.fillStyle = rgba('#2a1710', .2); ctx.beginPath(); ctx.ellipse(cx + fx * .6, cy + 13 + fy * .5, 18, 11, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba('#a8693f', .55); ctx.beginPath(); ctx.ellipse(cx + fx * .7, cy + 6.5 + fy * .5, 9, 3.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba('#1d100a', .35);
  for (let i = 0; i < 70; i++) { const a = Math.PI * (.08 + hs(i * 2.1) * .84), r = 12 + hs(i * 5.3) * 8; ctx.fillRect(cx + fx * .6 + Math.cos(a) * r * .95, cy + 3 + fy * .5 + Math.sin(a) * r * .75, px(1.6), px(1.6)); }
  if (o.blue) { ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = .32 * o.blue; ctx.fillStyle = '#3d8cff'; ctx.fillRect(cx - 25, cy - 25, 50, 50); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22 * o.blue; ctx.fillStyle = vgrad(cy + 22, cy - 22, [[0, '#5fb0ff'], [1, 'rgba(95,176,255,0)']]); ctx.fillRect(cx - 25, cy - 25, 50, 50); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  ctx.restore();
  // franja de cachos
  const fr = [];
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.12 + i * .095); fr.push([cx + Math.cos(a) * 17 + fx * .45, cy - 1 + Math.sin(a) * 16.5 + hd * 1.5, 4.6 + hs(i * 7.1) * 1.5]); }
  blob(fr, LUC.hair, { rk: .45, rim: '#9b6a44', sk: .05, lw: 2.2 });

  // olhos
  const blink = Math.max(blinkAt(t, o.seed || 0), o.blink || 0);
  const lid = Math.max(blink, clamp((o.lid || 0) + hd * .45));
  const L = o.look || [0, 0];
  const lx = L[0] + wob(t, 11, .8) * .12 + (hs(Math.floor(t * .7) * 9.1) - .5) * .18 * (o.calm ? 0 : 1), ly = L[1];
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 8.3 + fx, ey = cy + 1 + fy, rx = 5.5 * (1 - sd * turn * .18), ry = 6.8 * (o.wide ? 1.12 : 1);
    const eye = E(ex, ey, rx, ry);
    ctx.fillStyle = LUC.eyeW; ctx.fill(eye);
    ctx.save(); ctx.clip(eye);
    const px_ = ex + lx * 2.3, py_ = ey + ly * 2.6 + .4;
    ctx.fillStyle = LUC.iris; ctx.beginPath(); ctx.arc(px_, py_, 3.7 * (o.small ? .82 : 1), 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px_ - 1.2, py_ - 1.4, 1.25, 0, TAU); ctx.fill();
    if (o.blue) { ctx.fillStyle = rgba('#9fd8ff', .9 * o.blue); ctx.beginPath(); ctx.arc(px_ + 1.2, py_ + 1, .8, 0, TAU); ctx.fill(); }
    // pálpebra de cima
    if (lid > .01) {
      const ly0 = ey - ry - 1, ly1 = ey - ry + 2 * ry * lid;
      ctx.fillStyle = mix(LUC.skin, '#3a1f12', .12); ctx.fillRect(ex - rx - 2, ly0, 2 * rx + 4, ly1 - ly0);
      ctx.strokeStyle = OL; ctx.lineWidth = px(2.2); ctx.beginPath(); ctx.moveTo(ex - rx - 1, ly1); ctx.quadraticCurveTo(ex, ly1 + 1.2 * (1 - blink), ex + rx + 1, ly1); ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = px(2.2); ctx.strokeStyle = OL; ctx.stroke(eye);
  }
  // sobrancelhas (a emoção vem daqui)
  const B = o.brow || {}, up = (B.up || 0) + Math.sin(t * .7) * .06, sad = B.sad || 0, ang = B.ang || 0;
  ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const bx = cx + fx, by = cy - 8.5 + fy * .8 - up * 2.6;
    const inY = by - sad * 3.4 + ang * 2.6, outY = by + sad * 1.4 - ang * .8 - 1;
    const p = new Path2D(); p.moveTo(bx + sd * 3.2, inY); p.quadraticCurveTo(bx + sd * 8.5, Math.min(inY, outY) - 2, bx + sd * 13, outY + 1.2);
    ctx.lineWidth = 4.6; ctx.strokeStyle = OL; ctx.stroke(p);
    ctx.lineWidth = 3.2; ctx.strokeStyle = LUC.hair; ctx.stroke(p);
  }
  // nariz
  ctx.strokeStyle = rgba('#4a2615', .85); ctx.lineWidth = px(1.8);
  ctx.beginPath(); ctx.moveTo(cx + fx * 1.25 - 1, cy + 5 + fy); ctx.quadraticCurveTo(cx + fx * 1.25 + 2.6, cy + 7.8 + fy, cx + fx * 1.25 - 1.6, cy + 9 + fy); ctx.stroke();
  // boca fechada
  const mx = cx + fx * 1.1, my = cy + 13.4 + fy * .8, m = o.mouth || 0;
  ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = px(o.tight ? 2.8 : 2.3);
  const mw = o.tight ? 3.4 : 4.6;
  ctx.beginPath(); ctx.moveTo(mx - mw, my + m * -.8); ctx.quadraticCurveTo(mx, my + m * 1.6, mx + mw, my + m * -.8); ctx.stroke();
}

// ===== leiloeiro (aparece só na cena 2) =====
function auctioneer(x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const br = Math.sin(t * TAU / 4.2) * .5, skin = '#d9a47c', suit = '#2b303c';
  // tronco
  const torso = new Path2D(); torso.moveTo(-17, -46 + br); torso.quadraticCurveTo(-17, -56 + br, -8, -57 + br); torso.lineTo(8, -57 + br);
  torso.quadraticCurveTo(17, -56 + br, 17, -46 + br); torso.lineTo(16, -10); torso.lineTo(-16, -10); torso.closePath();
  sh(torso, suit);
  sh(poly([[-6, -57 + br], [6, -57 + br], [0, -38]]), '#f1efe9', { sk: .1 });
  sh(poly([[-1.6, -54 + br], [1.6, -54 + br], [2.6, -40], [0, -36], [-2.6, -40]]), '#9b2f35');
  sh(poly([[-6, -57 + br], [-1, -48], [-9, -44]]), mix(suit, '#000000', .2)); sh(poly([[6, -57 + br], [1, -48], [9, -44]]), mix(suit, '#000000', .2));
  sh(R(-4, -62 + br, 8, 6, 2), mix(skin, '#3a1f12', .15), { rim: false });
  // cabeça: careca com laterais grisalhas, bigode
  ctx.save(); ctx.translate(0, br * .6);
  blob([[-17, -76, 6], [-18, -70, 5.5], [17, -76, 6], [18, -70, 5.5]], '#b9b6b0', { rk: .3 });
  sh(E(-19, -73, 3.5, 4.6), skin); sh(E(19, -73, 3.5, 4.6), skin);
  sh(E(0, -76, 18, 19.5), skin, { so: 8 });
  ctx.fillStyle = rgba('#ffffff', .35); ctx.beginPath(); ctx.ellipse(-6, -89, 6, 3, -.3, 0, TAU); ctx.fill();
  const bl = blinkAt(t, 5);
  for (const sd of [-1, 1]) {
    const ex = sd * 7, ey = -76;
    ctx.fillStyle = '#fbf6ee'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.6, 4 * (1 - bl * .9), 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1c14'; ctx.beginPath(); ctx.arc(ex - .8, ey + .3, 2.2 * (1 - bl * .8), 0, TAU); ctx.fill();
    ctx.strokeStyle = OL; ctx.lineWidth = px(2); ctx.beginPath(); ctx.ellipse(ex, ey, 3.6, 4 * (1 - bl * .9), 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#8f8b86'; ctx.beginPath(); ctx.moveTo(ex - 4, ey - 6.5 - (o.raise || 0) * 2); ctx.lineTo(ex + 4, ey - 7 - (o.raise || 0) * 2); ctx.stroke();
  }
  ctx.strokeStyle = rgba('#5a3020', .8); ctx.lineWidth = px(1.6); ctx.beginPath(); ctx.moveTo(-1, -72); ctx.quadraticCurveTo(2.5, -69, -1.5, -67.5); ctx.stroke();
  blob([[-4, -64, 3.6], [0, -64.5, 3.8], [4, -64, 3.6]], '#a9a49d', { lw: 2 });
  ctx.restore();
  // braço com martelo
  const g = o.gavel || 0;                                  // 0 = erguido, 1 = batida
  const ang = lerp(-1.9, -.25, g);
  const sx = 15, sy = -52 + br, ex = sx + 10, ey = sy + 8, hx = ex + Math.cos(ang) * 12, hy = ey + Math.sin(ang) * 12;
  limb([[sx, sy], [ex, ey], [hx, hy]], 8, suit);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang + Math.PI / 2);
  sh(R(-1.3, -16, 2.6, 18, 1), '#7a4a2a');
  sh(R(-6, -21, 12, 7, 2), '#8a5530');
  ctx.restore();
  sh(C(hx, hy, 3.8), skin);
  limb([[-sx, sy], [-sx - 3, sy + 13], [-8, -22]], 8, suit);
  sh(C(-8, -22, 3.8), skin);
  ctx.restore();
}
// ===== objetos e cenários =====
// ---------- chave do carro ----------
function carKey(x, y, s, flipX, a = 1) {           // flipX = cos do giro (escorço no eixo vertical)
  ctx.save(); ctx.translate(x, y); ctx.scale(s * Math.max(.04, Math.abs(flipX)), s); ctx.globalAlpha *= a;
  // argola
  ctx.lineWidth = 3.2; ctx.strokeStyle = OL; ctx.beginPath(); ctx.arc(0, -78, 17, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d8d2c4'; ctx.stroke();
  // lâmina de metal
  sh(poly([[-7, 30], [7, 30], [7, 98], [2, 108], [-7, 104], [-7, 92], [-3, 88], [-7, 82], [-7, 70], [-3, 66], [-7, 60]]), '#c9ccd2', { rim: '#ffffff', rk: .7 });
  ctx.strokeStyle = rgba('#7b818b', .9); ctx.lineWidth = px(1.6); ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(0, 96); ctx.stroke();
  // corpo do controle
  sh(R(-26, -62, 52, 96, 22), flipX > 0 ? '#25262b' : '#1c1d21', { rim: '#ffcf8a', rk: .5, so: 9 });
  if (flipX > 0) {
    sh(C(0, -34, 9), '#3a3c43', { sk: .2 }); sh(C(0, -8, 9), '#3a3c43', { sk: .2 }); sh(R(-8, 10, 16, 12, 5), '#3a3c43', { sk: .2 });
    ctx.fillStyle = '#c9ccd2'; ctx.beginPath(); ctx.moveTo(-4, -36); ctx.lineTo(4, -36); ctx.lineTo(0, -30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(4, -6); ctx.lineTo(0, -12); ctx.fill();
  } else { ctx.fillStyle = rgba('#ffffff', .08); ctx.beginPath(); ctx.ellipse(0, -14, 14, 32, 0, 0, TAU); ctx.fill(); }
  sh(R(-12, -70, 24, 12, 4), '#2f3036');
  ctx.restore();
}
// ---------- nota de 100 (genérica, azul) ----------
function note(w, h, face = 1) {
  const p = R(-w / 2, -h / 2, w, h, h * .06);
  sh(p, face > 0 ? '#5f9fd6' : '#4f8cc4', { rim: '#e6f4ff', rk: .35, so: 4, ro: 2, lw: 2 });
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = rgba('#2b5f9a', .35); ctx.beginPath(); ctx.ellipse(w * .22, 0, h * .32, h * .36, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba('#e8f4ff', .45); ctx.lineWidth = h * .03;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-w / 2, -h * .3 + i * h * .2); ctx.bezierCurveTo(-w * .2, -h * .45 + i * h * .2, w * .05, -h * .1 + i * h * .2, w / 2, -h * .3 + i * h * .2); ctx.stroke(); }
  ctx.strokeStyle = rgba('#ffffff', .5); ctx.lineWidth = h * .04; ctx.strokeRect(-w / 2 + h * .1, -h / 2 + h * .1, w - h * .2, h - h * .2);
  if (face > 0) { ctx.fillStyle = '#e9f5ff'; ctx.font = `900 ${h * .36}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('100', -w * .26, -h * .12); }
  ctx.restore();
}
// nota "deitada" vista de cima-frente (para pilhas e camas)
function noteFlat(x, y, w, r = 0, tilt = .34) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r * .3);
  ctx.save(); ctx.scale(1, tilt); note(w, w * .47); ctx.restore();
  ctx.fillStyle = '#d6e8f6'; ctx.fillRect(-w / 2, w * .47 * tilt / 2 - px(1), w, px(5));
  ctx.strokeStyle = OL; ctx.lineWidth = px(1.6); ctx.strokeRect(-w / 2, w * .47 * tilt / 2 - px(1), w, px(5));
  ctx.restore();
}
// ---------- maço de dinheiro em plástico filme ----------
function packet(x, y, w, h, r, t, k = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r);
  const p = R(-w / 2, -h / 2, w, h, 6);
  sh(p, '#5b97cc', { rim: '#e6f4ff', rk: .3 });
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = rgba('#e7f2fb', .55); for (let i = 1; i < 6; i++) ctx.fillRect(-w / 2, -h / 2 + i * h / 6, w, px(2));
  ctx.fillStyle = '#c9b48a'; ctx.fillRect(-w * .12, -h / 2, w * .24, h);                       // cinta de papel
  ctx.fillStyle = rgba('#2b5f9a', .4); ctx.beginPath(); ctx.ellipse(w * .32, 0, h * .25, h * .3, 0, 0, TAU); ctx.fill();
  // plástico: brilho que passa
  const sx = ((t * .35 + k * .37) % 1.6 - .3) * w * 1.6 - w;
  const g = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(-w, -h, w * 2, h * 2);
  ctx.strokeStyle = rgba('#ffffff', .6); ctx.lineWidth = px(2.4);
  ctx.beginPath(); ctx.moveTo(-w * .42, -h * .3); ctx.quadraticCurveTo(-w * .1, -h * .45, w * .2, -h * .32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w * .3, h * .35); ctx.lineTo(w * .1, h * .28); ctx.stroke();
  ctx.fillStyle = rgba('#dff3ff', .12); ctx.fillRect(-w, -h, w * 2, h * 2);
  ctx.restore();
  ctx.lineWidth = px(2.6); ctx.strokeStyle = OL; ctx.stroke(p);
  ctx.restore();
}
// ---------- celular preto ----------
function phone(x, y, w, r, scr, t, o = {}) {
  const h = w * 2.05;
  ctx.save(); ctx.translate(x, y); ctx.rotate(r);
  sh(R(-w / 2, -h / 2, w, h, w * .16), '#16171b', { rim: o.rim || '#9fb2c8', rk: .5 });
  const sw = w * .88, shh = h * .9, sp = R(-sw / 2, -shh / 2, sw, shh, w * .1);
  ctx.save(); ctx.clip(sp);
  if (!scr || scr === 'off') { ctx.fillStyle = '#0b0c10'; ctx.fill(sp); ctx.fillStyle = rgba('#ffffff', .08); ctx.beginPath(); ctx.moveTo(-sw / 2, -shh * .1); ctx.lineTo(sw / 2, -shh * .45); ctx.lineTo(sw / 2, -shh * .3); ctx.lineTo(-sw / 2, shh * .05); ctx.fill(); }
  else scr(sw, shh);
  ctx.restore();
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, -shh / 2 + w * .07, w * .025, 0, TAU); ctx.fill();
  ctx.restore();
}
// tela: chamadas perdidas
function scrMissed(k) {
  return (sw, sh_) => {
    ctx.fillStyle = vgrad(-sh_ / 2, sh_ / 2, [[0, '#0f1f3a'], [1, '#081022']]); ctx.fillRect(-sw / 2, -sh_ / 2, sw, sh_);
    glow(0, -sh_ * .2, sw * .8, '#3d7bd6', .35);
    // ícone de telefone com seta
    ctx.save(); ctx.translate(0, -sh_ * .18); ctx.globalAlpha = k;
    ctx.fillStyle = '#ff5a5f'; ctx.beginPath(); ctx.arc(0, 0, sw * .17, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = sw * .035; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, sw * .04, sw * .085, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-sw * .05, -sw * .09); ctx.lineTo(sw * .03, -sw * .02); ctx.moveTo(sw * .03, -sw * .02); ctx.lineTo(sw * .03, -sw * .07); ctx.moveTo(sw * .03, -sw * .02); ctx.lineTo(-sw * .02, -sw * .02); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = k;
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${sw * .4}px ${FONT}`; ctx.fillText('34', 0, sh_ * .07);
    ctx.font = `800 ${sw * .135}px ${FONT}`; ctx.fillText('chamadas', 0, sh_ * .24); ctx.fillText('perdidas', 0, sh_ * .335);
    ctx.globalAlpha = 1;
  };
}
// ---------- carro sedã (vista lateral, virado para a direita) ----------
function sedan(x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const col = o.col || '#b9bec7', dark = '#2c3442';
  const body = new Path2D();
  body.moveTo(-230, -40); body.quadraticCurveTo(-236, -78, -205, -84); body.lineTo(-150, -88);
  body.quadraticCurveTo(-110, -138, -60, -140); body.lineTo(55, -140); body.quadraticCurveTo(95, -138, 135, -92);
  body.lineTo(205, -82); body.quadraticCurveTo(232, -76, 232, -44); body.lineTo(228, -22); body.lineTo(-226, -22); body.closePath();
  sh(body, col, { rim: o.rim || LT.rim });
  // janelas
  const win = new Path2D(); win.moveTo(-138, -92); win.quadraticCurveTo(-104, -128, -60, -129); win.lineTo(-8, -129); win.lineTo(-8, -92); win.closePath();
  const win2 = new Path2D(); win2.moveTo(2, -129); win2.lineTo(52, -129); win2.quadraticCurveTo(86, -127, 118, -92); win2.lineTo(2, -92); win2.closePath();
  for (const w of [win, win2]) { sh(w, o.winCol || '#3b4a60', { sk: .15, rk: .25 }); ctx.save(); ctx.clip(w); ctx.fillStyle = rgba('#ffffff', .18); ctx.beginPath(); ctx.moveTo(-120, -92); ctx.lineTo(-80, -135); ctx.lineTo(-60, -135); ctx.lineTo(-100, -92); ctx.fill(); ctx.beginPath(); ctx.moveTo(20, -92); ctx.lineTo(60, -135); ctx.lineTo(72, -135); ctx.lineTo(32, -92); ctx.fill(); ctx.restore(); }
  if (o.tag) { ctx.save(); ctx.translate(92, -112); ctx.rotate(.5); sh(R(-14, -9, 28, 18, 2), '#f4efe2', { sk: .1 }); ctx.fillStyle = '#c23a33'; ctx.font = `900 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('2015', 0, 1); ctx.restore(); }
  // linhas da lataria
  ctx.strokeStyle = rgba(OL, .55); ctx.lineWidth = px(1.8);
  ctx.beginPath(); ctx.moveTo(-3, -90); ctx.lineTo(-3, -30); ctx.moveTo(-226, -58); ctx.lineTo(228, -58); ctx.stroke();
  sh(R(-60, -70, 22, 5, 2), mix(col, '#000000', .3), { ol: false }); sh(R(50, -70, 22, 5, 2), mix(col, '#000000', .3), { ol: false });
  // faróis
  sh(R(206, -74, 24, 12, 5), o.lights ? '#fff7d6' : '#e6e9ee', { sk: .1 }); sh(R(-234, -74, 14, 12, 4), '#b3262c', { sk: .1 });
  if (o.lights) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(240, -66, 120, '#fff1c2', .45); ctx.restore(); }
  sh(R(-230, -36, 460, 14, 6), mix(col, '#2a2a30', .5), { sk: .2 });
  // poeira
  if (o.dust) {
    ctx.save(); ctx.clip(body); ctx.globalAlpha = o.dust;
    ctx.fillStyle = vgrad(-140, -20, [[0, 'rgba(150,128,96,.25)'], [1, 'rgba(120,98,70,.55)']]); ctx.fillRect(-240, -150, 480, 140);
    ctx.fillStyle = rgba('#8b7558', .35); for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(-220 + hs(i) * 440, -140 + hs(i * 3.3) * 120, 2 + hs(i * 5.1) * 6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // rodas
  for (const wx of [-150, 145]) {
    sh(C(wx, -22, 40), '#1c1d21', { rk: .2 });
    ctx.save(); ctx.translate(wx, -22); ctx.rotate(o.rot || 0);
    sh(C(0, 0, 24), o.dust ? '#9b9a94' : '#c4c8cf', { sk: .3 });
    ctx.strokeStyle = rgba('#5a5d63', .9); ctx.lineWidth = px(3);
    for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(j * TAU / 5) * 21, Math.sin(j * TAU / 5) * 21); ctx.stroke(); }
    sh(C(0, 0, 6), '#6c7078', { sk: 0 });
    ctx.restore();
  }
  ctx.restore();
}
// ---------- sedã de trás (porta-malas) ----------
function sedanRear(x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const col = '#b9bec7', op = o.open || 0;
  sh(R(-200, -40, 46, 44, 10), '#1c1d21'); sh(R(154, -40, 46, 44, 10), '#1c1d21');      // pneus
  const body = new Path2D(); body.moveTo(-205, -20); body.lineTo(-210, -120); body.quadraticCurveTo(-200, -150, -160, -156); body.lineTo(160, -156);
  body.quadraticCurveTo(200, -150, 210, -120); body.lineTo(205, -20); body.closePath();
  sh(body, col);
  // vidro de trás / teto
  const cab = new Path2D(); cab.moveTo(-150, -156); cab.quadraticCurveTo(-130, -250, -80, -258); cab.lineTo(80, -258); cab.quadraticCurveTo(130, -250, 150, -156); cab.closePath();
  sh(cab, col); sh(poly([[-128, -164], [-104, -238], [104, -238], [128, -164]]), '#33404f', { sk: .2 });
  ctx.fillStyle = rgba('#ffffff', .16); ctx.beginPath(); ctx.moveTo(-90, -238); ctx.lineTo(-60, -238); ctx.lineTo(-100, -166); ctx.lineTo(-124, -166); ctx.fill();
  // porta-malas: buraco + tampa
  const hole = poly([[-160, -150], [160, -150], [150, -96], [-150, -96]]);
  if (op > 0) {
    sh(hole, '#2b2a2e', { sk: 0, rim: false });
    ctx.save(); ctx.clip(hole); ctx.fillStyle = '#4a4850'; ctx.fillRect(-160, -150 + 54 * (1 - op * .55), 320, 60);     // carpete
    ctx.fillStyle = rgba('#000000', .35); ctx.fillRect(-160, -150, 320, 16); ctx.restore();
  }
  const ly = -150 - op * 120, lh = 54 * (1 - op) + 8;                    // tampa subindo
  sh(poly([[-160, ly - (op > .4 ? 30 * op : 0)], [160, ly - (op > .4 ? 30 * op : 0)], [150, ly + lh], [-150, ly + lh]]), op > .5 ? mix(col, '#55565c', .45) : col);
  sh(R(-200, -128, 70, 26, 8), '#a82a30', { rim: '#ff9a9a' }); sh(R(130, -128, 70, 26, 8), '#a82a30', { rim: '#ff9a9a' });
  sh(R(-48, -82, 96, 30, 4), '#e9e6dc', { sk: .1 });                       // placa sem número
  ctx.fillStyle = '#3a6fb0'; ctx.fillRect(-48 + px(2), -82 + px(2), 96 - px(4), 7);
  sh(R(-212, -46, 424, 26, 10), '#55575e');
  if (o.dust) { ctx.save(); ctx.clip(body); ctx.globalAlpha = o.dust; ctx.fillStyle = rgba('#8b7558', .4); for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(-200 + hs(i * 2) * 400, -150 + hs(i * 4.3) * 130, 2 + hs(i * 7) * 6, 0, TAU); ctx.fill(); } ctx.restore(); }
  ctx.restore();
}
// ---------- prédio genérico com janelas ----------
function building(x, w, h, col, seed, o = {}) {
  sh(R(x, -h, w, h), col, { so: 10 });
  const cols = Math.max(2, Math.floor(w / 70)), rows = Math.floor((h - 60) / 90);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const lit = hs(seed + i * 7 + j * 13) > (o.lit ?? .62);
    const wx = x + 22 + i * (w - 44) / cols, wy = -h + 40 + j * 90;
    sh(R(wx, wy, (w - 44) / cols - 20, 52, 3), lit ? (o.litCol || '#f6c76a') : mix(col, '#0a0a14', .45), { sk: lit ? 0 : .15, rim: false, lw: 2 });
    if (lit && o.glow !== false) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(wx + 20, wy + 26, 60, o.litCol || '#f6c76a', .12); ctx.restore(); }
  }
  if (o.roof) sh(R(x - 8, -h - 14, w + 16, 14, 3), mix(col, '#000000', .25));
}
function streetLamp(x, h, t, col = '#ffcf7a') {
  sh(R(x - 6, -h, 12, h), '#2a2d36');
  sh(R(x - 6, -h - 8, 70, 10, 4), '#2a2d36');
  sh(R(x + 40, -h + 2, 34, 12, 5), '#3a3d46');
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, rgba(col, .28)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + 46, -h + 12); ctx.lineTo(x + 68, -h + 12); ctx.lineTo(x + 230, 0); ctx.lineTo(x - 120, 0); ctx.fill();
  glow(x + 57, -h + 12, 70, col, .7);
  ctx.restore();
}
// ---------- lanchonete do Lucas (fachada, à noite, porta de aço abaixada) ----------
function lanchonete(t, o = {}) {
  const wall = '#6b3d38';
  sh(R(-470, -1000, 940, 1000), wall, { so: 12 });
  ctx.save(); ctx.clip(R(-470, -1000, 940, 1000)); ctx.strokeStyle = rgba('#3d201e', .35); ctx.lineWidth = px(2);
  for (let j = 0; j < 30; j++) for (let i = 0; i < 10; i++) { const bx = -470 + i * 110 + (j % 2) * 55, by = -1000 + j * 34; ctx.strokeRect(bx, by, 110, 34); }
  ctx.restore();
  // placa com ícone de hambúrguer (sem nome)
  sh(R(-300, -960, 600, 170, 20), '#2c2430');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(0, -875, 300, '#ffb347', .16 + .04 * Math.sin(t * 9) * (o.flicker || 0)); ctx.restore();
  ctx.save(); ctx.translate(0, -875);
  sh(E(0, -28, 74, 34), '#e6a04a'); sh(R(-82, -10, 164, 16, 8), '#6ab04c'); sh(R(-78, 4, 156, 20, 9), '#7a3b26'); sh(R(-80, 22, 160, 22, 11), '#e6a04a');
  ctx.fillStyle = '#fff2c9'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-40 + i * 16, -40 + (i % 2) * 6, 3, 1.6, .4, 0, TAU); ctx.fill(); }
  ctx.restore();
  // toldo listrado
  const aw = poly([[-440, -760], [440, -760], [470, -650], [-470, -650]]);
  sh(aw, '#c9433e');
  ctx.save(); ctx.clip(aw); ctx.fillStyle = '#efe2c8'; for (let i = -6; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 80, -760); ctx.lineTo(i * 80 + 40, -760); ctx.lineTo(i * 85 + 42, -650); ctx.lineTo(i * 85, -650); ctx.fill(); } ctx.restore();
  ctx.lineWidth = px(2.6); ctx.strokeStyle = OL; ctx.stroke(aw);
  for (let i = 0; i < 12; i++) { sh(poly([[-470 + i * 78.3, -650], [-470 + (i + 1) * 78.3, -650], [-470 + (i + .5) * 78.3, -620]]), i % 2 ? '#efe2c8' : '#c9433e', { sk: .2 }); }
  // porta de aço
  const door = R(-330, -600, 660, 600);
  sh(door, '#8e959e', { so: 10 });
  ctx.save(); ctx.clip(door);
  for (let j = 0; j < 30; j++) { ctx.fillStyle = j % 2 ? rgba('#ffffff', .1) : rgba('#000000', .12); ctx.fillRect(-330, -600 + j * 20, 660, 10); ctx.strokeStyle = rgba(OL, .35); ctx.lineWidth = px(1.4); ctx.beginPath(); ctx.moveTo(-330, -600 + j * 20); ctx.lineTo(330, -600 + j * 20); ctx.stroke(); }
  ctx.fillStyle = rgba('#3b2a20', .25); for (let i = 0; i < 14; i++) ctx.fillRect(-330 + hs(i * 3) * 640, -600 + hs(i * 5) * 560, 6, 40 + hs(i) * 120);
  ctx.restore();
  sh(R(-345, -620, 690, 26, 6), '#5f656e');
  sh(R(-60, -26, 120, 18, 4), '#6c727b');                                       // puxador
  sh(R(-14, -16, 28, 30, 5), '#c9a54a', { rim: '#fff1b8' }); ctx.lineWidth = px(4); ctx.strokeStyle = '#8b8f96'; ctx.beginPath(); ctx.arc(0, -18, 9, Math.PI, 0); ctx.stroke(); // cadeado
  // papel "FECHADO" colado na porta
  ctx.save(); ctx.translate(120, -380); ctx.rotate(-.06 + Math.sin(t * 1.7) * .012);
  sh(R(-110, -55, 220, 110, 3), '#f5f0e2', { sk: .15 });
  ctx.fillStyle = rgba('#c9c0a8', .9); ctx.fillRect(-30, -66, 60, 18); ctx.fillRect(-120, 40, 40, 16);
  txt('FECHADO', 0, 4, 46, '#b52e2e', { w: 900 });
  ctx.restore();
  // calçada
  sh(R(-900, 0, 1800, 60), '#4a4652', { sk: .2 }); sh(R(-900, 60, 1800, 20), '#3a3640');
}
// ---------- cama, quarto ----------
function bedroom(t, o = {}) {
  // parede (profundidade definida por quem chama)
  sh(R(-1400, -1500, 2800, 1520), '#4a3a52', { flat: true });
  ctx.save(); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgba('#000000', .08); for (let i = 0; i < 40; i++) ctx.fillRect(-1400 + i * 70, -1500, 2, 1520);
  ctx.restore();
}
function windowCurtain(x, y, t, o = {}) {
  sh(R(x - 170, y - 230, 340, 400, 8), '#0f1a33');                                    // céu noturno
  ctx.save(); ctx.clip(R(x - 170, y - 230, 340, 400, 8));
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 18; i++) { ctx.globalAlpha = .3 + .5 * hs(i * 3 + Math.floor(t * 2 + i) * .01); ctx.fillRect(x - 170 + hs(i) * 340, y - 230 + hs(i * 7) * 250, 3, 3); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { sh(R(x - 180 + i * 95, y + 40 - hs(i) * 120, 80, 300), '#1b2440', { sk: .1, rim: false, lw: 2 }); ctx.fillStyle = '#f2c66b'; for (let j = 0; j < 6; j++) if (hs(i * 9 + j) > .5) ctx.fillRect(x - 166 + i * 95 + (j % 2) * 34, y + 60 - hs(i) * 120 + Math.floor(j / 2) * 40, 18, 22); }
  ctx.restore();
  sh(R(x - 180, y - 240, 360, 420, 8), 'rgba(0,0,0,0)', { flat: true, lw: 8 });
  sh(R(x - 6, y - 230, 12, 400), '#e9e0d0'); sh(R(x - 170, y - 40, 340, 12), '#e9e0d0');
  // cortina mexendo com o vento
  for (const sd of [-1, 1]) {
    const p = new Path2D(), top = y - 260, bot = y + 230, x0 = x + sd * 210, x1 = x + sd * 60;
    p.moveTo(x0, top); p.lineTo(x1 + sd * 10, top);
    for (let j = 0; j <= 12; j++) { const yy = top + (bot - top) * j / 12, wv = Math.sin(t * 1.6 + j * .6 + sd) * 18 * (j / 12) + Math.sin(t * 2.7 + j) * 6 * (j / 12) + (o.wind || 1) * 25 * (j / 12) * (.6 + .4 * Math.sin(t * .8)); p.lineTo(x1 - sd * wv * .6 + sd * 10, yy); }
    p.lineTo(x0 + sd * 10, bot); p.closePath();
    sh(p, '#c98f6a', { rim: '#ffe0a8' });
    ctx.save(); ctx.clip(p); ctx.strokeStyle = rgba('#7a4a35', .35); ctx.lineWidth = px(3);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 - sd * (30 + i * 35), top); ctx.lineTo(x0 - sd * (30 + i * 35) + Math.sin(t * 1.6 + i) * 10, bot); ctx.stroke(); }
    ctx.restore();
  }
  sh(R(x - 240, y - 275, 480, 16, 8), '#5a4030');
}
function lamp(x, y, t, on = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(x, y - 140, 520, '#ffb84a', .32 * on); ctx.restore();
  sh(R(x - 110, y - 10, 220, 170, 6), '#5b3d2c');                                        // criado-mudo
  sh(R(x - 100, y + 30, 200, 6, 2), '#4a3124', { ol: false });
  sh(C(x + 40, y + 90, 8), '#c9a54a');
  sh(poly([[x - 26, y - 10], [x + 26, y - 10], [x + 14, y - 40], [x - 14, y - 40]]), '#7b5a3e');
  sh(R(x - 4, y - 110, 8, 72), '#c9a54a');
  sh(poly([[x - 52, y - 110], [x + 52, y - 110], [x + 36, y - 190], [x - 36, y - 190]]), on > .5 ? '#ffd98a' : '#d9b77a', { rim: '#fff6d8', rk: .7, sk: .15 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(x, y - 100, 160, '#ffcf6a', .55 * on); ctx.restore();
}
function bed(x, y, t, o = {}) {        // (x, y) = centro da borda de cima do colchão
  sh(R(x - 520, y - 300, 70, 520, 10), '#5b3d2c');                                        // cabeceira
  sh(R(x - 470, y + 70, 940, 150, 6), '#4a3124');                                          // base
  sh(R(x - 480, y, 960, 90, 18), '#e9e2d4', { rim: '#fff3d6' });                           // colchão / lençol
  sh(R(x - 460, y - 60, 220, 70, 30), '#f3eee4', { rim: '#fff3d6' });                       // travesseiro
  const bl = new Path2D(); bl.moveTo(x - 120, y - 6); bl.quadraticCurveTo(x + 150, y - 22, x + 485, y - 4); bl.lineTo(x + 490, y + 110); bl.quadraticCurveTo(x + 200, y + 125, x - 60, y + 95); bl.quadraticCurveTo(x - 140, y + 50, x - 120, y - 6);
  sh(bl, '#4f6c8a', { rim: '#ffd9a0' });
  ctx.save(); ctx.clip(bl); ctx.strokeStyle = rgba('#e9e2d4', .3); ctx.lineWidth = px(5); for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x - 140 + i * 90, y - 30); ctx.lineTo(x - 100 + i * 90, y + 130); ctx.stroke(); } ctx.restore();
  // borda branca do colchão (vira a linha da onda)
  ctx.fillStyle = '#fdfaf3'; ctx.fillRect(x - 470, y + 2, 940, 6);
}
// ---------- lâmpada pendurada ----------
function hangBulb(x, y, len, ang, on = 1) {
  const bx = x + Math.sin(ang) * len, by = y + Math.cos(ang) * len;
  ctx.strokeStyle = OL; ctx.lineWidth = px(3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
  sh(R(bx - 9, by - 4, 18, 22, 3), '#3a3a40');
  sh(C(bx, by + 34, 20), '#fff4c8', { rim: '#ffffff', sk: .1 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(bx, by + 34, 150, '#ffd77a', .55 * on); ctx.restore();
  return [bx, by + 34];
}
// ---------- parafusadeira genérica ----------
function drill(x, y, s, a, spin, f = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * f, s); ctx.rotate(a);
  sh(R(-10, -66, 20, 70, 8), '#2f3138');                                                // cabo
  sh(R(-14, -10, 28, 22, 6), '#2f3138');
  sh(R(-30, -96, 92, 38, 14), '#d76d2c', { rim: '#ffc49a' });                             // corpo
  sh(R(58, -86, 20, 18, 4), '#4b4e56');
  ctx.save(); ctx.translate(86, -77); ctx.rotate(spin); sh(R(-8, -3, 24, 6, 2), '#c9ccd2'); ctx.restore();
  sh(R(-4, -54, 6, 14, 2), '#e8a33c');
  ctx.restore();
}
// ---------- vista do banco de trás do carro (cena 7) ----------
function carView(t, o = {}) {      // desenha centrado em (0,0), área 1080 x 1920
  const shake = (o.idle || 0) * (Math.sin(t * 52) * 1.2 + Math.sin(t * 31) * .8);
  ctx.save(); ctx.translate(0, shake);
  // rua do outro lado + lanchonete
  ctx.fillStyle = vgrad(-960, 960, [[0, '#0b0e1c'], [1, '#191424']]); ctx.fillRect(-700, -1100, 1400, 2200);
  ctx.save(); ctx.translate(-40, 120); ctx.scale(.62, .62);
  for (let i = 0; i < 2; i++) building(-1500 + i * 2300, 700, 1300, '#262236', 40 + i * 7, { lit: .75 });
  setLight({ x: .7, y: -.7, rim: '#ffcf7a', shade: '#140f22', sk: .45 });
  lanchonete(t); streetLamp(620, 1100, t);
  sh(R(-1600, 80, 3200, 700), '#1d1b26', { flat: true, ol: false });
  ctx.restore();
  // para-brisa: reflexos
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) { const xx = -500 + i * 330 + Math.sin(t * .4 + i) * 20; const g = ctx.createLinearGradient(xx, 0, xx + 140, 0); g.addColorStop(0, 'rgba(160,190,255,0)'); g.addColorStop(.5, 'rgba(160,190,255,.09)'); g.addColorStop(1, 'rgba(160,190,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(xx, -700); ctx.lineTo(xx + 140, -700); ctx.lineTo(xx + 260, 300); ctx.lineTo(xx + 120, 300); ctx.fill(); }
  glow(260, -40, 200, '#ffcf7a', .08);
  ctx.restore();
  // moldura interna do carro (teto, colunas, painel)
  const fr = new Path2D(); fr.rect(-800, -1200, 1600, 2400);
  fr.moveTo(-470, -560); fr.quadraticCurveTo(0, -640, 470, -560); fr.lineTo(560, 300); fr.quadraticCurveTo(0, 270, -560, 300); fr.closePath();
  ctx.fillStyle = '#0c0b10'; ctx.fill(fr, 'evenodd');
  ctx.strokeStyle = rgba('#7c8aa8', .35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-470, -560); ctx.quadraticCurveTo(0, -640, 470, -560); ctx.lineTo(560, 300); ctx.moveTo(-470, -560); ctx.lineTo(-560, 300); ctx.stroke();
  // retrovisor
  sh(R(-90, -560, 180, 52, 14), '#141318', { rim: '#6f7ea0', rk: .4, sk: .1 });
  sh(R(-10, -600, 20, 44, 4), '#141318', { rim: false, sk: 0 });
  // painel
  sh(poly([[-700, 300], [700, 300], [700, 520], [-700, 520]]), '#121117', { rim: '#4a5a80', rk: .4, sk: .1 });
  // dois homens nos bancos da frente (silhuetas)
  for (const sd of [-1, 1]) {
    const hx = sd * 230, br = Math.sin(t * 1.3 + sd) * 3;
    sh(R(hx - 150, 330 + br, 300, 600, 60), '#121119', { rim: '#7d90bd', rk: .6, sk: 0, ro: 9 });                     // ombros
    sh(E(hx + sd * 6 + Math.sin(t * .5 + sd * 2) * 6, 230 + br, 96, 118), '#121119', { rim: '#7d90bd', rk: .65, sk: 0, ro: 9 }); // cabeça
    sh(R(hx - 130, 520, 260, 600, 40), '#16141c', { rim: '#3c4560', rk: .4, sk: 0 });                          // encosto
  }
  // banco de trás / joelhos (ponto de vista)
  sh(R(-700, 870, 1400, 300, 80), '#0a090d', { rim: '#3c4560', rk: .3, sk: 0 });
  ctx.restore();
}
// ---------- posto de gasolina de dia (painel 1) ----------
function gasStation(t) {
  ctx.fillStyle = vgrad(-960, 960, [[0, '#6fb7e8'], [.55, '#bfe2f3'], [1, '#e9e2c9']]); ctx.fillRect(-600, -1100, 1200, 2200);
  setLight({ x: -.6, y: -.8, rim: '#ffffff', shade: '#3a5470', sk: .3 });
  for (let i = 0; i < 3; i++) blob([[-200 + i * 240 + Math.sin(t * .2 + i) * 30, -620 + i * 60, 60], [-140 + i * 240 + Math.sin(t * .2 + i) * 30, -650 + i * 60, 74], [-80 + i * 240 + Math.sin(t * .2 + i) * 30, -615 + i * 60, 56]], '#ffffff', { sk: .12 });
  sh(R(-600, 250, 1200, 900), '#9aa1a8', { flat: true });
  sh(R(-600, 250, 1200, 8), '#7f868d', { ol: false });
  // loja de conveniência ao fundo
  sh(R(80, -60, 420, 310), '#e9e4d8'); sh(R(110, 20, 360, 150), '#8cc4e0', { sk: .1 }); sh(R(80, -90, 420, 40), '#2f8f7a');
  // cobertura
  sh(R(-560, -300, 640, 70, 6), '#f4f1ea'); sh(R(-560, -250, 640, 20), '#2f8f7a', { sk: .1 });
  sh(R(-470, -230, 34, 480), '#d9d5cc'); sh(R(-50, -230, 34, 480), '#d9d5cc');
  // bombas
  for (const bx of [-380, -170]) { sh(R(bx, 80, 90, 170, 10), '#f4f1ea'); sh(R(bx + 15, 100, 60, 40, 4), '#2b2f36', { sk: 0 }); sh(R(bx, 80, 90, 24, 8), '#2f8f7a', { sk: .1 }); ctx.strokeStyle = OL; ctx.lineWidth = px(5); ctx.beginPath(); ctx.moveTo(bx + 88, 150); ctx.quadraticCurveTo(bx + 130, 200, bx + 110, 250); ctx.stroke(); }
  sh(E(-260, 260, 260, 18), rgba('#000000', .15), { ol: false, flat: true });
}
// ---------- prédio da Polícia Federal à noite (painel 2) ----------
function pfBuilding(t) {
  ctx.fillStyle = vgrad(-960, 960, [[0, '#060a1a'], [1, '#141b34']]); ctx.fillRect(-600, -1100, 1200, 2200);
  setLight({ x: .3, y: -.9, rim: '#7fb2ff', shade: '#050812', sk: .45 });
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 25; i++) { ctx.globalAlpha = .2 + .4 * hs(i * 3.7); ctx.fillRect(-540 + hs(i) * 1080, -900 + hs(i * 7) * 500, 3, 3); } ctx.globalAlpha = 1;
  sh(R(-470, -420, 940, 680), '#2b3348');
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) sh(R(-430 + i * 145, -340 + j * 110, 110, 70, 3), hs(i * 5 + j * 3) > .55 ? '#f2d58a' : '#18203a', { sk: 0, rim: false, lw: 2 });
  sh(R(-500, -450, 1000, 40, 4), '#3a4560');
  txt('POLÍCIA FEDERAL', 0, -490, 50, '#e8eef9', { w: 800 });
  sh(R(-110, 120, 220, 140, 4), '#101628'); sh(R(-130, 100, 260, 24, 4), '#3a4560');
  sh(R(-600, 260, 1200, 900), '#191e2e', { flat: true });
  // luzes azuis piscando (viatura genérica estacionada)
  sh(R(-380, 300, 380, 90, 24), '#e8ebf0'); sh(R(-320, 260, 230, 60, 20), '#2a3448');
  sh(C(-300, 392, 26), '#15161a'); sh(C(-80, 392, 26), '#15161a');
  for (let i = 0; i < 2; i++) {
    const on = (Math.sin(t * 9 + i * Math.PI) > 0) ? 1 : .25;
    sh(R(-250 + i * 55, 244, 50, 18, 6), on > .5 ? '#7ec0ff' : '#2a4a8a', { sk: 0 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(-225 + i * 55, 253, 340, '#2f7bff', .5 * on); ctx.restore();
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(0, -200, 600, '#2f5bff', .1 + .08 * Math.sin(t * 9)); ctx.restore();
}
// ===== cenas (t = tempo local da cena, em segundos) =====
// buffers para misturar sub-cenas sem corte seco
const BUF = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
let DEPTH = 0;
function offscreen(fn) {
  const c = BUF[DEPTH++], saved = ctx; ctx = c.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; fn();
  ctx = saved; DEPTH--; return c;
}
function xfade(k, fa, fb) {
  if (k <= 0) return fa(); if (k >= 1) return fb();
  fa(); const c = offscreen(fb);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(c, 0, 0); ctx.restore();
}
function setCam(k) { CAM = { x: k[0], y: k[1], z: k[2], r: k[3] || 0 }; }
function screenFix(fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(); ctx.restore(); }
function addGlow(fn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(); ctx.restore(); }
// braço do Lucas em close (manga de moletom + mão)
function bigArm(pts, w, hand, o = {}) {
  limb(pts, w, LUC.hood);
  const [x, y] = pts[pts.length - 1];
  if (hand) { sh(C(x, y, w * .5), LUC.skin, { so: 8 }); if (o.thumb !== false) sh(E(x - w * .38 * (o.sd || 1), y - w * .2, w * .2, w * .14, .5), LUC.skin, { sk: 0 }); }
}

// ------------------------------------------------------------ CENA 1: chave vira pilha de notas (0–6 s)
const N1 = 64, T1 = 1.95, DT1 = .05, PB1 = 540, TH1 = 9;
const n1 = i => ({ ts: T1 + i * DT1, d: .72 + hs(i * 7.3) * .25, x: (hs(i * 3.7) - .5) * 26, r: (hs(i * 1.9) - .5) * .5, sd: hs(i * 5.1) > .5 ? 1 : -1 });
function pile1(t, cnt = N1) {
  for (let i = 0; i < cnt; i++) { const n = n1(i); if (t >= n.ts + n.d) noteFlat(n.x, PB1 - 8 - i * TH1, 300, n.r); }
}
function s1(t) {
  setLight({ x: -1, y: -.3, rim: '#ffc07a', rk: .6, shade: '#2a1218', sk: .42, so: 10, ro: 4 });
  bg([[0, '#2b1916'], [.6, '#1a0f10'], [1, '#0d0709']]);
  const a = lerp(-.45, 2.35, eio(seg(t, 0, 3.4)));               // giro da câmera em volta da chave
  const [cy, cz] = kf(t, [[0, -215, 1.5], [1.7, -190, 1.34], [6.4, 175, .8]]);
  setCam([Math.sin(a) * 50, cy, cz]);
  layer(.2, () => addGlow(() => {                                   // bokeh quente (parallax do giro)
    for (let i = 0; i < 18; i++) { const bx = ((hs(i) * 3200 - a * 900) % 3200 + 4800) % 3200 - 1600, by = (hs(i * 5) - .5) * 2800; glow(bx, by, 60 + hs(i * 2) * 130, i % 3 ? '#ff9a4a' : '#ffd27a', .2); }
  }));
  screenFix(() => addGlow(() => glow(-60, 760, 1150, '#ff9a4a', .2)));
  layer(.85, () => {                                                // mesa de madeira
    sh(R(-1600, PB1 + 30, 3200, 900), '#3a2218', { flat: true });
    ctx.fillStyle = rgba('#000000', .25); for (let i = 0; i < 12; i++) ctx.fillRect(-1600, PB1 + 60 + i * 60 + Math.sin(i) * 8, 3200, 3);
    addGlow(() => glow(-300, PB1 + 60, 700, '#ff9a4a', .15));
  });
  layer(1, () => {
    ctx.fillStyle = rgba('#000000', .35); ctx.beginPath(); ctx.ellipse(10, PB1 + 30, 190 * sm(seg(t, 2.6, 4)), 26, 0, 0, TAU); ctx.fill();
    pile1(t);
    // chave pendurada no dedo, girando
    const ka = 1 - seg(t, 1.8, 2.15), sw = Math.sin(t * 2.2) * .06;
    if (ka > 0) { ctx.save(); ctx.translate(0, -350); ctx.rotate(sw); carKey(0, 180, 2.3, Math.cos(a), ka); ctx.restore(); }
    // centelhas na hora em que a chave se desfaz
    addGlow(() => { for (let i = 0; i < 24; i++) { const k = seg(t, 1.8 + hs(i) * .2, 2.6 + hs(i) * .3); if (k <= 0 || k >= 1) continue; const an = hs(i * 3) * TAU, r = 40 + k * 240; ctx.globalAlpha = (1 - k) * .9; ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(Math.cos(an) * r, -170 + Math.sin(an) * r * .8, 5 * (1 - k) + 1, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
    // mão (sai depois que a chave some)
    const go = eio(seg(t, 2.2, 3.5)), hx = 95 + go * 950, hy = -372 - go * 120 + Math.sin(t * 1.3) * 6;
    limb([[hx + 900, hy + 110], [hx + 70, hy + 20]], 150, LUC.hood);
    limb([[hx + 150, hy + 30], [hx + 135, hy + 28]], 166, LUC.hoodD);
    const fo = go * .9;                                              // dedo abre
    limb([[hx - 30, hy - 32], [hx - 92, hy - 38 + fo * 10], [hx - 100 + fo * 40, hy + 12 - fo * 40]], 36, LUC.skin);
    sh(E(hx, hy, 84, 68, -.15), LUC.skin, { so: 12 });
    ctx.strokeStyle = rgba(OL, .5); ctx.lineWidth = px(2.2);
    for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(hx - 40 + j * 4, hy + 2 + j * 20, 30, 1.9, 3.3); ctx.stroke(); }
    sh(E(hx - 20, hy - 46, 46, 22, -.35), LUC.skin, { sk: .2 });       // polegar
    // notas caindo
    for (let i = 0; i < N1; i++) {
      const n = n1(i), k = (t - n.ts) / n.d; if (k < 0 || k >= 1) continue;
      const sx = Math.cos(i * 2.4) * 30, sy = -175 + Math.sin(i * 1.3) * 30, yl = PB1 - 8 - i * TH1;
      const x = lerp(sx, n.x, k) + Math.sin(k * Math.PI) * n.sd * (110 + hs(i * 9) * 170), y = lerp(sy, yl, Math.pow(k, 1.5)) - Math.sin(k * Math.PI) * 70;
      const grow = .3 + .7 * eo(seg(k, 0, .22)), fy = lerp(Math.cos(k * Math.PI * 3 + i), .34, sm(seg(k, .55, 1)));
      ctx.save(); ctx.translate(x, y); ctx.rotate((1 - k) * (hs(i * 4.4) - .5) * 5 + n.r * .3 * k); ctx.scale(grow, grow * (Math.abs(fy) < .05 ? .05 : fy));
      note(300, 141, fy); ctx.restore();
    }
  });
}

// ------------------------------------------------------------ CENA 2: lanchonete fechada → galpão do Detran → martelo (6–26 s)
const LUCX2 = -150;
function streetWorld(t, lt) {
  setLight({ x: .55, y: -.8, rim: '#ffcf7a', rk: .5, shade: '#120d22', sk: .45, so: 9, ro: 3 });
  bg([[0, '#0a0d22'], [.55, '#1d1834'], [1, '#2a1f38']]);
  layer(.12, () => { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++) { ctx.globalAlpha = .25 + .5 * hs(i * 2.2) * (.7 + .3 * Math.sin(t * 2 + i)); ctx.fillRect(-1200 + hs(i) * 4000, -1600 + hs(i * 9) * 900, 3, 3); } ctx.globalAlpha = 1; sh(C(900, -1350, 70), '#f3ecd6', { sk: .15, rim: false }); addGlow(() => glow(900, -1350, 260, '#f3ecd6', .15)); });
  layer(.3, () => { ctx.save(); ctx.translate(0, 320); for (let i = 0; i < 18; i++) building(-1700 + i * 330, 300, 900 + hs(i * 3) * 900, '#19172c', i * 11, { lit: .86, glow: false }); ctx.restore(); });
  layer(.62, () => { ctx.save(); ctx.translate(0, 160); for (let i = 0; i < 14; i++) building(-1900 + i * 520, 470, 1200 + hs(i * 5) * 700, '#272240', 100 + i * 7, { lit: .72, roof: true }); ctx.restore(); });
  layer(1, () => {
    sh(R(-3000, 60, 9000, 2200), '#211e29', { flat: true });                          // rua
    ctx.fillStyle = rgba('#d9cf9a', .35); for (let i = 0; i < 40; i++) ctx.fillRect(-3000 + i * 260, 560, 130, 14);
    sh(R(-3000, 0, 9000, 62), '#4a4652', { sk: .2 }); sh(R(-3000, 60, 9000, 18), '#3a3640', { ol: false });
    // lojas vizinhas fechadas
    for (const [x, w, c] of [[-1500, 1000, '#3b3a4a'], [480, 760, '#45394a'], [1250, 880, '#38404a']]) {
      sh(R(x, -900, w, 900), c);
      sh(R(x + 70, -560, w - 140, 560), '#6f757d'); ctx.save(); ctx.clip(R(x + 70, -560, w - 140, 560)); ctx.strokeStyle = rgba(OL, .3); ctx.lineWidth = px(1.4); for (let j = 0; j < 28; j++) { ctx.beginPath(); ctx.moveTo(x, -560 + j * 20); ctx.lineTo(x + w, -560 + j * 20); ctx.stroke(); } ctx.restore();
      sh(R(x + 40, -700, w - 80, 90, 8), mix(c, '#000000', .3));
    }
    lanchonete(t);
    galpaoExt(t);
    streetLamp(-780, 1200, t); streetLamp(940, 1200, t); streetLamp(2050, 1200, t);
    // Lucas parado na frente, cabeça baixa, mãos no bolso
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(LUCX2, 42, 90, 14, 0, 0, TAU); ctx.fill();
    lucas(LUCX2, 40, 3.7, t, { down: .85, brow: { sad: .7 }, look: [0, .6], calm: true });
    // a pilha de notas some (vira poeira de papel)
    const pk = seg(lt, .05, 1.5);
    if (pk < 1) { ctx.save(); ctx.translate(230, 44); ctx.scale(.33, .33); ctx.translate(0, -PB1 - 20);
      for (let i = 0; i < N1; i++) { const n = n1(i), d = sm(seg(pk, hs(i * 2.1) * .5, .5 + hs(i * 2.1) * .5)); if (d >= 1) continue;
        ctx.save(); ctx.globalAlpha = 1 - d; ctx.translate(n.x + d * (hs(i * 8) - .5) * 900, PB1 - 8 - i * TH1 - d * (300 + hs(i) * 900)); ctx.rotate(d * (hs(i * 3) - .5) * 6); noteFlat(0, 0, 300 * (1 - d * .5), n.r); ctx.restore(); }
      ctx.restore(); }
  });
  layer(1.5, () => {                                                                  // primeiro plano: postes e lixeira passando
    for (const x of [-500, 1050, 2350, 3300]) { sh(R(x, -1500, 40, 2600), '#0e0c16', { rim: '#ffcf7a', rk: .5, sk: 0 }); }
    sh(R(1650, 380, 170, 260, 18), '#121019', { rim: '#ffcf7a', rk: .5, sk: 0 });
  });
}
function galpaoExt(t) {
  const x0 = 2180, x1 = 3700;
  sh(R(x0, -1150, x1 - x0, 1150), '#5d686e', { so: 12 });
  ctx.save(); ctx.clip(R(x0, -1150, x1 - x0, 1150)); for (let i = 0; i < 60; i++) { ctx.fillStyle = i % 2 ? rgba('#ffffff', .07) : rgba('#000000', .14); ctx.fillRect(x0 + i * 26, -1150, 13, 1150); } ctx.restore();
  sh(poly([[x0 - 40, -1150], [x1 + 40, -1150], [x1 - 100, -1300], [x0 + 100, -1300]]), '#454f55');
  sh(R(2690, -760, 520, 760), '#1c2a2c', { sk: 0, rim: false });                     // porta grande aberta
  ctx.save(); ctx.clip(R(2690, -760, 520, 760));
  ctx.fillStyle = vgrad(-760, 0, [[0, '#7fb8ad'], [1, '#2a3c3d']]); ctx.globalAlpha = .55; ctx.fillRect(2690, -760, 520, 760); ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(2760 + i * 170, -40); ctx.scale(.3, .3); sedan(0, 0, 1, { col: ['#8a8f96', '#6f7a72', '#a0a4aa'][i], dust: .8, rim: '#bff0e6' }); ctx.restore(); }
  addGlow(() => { for (let i = 0; i < 3; i++) glow(2780 + i * 170, -700, 160, '#cffff4', .35); });
  ctx.restore();
  sh(R(2700, -980, 500, 120, 6), '#e9eef0'); ctx.fillStyle = '#1f4f8f'; ctx.fillRect(2700 + px(3), -980 + px(3), 500 - px(6), 26);
  txt('DETRAN', 2950, -905, 66, '#1f4f8f', { w: 900 });
  addGlow(() => glow(2950, -380, 600, '#9fe8da', .18));
  sh(R(x0 - 20, -10, x1 - x0 + 40, 14), '#3c4448');
}
const GX = { sedan: [0, 260, 1.15], auc: [400, 470, 3.2], luc: [-560, 700, 4.4] };
function galpaoIn(t, lt) {
  setLight({ x: -.2, y: -1, rim: '#d9fff6', rk: .55, shade: '#0d1c22', sk: .45, so: 9, ro: 3 });
  bg([[0, '#1c2a2e'], [.5, '#2b3a3c'], [1, '#262a2c']]);
  layer(.35, () => {
    sh(R(-2600, -2000, 5200, 1850), '#34474a', { flat: true });
    ctx.strokeStyle = rgba('#000000', .25); ctx.lineWidth = 4; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.moveTo(-2600 + i * 130, -2000); ctx.lineTo(-2600 + i * 130, -150); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { sh(R(-2100 + i * 640, -1500, 260, 26, 6), '#f1fffb', { sk: 0, rim: false }); addGlow(() => glow(-1970 + i * 640, -1480, 420, '#d9fff6', .35)); }
    sh(R(-2600, -150, 5200, 2600), '#3e4446', { flat: true });
    ctx.fillStyle = rgba('#e6e0a0', .25); for (let i = 0; i < 12; i++) ctx.fillRect(-2400 + i * 420, 40, 300, 10);
  });
  layer(.5, () => addGlow(() => {                                                       // fachos de luz fria
    for (let i = 0; i < 5; i++) { const x = -1500 + i * 700; const g = ctx.createLinearGradient(0, -1500, 0, 400); g.addColorStop(0, 'rgba(200,255,240,.16)'); g.addColorStop(1, 'rgba(200,255,240,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -1500); ctx.lineTo(x + 200, -1500); ctx.lineTo(x + 520, 400); ctx.lineTo(x + 120, 400); ctx.fill(); }
  }));
  layer(.55, () => { for (let i = -4; i <= 4; i++) sedan(i * 560 + 120, -60, .62, { col: ['#7d838a', '#6d7468', '#8a7f75', '#5f6b78', '#9aa0a6'][(i + 9) % 5], dust: .9, rim: '#cffff4' }); });
  layer(.75, () => { for (let i = -3; i <= 3; i++) if (i !== 0) sedan(i * 700, 90, .85, { col: ['#6f7a80', '#857a6a', '#5c6670', '#9a9fa5'][(i + 8) % 4], dust: .85, rim: '#cffff4' }); });
  dust(t, 40, '#e9fff9', .35, 3, .7, 2.5);
  layer(1, () => {
    const [sx, sy, ss] = GX.sedan;
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(sx, sy, 300 * ss, 30, 0, 0, TAU); ctx.fill();
    sedan(sx, sy, ss, { dust: .6, tag: true, rim: '#e8fffa' });
    // leiloeiro na frente do sedã
    const [ax, ay, as] = GX.auc, g = ei(seg(lt, 17.75, 18)) - eo(seg(lt, 18.25, 19)) * .7;
    auctioneer(ax, ay - 70, as, t, { gavel: clamp(g), raise: seg(lt, 17, 17.6) });
    sh(poly([[ax - 120, ay - 110], [ax + 120, ay - 110], [ax + 100, ay + 140], [ax - 100, ay + 140]]), '#6a4630', { rim: '#ffe6c4' });
    sh(R(ax - 140, ay - 130, 280, 30, 6), '#7d5539');
    sh(R(ax - 210, ay - 150, 80, 22, 4), '#5c3a24');                                    // base do martelo
    // Lucas levanta a plaquinha
    const [lx, ly, ls] = GX.luc, up = back(seg(lt, 15, 15.6));
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(lx, ly + 4, 100, 16, 0, 0, TAU); ctx.fill();
    lucas(lx, ly, ls, t, { turn: .45, look: [.9, -.1], brow: { up: .3 * up, sad: .25 }, armL: 'pocket',
      armR: up > 0 ? [lerp(16, 19, up), lerp(-28, -96, up)] : 'down', mouth: 0,
      itemR: up > .05 ? () => { ctx.save(); ctx.rotate(-.08); sh(R(-1.2, -22, 2.4, 22, 1), '#c9a26a'); sh(R(-11, -40, 22, 20, 3), '#f4f1ea', { sk: .12 }); ctx.font = `900 11px ${FONT}`; ctx.fillStyle = '#1b1418'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('27', 0, -29.5); ctx.restore(); } : null });
  });
  layer(1.4, () => {                                                                   // cabeças do público em primeiro plano
    for (const [x, y, r] of [[-300, 1080, 120], [260, 1120, 130], [800, 1060, 115], [-900, 1100, 120]]) { sh(R(x - r * 1.6, y + r * .7, r * 3.2, 500, r), '#1c2629', { rim: '#cffff4', rk: .35, sk: 0, ro: 6 }); blob([[x, y, r], [x - r * .5, y - r * .6, r * .55], [x + r * .4, y - r * .7, r * .5]], '#1c2629', { rim: '#cffff4', rk: .5, sk: 0, ro: 6 }); }
  });
}
function s2(t) {
  const lt = t, T = t + 6;
  const ext = () => {
    const c = kf(lt, [[0, 230, -95, 2.3], [2.8, 0, -430, .95], [5, 70, -455, .98], [11, 2950, -430, .95], [13.2, 2950, -330, 3.4]]);
    setCam(c); streetWorld(T, lt);
  };
  const inn = () => {
    let c = kf(lt, [[12.2, 0, -100, 1.7], [14.3, -470, 120, 1.25], [16.4, -80, 140, .9], [17.8, 260, 150, 1.05], [19.7, 0, 180, 1.32], [20.6, 0, 185, 1.38]]);
    const hit = seg(lt, 18, 18.45); if (hit > 0 && hit < 1) c = [c[0] + Math.sin(hit * 60) * 10 * (1 - hit), c[1] + Math.cos(hit * 50) * 8 * (1 - hit), c[2]];
    setCam(c); galpaoIn(T, lt);
  };
  xfade(eio(seg(lt, 12.3, 13.1)), ext, inn);
}

// ------------------------------------------------------------ CENA 3: sedã até a garagem, porta-malas, fundo falso (26–46 s)
const GAR = 2700;
function roadWorld(t, lt, carX) {
  setLight({ x: .5, y: -.85, rim: '#ffd08a', rk: .5, shade: '#120d22', sk: .45, so: 9, ro: 3 });
  bg([[0, '#0a0d22'], [.6, '#1b1730'], [1, '#261d33']]);
  layer(.12, () => { ctx.fillStyle = '#fff'; for (let i = 0; i < 50; i++) { ctx.globalAlpha = .3 + .4 * hs(i * 4.1); ctx.fillRect(-800 + hs(i * 1.3) * 3600, -1700 + hs(i * 6) * 1000, 3, 3); } ctx.globalAlpha = 1; });
  layer(.3, () => { ctx.save(); ctx.translate(0, 300); for (let i = 0; i < 16; i++) building(-1500 + i * 340, 310, 700 + hs(i * 8) * 700, '#18162a', i * 5, { lit: .86, glow: false }); ctx.restore(); });
  layer(.62, () => {                                                                   // casas simples
    for (let i = 0; i < 9; i++) { const x = -1600 + i * 620, c = ['#4a3f55', '#3d4a55', '#55423f'][i % 3];
      sh(R(x, -520, 500, 520), c); sh(poly([[x - 30, -520], [x + 530, -520], [x + 250, -720]]), mix(c, '#000000', .35));
      for (const wx of [x + 60, x + 300]) sh(R(wx, -380, 130, 120, 4), hs(i * 3 + wx) > .45 ? '#f3c46a' : '#1c1a2a', { sk: 0, rim: false }); }
  });
  layer(1, () => {
    sh(R(-2000, 0, 7000, 2000), '#211e29', { flat: true });
    ctx.fillStyle = rgba('#d9cf9a', .3); for (let i = 0; i < 30; i++) ctx.fillRect(-2000 + i * 260, 230, 130, 12);
    for (let i = 0; i < 6; i++) streetLamp(-1200 + i * 900, 1150, t);
    // garagem em corte (a casa do Lucas)
    sh(R(GAR - 420, -900, 1180, 900), '#3e3540');
    sh(R(GAR - 380, -760, 1100, 760), '#6a5a4c', { sk: .2 });                         // parede do fundo
    ctx.save(); ctx.clip(R(GAR - 380, -760, 1100, 760)); ctx.fillStyle = rgba('#000000', .12); for (let i = 0; i < 20; i++) ctx.fillRect(GAR - 380 + i * 60, -760, 3, 760);
    const [bx] = hangBulb(GAR + 180, -760, 210, Math.sin(t * 1.5) * .22);
    ctx.fillStyle = rgba('#000000', .25); ctx.beginPath(); ctx.ellipse(GAR + 180 - (bx - GAR - 180) * 1.6, -120, 380, 60, 0, 0, TAU); ctx.fill();
    ctx.restore();
    sh(R(GAR + 450, -560, 200, 22, 3), '#5a4030'); sh(R(GAR + 470, -610, 60, 50, 4), '#b5884a'); sh(R(GAR + 550, -600, 70, 40, 4), '#7e8a6a');
    sh(R(GAR - 400, -830, 50, 120, 6), '#8e959e');                                     // porta de garagem levantada
  });
  layer(1, () => {
    ctx.fillStyle = rgba('#000000', .35); ctx.beginPath(); ctx.ellipse(carX, 0, 280, 26, 0, 0, TAU); ctx.fill();
    sedan(carX, 0, 1.15, { dust: .6, lights: true, rot: carX / 46, tag: true });
    sh(R(GAR - 430, -920, 40, 920), '#2a232d', { rim: '#ffd08a' });                    // batente da garagem por cima do carro
    sh(R(GAR - 430, -930, 1200, 40), '#2a232d', { rim: '#ffd08a' });
  });
  layer(1.6, () => { for (let i = 0; i < 9; i++) { const x = -800 + i * 900; blob([[x, 700, 140], [x + 140, 660, 170], [x + 290, 720, 130]], '#0c0b12', { rim: '#ffd08a', rk: .4, sk: 0 }); } });
}
function garageRear(t, lt) {
  setLight({ x: 0, y: -1, rim: '#ffe0a0', rk: .55, shade: '#1a120f', sk: .45, so: 9, ro: 3 });
  bg([[0, '#2a211c'], [1, '#14100e']]);
  const bang = Math.sin(t * 1.5) * .22, bxo = Math.sin(bang) * 520;
  layer(.6, () => {
    sh(R(-1400, -1500, 2800, 1700), '#6a5a4c', { flat: true });
    ctx.fillStyle = rgba('#000000', .1); for (let i = 0; i < 40; i++) ctx.fillRect(-1400 + i * 70, -1500, 3, 1700);
    sh(R(-560, -1000, 520, 360, 6), '#a58a62', { sk: .2 });                           // painel de ferramentas
    ctx.fillStyle = rgba('#4a3a2a', .6); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) ctx.beginPath(), ctx.arc(-520 + i * 62, -960 + j * 70, 4, 0, TAU), ctx.fill();
    for (const [x, y, w, h] of [[-500, -930, 20, 150], [-430, -920, 90, 26], [-300, -940, 26, 160], [-200, -910, 110, 40]]) sh(R(x, y, w, h, 6), '#3d3f46');
    sh(R(300, -700, 420, 24, 4), '#5a4030'); sh(R(330, -800, 120, 100, 6), '#b5884a'); sh(R(470, -780, 90, 80, 6), '#6f8a6a'); sh(R(580, -760, 110, 60, 6), '#c9b28a');
    // sombras que mexem com a lâmpada
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(-bxo * 1.3, -380, 520, 300, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(560 - bxo * 1.5, -420, 120, 330, 0, 0, TAU); ctx.fill();
    sh(R(-1400, 200, 2800, 1400), '#3d3632', { flat: true });
    ctx.fillStyle = rgba('#000000', .15); ctx.fillRect(-1400, 200, 2800, 40);
  });
  layer(1, () => {
    ctx.fillStyle = rgba('#000000', .4); ctx.beginPath(); ctx.ellipse(0, 330, 380, 40, 0, 0, TAU); ctx.fill();
    sedanRear(0, 320, 1.55, { open: back(seg(lt, 6.8, 8)), dust: .5 });
    const reach = seg(lt, 6.2, 6.8) - seg(lt, 7.6, 8.4);
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(470, 344, 90, 14, 0, 0, TAU); ctx.fill();
    lucas(400, 340, 4.0, t, { turn: -.45, look: [-.8, .5], brow: { sad: .3, up: .2 }, armL: reach > 0 ? [lerp(-17, -34, eio(reach)), lerp(-27, -62, eio(reach))] : 'down', armR: 'down', calm: true });
  });
  layer(1.3, () => { hangBulb(0, -1300, 560, bang); addGlow(() => glow(Math.sin(bang) * 560, -700, 900, '#ffcf6a', .18)); });
}
// porta-malas visto de cima (close)
const SCR = [[-225, -195], [225, -195], [-225, 85], [225, 85]];
const PK = [[-150, -150, .05], [150, -150, -.04], [-160, 50, -.06], [160, 40, .07], [0, -175, .02], [0, 75, -.03]];
function trunkTop(t, lt, st) {
  setLight({ x: -.6, y: -.8, rim: '#ffe6b0', rk: .55, shade: '#1a1414', sk: .45, so: 10, ro: 4 });
  bg([[0, '#2a221d'], [1, '#120e0c']]);
  layer(1, () => {
    sh(R(-1200, -1300, 2400, 2600), '#aeb3bb', { flat: true });                         // lataria em volta
    sh(R(-560, -500, 1120, 1000, 40), '#22201f', { rim: false });                       // vão do porta-malas
    sh(R(-500, -440, 1000, 880, 20), '#5a5f67', { sk: .2 });                            // chão de metal
    ctx.save(); ctx.clip(R(-500, -440, 1000, 880, 20)); ctx.strokeStyle = rgba('#000000', .18); ctx.lineWidth = 6; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(-500, -440 + i * 80); ctx.lineTo(500, -440 + i * 80); ctx.stroke(); } ctx.restore();
    // compartimento escondido + o que tem dentro
    const pl = st.plate || 0;
    if (pl > 0 || st.open) {
      sh(R(-270, -230, 540, 350, 8), '#151210', { sk: 0, rim: false });
      ctx.save(); ctx.clip(R(-270, -230, 540, 350, 8));
      PK.forEach(([x, y, r], i) => { if ((st.gone || [])[i] !== true) packet(x, y, 170, 100, r, t, i); });
      if (!st.phoneGone) phone(0, -55, 74, .08, 'off', t);
      addGlow(() => glow(-120, -150, 520, '#ffd98a', .3 * (st.light || 0)));
      ctx.fillStyle = rgba('#000000', .45 * (1 - (st.light || 0))); ctx.fillRect(-270, -230, 540, 350);
      ctx.restore();
    }
    if (pl < 1) {                                                                       // tampa de metal
      ctx.save(); ctx.translate(pl * 760, pl * 560); ctx.rotate(pl * .5); const sc = 1 + pl * .35; ctx.scale(sc, sc);
      sh(R(-260, -225, 520, 340, 8), '#8a9098', { rim: '#ffffff', rk: .45 });
      ctx.strokeStyle = rgba('#000000', .2); ctx.lineWidth = 4; ctx.strokeRect(-235, -200, 470, 290);
      SCR.forEach(([x, y], j) => { const s = st.screws ? st.screws[j] : 0; if (s >= 1) return;
        ctx.save(); ctx.translate(x, y - s * 30); ctx.rotate(s * 25); ctx.globalAlpha = 1 - sm(seg(s, .6, 1)); const k = 1 + s * .4; ctx.scale(k, k);
        sh(C(0, 0, 17), '#c9ccd2', { rim: '#ffffff' }); ctx.strokeStyle = '#4a4e55'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.stroke(); ctx.restore(); });
      ctx.restore();
    }
    // carpete (puxado de cima para baixo, enrolando)
    const cp = st.carpet || 0;
    if (cp < 1) {
      const e = lerp(-440, 470, cp);
      sh(R(-500, e, 1000, 440 - e + 1, 0), '#4b4950', { sk: .15 });
      ctx.save(); ctx.clip(R(-500, e, 1000, 440 - e)); ctx.fillStyle = rgba('#000000', .12); for (let i = 0; i < 400; i++) ctx.fillRect(-500 + hs(i) * 1000, e + hs(i * 3) * 900, 4, 4); ctx.restore();
      if (cp > 0) sh(R(-510, e - 26, 1020, 52, 26), '#3e3c43', { rim: '#8a8890' });
    }
    // mãos do Lucas
    const hk = st.hands || 0;
    if (hk > 0) { const e = lerp(-440, 470, cp) - 6, off = (1 - hk) * 900;
      bigArm([[-420, 1500 + off], [-340, 800 + off], [-240, e + 30 + off]], 190, true, { sd: -1 });
      bigArm([[420, 1500 + off], [340, 800 + off], [240, e + 30 + off]], 190, true, { sd: 1 }); }
    if (st.lift > 0) { const pl2 = st.plate || 0, hx = 240 + pl2 * 760, hy = 150 + pl2 * 560, off = (1 - st.lift) * 800;
      bigArm([[760, 1600 + off], [560, 1000 + off], [hx, hy + off]], 190, true, { sd: 1 }); }
    // parafusadeira
    if (st.drill) { const [x, y, a, sp] = st.drill; drill(x, y, 3.2, a, sp, -1); }
  });
}
function s3(t) {
  const lt = t, T = t + 26;
  const carX = GAR * sm(seg(lt, 0, 4.6));
  const side = () => {
    const z = kf(lt, [[0, 1.38], [2.2, 1.0], [4.6, 1.05], [6.3, 1.55]])[0];
    setCam([carX * .96 + 40 - 280 * eio(seg(lt, 4.8, 6.3)), -230 - 60 * eio(seg(lt, 4.8, 6.3)), z]); roadWorld(T, lt, carX);
  };
  const rear = () => { setCam(kf(lt, [[5.6, -60, -240, .82], [6.8, 0, -200, .92], [8.2, 40, -150, 1.12], [9.6, 0, 40, 2.4]])); garageRear(T, lt); };
  const top = () => {
    setCam(kf(lt, [[9.0, 0, 60, .82], [11.5, 0, 0, .95], [15, 0, -30, 1.02], [16.8, 0, -45, 1.22], [20.4, 0, -55, 3.4]]));
    const st = { carpet: eio(seg(lt, 9.5, 11.7)), hands: eo(seg(lt, 9.1, 9.6)) * (1 - ei(seg(lt, 11.8, 12.5))), screws: [], plate: eio(seg(lt, 15.4, 16.6)), light: sm(seg(lt, 15.8, 17)),
      lift: eo(seg(lt, 15.0, 15.4)) * (1 - ei(seg(lt, 16.5, 17))) };
    for (let j = 0; j < 4; j++) st.screws[j] = seg(lt, 12.25 + j * .8, 12.85 + j * .8);
    const dk = seg(lt, 11.9, 12.2) * (1 - seg(lt, 15.0, 15.4));
    if (dk > 0) {                                                                      // parafusadeira vai de parafuso em parafuso
      let tx = 700, ty = 600;
      for (let j = 0; j < 4; j++) { const a = 12.0 + j * .8; if (lt >= a - .2) { const k = eio(seg(lt, a - .2, a + .1)); const p = j ? SCR[j - 1] : [700, 600]; tx = lerp(p[0], SCR[j][0], k); ty = lerp(p[1], SCR[j][1], k); } }
      const off = (1 - eo(dk)) * 900, spin = lt * 60 * (st.screws.some(s => s > 0 && s < 1) ? 1 : 0);
      st.drill = [tx + 94 * 3.2 + off, ty + 77 * 3.2 + off * .6, 0, spin];
    }
    trunkTop(T, lt, st);
  };
  xfade(eio(seg(lt, 5.5, 6.4)), side, () => xfade(eio(seg(lt, 9.0, 9.6)), rear, top));
}

// ------------------------------------------------------------ quarto (cenas 4, 6, 7)
const BEDY = 150, LX = -90, LSY = BEDY + 40, LS = 4.6;
const PHB = [190, BEDY - 6];                                                           // celular deitado na cama
const PKB = i => [300 + (i % 3) * 100 - (Math.floor(i / 3)) * 30, BEDY - 22 - Math.floor(i / 3) * 34, (hs(i * 4) - .5) * .25];
function room(t, o = {}) {
  setLight({ x: -.9, y: -.45, rim: '#ffcf7a', rk: .55, shade: '#1c1328', sk: .42, so: 9, ro: 3 });
  bg([[0, '#2a2036'], [1, '#160f1c']]);
  layer(.7, () => {
    sh(R(-1600, -1700, 3200, 1950), '#4a3a52', { flat: true });
    ctx.fillStyle = rgba('#000000', .08); for (let i = 0; i < 46; i++) ctx.fillRect(-1600 + i * 70, -1700, 3, 1950);
    addGlow(() => glow(-760, -150, 1000, '#ffb84a', .2));
    windowCurtain(460, -560, t, { wind: 1 });
    sh(R(-330, -900, 230, 280, 6), '#2e2436'); sh(R(-310, -880, 190, 240, 4), '#6a8aa0', { sk: .2 });          // quadro na parede
    sh(R(-1600, 240, 3200, 1600), '#3b2c2a', { flat: true });
  });
  layer(1, () => {
    sh(R(-1500, BEDY + 215, 3000, 1400), '#43302b', { flat: true, ol: false });
    ctx.fillStyle = rgba('#000000', .14); for (let i = 0; i < 10; i++) ctx.fillRect(-1500, BEDY + 260 + i * 70, 3000, 3);
    bed(60, BEDY, t);
    (o.packets || []).forEach(([x, y, r], i) => packet(x, y, 120, 72, r, t, i));
    if (o.notesPile) for (let i = 0; i < Math.min(60, o.notesPile); i++) noteFlat(175 + (hs(i) - .5) * 14, BEDY - 6 - i * 2.2, 110, (hs(i * 3) - .5) * .6, .3);
    if (o.bedPhone) { const [x, y] = o.bedPhone, v = o.vib || 0; phone(x + Math.sin(t * 90) * 4 * v, y, 56, -1.5 + Math.sin(t * 70) * .03 * v, o.bedScr || 'off', t);
      if (v > 0) { ctx.strokeStyle = rgba('#ffffff', .7 * v); ctx.lineWidth = px(3); for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(x, y, 80 + j * 22, sd > 0 ? -.5 : Math.PI - .5, sd > 0 ? .5 : Math.PI + .5); ctx.stroke(); } } }
    ctx.fillStyle = rgba('#000000', .3); ctx.beginPath(); ctx.ellipse(LX, LSY + 168, 120, 16, 0, 0, TAU); ctx.fill();
    lucas(LX, LSY, LS, t, { sit: true, ...(o.luc || {}) });
    if (o.top) o.top();
  });
  layer(1.12, () => lamp(-700, BEDY + 30, t));
  layer(1.6, () => { sh(R(-1500, 820, 900, 900, 30), '#140e18', { rim: '#ffcf7a', rk: .35, sk: 0 }); });
}
// mãos contando notas: devolve opções do Lucas e quantas notas já foram contadas
function counting(t, t0, t1, per, freeze) {
  const tt = freeze != null ? Math.min(t, freeze) : t;
  const k = clamp((tt - t0) / per), cyc = Math.max(0, (tt - t0) / per), ph = cyc % 1, on = t >= t0 && t <= t1 + .3;
  const flick = on ? Math.sin(ph * Math.PI) : 0;
  const stack = () => { for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(2, -2 - i * .9); ctx.rotate(-.15); ctx.scale(1, .5); note(22, 10.3); ctx.restore(); } };
  const flying = () => { if (!on || flick < .05) return; ctx.save(); ctx.translate(-4 + ph * 2, -3 - flick * 4); ctx.rotate(-.15 + ph * .6); ctx.scale(1, .5 + .4 * Math.sin(ph * Math.PI)); note(22, 10.3); ctx.restore(); };
  return { n: on ? Math.floor(cyc) : 0,
    o: { armL: [-6, -18], armR: on ? [lerp(3, 13, flick), lerp(-19, -14, flick)] : [8, -15], itemL: stack, overR: flying, look: [.15, .85], down: .35 } };
}

// ------------------------------------------------------------ CENA 4: pacotes voam até a cama; celular (46–66 s)
function s4(t) {
  const lt = t, T = t + 46;
  // transição: porta-malas (vista de cima) → parede passa na frente → quarto
  const camT = kf(lt, [[0, 0, -55, 3.4], [1.1, 0, -40, 1.0], [2.6, 1300, -40, 1.0]]);
  const camR = kf(lt, [[0, -1400, -60, 1.0], [1.1, -1400, -60, 1.0], [2.6, 120, -60, 1.0], [4.2, -10, -40, 1.3], [12, 10, -50, 1.38], [13.2, LX, 20, 2.5], [15.3, LX, 95, 6.8], [17.2, LX, 98, 7.2], [19.1, LX, 98, 7.6], [20.4, LX, 98, 26]]);
  const seam = lerp(1400, -360, eio(seg(lt, 1.15, 2.75)));
  const flyK = i => eio(seg(lt, .5 + i * .12, 2.9 + i * .12));
  const gone = PK.map((_, i) => flyK(i) > 0);
  const phoneHand = seg(lt, 11.0, 11.8), on = seg(lt, 12, 12.4), msg = seg(lt, 12.6, 13.1);
  const vib = Math.max(1 - Math.abs(lt - 17.7) / .35, 1 - Math.abs(lt - 18.8) / .35, 0) * (lt > 17.3 && lt < 19.2 ? 1 : 0);
  const callScr = seg(lt, 19.2, 19.6);
  const scr = (sw, sh_) => {
    if (callScr > 0) { ctx.fillStyle = '#000'; ctx.fillRect(-sw / 2, -sh_ / 2, sw, sh_); ctx.globalAlpha = callScr; waveLine(0, 0, sw * .8, sw * .12, T, 1, sw / 1080); ctx.globalAlpha = 1; if (callScr >= 1) return; ctx.globalAlpha = 1 - callScr; }
    scrMissed(msg)(sw, sh_); ctx.globalAlpha = 1;
  };
  const cnt = counting(lt, 3.8, 10.6, .62);
  const roomDraw = () => {
    setCam(camR);
    const luc = lt < 11 ? { ...cnt.o } : { armL: [-5, -16], armR: [4, -17], look: [0, .75], down: .2, brow: { sad: .6 * on, up: .2 * on }, blue: on * .9, wide: msg > .5 };
    if (lt >= 11 && phoneHand < 1) { luc.armR = [lerp(14, 4, eio(phoneHand)), lerp(-4, -17, eio(phoneHand))]; luc.armL = [-6, -18]; }
    if (lt >= 11) { const vx = Math.sin(T * 90) * .6 * vib; luc.overR = () => { phone(-4 + vx, -4, 12, Math.sin(T * 70) * .02 * vib, on > 0 ? scr : 'off', T, { rim: '#9fd8ff' }); if (on > 0) addGlow(() => glow(-4, -4, 40, '#5fb0ff', .25 * on)); }; }
    room(T, { packets: PK.map((_, i) => PKB(i)).filter((_, i) => flyK(i) >= 1), notesPile: Math.min(40, cnt.n), luc,
      bedPhone: lt < 11 ? PHB : null });
  };
  const trunkDraw = () => { setCam(camT); trunkTop(T, lt, { open: true, carpet: 1, plate: 1, light: 1, gone, phoneGone: lt > .4 }); };
  if (lt < 3.2) {
    // dois mundos lado a lado com uma parede passando na frente da emenda
    trunkDraw();
    const c = offscreen(roomDraw);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(seam, 0, W + 400, H); ctx.clip(); ctx.drawImage(c, 0, 0); ctx.restore();
    screenFix(() => {
      const p = new Path2D(); p.rect(seam - 170, -50, 340, H + 100);
      sh(p, '#2a1f2a', { rim: '#ffcf7a', rk: .6, sk: .3, so: 30, ro: 10, lw: 4 });
      ctx.fillStyle = rgba('#000000', .25); ctx.fillRect(seam - 120, -50, 20, H + 100); ctx.fillRect(seam + 90, -50, 14, H + 100);
    });
    // pacotes e celular em arco (coordenadas de tela)
    const toS = (cam, x, y) => [540 + (x - cam[0]) * cam[2], 960 + (y - cam[1]) * cam[2]];
    PK.forEach(([x, y, r], i) => {
      const k = flyK(i); if (k <= 0 || k >= 1) return;
      const a = toS(camT, x, y), b = toS(camR, ...PKB(i)), sc = lerp(camT[2] * 170 / 120, camR[2], k);
      const px_ = lerp(a[0], b[0], k), py_ = lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * (380 + i * 30);
      screenFix(() => { ctx.translate(px_, py_); ctx.scale(sc, sc); ctx.rotate(lerp(r, PKB(i)[2], k) + Math.sin(k * Math.PI) * .6); packet(0, 0, 120, 72, 0, T, i); });
    });
    const k = eio(seg(lt, .3, 2.95));
    if (k > 0 && k < 1) { const a = toS(camT, 0, -55), b = toS(camR, ...PHB); screenFix(() => { ctx.translate(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 520); const sc = lerp(camT[2] * 74 / 56, camR[2], k); ctx.scale(sc, sc); phone(0, 0, 56, lerp(.08, TAU - 1.5, k), 'off', T); }); }
    if (lt < .4) { /* celular ainda no compartimento */ }
  } else roomDraw();
}
// onda sonora branca (cena 5 e tela do celular)
function waveLine(cx, cy, w, amp, t, a = 1, lwk = 1) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let L = 0; L < 3; L++) {
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = i / 160, x = cx - w / 2 + u * w, win = Math.pow(Math.sin(u * Math.PI), 1.6);
      const y = cy + win * amp * (Math.sin(u * 22 + t * 9 + L * 1.3) * .55 + Math.sin(u * 47 - t * 13 + L) * .3 + Math.sin(u * 9 + t * 4) * .3) * (1 - L * .28);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = `rgba(255,255,255,${(L ? .35 : 1) * a})`; ctx.lineWidth = (L ? 3 : 6) * lwk;
    ctx.shadowColor = 'rgba(200,230,255,.9)'; ctx.shadowBlur = 28 * lwk; ctx.stroke();
  }
  ctx.restore();
}
// ------------------------------------------------------------ CENA 5: dentro da tela, a ligação (66–78 s)
function s5(t) {
  const lt = t, T = t + 66;
  bg([[0, '#000000'], [1, '#000000']]);
  const z = 1 + lt * .006, flat = 1 - eio(seg(lt, 11.05, 11.35));
  ctx.save(); ctx.translate(540, 960); ctx.scale(z, z); ctx.translate(-540, -960);
  addGlow(() => { for (let i = 0; i < 70; i++) { const k = hs(i * 3.3), x = 540 + (hs(i) - .5) * 1100 + Math.sin(T * .3 + i) * 30, y = 960 + (hs(i * 7) - .5) * 1500 - ((T * (10 + k * 25)) % 400) + 200; ctx.globalAlpha = (.15 + .35 * k) * (.5 + .5 * Math.sin(T * 2 + i)); ctx.fillStyle = '#cfe6ff'; ctx.beginPath(); ctx.arc(x, y, 1.5 + k * 2.5, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
  // envelope de "voz" do outro lado: pulsa e respira
  const env = (.55 + .45 * Math.abs(Math.sin(T * 2.1)) * (.6 + .4 * Math.sin(T * .7))) * (.4 + .6 * sm(seg(lt, 0, 1.2)));
  const pulse = 1 + .05 * Math.sin(T * 6);
  addGlow(() => glow(540, 960, 520 * pulse, '#9fc8ff', .12 * flat + .05));
  waveLine(540, 960, 820, 210 * env * flat * pulse, T, 1, 1);
  ctx.restore();
}
// ------------------------------------------------------------ CENA 6: conta de novo, mais rápido, e trava (78–95 s)
function s6(t) {
  const lt = t, T = t + 78;
  const cam = kf(lt, [[0, 300, BEDY + 5, 2.6], [3.4, -30, -40, 1.12], [10.4, LX + 20, -60, 1.18], [14, LX, -60 - 52 * 0, 3.3], [17.3, LX, -10, 3.45]]);
  // centro do rosto: LSY + (-52)*LS
  const fy = LSY - 52 * LS; if (lt > 10.4) cam[1] = lerp(-60, fy, eio(seg(lt, 10.4, 14)));
  setCam(cam);
  const cnt = counting(lt, 2.2, 9, .3, 9);
  const up = eio(seg(lt, 14.3, 14.9));
  const luc = { ...cnt.o, look: [lerp(.15, 0, up), lerp(.85, -.05, up)], down: lerp(.35, 0, up), brow: { ang: .35 * up, sad: .25 + .25 * up }, lid: lt > 9 ? .05 : 0, tight: lt > 9, calm: lt > 9 };
  room(T, { packets: PK.map((_, i) => PKB(i)), notesPile: 40 + cnt.n, luc, bedPhone: PHB });
}
// ------------------------------------------------------------ CENA 7: chega uma foto → banco de trás do carro (95–106 s)
const PHOTO_T = 98.2;
function s7(t) {
  const lt = t, T = t + 95;
  const fy = LSY - 52 * LS;
  // celular na cama: tela com a foto (centro da foto em coordenadas do mundo)
  const pw = 56 * .88 * .8, phc = [PHB[0] + 4 * Math.sin(1.5), PHB[1] + 4 * Math.cos(1.5)];
  const zFill = 1080 / pw;
  const vib = Math.max(1 - Math.abs(lt - .35) / .3, 1 - Math.abs(lt - 1.45) / .3, 0);
  const arrive = seg(lt, 2.4, 2.8);
  const scr = (sw, sh_) => {
    ctx.fillStyle = '#0d1220'; ctx.fillRect(-sw / 2, -sh_ / 2, sw, sh_);
    ctx.fillStyle = '#1b2336'; ctx.fillRect(-sw / 2, -sh_ / 2, sw, sh_ * .1);
    ctx.fillStyle = '#5a6a8a'; ctx.beginPath(); ctx.arc(-sw * .32, -sh_ * .45, sw * .05, 0, TAU); ctx.fill();
    if (arrive > 0) { ctx.save(); ctx.globalAlpha = arrive; ctx.translate(0, 4 + (1 - eo(arrive)) * 20);
      const ph = pw * 16 / 9; ctx.fillStyle = '#2a3550'; ctx.fillRect(-pw / 2 - 1.5, -ph / 2 - 1.5, pw + 3, ph + 3);
      ctx.beginPath(); ctx.rect(-pw / 2, -ph / 2, pw, ph); ctx.clip(); ctx.scale(pw / 1080, pw / 1080); carView(PHOTO_T, { idle: 0 }); ctx.restore(); }
  };
  const roomPart = () => {
    const c = kf(lt, [[0, LX, fy, 3.45], [1.7, PHB[0], PHB[1], 2.2], [2.9, phc[0], phc[1], 5.5], [5.3, phc[0], phc[1], zFill]]);
    if (lt > 2.9) { const k = Math.pow(seg(lt, 2.9, 5.3), 2.2); c[2] = 5.5 * Math.pow(zFill / 5.5, eio(k)); }
    c[3] = 1.5 * eio(seg(lt, 1.2, 3.6)); setCam(c);
    room(T, { packets: PK.map((_, i) => PKB(i)), notesPile: 64, bedPhone: PHB, vib, bedScr: scr,
      luc: { look: [.6, .9], down: .3, brow: { sad: .5, up: .3 }, armL: [-6, -10], armR: [7, -10], tight: true } });
  };
  const live = () => {                                                                // a foto vira o cenário
    const z = 1 + .1 * eio(seg(lt, 5.3, 11)), dx = Math.sin(lt * .25) * 14;
    screenFix(() => { ctx.translate(540 + dx, 960); ctx.scale(z, z); carView(PHOTO_T + Math.max(0, lt - 5.3), { idle: sm(seg(lt, 5.4, 6.4)) }); });
  };
  if (lt < 5.3) roomPart(); else live();
}
// ------------------------------------------------------------ CENAS 8–9: tela dividida, 1 ou 2 (106–120 s)
function s8(t) {
  const lt = t, T = t + 106;
  bg([[0, '#0a0a12'], [1, '#05050a']]);
  const back_ = eio(seg(lt, 0, 1.2));                                                 // recua pelo vidro
  const split = eio(seg(lt, .9, 2.1));
  const z = lerp(1.1, .82, back_), carT = PHOTO_T + 5.7 + lt;
  const gap = 14, half = (W - gap) / 2;
  // painel esquerdo (1) e direito (2)
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? lerp(540 - 540 * z, 0, split) : lerp(540, 540 + gap / 2, split);
    const x1 = sd < 0 ? lerp(540, half, split) : lerp(540 + 540 * z, W, split);
    const y0 = lerp(960 - 960 * z, 0, split), y1 = lerp(960 + 960 * z, H, split), r = lerp(60, 0, split) * back_;
    screenFix(() => {
      const p = new Path2D(); p.roundRect(x0, y0, x1 - x0, y1 - y0, sd < 0 ? [r, 0, 0, r] : [0, r, r, 0]); ctx.clip(p);
      ctx.save(); ctx.translate(540 + sd * split * 60, 960); ctx.scale(z, z); carView(carT, { idle: 1 - split }); ctx.restore();
      if (split > 0) {
        ctx.globalAlpha = split; ctx.translate((x0 + x1) / 2, 960); ctx.scale(.62, .62);
        (sd < 0 ? gasStation : pfBuilding)(T); ctx.globalAlpha = 1;
      }
    });
  }
  // números grandes
  const pul = seg(lt, 9, 9.3) > 0 ? 1 + .09 * Math.max(0, Math.sin((lt - 9) * TAU * 1.4)) : 1;
  const nk = back(seg(lt, 2.0, 2.6));
  for (const [s, x, ph] of [['1', 270, 0], ['2', 810, .35]]) {
    if (nk <= 0) continue;
    const pp = lt > 9 ? 1 + .1 * Math.max(0, Math.sin((lt - 9 - ph) * TAU * 1.2)) : 1;
    screenFix(() => { ctx.translate(x, 335); ctx.scale(nk * pp, nk * pp);
      ctx.font = `900 250px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      ctx.lineWidth = 16; ctx.strokeStyle = OL; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0); ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#ffffff'; ctx.fillText(s, 0, 0); });
  }
  // Lucas no centro, olhando para a câmera e alternando o olhar
  const rise = eio(seg(lt, 1.6, 2.8));
  if (rise > 0) {
    setLight({ x: 0, y: -1, rim: '#bcd6ff', rk: .55, shade: '#1a1528', sk: .4, so: 9, ro: 3 });
    const side = lt < 2.9 ? 0 : (Math.floor((lt - 2.9) / 1.15) % 2 ? 1 : -1);
    const g = lt > 8.7 ? 0 : side * eio(seg((lt - 2.9) % 1.15, 0, .35));
    const pt = eio(seg(lt, 9.1, 9.6)) * (1 - eio(seg(lt, 11.9, 12.3)));
    screenFix(() => {
      ctx.fillStyle = vgrad(1150, 1920, [[0, 'rgba(5,5,10,0)'], [.35, 'rgba(5,5,10,.85)'], [1, 'rgba(5,5,10,1)']]); ctx.fillRect(0, 1150, W, 770);
      lucas(540, lerp(2150, 1520, rise), 7.2, T, { bust: true, turn: g * .35, look: [g * .95, 0], brow: { up: .15, sad: .25, ang: .4 * pt }, calm: true,
        armL: 'down', armR: pt > 0 ? [lerp(16, 4, pt), lerp(-27, -44, pt)] : 'down', point: pt > 0 ? pt : 0 });
      ctx.fillStyle = vgrad(1480, 1600, [[0, 'rgba(5,5,10,0)'], [1, 'rgba(5,5,10,1)']]); ctx.fillRect(0, 1480, W, 440);
    });
  }
  // COMENTA 1 OU 2 (no alto, entre os números e o Lucas)
  const tk = back(seg(lt, 10, 10.45));
  if (tk > 0) screenFix(() => {
    ctx.translate(540, 552); ctx.scale(tk, tk);
    const p = new Path2D(); p.roundRect(-370, -64, 740, 128, 36);
    ctx.fillStyle = 'rgba(10,10,18,.86)'; ctx.fill(p); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(p);
    txt('COMENTA 1 OU 2', 0, 4, 74, '#ffffff', { w: 900 });
  });
  // CTA padrão: botão + SEGUIR, a mãozinha toca e vira ✓ SEGUINDO
  const bk = seg(lt, 12.1, 12.45);
  if (bk > 0) screenFix(() => {
    const TAP = 12.95, on = lt >= TAP, pr = seg(lt, TAP - .18, TAP) * (1 - seg(lt, TAP, TAP + .15));
    ctx.translate(540, 1235); const kk = back(bk) * (1 - .07 * pr); ctx.scale(kk, kk);
    const p = new Path2D(); p.roundRect(-200, -62, 400, 124, 62);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = on ? '#0d1a22' : '#4fd1c5'; ctx.fill(p); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 5; ctx.strokeStyle = '#4fd1c5'; ctx.stroke(p);
    if (on) {
      ctx.strokeStyle = '#4fd1c5'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-136, 14); ctx.lineTo(-110, -16); ctx.stroke();
      txt('SEGUINDO', 25, 3, 46, '#4fd1c5', { w: 900 });
    } else {
      ctx.fillStyle = '#0d1a22'; ctx.fillRect(-148, -6, 44, 12); ctx.fillRect(-132, -22, 12, 44);
      txt('SEGUIR', 30, 3, 52, '#0d1a22', { w: 900 });
    }
    // mãozinha que toca o botão
    const hm = 1 - eo(seg(lt, 12.4, TAP - .2)), ha = seg(lt, 12.35, 12.6) * (1 - seg(lt, TAP + .5, TAP + .8));
    if (ha > 0) { ctx.globalAlpha = ha; const hx = 110 + 90 * hm, hy = 22 + 120 * hm - 10 * pr;
      limb([[hx + 40, hy + 160], [hx + 10, hy + 70]], 64, LUC.skin, { shade: false }); limb([[hx, hy + 60], [hx - 8, hy]], 24, LUC.skin, { shade: false }); ctx.globalAlpha = 1; }
    // brilho quando vira SEGUINDO
    const sp = seg(lt, TAP, TAP + .7);
    if (sp > 0 && sp < 1) addGlow(() => { for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + .3, r = 210 + sp * 90; ctx.globalAlpha = 1 - sp; ctx.fillStyle = i % 2 ? '#4fd1c5' : '#ffffff'; ctx.beginPath(); ctx.arc(Math.cos(an) * r, Math.sin(an) * r * .5, 7 * (1 - sp) + 2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
  });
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
// ===== composição: cenas em sequência, trocas sempre misturadas (sem corte seco) =====
// O tempo do vídeo (tv) passa pelo "time warp" da narração (vo.js) e vira tempo do roteiro (ts).
const SC = [[0, 6, s1], [6, 26, s2], [26, 46, s3], [46, 66, s4], [66, 78, s5], [78, 95, s6], [95, 106, s7], [106, 120, s8]];
const XF = [.45, .5, .4, .35, .4, .2, .2];                                       // meia-duração da mistura em cada emenda (tempo do roteiro)
const VDUR = typeof VO !== 'undefined' ? VO.total : DUR;
window.DUR = VDUR;
function warpT(tv) {
  if (typeof VO === 'undefined') return tv;
  const f = tv * VO.fps, i = Math.max(0, Math.min(VO.table.length - 2, Math.floor(f)));
  return lerp(VO.table[i], VO.table[i + 1], clamp(f - i, 0, 1));
}
function drawScene(i, t) { ctx.save(); SC[i][2](t - SC[i][0]); ctx.restore(); ctx.globalAlpha = 1; }
function render(tv) {
  ctx = CV.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; DEPTH = 0;
  tv = clamp(tv, 0, VDUR - 1 / FPS);
  const t = clamp(warpT(tv), 0, DUR - .001);
  let done = false;
  for (let j = 1; j < SC.length; j++) {
    const b = SC[j][0], x = XF[j - 1];
    if (Math.abs(t - b) < x) {
      const k = eio((t - b + x) / (2 * x));
      xfade(k, () => drawScene(j - 1, t), () => drawScene(j, t)); done = true; break;
    }
  }
  if (!done) { const i = Math.max(0, SC.findIndex(s => t < s[1])); drawScene(i, t); }
  finish(tv);
  captions(tv);
  const fi = 1 - seg(tv, 0, .3), fo = seg(tv, VDUR - .25, VDUR);                  // entra e sai do preto
  if (fi > 0 || fo > 0) screenFix(() => { ctx.fillStyle = `rgba(0,0,0,${Math.max(fi, fo)})`; ctx.fillRect(0, 0, W, H); });
}
window.render = render;
