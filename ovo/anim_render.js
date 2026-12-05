/* ---------------- render ---------------- */
const HAS_VO = typeof VO !== 'undefined' && !/[?&]novo/.test(location.search);
const TOTAL = HAS_VO ? VO.total : DUR;
function warp(tn) {
  const k = VO.knots;
  if (tn <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (tn < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (tn - k[i][0]) / (k[i + 1][0] - k[i][0]));
  return k[k.length - 1][1];
}
function render(tn) {
  tn = clamp(tn, 0, TOTAL);
  const t = HAS_VO ? warp(tn) : tn;
  ctx = MAIN; screenT(); ctx.globalAlpha = 1;
  background();
  let i = SCENES.findIndex(s => t < s.end); if (i < 0) i = SCENES.length - 1;
  const s = SCENES[i];
  if (i > 0 && t < s.start + TR) { // entrando
    const u = (t - (s.start - TR)) / (2 * TR);
    drawScene(SCENES[i - 1].id, t, 0, 1 - eio(u), 1 + 0.06 * u);
    drawScene(s.id, t, 1, eio(u), 0.95 + 0.05 * u);
  } else if (i < SCENES.length - 1 && t > s.end - TR) { // saindo
    const u = (t - (s.end - TR)) / (2 * TR);
    drawScene(s.id, t, 0, 1 - eio(u), 1 + 0.06 * u);
    drawScene(SCENES[i + 1].id, t, 1, eio(u), 0.95 + 0.05 * u);
  } else drawScene(s.id, t, 0, 1, 1);
  const g = ctx.createLinearGradient(0, 120, 0, 360);
  g.addColorStop(0, 'rgba(246,238,222,0)'); g.addColorStop(0.4, 'rgba(246,238,222,0.6)'); g.addColorStop(1, 'rgba(246,238,222,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 120, W, 240);
  sceneTitle(t);
  if (HAS_VO) captions(tn, VO.cues); else captions(t);
  const f = Math.max(1 - seg(tn, 0, 0.12), seg(tn, TOTAL - 0.3, TOTAL));
  if (f > 0) { ctx.fillStyle = `rgba(60,44,26,${f})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
window.DUR = TOTAL; window.FPS = FPS;
