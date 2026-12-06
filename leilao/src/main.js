// ===== composição: cenas em sequência, trocas sempre misturadas (sem corte seco) =====
const SC = [[0, 6, s1], [6, 26, s2], [26, 46, s3], [46, 66, s4], [66, 78, s5], [78, 95, s6], [95, 106, s7], [106, 120, s8]];
const XF = [.45, .5, .4, .35, .4, .2, .2];                                       // meia-duração da mistura em cada emenda
function drawScene(i, t) { ctx.save(); SC[i][2](t - SC[i][0]); ctx.restore(); ctx.globalAlpha = 1; }
function render(t) {
  ctx = CV.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; DEPTH = 0;
  t = clamp(t, 0, DUR - 1 / FPS);
  let done = false;
  for (let j = 1; j < SC.length; j++) {
    const b = SC[j][0], x = XF[j - 1];
    if (Math.abs(t - b) < x) {
      const k = eio((t - b + x) / (2 * x));
      xfade(k, () => drawScene(j - 1, t), () => drawScene(j, t)); done = true; break;
    }
  }
  if (!done) { const i = Math.max(0, SC.findIndex(s => t < s[1])); drawScene(i, t); }
  finish(t);
  const fi = 1 - seg(t, 0, .35), fo = seg(t, DUR - .25, DUR);                     // entra e sai do preto
  if (fi > 0 || fo > 0) screenFix(() => { ctx.fillStyle = `rgba(0,0,0,${Math.max(fi, fo)})`; ctx.fillRect(0, 0, W, H); });
}
window.render = render;
