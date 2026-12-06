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
