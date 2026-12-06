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
