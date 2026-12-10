// Genera las escenas (PNG 1080x1920) de un reel a partir de su JSON.
// Uso: node reel.js contenido/<reel>.json   → salida/<id>/escena-N.png
// Después: python3 reel.py contenido/<reel>.json  (arma el video con música)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = __dirname;
const MARCAS = {
  psicologia: { usuario: '@marcobatz.psicologo', fondo: '#F6F1E9', titulo: '#1F4E5A', acento: '#C9A45C', texto: '#5E6B70', barra: '#1F4E5A', caja: '#FFFFFF', textoCaja: '#1F4E5A' },
  axis: { usuario: '@axis.aco.trading', fondo: '#0E1A24', titulo: '#FFFFFF', acento: '#2BB673', texto: '#8A99A3', barra: '#1E7F86', caja: '#16283A', textoCaja: '#FFFFFF',
    aviso: 'Esto no es asesoría financiera. El trading conlleva alto riesgo y puedes perder todo tu capital.' },
};
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function html(post, e, i) {
  const m = MARCAS[post.cuenta];
  const f = (w) => 'file://' + path.join(RAIZ, 'fonts', `Poppins-${w}.ttf`);
  const total = post.escenas.length;
  const tam = e.titulo && e.titulo.length > 60 ? 76 : e.titulo && e.titulo.length > 35 ? 88 : 104;
  const deco = post.cuenta === 'psicologia'
    ? `<div class="deco" style="width:900px;height:900px;right:-420px;top:-260px"></div><div class="deco" style="width:560px;height:560px;right:-200px;top:-80px"></div>`
    : `<svg class="graf" viewBox="0 0 1080 1920" preserveAspectRatio="none"><path d="M0 1700 L150 1660 L260 1690 L380 1580 L480 1610 L600 1470 L700 1510 L820 1360 L920 1390 L1080 1220" fill="none" stroke="#2BB673" stroke-opacity="0.25" stroke-width="5"/></svg>`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:P;font-weight:400;src:url(${f('Regular')})}
  @font-face{font-family:P;font-weight:500;src:url(${f('Medium')})}
  @font-face{font-family:P;font-weight:700;src:url(${f('Bold')})}
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1080px;height:1920px;background:${m.fondo};font-family:P,sans-serif;color:${m.texto};position:relative;overflow:hidden}
  .barra{position:absolute;top:0;left:0;right:0;height:22px;background:${m.barra}}
  .deco{position:absolute;border-radius:50%;border:4px solid ${m.acento};opacity:.16}
  .graf{position:absolute;inset:0;width:100%;height:100%}
  .marca{position:absolute;top:150px;left:100px;font-weight:500;font-size:34px;color:${m.texto}}
  .zona{position:absolute;left:100px;right:100px;top:330px;bottom:420px;display:flex;flex-direction:column;justify-content:center}
  .etiqueta{font-weight:500;font-size:36px;letter-spacing:6px;text-transform:uppercase;color:${m.acento}}
  h1{font-weight:700;color:${m.titulo};line-height:1.15;margin-top:28px}
  .linea{width:140px;height:8px;border-radius:4px;background:${m.acento};margin:48px 0}
  .texto{font-size:52px;line-height:1.45}
  .caja{margin-top:56px;background:${m.caja};color:${m.textoCaja};border-left:12px solid ${m.acento};border-radius:24px;padding:36px 44px;font-weight:700;font-size:50px;align-self:flex-start}
  .boton{align-self:flex-start;margin-top:64px;background:${m.acento};color:${post.cuenta === 'axis' ? '#0E1A24' : '#FFFFFF'};font-weight:700;font-size:50px;padding:34px 70px;border-radius:999px}
  .aviso{position:absolute;left:100px;right:100px;bottom:430px;font-size:28px;line-height:1.45;color:${m.texto}}
  .puntos{position:absolute;bottom:330px;left:100px;display:flex;gap:14px}
  .puntos i{width:16px;height:16px;border-radius:50%;background:${m.acento};opacity:.3}
  .puntos i.on{opacity:1;width:48px;border-radius:8px}
  </style></head><body><div class="barra"></div>${deco}
  <div class="marca">${m.usuario}</div>
  <div class="zona">
    ${e.etiqueta ? `<div class="etiqueta">${esc(e.etiqueta)}</div>` : ''}
    ${e.titulo ? `<h1 style="font-size:${tam}px">${esc(e.titulo)}</h1>` : ''}
    ${e.texto ? `<div class="linea"></div><div class="texto">${esc(e.texto)}</div>` : ''}
    ${e.caja ? `<div class="caja">${esc(e.caja)}</div>` : ''}
    ${e.boton ? `<div class="boton">${esc(e.boton)}</div>` : ''}
  </div>
  ${i === total - 1 && m.aviso ? `<div class="aviso">⚠️ ${esc(m.aviso)}</div>` : ''}
  <div class="puntos">${post.escenas.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
  </body></html>`;
}

(async () => {
  const archivo = process.argv[2];
  const post = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  if (post.cuenta === 'axis' && !post.caption.includes('Esto no es asesoría financiera')) throw new Error('Falta el aviso de riesgo en el texto.');
  const dir = path.join(RAIZ, 'salida', post.id);
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (let i = 0; i < post.escenas.length; i++) {
    const h = path.join(dir, `escena-${i + 1}.html`);
    fs.writeFileSync(h, html(post, post.escenas[i], i));
    await page.goto('file://' + h);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(dir, `escena-${i + 1}.png`) });
    fs.unlinkSync(h);
  }
  await browser.close();
  fs.writeFileSync(path.join(dir, 'caption.txt'), post.caption);
  console.log(`✔ ${post.id}: ${post.escenas.length} escenas`);
})().catch((e) => { console.error(e.message); process.exit(1); });
