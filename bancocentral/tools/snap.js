// node tools/snap.js out_dir t1 t2 ...  -> PNGs de tempos específicos (escala 0.5) + contact sheet
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?render=1');
  await p.evaluate(() => window.READY);
  for (const t of ts) {
    await p.evaluate(t => render(t), +t);
    await p.screenshot({ path: `${out}/f_${(+t).toFixed(1).padStart(5, '0')}.png`, scale: 'css' });
  }
  if (errs.length) console.log('ERR', errs.slice(0, 5));
  await b.close();
})();
