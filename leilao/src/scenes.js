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
