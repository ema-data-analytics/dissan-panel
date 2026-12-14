#!/usr/bin/env node
/* =========================================================================
   PUERTA 25 — LA PANTALLA ENTERA, PUBLICADA, CON LOS DATOS DE VERDAD
   =========================================================================
   POR QUE EXISTE, Y ES LA CAGADA QUE MAS VECES LE LLEGO A EL.

   De las 281 cagadas contadas del 20/09 al 10/12, 21 son de una sola clase:
   «no mire la pantalla como la ve el». Y las 24 puertas que existen no
   podian verlas, porque TODAS cargan el panel contra el Supabase de juguete
   y sirviendo el arbol LOCAL. Eso prueba que la pantalla no se rompe. No
   prueba lo que el abre.

   Las tres que mas costaron:
     16/11 · Entregue Listas diciendo «probado». A la mañana el la abrio con
             ICU y las DOS secciones de abajo no estaban. Mi prueba habia
             sido llamar a la funcion por consola con COLOPLAST y mirar los
             bloques que yo habia tocado. Nunca abri la pantalla con ICU.
     23/11 · Use cinco variables de CSS que no existen y las cajas salieron
             BLANCAS adentro del panel oscuro. Las veinte puertas pasaron
             —las cifras estaban todas bien— y lo vi al MIRAR LA FOTO.
     02/12 · Dos diagnosticos equivocados del mismo reclamo del Excel, a
             quince dias uno del otro.

   USO LA MISMA PALABRA PARA TRES COSAS DISTINTAS, y la ambiguedad siempre
   me favorecio a mi: consulte la base · cargue la pantalla contra la
   imitacion · abri la pantalla publicada de verdad. De las tres, SOLO LA
   ULTIMA es probar. Esto hace la ultima.

   QUE HACE, en este orden:
     1. abre https://ema-data-analytics.github.io/dissan-panel/ (lo PUBLICADO,
        no el arbol local);
     2. entra por el login de verdad con CLAUDEBASE (rol pruebas, solo
        lectura, contrasenia fuera del repositorio);
     3. recorre las 19 pantallas enumeradas DEL DISCO, no de una lista mia
        (14/10, 14/11): si manana se agrega una, esta puerta la mira sola;
     4. en las que no pintan nada hasta apretar, aprieta el control con el
        mouse, como el;
     5. ESPERA BIEN: anota window.PANEL_CARGA.terminadas, aprieta, y espera a
        que no quede ninguna llamada en vuelo Y que ese contador haya subido.
        No espera a que aparezca un rotulo — asi lei un repintado viejo tres
        veces (19/11 dos, 20/11);
     6. saca una FOTO de la pantalla entera y la guarda, para mirarla con el
        ojo: de mirar las fotos salieron las cajas blancas, «MEND…» cortado y
        «Quitar los 1 filtros». Ninguna cifra habria mostrado eso;
     7. mide lo mecanico con control/mirar-vista.js, que es UNA SOLA COPIA
        compartida con control/rotulos-todos.js;
     8. anota una fila por pantalla en ema.pantalla_mirada, con la hora, la
        foto y su huella. Esa fila es lo unico que habilita a escribir
        «probado» sobre una pantalla. Sin fila, no se escribe.

   QUE NO HACE, declarado:
     - no aprieta «Salir» (cierra la sesion) ni las descargas (eso lo mide la
       puerta del archivo bajado);
     - no inventa el par de cifras. El par pantalla-contra-base se mide
       aparte, pantalla por pantalla, porque cada una tiene su propia cifra y
       su propia funcion; esta puerta declara que NO lo midio en vez de
       dejarlo pasar en silencio;
     - no juzga si un rotulo DICE lo correcto. Eso no es mecanico (24/11).
   ========================================================================= */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const { mirarVista } = require('./mirar-vista.js');
const sesion = require('./sesion.js');

const PANEL = 'https://ema-data-analytics.github.io/dissan-panel/';
const RAIZ = path.resolve(__dirname, '..');
const FOTOS = process.env.CONTROL_FOTOS || '/tmp/pantallas-' + new Date().toISOString().slice(0, 10);

/* Los botones que hacen cargar. No es una lista de PANTALLAS —esas salen del
   disco— sino de los textos que la casa usa en el boton que pide los datos.
   Si una pantalla usa otro texto, esta puerta lo DECLARA como no ejercitada
   en vez de darla por buena. */
const BOTONES = ['Calcular', 'Ver', 'Buscar', 'Actualizar', 'Consultar'];

/* No se tocan: cierran la sesion o arman una descarga. */
const PROHIBIDOS = ['Salir', 'Excel', 'PDF', 'Descargar', 'Bajar'];

const esperarCarga = async (pg, antes, ms = 25000) => {
  /* LA ESPERA QUE SIRVE. No «aparecio un texto» —que puede estar del rango
     anterior— sino: ninguna llamada abierta Y el contador de terminadas
     subio. Lo dice el panel (window.PANEL_CARGA, js/core.js), no lo adivina
     el control. */
  try {
    await pg.waitForFunction(
      a => window.PANEL_CARGA && window.PANEL_CARGA.enVuelo === 0 && window.PANEL_CARGA.terminadas > a,
      antes, { timeout: ms });
    return true;
  } catch (e) { return false; }
};

const contador = pg => pg.evaluate(() =>
  (window.PANEL_CARGA ? window.PANEL_CARGA.terminadas : -1)).catch(() => -1);

(async () => {
  const ses = await sesion.entrar();
  if (!ses || !ses.ok) {
    console.log('LA PANTALLA ENTERA: NO MEDIDO — no hay sesion de control.');
    console.log('  ' + ((ses && ses.porque) || 'sesion.entrar() no devolvio ok'));
    console.log('  No medido no es limpio: esto NO es un pase.');
    process.exit(1);
  }
  /* El correo y la contrasenia para el LOGIN DEL NAVEGADOR. La contrasenia se
     lee del archivo que vive FUERA del repositorio y no se imprime nunca:
     "ningun vale, token ni clave se escribe en un archivo del repositorio". */
  const CORREO = sesion.CORREO;
  const CLAVE_USUARIO = fs.readFileSync(sesion.archivoClave(), 'utf8').trim();

  fs.mkdirSync(FOTOS, { recursive: true });

  const PANTALLAS = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html')).sort();
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const pg = await ctx.newPage();

  const errConsola = [];
  pg.on('console', m => { if (m.type() === 'error') errConsola.push(m.text().slice(0, 160)); });
  pg.on('pageerror', e => errConsola.push('EXCEPCION: ' + String(e.message).slice(0, 160)));

  const filas = [], fallas = [], mudas = [], sinBoton = [], recorte = [];

  /* ---------- 1. entrar por el login de verdad ---------- */
  await pg.goto(PANEL + 'index.html?c=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await pg.fill('#l-user', CORREO);
  await pg.fill('#l-pass', CLAVE_USUARIO);
  const antesLogin = await contador(pg);
  await pg.click('#l-btn');
  const entro = await esperarCarga(pg, antesLogin, 40000);
  const adentro = await pg.evaluate(() => {
    const a = document.getElementById('app');
    return !!(a && !a.hidden);
  });
  if (!adentro) {
    const err = await pg.evaluate(() => (document.getElementById('l-err') || {}).textContent || '');
    console.log('LA PANTALLA ENTERA: NO ENTRE AL PANEL PUBLICADO. ' + (err || '(sin mensaje)'));
    console.log('  entro la carga del login: ' + entro);
    await nav.close();
    process.exit(1);
  }
  console.log('LA PANTALLA ENTERA — el panel PUBLICADO, con el login de verdad');
  console.log('  entre como ' + CORREO + ' (rol pruebas, solo lectura)');
  console.log('  las fotos quedan en ' + FOTOS);
  console.log('');

  /* ---------- 2. una por una ---------- */
  for (const html of PANTALLAS) {
    const t0 = Date.now();
    errConsola.length = 0;
    await pg.goto(PANEL + html + '?c=' + Date.now(), { waitUntil: 'domcontentloaded' });

    /* la carga que la pantalla dispara SOLA al abrirse. El 20/11 marque la
       huella antes de que esta terminara y lei el rango por defecto creyendo
       que era 2026. Primero se la deja terminar.

       VA 0 Y NO -1, Y ESTE FUE EL DEFECTO DE ESTA PUERTA EL DIA QUE NACIO.
       Con -1 la espera se cumplia AL INSTANTE —en una pagina recien abierta
       enVuelo vale 0 y terminadas vale 0, que ya es mayor que -1— asi que el
       control relevaba la pantalla ANTES de que cargara nada y las 19 dieron
       «0 textos». Pedir >= 1 es pedir que UNA llamada haya terminado de
       verdad. Lo canto la propia puerta declarando «0 fallas sobre 0 de 19
       pantallas»: no midio nada y lo dijo, en vez de pasar en verde. */
    await esperarCarga(pg, 0, 30000);

    /* si no pinto nada, se aprieta el boton que pide los datos, como el */
    let apretado = null;
    let v = await pg.evaluate(mirarVista);
    if (v.n < 5) {
      for (const texto of BOTONES) {
        const b = pg.locator('#contenido button:visible', { hasText: new RegExp('^\\s*' + texto + '\\s*$', 'i') }).first();
        if (await b.count().catch(() => 0)) {
          const t = (await b.textContent().catch(() => '') || '').trim();
          if (PROHIBIDOS.some(p => t.toLowerCase().includes(p.toLowerCase()))) continue;
          const antes = await contador(pg);
          /* `force:false` y con un tope de tiempo: el 13/11 un boton que no se
             podia tocar colgo pg.click 30 s y mato la corrida entera. Un
             control que se muere no es un control que detecta. */
          const ok = await b.click({ timeout: 6000 }).then(() => true, () => false);
          if (!ok) { sinBoton.push(html + ' (el boton «' + t + '» no se pudo apretar)'); break; }
          apretado = t;
          await esperarCarga(pg, antes, 40000);
          v = await pg.evaluate(mirarVista);
          break;
        }
      }
    }

    /* ---------- 3. la foto, que es la unica que muestra lo que el ve ------ */
    const foto = path.join(FOTOS, html.replace(/\.html$/, '') + '.png');
    /* UN CONTROL QUE SE MUERE NO ES UN CONTROL QUE DETECTA (13/11).
       La primera corrida de verdad se mato en ventas-detalle.html: la pagina
       entera es mas alta de lo que el navegador puede capturar y
       `Page.captureScreenshot` revienta, asi que las pantallas que venian
       despues NO SE MIRARON y el control termino con una excepcion en vez de
       un resultado. Si la foto entera no sale, se saca la de la ventana y se
       DECLARA; nunca se pierde la corrida por una foto. */
    let foto_entera = true;
    try {
      await pg.screenshot({ path: foto, fullPage: true });
    } catch (e) {
      foto_entera = false;
      try { await pg.screenshot({ path: foto }); }
      catch (e2) { fs.writeFileSync(foto, ''); }
    }
    if (!foto_entera) recorte.push(html + ' (la pagina no entra en una foto: se guardo solo la ventana)');
    const huella = crypto.createHash('sha256').update(fs.readFileSync(foto)).digest('hex');

    const defectos = [];
    if (v.cortados.length) defectos.push('CORTADOS: ' + [...new Set(v.cortados)].join(' | '));
    if (v.basura.length) defectos.push('BASURA PINTADA: ' + [...new Set(v.basura)].join(' | '));
    if (v.anchoP > v.anchoV) defectos.push('scrollea de costado (' + v.anchoP + ' vs ' + v.anchoV + ')');
    if (errConsola.length) defectos.push('CONSOLA: ' + [...new Set(errConsola)].slice(0, 3).join(' | '));

    if (v.n < 5) {
      mudas.push(html + ' (' + v.n + ' textos' + (apretado ? ', apreté «' + apretado + '» y siguió vacía' : ', sin botón que la cargue') + ')');
    }
    if (defectos.length) fallas.push(html + ' · ' + defectos.join(' · '));

    filas.push({
      pantalla: html, textos: v.n, apretado: apretado,
      foto: foto, huella: huella, ms: Date.now() - t0,
      defectos: defectos.length ? defectos.join(' · ') : null,
      muda: v.n < 5
    });

    console.log('  ' + (defectos.length ? 'FALLA ' : (v.n < 5 ? 'MUDA  ' : 'ok    ')) +
      html.padEnd(24) + String(v.n).padStart(5) + ' textos' +
      (apretado ? '  (apreté «' + apretado + '»)' : '') +
      (defectos.length ? '\n          ' + defectos.join('\n          ') : ''));
  }

  await nav.close();

  /* ---------- 4. anotar, porque si no queda rastro no es un control ------ */
  const anotadas = await sesion.rpc('api_anotar_pantalla_mirada', {
    p_corrida: filas.map(f => ({
      pantalla: f.pantalla, textos: f.textos, apreto: f.apretado,
      huella_foto: f.huella, ms: f.ms, defectos: f.defectos, muda: f.muda
    }))
  });

  console.log('');
  if (!anotadas || !anotadas.ok) {
    console.log('  NO SE PUDO ANOTAR: ' + ((anotadas && anotadas.porque) || '(sin motivo)'));
    console.log('  Un control que no deja rastro no es un control, es una afirmacion mia (24/11).');
    fallas.push('no se pudo anotar la corrida en ema.pantalla_mirada');
  } else {
    console.log('  anotado en ema.pantalla_mirada: ' + JSON.stringify(anotadas.datos));
  }

  /* ---------- 5. declarar lo que NO se midio ---------- */
  console.log('');
  console.log('LO QUE ESTA CORRIDA DECLARA NO HABER MEDIDO:');
  console.log('  · el par pantalla-contra-base. Cada pantalla tiene su cifra y su funcion;');
  console.log('    eso se mide una por una y NO lo hace esta puerta.');
  console.log('  · si un rotulo DICE lo correcto: no es mecanico (24/11).');
  if (mudas.length) {
    console.log('  · ' + mudas.length + ' pantalla(s) no pintaron nada, asi que de esas no se midio NADA:');
    mudas.forEach(m => console.log('      ' + m));
  }
  if (sinBoton.length) sinBoton.forEach(m => console.log('  · ' + m));
  if (recorte.length) recorte.forEach(m => console.log('  · ' + m));

  console.log('');
  if (fallas.length) {
    console.log('LA PANTALLA ENTERA: ' + fallas.length + ' falla(s)');
    fallas.forEach(f => console.log('  - ' + f));
    process.exit(1);
  }
  console.log('LA PANTALLA ENTERA: 0 fallas mecanicas sobre ' +
    (filas.length - mudas.length) + ' de ' + filas.length + ' pantallas.');
  console.log('  LAS FOTOS TODAVIA HAY QUE MIRARLAS: de mirarlas salieron las cajas blancas');
  console.log('  del 23/11, «MEND…» cortado y «Quitar los 1 filtros». Cero fallas mecanicas');
  console.log('  NO es «la pantalla esta bien».');
})();
/* 13/12/2026: github.io lo servia VACIO (HTTP 200, 0 bytes) mientras el repositorio lo tenia entero. Esta linea cambia el contenido para que el CDN de Pages lo reponga en todos sus nodos. */
