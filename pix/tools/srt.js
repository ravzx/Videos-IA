let { SCENES, CUES } = require('../cues.js');
const fs0 = require('fs');
if (fs0.existsSync(__dirname + '/../vo.js')) { // usa os tempos da narração gerada
  const { VO } = require('../vo.js');
  CUES = VO.cues; SCENES = SCENES.map(s => { const v = VO.scenes.find(x => x.id === s.id); return { ...s, start: v.start, end: v.end }; });
}
const fs = require('fs');
const ts = s => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(__dirname + '/../legendas.srt', CUES.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text.replace(/\*/g, '')}\n`).join('\n'));
const mmss = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
let md = `# Roteiro de narração — "O que acontece entre você apertar 'pagar' e o Pix cair"\n\nVídeo: ${mmss(SCENES[SCENES.length-1].end)}, 30 fps, 1080x1920. Tom de conversa, ritmo rápido.\nNarração já gerada (ElevenLabs, voz Liam) em \`voz/\`. Os tempos abaixo são os da fala no vídeo final.\nO arquivo \`legendas.srt\` tem os mesmos tempos (dá pra importar no CapCut).\n\n`;
for (const s of SCENES) {
  const name = { s1: 'Cena 1 — Gancho', s2: 'Cena 2 — A chave', s3: 'Cena 3 — Seu banco desconfia de você', s4: 'Cena 4 — A estrada', s5: 'Cena 5 — O segredo', s6: 'Cena 6 — Chegou', s7: 'Cena 7 — Escala', s8: 'Cena 8 — Virada', s9: 'Cena 9 — Fechamento' }[s.id];
  md += `## ${name} (${mmss(s.start)}–${mmss(s.end)})\n\n| Início | Fim | Fala |\n|---|---|---|\n`;
  for (const c of CUES.filter(c => c.scene === s.id)) md += `| ${mmss(c.start)} | ${mmss(c.end)} | ${c.text.replace(/\*/g, '')} |\n`;
  md += `\nTexto corrido: ${s.lines.map(l => l[1].replace(/\*/g, '').replace(/ \| /g, ' ')).join(' ')}\n\n`;
}
fs.writeFileSync(__dirname + '/../roteiro-narracao.md', md);
