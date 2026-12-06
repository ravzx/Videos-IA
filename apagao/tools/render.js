// node tools/render.js out.mp4 [workers]  -> renderiza 1080x1920 @30fps via Chromium + ffmpeg
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const out = path.resolve(process.argv[2] || 'out.mp4');
const NW = +(process.argv[3] || 4), FPS = 30;
let N;
const tmp = out + '.parts'; fs.mkdirSync(tmp, { recursive: true });
async function worker(w, browser) {
  const a = Math.floor(N * w / NW), b = Math.floor(N * (w + 1) / NW);
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.resolve(__dirname, '../index.html') + '?render=1' + (process.env.NOCAP ? '&nocap' : ''));
  await page.evaluate(() => window.READY);
  const part = `${tmp}/p${w}.mp4`;
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), part], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    const b64 = await page.evaluate(t => { render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95).slice(23); }, f / FPS);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (w === 0 && f % 150 === 0) console.log(`w0 ${f - a}/${b - a}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  return part;
}
(async () => {
  const browser = await chromium.launch();
  { const pg = await browser.newPage(); await pg.goto('file://' + path.resolve(__dirname, '../index.html') + '?render=1'); N = Math.round(Math.min(+(process.env.MAXT || 1e9), await pg.evaluate(() => window.DUR)) * FPS); await pg.close(); }
  const parts = await Promise.all([...Array(NW).keys()].map(w => worker(w, browser)));
  await browser.close();
  fs.writeFileSync(`${tmp}/list.txt`, parts.map(p => `file '${p}'`).join('\n'));
  await new Promise(r => spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${tmp}/list.txt`, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', r));
  fs.rmSync(tmp, { recursive: true });
  console.log('ok', out);
})();
