#!/usr/bin/env node
/* =========================================================================
   PUERTA 26 — EL EXCEL QUE SE SUBE A TANGO, CONTRA LA PANTALLA
   =========================================================================
   POR QUE EXISTE. El 10/12 DISSAN probo las listas y el precio salia mal EN
   EL ARCHIVO. El usuario, textual: «cuando ven en pantalla se ve bien el
   precio pero cuando arma la plantilla Excel, para descargar y subir a Tango,
   SALE MAL». Yo le habia dicho cinco veces que estaba probado.

   LO QUE HABIA HECHO, Y POR QUE NO ALCANZABA. El 09/12 baje ese mismo Excel y
   lo abri con openpyxl — pero SOLO mire las columnas que yo habia tocado
   (sinonimos con espacio y codigos repetidos). No compare UN SOLO PRECIO.
   Y el 08/12 construi la identidad listas_precio_es_el_de_la_lista para el
   precio... y la apunte al ARMADO, o sea a lo que muestra la pantalla. El
   archivo no lo miraba nadie.

   LA PRUEBA ES ESTA, dicha por el usuario: armar el Excel y probar que los
   precios sean EXACTAMENTE LOS MISMOS, NI MAS NI MENOS.

   COMO: la pantalla PUBLICADA de github.io, el login de verdad, el PDF del
   proveedor soltado con el evento de archivo, el boton apretado con la mano,
   y despues el boton de bajar el Excel apretado tambien con la mano. Se abre
   el .xlsx que bajo y se compara CODIGO POR CODIGO contra lo que la grilla
   muestra: mismo conjunto de codigos y mismo precio, sin redondear.

   NO COMPARA CONTRA EL PDF a proposito: eso ya lo mide la identidad
   listas_precio_es_el_de_la_lista. Aca se mide el escalon que faltaba, el que
   va de la pantalla al archivo.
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
const { chromium } = require('playwright');
const sesion = require('./sesion.js');

const URL = 'https://ema-data-analytics.github.io/dissan-panel/listas.html';
const BAJADAS = process.env.CONTROL_BAJADAS || '/tmp/listas-excel';

/* Los PDF de los proveedores NO VAN AL REPOSITORIO: son listas de precios y
   el repo se sirve PUBLICO por GitHub Pages (regla del 15/11). Se pasan por
   variable de entorno, separados por coma, como NOMBRE=ruta. */
const CASOS = (process.env.CONTROL_LISTAS || '')
  .split(',').map(s => s.trim()).filter(Boolean)
  .map(s => { const i = s.indexOf('='); return { nombre: s.slice(0, i), pdf: s.slice(i + 1) }; });

/* El PDF extraido APARTE con pdfplumber y el factor de la lista, por proveedor.
   NOMBRE=ruta.json=factor. Sin esto la regla NO se mide y se declara. */
const CONTROLES = (process.env.CONTROL_PDF || '')
  .split(',').map(s => s.trim()).filter(Boolean)
  .reduce((a, s) => { const p = s.split('='); a[p[0]] = { control: p[1], factor: Number(p[2]) }; return a; }, {});
CASOS.forEach(c => { const x = CONTROLES[c.nombre] || {}; c.control = x.control; c.factor = x.factor; });

const esperarArmado = async (pg, antes, ms = 180000) =>
  pg.waitForFunction(a => {
    if (typeof LP_ARMADO === 'undefined' || !LP_ARMADO) return false;
    const h = (LP_ARMADO.filas || []).length + '/' + (LP_ARMADO._ms || 0);
    return h !== a && (LP_ARMADO.filas || []).length > 0;
  }, antes, { timeout: ms });

/* El numero como lo MUESTRA la pantalla vuelve a numero. La grilla pinta
   $ 6.643,08 (castellano) y el Excel guarda 6643.08. Se compara el VALOR, no
   el texto: si se comparara el texto, cualquier cambio de formato gritaria. */
function aNumero(txt) {
  if (txt === null || txt === undefined) return null;
  let s = String(txt).replace(/[^\d,.\-]/g, '');
  if (!s) return null;
  if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

(async () => {
  if (!CASOS.length) {
    console.log('EL EXCEL CONTRA LA PANTALLA: NO MEDIDO — no se paso ninguna lista.');
    console.log('  Se usa: CONTROL_LISTAS="COLOPLAST=/ruta/al.pdf,GAVAMAX=/ruta/al.pdf"');
    console.log('  Los PDF de proveedor NO van al repositorio (15/11), por eso se pasan por afuera.');
    console.log('  No medido no es limpio: esto NO es un pase.');
    process.exit(1);
  }
  const ses = await sesion.entrar();
  if (ses && ses.ok) {
    /* Quien lleva U lo dice la base, no yo. */
    const r = await sesion.rpc('api_listas_proveedores_v1', {});
    const lista = (r && r.ok && Array.isArray(r.datos)) ? r.datos : null;
    if (lista) CASOS.forEach(c => {
      const x = lista.find(p => String(p.proveedor || '').toUpperCase().includes(c.nombre.toUpperCase()));
      c.lleva_u = !!(x && x.sinonimo_u);
    });
    else CASOS.forEach(c => { c.lleva_u = null; });
  }
  if (!ses || !ses.ok) {
    console.log('EL EXCEL CONTRA LA PANTALLA: NO MEDIDO — ' + ((ses && ses.porque) || 'sin sesion'));
    process.exit(1);
  }
  const CLAVE_USUARIO = fs.readFileSync(sesion.archivoClave(), 'utf8').trim();
  fs.mkdirSync(BAJADAS, { recursive: true });

  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const fallas = [], midio = [];

  await pg.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  if (await pg.$('#l-pass')) {
    await pg.fill('#l-user', sesion.CORREO);
    await pg.fill('#l-pass', CLAVE_USUARIO);
    await pg.click('#l-btn');
  }
  await pg.waitForFunction(() => {
    const s = document.querySelector('#lpProv');
    return !!document.querySelector('#lpArch') && s && s.options.length > 1
        && !/Cargando/i.test(s.options[0].textContent || '');
  }, null, { timeout: 90000 });

  for (const caso of CASOS) {
    if (!fs.existsSync(caso.pdf)) {
      fallas.push(caso.nombre + ': no existe el PDF ' + caso.pdf);
      continue;
    }
    const eligio = await pg.evaluate(n => {
      const s = document.querySelector('#lpProv');
      const o = [...s.options].find(x => (x.textContent || '').toUpperCase().includes(n));
      if (!o) return 'no esta en el desplegable';
      s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true }));
      return 'ok';
    }, caso.nombre.toUpperCase());
    if (eligio !== 'ok') { fallas.push(caso.nombre + ': ' + eligio); continue; }

    const antes = await pg.evaluate(() =>
      (typeof LP_ARMADO !== 'undefined' && LP_ARMADO)
        ? ((LP_ARMADO.filas || []).length + '/' + (LP_ARMADO._ms || 0)) : 'nada');

    await (await pg.$('#lpArch')).setInputFiles(caso.pdf);
    await pg.waitForFunction(() => {
      const b = document.querySelector('#lpProcesar');
      return b && !b.disabled;
    }, null, { timeout: 120000 });
    await pg.click('#lpProcesar');
    await esperarArmado(pg, antes);
    await pg.waitForLoadState('networkidle');
    await pg.waitForTimeout(1200);

    /* ---- LO QUE LA PANTALLA MUESTRA, de la grilla del archivo ---- */
    const enPantalla = await pg.evaluate(() => {
      const secs = [...document.querySelectorAll('.lp-sec')];
      const sec = secs.find(s => /archivo para Tango/i.test(s.textContent || ''));
      let n = sec ? sec.nextElementSibling : null, g = null;
      while (n && !/lp-sec$/.test(n.className || '')) {
        if (/lp-wrap/.test(n.className || '')) { g = n.querySelector('table.lp-tb'); break; }
        n = n.nextElementSibling;
      }
      if (!g) return { error: 'no encontre la grilla «El archivo para Tango»' };
      const th = [...g.querySelectorAll('thead th')].map(t => (t.textContent || '').trim());
      const cS = th.indexOf('Sinónimo'), cP = th.indexOf('Precio');
      if (cS < 0 || cP < 0) return { error: 'la grilla no trae Sinónimo y Precio: ' + th.join(' | ') };
      const filas = {};
      /* TODAS las filas del tbody, incluidas las que el paginado tapa con
         `hidden`: el archivo las lleva a todas, asi que compararlas solo con
         las visibles seria medir una pagina contra el archivo entero. */
      for (const f of g.querySelectorAll('tbody tr')) {
        const td = f.querySelectorAll('td');
        if (td.length <= Math.max(cS, cP)) continue;
        filas[(td[cS].textContent || '').trim()] = (td[cP].textContent || '').trim();
      }
      return { filas, cuantas: Object.keys(filas).length };
    });
    if (enPantalla.error) { fallas.push(caso.nombre + ': ' + enPantalla.error); continue; }

    /* ---- BAJAR EL EXCEL APRETANDO EL BOTON ---- */
    /* EL BOTON ES `#lpBajar` — «Bajar el archivo para Tango» — Y NO EL PRIMERO
       QUE DIGA «Excel». La primera corrida de esta puerta agarro el boton
       generico de la grilla «Renglon por renglon» y bajo un Excel con titulo,
       filtros y otras columnas: 0 renglones leidos, y el control canto 261
       codigos faltantes que no faltaban. El archivo que sube a Tango es UNO
       SOLO y tiene su propio boton. */
    const el = await pg.$('#lpBajar');
    if (!el) { fallas.push(caso.nombre + ': no esta el boton #lpBajar («Bajar el archivo para Tango»)'); continue; }
    const [bajada] = await Promise.all([
      pg.waitForEvent('download', { timeout: 90000 }),
      el.click()
    ]);
    const destino = path.join(BAJADAS, caso.nombre + '.xlsx');
    await bajada.saveAs(destino);

    /* ---- ABRIR EL ARCHIVO Y COMPARAR ---- */
    const py = require('child_process').spawnSync('python3', ['-I', '-c', `
import openpyxl, json, sys
wb = openpyxl.load_workbook(${JSON.stringify(destino)}, data_only=True)
ws = wb[wb.sheetnames[0]]
enc = None; filas = {}
for row in ws.iter_rows(values_only=True):
    if enc is None:
        if row and any(c == 'Sinónimo' for c in row if isinstance(c, str)):
            enc = list(row)
        continue
    iS = enc.index('Sinónimo'); iP = enc.index('Precio')
    if len(row) <= max(iS, iP): continue
    s = row[iS]; p = row[iP]
    if s is None: continue
    filas[str(s).strip()] = p
print(json.dumps({'encabezado': enc, 'filas': filas}))
`], { encoding: 'utf8' });
    if (py.status !== 0) {
      fallas.push(caso.nombre + ': no se pudo abrir el Excel bajado — ' + (py.stderr || '').slice(0, 200));
      continue;
    }
    const arch = JSON.parse(py.stdout);

    /* ---- EXACTAMENTE LOS MISMOS, NI MAS NI MENOS ---- */
    const cp = Object.keys(enPantalla.filas), ca = Object.keys(arch.filas);
    const soloPantalla = cp.filter(k => !(k in arch.filas));
    const soloArchivo = ca.filter(k => !(k in enPantalla.filas));
    const distintos = [];
    for (const k of cp) {
      if (!(k in arch.filas)) continue;
      const a = aNumero(enPantalla.filas[k]), b = aNumero(arch.filas[k]);
      if (a === null || b === null) { distintos.push(k + ': no es un numero (pantalla «' + enPantalla.filas[k] + '», archivo «' + arch.filas[k] + '»)'); continue; }
      if (a !== b) distintos.push(k + ': pantalla ' + a + ' · archivo ' + b
                                   + ' (x' + (Math.round(b / a * 10000) / 10000) + ')');
    }

    /* ====== LA REGLA DE DISSAN, ESCRITA CON SUS PALABRAS ======
       Textual, 08/12: «EL QUE DICE UNIDAD 1, VA ESE MISMO PRECIO, Y LO QUE ES
       POR CAJA, SE LE PONE EL U AL FINAL». Y 10/12: «si la caja es de 1 unidad
       va ese precio, si la caja tiene unidades va EL PRECIO DE LA UNIDAD, y
       puesto al final la letra U».
       Se mide contra el PDF del proveedor extraido APARTE con pdfplumber, que
       es una fuente independiente de mi lector. Si yo invento otra regla —como
       la del 15/11, que mandaba el precio de la CAJA— esto falla y no sale. */
    if (caso.control && fs.existsSync(caso.control)) {
      /* EL SINONIMO DEL ARCHIVO VIAJA SIN ESPACIOS (pedido de DISSAN del 14/11:
         «a los codigos que tienen espacio y empiezan con AD y CA, quitarles el
         espacio para que Tango los tome»), y el PDF los trae CON espacio:
         «AD 14» en la lista, «AD14» en el archivo. Si se comparan tal cual, el
         control canta 50 codigos faltantes que no faltan — le paso en su
         primera corrida sobre GAVAMAX. Se comparan sin espacios de los dos
         lados, que es la unica forma de que sea el MISMO codigo. */
      const sinEsp = x => String(x).replace(/\s/g, '').trim();
      const pdf = {};
      for (const r of JSON.parse(fs.readFileSync(caso.control, 'utf8'))) pdf[sinEsp(r.cod)] = r;
      const malPrecio = [], malU = [], sobraU = [], sinPdf = [];
      for (const [sin, val] of Object.entries(arch.filas)) {
        const conU = /U$/.test(sin);
        const base = sinEsp(conU ? sin.slice(0, -1) : sin);
        const p = pdf[base];
        if (!p) { sinPdf.push(sin); continue; }
        const uc = Number(p.unidades_caja) || 1;
        const esperado = Math.round(Number(p.precio_unidad) * caso.factor * 100) / 100;
        const dado = aNumero(val);
        if (dado === null || Math.abs(dado - esperado) > 0.005)
          malPrecio.push(sin + ': el archivo manda ' + dado + ' y el PDF publica '
            + p.precio_unidad + ' por unidad (x' + caso.factor + ' = ' + esperado + ')');
        /* LA U SE EXIGE SOLO DONDE EL PROVEEDOR LA TIENE DECLARADA.
           Dicho por DISSAN el 10/12: «LA U ES SOLO PARA COLOPLAST». El dato
           sale de cotiza.lista_proveedor.sinonimo_u, leido de la base en esta
           misma corrida — NO de una lista escrita aca, que es como mi propio
           control empezo a gritarle a GAVAMAX 18 renglones que estaban bien. */
        if (caso.lleva_u) {
          if (uc > 1 && !conU) malU.push(sin + ' (caja de ' + uc + ')');
          if (uc === 1 && conU) sobraU.push(sin + ' (caja de 1)');
        } else if (conU) {
          sobraU.push(sin + ' (este proveedor NO lleva U y salio con U)');
        }
      }
      midio.push(caso.nombre + ': la regla medida sobre ' + Object.keys(arch.filas).length
        + ' renglones del archivo contra el PDF');
      if (sinPdf.length)
        fallas.push(caso.nombre + ' · ' + sinPdf.length + ' codigo(s) del archivo NO estan en el PDF: '
          + sinPdf.slice(0, 8).join(', '));
      if (malPrecio.length)
        fallas.push(caso.nombre + ' · ' + malPrecio.length + ' PRECIO(S) QUE NO SON EL DE LA UNIDAD DEL PDF: '
          + malPrecio.slice(0, 8).join(' | '));
      if (malU.length)
        fallas.push(caso.nombre + ' · ' + malU.length + ' renglon(es) de caja con varias unidades SIN la U al final: '
          + malU.slice(0, 8).join(', '));
      if (sobraU.length)
        fallas.push(caso.nombre + ' · ' + sobraU.length + ' renglon(es) de caja de 1 CON la U de mas: '
          + sobraU.slice(0, 8).join(', '));
    } else {
      midio.push(caso.nombre + ': NO SE MIDIO LA REGLA — falta el PDF extraido aparte. '
        + 'Eso no es un pase: es que no se pudo comparar contra el documento del proveedor.');
    }

    midio.push(caso.nombre + ': ' + cp.length + ' renglones en la pantalla · '
      + ca.length + ' en el archivo');
    if (soloPantalla.length)
      fallas.push(caso.nombre + ' · ' + soloPantalla.length + ' codigo(s) estan en la PANTALLA y NO en el archivo: '
        + soloPantalla.slice(0, 8).join(', '));
    if (soloArchivo.length)
      fallas.push(caso.nombre + ' · ' + soloArchivo.length + ' codigo(s) estan en el ARCHIVO y no en la pantalla: '
        + soloArchivo.slice(0, 8).join(', '));
    if (distintos.length)
      fallas.push(caso.nombre + ' · ' + distintos.length + ' precio(s) DISTINTOS entre la pantalla y el archivo: '
        + distintos.slice(0, 10).join(' | '));
  }

  await nav.close();

  console.log('EL EXCEL CONTRA LA PANTALLA — la pantalla publicada, el PDF del proveedor,');
  console.log('el boton apretado con la mano y el .xlsx abierto celda por celda.');
  midio.forEach(m => console.log('  midio: ' + m));
  console.log('  los archivos quedan en ' + BAJADAS);
  console.log('');
  if (fallas.length) {
    console.log('EL EXCEL CONTRA LA PANTALLA: ' + fallas.length + ' falla(s)');
    fallas.forEach(f => console.log('  - ' + f));
    process.exit(1);
  }
  console.log('EL EXCEL CONTRA LA PANTALLA: 0 fallas. Los codigos y los precios del archivo');
  console.log('son EXACTAMENTE los de la pantalla, ni uno mas ni uno menos.');
})();
