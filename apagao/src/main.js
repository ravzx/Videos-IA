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
