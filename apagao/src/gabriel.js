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
