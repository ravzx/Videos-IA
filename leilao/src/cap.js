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
