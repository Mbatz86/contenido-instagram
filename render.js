// Genera las láminas PNG (1080x1350) de un post a partir de su archivo JSON.
// Uso: node render.js contenido/<post>.json   (o sin argumentos: todos los posts pendientes)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = __dirname;
const MARCAS = {
  psicologia: {
    usuario: '@marcobatz.psicologo',
    fondo: '#F6F1E9', titulo: '#1F4E5A', acento: '#C9A45C', texto: '#5E6B70', barra: '#1F4E5A',
    boton: '#1F4E5A', textoBoton: '#FFFFFF', puntoInactivo: '#D9D2C5',
  },
  axis: {
    usuario: '@axis.aco.trading',
    fondo: '#0E1A24', titulo: '#FFFFFF', acento: '#2BB673', texto: '#8A99A3', barra: '#1E7F86',
    boton: '#2BB673', textoBoton: '#0E1A24', puntoInactivo: '#24343F',
    aviso: 'Esto no es asesoría financiera. El trading conlleva alto riesgo y puedes perder todo tu capital.',
  },
};

function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buscarFoto() {
  for (const n of ['foto-perfil.png', 'foto-perfil.jpg', 'foto-perfil.jpeg', 'foto-perfil.webp']) {
    const p = path.join(RAIZ, 'assets', n);
    if (fs.existsSync(p)) return 'file://' + p;
  }
  return null;
}

const GRAFICO_AXIS = `
<svg class="grafico" viewBox="0 0 1080 1350" preserveAspectRatio="none">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2BB673" stop-opacity="0.16"/><stop offset="1" stop-color="#2BB673" stop-opacity="0"/>
  </linearGradient></defs>
  <path d="M0 1180 L120 1150 L200 1170 L300 1090 L380 1110 L470 1010 L560 1040 L650 940 L740 965 L830 860 L920 880 L1080 760 L1080 1350 L0 1350 Z" fill="url(#g)"/>
  <path d="M0 1180 L120 1150 L200 1170 L300 1090 L380 1110 L470 1010 L560 1040 L650 940 L740 965 L830 860 L920 880 L1080 760" fill="none" stroke="#2BB673" stroke-opacity="0.35" stroke-width="4"/>
</svg>`;

function css(m) {
  const f = (w) => 'file://' + path.join(RAIZ, 'fonts', `Poppins-${w}.ttf`);
  return `
  @font-face{font-family:P;font-weight:400;src:url(${f('Regular')})}
  @font-face{font-family:P;font-weight:500;src:url(${f('Medium')})}
  @font-face{font-family:P;font-weight:600;src:url(${f('SemiBold')})}
  @font-face{font-family:P;font-weight:700;src:url(${f('Bold')})}
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1080px;height:1350px;font-family:P,sans-serif;background:${m.fondo};color:${m.texto};position:relative;overflow:hidden}
  .barra{position:absolute;top:0;left:0;right:0;height:18px;background:${m.barra}}
  .deco{position:absolute;border-radius:50%;border:3px solid ${m.acento};opacity:.18}
  .grafico{position:absolute;inset:0;width:100%;height:100%}
  .zona{position:absolute;left:96px;right:96px;top:120px;bottom:170px;display:flex;flex-direction:column}
  .etiqueta{font-weight:500;font-size:28px;letter-spacing:5px;text-transform:uppercase;color:${m.acento}}
  h1{font-weight:700;color:${m.titulo};line-height:1.12}
  .sub{font-size:38px;line-height:1.45;margin-top:34px}
  .foto{width:290px;height:290px;border-radius:50%;border:9px solid ${m.acento};overflow:hidden;background:${m.barra};
        display:flex;align-items:center;justify-content:center;margin-bottom:64px;flex-shrink:0}
  .foto img{width:100%;height:100%;object-fit:cover;object-position:center}
  .foto span{font-weight:600;font-size:96px;color:${m.fondo === '#0E1A24' ? '#FFFFFF' : m.fondo};letter-spacing:4px}
  .numero{font-weight:700;font-size:170px;line-height:1;color:${m.acento};margin-bottom:28px}
  .linea{width:110px;height:6px;border-radius:3px;background:${m.acento};margin:40px 0}
  .texto{font-size:42px;line-height:1.5}
  .pie{position:absolute;left:96px;right:96px;bottom:80px;display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:500}
  .pie .yo{color:${m.texto}}
  .desliza{color:${m.acento};font-weight:600}
  .puntos{display:flex;gap:12px}
  .puntos i{width:14px;height:14px;border-radius:50%;background:${m.puntoInactivo}}
  .puntos i.on{background:${m.acento};width:40px;border-radius:7px}
  .boton{align-self:flex-start;margin-top:56px;background:${m.boton};color:${m.textoBoton};font-weight:700;font-size:40px;
         padding:30px 64px;border-radius:999px}
  .aviso{margin-top:auto;font-size:24px;line-height:1.45;color:${m.texto};border-top:2px solid ${m.puntoInactivo};padding-top:24px}
  `;
}

function lamina(post, i) {
  const m = MARCAS[post.cuenta];
  const l = post.laminas[i];
  const total = post.laminas.length;
  const foto = buscarFoto();
  const puntos = `<div class="puntos">${post.laminas.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`;
  const deco = post.cuenta === 'psicologia'
    ? `<div class="deco" style="width:620px;height:620px;right:-260px;top:-180px"></div><div class="deco" style="width:380px;height:380px;right:-120px;top:-60px"></div>`
    : '';
  let cuerpo = '';
  if (l.tipo === 'portada') {
    const largo = l.titulo.length;
    const tam = largo > 70 ? 70 : largo > 50 ? 80 : 92;
    cuerpo = `
      ${post.cuenta === 'axis' ? GRAFICO_AXIS : ''}
      <div class="zona" style="${foto ? '' : 'justify-content:center;padding-bottom:80px'}">
        ${foto ? `<div class="foto"><img src="${foto}"></div>` : ''}
        <div class="etiqueta">${esc(l.etiqueta)}</div>
        <h1 style="font-size:${tam}px;margin-top:22px">${esc(l.titulo)}</h1>
        ${l.subtitulo ? `<div class="sub">${esc(l.subtitulo)}</div>` : ''}
      </div>
      <div class="pie"><span class="yo">${m.usuario}</span><span class="desliza">Desliza »</span></div>`;
  } else if (l.tipo === 'interior') {
    cuerpo = `
      <div class="zona" style="justify-content:center;padding-bottom:60px">
        ${(l.numero ?? String(i + 1).padStart(2, '0')) ? `<div class="numero">${esc(l.numero ?? String(i + 1).padStart(2, '0'))}</div>` : ''}
        <div class="etiqueta">${esc(l.etiqueta)}</div>
        <h1 style="font-size:68px;margin-top:20px">${esc(l.titulo)}</h1>
        <div class="linea"></div>
        <div class="texto">${esc(l.texto)}</div>
      </div>
      <div class="pie"><span class="yo">${m.usuario}</span>${puntos}</div>`;
  } else if (l.tipo === 'cta') {
    cuerpo = `
      <div class="zona" style="top:190px">
        <div class="etiqueta">${esc(l.etiqueta)}</div>
        <h1 style="font-size:84px;margin-top:24px">${esc(l.titulo)}</h1>
        <div class="linea"></div>
        <div class="texto">${esc(l.texto)}</div>
        <div class="boton">${esc(l.boton)}</div>
        ${m.aviso ? `<div class="aviso">⚠️ ${esc(m.aviso)}</div>` : ''}
      </div>
      <div class="pie"><span class="yo">${m.usuario}</span>${puntos}</div>`;
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css(m)}</style></head>
  <body><div class="barra"></div>${deco}${cuerpo}</body></html>`;
}

async function renderizar(archivo, browser) {
  const post = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  if (post.cuenta === 'axis' && !post.caption.includes('Esto no es asesoría financiera')) {
    throw new Error(`${post.id}: el texto de un post de AXIS debe llevar el aviso de riesgo.`);
  }
  const dir = path.join(RAIZ, 'salida', post.id);
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  const imagenes = [];
  for (let i = 0; i < post.laminas.length; i++) {
    const html = path.join(dir, `lamina-${i + 1}.html`);
    fs.writeFileSync(html, lamina(post, i));
    await page.goto('file://' + html);
    await page.evaluate(() => document.fonts.ready);
    // Instagram solo acepta JPG para publicar por API
    const png = path.join(dir, `lamina-${i + 1}.jpg`);
    await page.screenshot({ path: png, type: 'jpeg', quality: 95 });
    fs.unlinkSync(html);
    imagenes.push(path.relative(RAIZ, png));
  }
  await page.close();
  fs.writeFileSync(path.join(dir, 'caption.txt'), post.caption);
  console.log(`✔ ${post.id}: ${imagenes.length} láminas`);
  return imagenes;
}

(async () => {
  const archivos = process.argv.slice(2).length
    ? process.argv.slice(2)
    : fs.readdirSync(path.join(RAIZ, 'contenido')).filter((f) => f.endsWith('.json')).map((f) => path.join(RAIZ, 'contenido', f));
  const browser = await chromium.launch();
  try {
    for (const a of archivos) await renderizar(a, browser);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
