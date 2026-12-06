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
