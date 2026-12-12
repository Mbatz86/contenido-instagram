// Renderiza una animación HTML cuadro por cuadro. Uso: node render-motion.js <html> <salida_dir> <segundos> [fps] [t1,t2,...solo pruebas]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [html, dir, seg, fpsArg, pruebas] = process.argv.slice(2); const fps = +(fpsArg || 30);
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(html)); await p.evaluate(() => document.fonts.ready);
  const tiempos = pruebas ? pruebas.split(',').map(Number) : [...Array(Math.round(seg * fps)).keys()].map(i => i / fps);
  for (let i = 0; i < tiempos.length; i++) {
    await p.evaluate(t => window.frame(t), tiempos[i]);
    const png = process.env.TRANSPARENTE === '1';
    await p.screenshot(png ? { path: path.join(dir, pruebas ? `prueba-${tiempos[i]}.png` : `f${String(i).padStart(5, '0')}.png`), omitBackground: true } : { path: path.join(dir, pruebas ? `prueba-${tiempos[i]}.jpg` : `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  await b.close(); console.log('✔', tiempos.length, 'cuadros');
})();
