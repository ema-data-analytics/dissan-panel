#!/usr/bin/env node
/* =====================================================================
   PUERTA — TODA SALIDA DICE CONTRA QUE SE CONTROLA        11/12/2026
   =====================================================================
   POR QUE EXISTE, dicho por el usuario, textual:
   «QUIERO QUE SOLUCIONES ESA PUTA PATA QUE FALTA».

   LA PATA QUE FALTABA. Las 27 puertas miran SALIDAS QUE YA EXISTEN. Una
   salida NUEVA nacia sin control y todo lo demas seguia en verde: el
   archivo de precios para Tango existia desde el 27/10 y recien el 08/12
   hubo algo que mirara su precio contra el PDF del proveedor. Seis semanas.
   Y lo encontro DISSAN abriendo el archivo, no un control.

   LO QUE YO HABIA DICHO ERA FALSO. Escribi que esto no se podia volver
   mecanico «porque alguien tiene que acordarse de apuntarle el control a la
   salida nueva, y ese alguien soy yo». Es mentira: LA LISTA DE SALIDAS NO LA
   ESCRIBO YO. Sale de prender las pantallas y anotar que pide cada una.

   QUE MIDE
     1. Carga las pantallas del disco con el juguete y junta TODA funcion
        api_ que llaman de verdad (window.__LLAMADAS, que ya existe desde el
        11/11 para la puerta de las firmas). Una pantalla nueva aparece sola:
        no hay ninguna lista escrita a mano, que es lo que mordio el 14/10 y
        el 14/11.
     2. Cada funcion que la pantalla llama tiene que tener su fila en
        ema.salida_controlada diciendo CONTRA QUE DOCUMENTO se controla.
        Si no la tiene: ROJO, y corta el push. Mi olvido deja de ser un
        agujero invisible y pasa a ser un freno.
     3. Y el contra-que no puede ser algo que produce el propio sistema: eso
        lo rechaza el trigger de la base al cargar la fila, no aca. Probado
        el 11/12 con cuatro intentos mios de hacer trampa y cuatro rechazos.

   LO QUE ESTA PUERTA NO MIDE, DECLARADO: si el documento que la fila nombra
   de verdad cubre esa cifra. Eso lo mide la identidad o la puerta que la
   fila nombra en `como_se_mide`, que tiene que existir —el trigger lo
   exige— y que si compara CERO renglones ya se reporta como «no medido», que
   desde el 14/11 no es un pase.
   ===================================================================== */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}
require('./enchufar').enchufar();

const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const SESION = require('./sesion');

const RAIZ = path.join(__dirname, '..');
const PUERTO = 8237;
const TIPOS = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html',
                '.json':'application/json', '.svg':'image/svg+xml' };

/* LAS PANTALLAS SE ENUMERAN DEL DISCO, NO DE UNA LISTA MIA (14/10, 14/11). */
const PANTALLAS = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html')).sort();

(async () => {
  const fallas = [], midio = [], plantado = [];

  const srv = http.createServer((q, s) => {
    const p = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(p, (e, b) => {
      if (e) { s.writeHead(404); return s.end('no'); }
      s.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'text/plain' });
      s.end(b);
    });
  });
  await new Promise(r => srv.listen(PUERTO, r));

  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route('**/supabase-js@*/**', r => r.fulfill({
    status: 200, contentType: 'application/javascript', body: '/* cortado: manda el juguete */' }));
  await ctx.addInitScript({ path: path.join(RAIZ, 'control/supabase-de-juguete.js') });

  /* ---- 1. LA LISTA DE SALIDAS, ARMADA SOLA ---- */
  const dondeSeVio = new Map();   /* funcion -> Set(pantalla) */
  for (const pant of PANTALLAS) {
    const pg = await ctx.newPage();
    try {
      await pg.goto('http://127.0.0.1:' + PUERTO + '/' + pant, { timeout: 25000 });
      await pg.waitForTimeout(2200);
      /* varias pantallas no piden nada hasta que se aprieta Ver */
      for (const b of await pg.$$('button')) {
        const t = ((await b.textContent()) || '').trim();
        if (/^ver$/i.test(t)) { await b.click().catch(() => {}); break; }
      }
      await pg.waitForTimeout(3500);
      const llamadas = await pg.evaluate(() => (window.__LLAMADAS || []).map(l => l.fn));
      for (const fn of llamadas) {
        if (!/^api_/.test(fn)) continue;
        if (!dondeSeVio.has(fn)) dondeSeVio.set(fn, new Set());
        dondeSeVio.get(fn).add(pant);
      }
    } catch (e) {
      fallas.push('no se pudo cargar ' + pant + ': ' + e.message);
    } finally { await pg.close().catch(() => {}); }
  }
  await nav.close(); srv.close();

  /* EL ARNES: una salida nueva, que es justo el caso que esta puerta existe
     para agarrar. Se agrega a la lista YA ARMADA, que es la entrada del
     control. Si no encuentra donde plantarlo, revienta (14/11). */
  if (process.env.CONTROL_PLANTAR) {
    const pl = process.env.CONTROL_PLANTAR;
    if (pl === 'salida_nueva') {
      if (!dondeSeVio.size) throw new Error('el arnes no encontro una sola pantalla con llamadas: no planto nada');
      dondeSeVio.set('api_una_pantalla_nueva_que_nadie_controlo', new Set(['pantalla_nueva.html']));
      plantado.push(pl + ': una funcion nueva, como la que nace cuando hago una pantalla');
    } else {
      throw new Error('arnes desconocido: ' + pl);
    }
  }

  /* ---- 2. CADA UNA TIENE QUE DECIR CONTRA QUE ---- */
  const ses = await SESION.entrar();
  if (!ses || !ses.ok) {
    console.log('TODA SALIDA DICE CONTRA QUE: NO MEDIDO — ' + ((ses && ses.porque) || 'sin sesion'));
    console.log('  No es un pase: es que no se pudo entrar a la base a mirarlo.');
    process.exit(1);
  }
  const r = await SESION.rpc('api_salidas_controladas_v1', {});
  if (!r || !r.ok || !r.datos || !Array.isArray(r.datos.filas)) {
    console.log('TODA SALIDA DICE CONTRA QUE: NO MEDIDO — ' + ((r && r.porque) || 'sin respuesta'));
    process.exit(1);
  }
  const reg = new Map(r.datos.filas.map(f => [f.funcion, f]));

  const sinFila = [], sinControl = [];
  for (const [fn, pants] of [...dondeSeVio].sort()) {
    const f = reg.get(fn);
    if (!f) { sinFila.push(fn + ' (lo llama ' + [...pants].join(', ') + ')'); continue; }
    if (f.tipo === 'no_se_puede') sinControl.push(fn + ': ' + f.por_que_no);
  }

  midio.push(PANTALLAS.length + ' pantallas del disco, prendidas una por una, y ' +
             dondeSeVio.size + ' funcion(es) distinta(s) que el panel llama de verdad');
  midio.push((dondeSeVio.size - sinFila.length - sinControl.length) +
             ' con su fila diciendo contra que documento se controlan');

  if (sinFila.length)
    fallas.push(sinFila.length + ' SALIDA(S) QUE NO DICEN CONTRA QUE SE CONTROLAN. Hasta que no lo ' +
      'digan no sube nada: ' + sinFila.slice(0, 10).join(' | '));

  console.log('TODA SALIDA DICE CONTRA QUE SE CONTROLA');
  midio.forEach(m => console.log('  midio: ' + m));
  if (sinControl.length) {
    console.log('  DECLARADAS SIN CONTROL (' + sinControl.length + '), a la vista y no escondidas:');
    sinControl.forEach(s => console.log('    · ' + s));
  }
  console.log('  NO midio: si el documento que la fila nombra de verdad cubre esa cifra.');
  console.log('    Eso lo mide la identidad o la puerta que la fila nombra, que el trigger');
  console.log('    de la base exige que EXISTA, y que si compara cero renglones se reporta');
  console.log('    como «no medido», que no es un pase.');
  console.log('');

  if (process.env.CONTROL_PLANTAR) {
    const pl = process.env.CONTROL_PLANTAR;
    const exige = { salida_nueva: 'NO DICEN CONTRA QUE SE CONTROLAN' }[pl];
    console.log('ARNES «' + pl + '»');
    plantado.forEach(p => console.log('  planto: ' + p));
    fallas.forEach(f => console.log('  grito: ' + f));
    if (!plantado.length) { console.log('  NO PLANTO NADA: no probo nada.'); process.exit(1); }
    if (!fallas.some(f => f.includes(exige))) {
      console.log('  NO LA AGARRO con su clase de falla («' + exige + '»): LA PUERTA ESTA CIEGA.');
      process.exit(1);
    }
    console.log('  LA AGARRO, y por su propia clase de falla.');
    process.exit(0);
  }

  if (fallas.length) {
    console.log('TODA SALIDA DICE CONTRA QUE: ' + fallas.length + ' falla(s)');
    fallas.forEach(f => console.log('  - ' + f));
    process.exit(1);
  }
  console.log('TODA SALIDA DICE CONTRA QUE: 0 fallas. Cada cosa que sale del panel nombra');
  console.log('el documento contra el que se controla, o declara por que no se puede.');
})().catch(e => { console.log('TODA SALIDA DICE CONTRA QUE: revento — ' + e.message); process.exit(1); });
/* 13/12/2026: github.io lo servia VACIO (HTTP 200, 0 bytes) mientras el repositorio lo tenia entero. Esta linea cambia el contenido para que el CDN de Pages lo reponga en todos sus nodos. */
