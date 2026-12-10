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
      /* Y EL FACTOR TAMBIEN SALE DE LA BASE, NO DE UN NUMERO QUE YO TIPEE.
         Si lo pasara por variable de entorno y alguien le pusiera un descuento
         a la lista, el control compararia contra MI numero y no gritaria —
         justo el dia que hay que gritar. El 10/12 DISSAN encontro un 28% y un
         20% de descuento que habia puesto yo solo. */
      if (x && x.factor !== null && x.factor !== undefined) c.factor = Number(x.factor);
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
  const fallas = [], midio = [], plantado = [];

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

    /* ====== EL ARNES, SOBRE LOS RENGLONES YA LEIDOS DEL EXCEL ======
       Una puerta que deja de gritar puede estar arreglada o ciega, y las dos se
       ven iguales desde afuera. Aca el precio lo pone una funcion de la BASE,
       asi que el defecto no se puede plantar sirviendo otro archivo con
       pg.route: se planta sobre los renglones ya leidos del .xlsx, que es
       justo la entrada del control de la regla.
       Y SI NO ENCUENTRA DONDE PLANTARLO, REVIENTA: un arnes que no planta nada
       da verde sin haber probado (14/11). */
    if (process.env.CONTROL_PLANTAR) {
      const pl = process.env.CONTROL_PLANTAR;
      /* NO SE EXIGE PLANTAR EN CADA PROVEEDOR, SINO EN LA CORRIDA.
         Mi primera version reventaba al llegar a GAVAMAX, que NO tiene pares
         X / XU — y no tenerlos es lo correcto, porque la U es solo de
         COLOPLAST. Un arnes que exige el defecto donde no puede existir no
         prueba que la puerta funcione: prueba que el arnes esta mal puesto
         (16/11). La exigencia de haber plantado algo vive al final, una sola
         vez para toda la corrida. */
      const conU = Object.keys(arch.filas).filter(k => /U$/.test(k) && (k.slice(0, -1) in arch.filas));
      if (pl === 'precio_por_unidad' && !conU.length) {
        midio.push(pl + ': ' + caso.nombre + ' no tiene pares X / XU, no habia donde plantarlo');
      } else if (pl === 'sin_renglon_u' && !conU.length) {
        midio.push(pl + ': ' + caso.nombre + ' no tiene pares X / XU, no habia donde plantarlo');
      } else if (pl === 'precio_por_unidad') {
        /* EL DEFECTO DE ESTA MAÑANA, TAL CUAL SALIO PUBLICADO: el renglon de la
           caja llevando el precio de la UNIDAD. 12037 mandaba 6.759,73 donde el
           PDF publica 202.791,71. */
        for (const u of conU) arch.filas[u.slice(0, -1)] = arch.filas[u];
        plantado.push(pl + ': ' + conU.length + ' renglon(es) de caja con el precio de la unidad');
      } else if (pl === 'sin_renglon_u') {
        /* Y EL DEFECTO DEL 08/12: el hermano por unidad que no sale. */
        for (const u of conU) delete arch.filas[u];
        plantado.push(pl + ': ' + conU.length + ' renglon(es) con U sacados del archivo');
      } else if (pl === 'con_descuento') {
        /* Y EL DE SIEMPRE: un factor mio en el medio. */
        for (const k of Object.keys(arch.filas)) {
          const v = aNumero(arch.filas[k]);
          if (v !== null) arch.filas[k] = Math.round(v * 0.72 * 100) / 100;
        }
        plantado.push(pl + ': los ' + Object.keys(arch.filas).length + ' precios con un 28% de descuento');
      } else {
        throw new Error('arnes desconocido: ' + pl);
      }
    }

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
       Textual, 10/12, la version COMPLETA y la que rige: «NO TENES QUE PONER
       NINGUN DESCUENTO, NADA, SUBIR EN EL EXCEL EL PRECIO DEL PDF, O DEL EXCEL
       QUE TE MANDAN PARA CREAR EL ARCHIVO, NADA MAS», «no traigas ningun precio
       de Tango», y «Tiene q poner los dos precios el 12037 con el precio por
       caja $202791.71 Y crear el 12037U por Unidad con el precio $6759.73».
       O sea: dos renglones donde la lista publica los dos precios, uno donde
       publica uno, el precio TAL CUAL del documento del proveedor, y ni un
       descuento ni una multiplicacion mia en el medio.
       Se mide contra el PDF del proveedor extraido APARTE con pdfplumber, que
       es una fuente independiente de mi lector. Si yo invento otra regla —como
       la del 15/11, que multiplicaba por las unidades, o la de esta mañana, que
       mandaba el unitario con la U pegada— esto falla y no sale. */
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
      /* QUIEN LLEVA DOS RENGLONES LO DICE EL MAESTRO DE TANGO, NO LA FUNCION
         QUE ARMA EL ARCHIVO.                                      10/12/2026
         Pedido de DISSAN, textual: «Tiene q poner los dos precios el 12037 con
         el precio por caja $202791.71 Y crear el 12037U por Unidad con el
         precio $6759.73».
         El par existe cuando el maestro tiene cargados los DOS articulos
         (12037 "Protective 12037 Seal x30" y 12037U "Protective 12037 Seal").
         Se le pregunta a la base con api_listas_gemelos_u_v1, que no devuelve
         ningun precio y no toca el armado: si este control se lo preguntara a
         la funcion que arma el archivo, se estaria midiendo a si mismo (16/11).
         Y NO se filtra por una palabra de la descripcion: el 12037 que mando
         DISSAN es "Protective", no "Brava", asi que cortar por "Brava" habria
         dejado afuera justo su ejemplo. */
      let gemelo = {}, porqueNoGemelo = '';
      try {
        const g = await sesion.rpc('api_listas_gemelos_u_v1', { p_codigos: Object.keys(pdf) });
        if (g && g.ok && Array.isArray(g.datos))
          for (const r of g.datos) gemelo[sinEsp(r.codigo)] = !!r.tiene_gemelo;
        else { gemelo = null; porqueNoGemelo = (g && g.porque) || 'contesto algo que no es una lista'; }
      } catch (e) { gemelo = null; porqueNoGemelo = e.message; }
      if (gemelo === null)
        midio.push(caso.nombre + ': NO SE PUDO PREGUNTAR AL MAESTRO cuales codigos tienen '
          + 'hermano con U, asi que EL CONTROL DE LOS DOS RENGLONES NO SE EJERCITO. '
          + 'No es un pase. Motivo: ' + porqueNoGemelo);

      /* LAS CUATRO CONDICIONES DEL PAR, EN UNA SOLA FUNCION, porque se usan en
         dos lugares (el precio de cada renglon y el renglon que falta) y dos
         copias de la misma cosa se separan con el tiempo (30/10). */
      const esPar = (base, p) => {
        const uc = Number(p.unidades_caja) || 1;
        const pc = (p.precio_caja === null || p.precio_caja === undefined) ? null : Number(p.precio_caja);
        return !!caso.lleva_u && !!gemelo && gemelo[base] === true
               && uc > 1 && pc !== null && pc > 0;
      };
      const malPrecio = [], faltaU = [], sobraU = [], sinPdf = [];
      for (const [sin, val] of Object.entries(arch.filas)) {
        const conU = /U$/.test(sin);
        const base = sinEsp(conU ? sin.slice(0, -1) : sin);
        const p = pdf[base];
        if (!p) { sinPdf.push(sin); continue; }
        /* EL RENGLON DE LA CAJA LLEVA EL PRECIO DE LA CAJA QUE PUBLICA EL PDF
           y el terminado en U el de la unidad que PUBLICA el PDF. Los dos
           LEIDOS: ninguno se calcula y NINGUNO sale de Tango. Si falta
           cualquiera de las cuatro condiciones del par, va UN renglon con el
           precio de la unidad — un precio de caja no se inventa nunca, que es
           exactamente la cagada del 15/11. */
        const par = esPar(base, p);
        const esperado = Math.round(
          Number(par && !conU ? p.precio_caja : p.precio_unidad) * caso.factor * 100) / 100;
        const cual = (par && !conU) ? 'por caja' : 'por unidad';
        const dado = aNumero(val);
        if (dado === null || Math.abs(dado - esperado) > 0.005)
          malPrecio.push(sin + ': el archivo manda ' + dado + ' y el PDF publica '
            + esperado + ' ' + cual + ' (x' + caso.factor + ')');
        /* LA U SE EXIGE SOLO DONDE EL PROVEEDOR LA TIENE DECLARADA.
           Dicho por DISSAN tres veces el 10/12: «LA U ES OLO PARA COLOPLAST,
           PARAAAA», «si eso solo para coloplast», «sol oa coloplast». El dato
           sale de cotiza.lista_proveedor.sinonimo_u, leido de la base en esta
           misma corrida — NO de una lista escrita aca, que es como mi propio
           control empezo a gritarle a GAVAMAX 18 renglones que estaban bien. */
        if (!caso.lleva_u && conU)
          sobraU.push(sin + ' (este proveedor NO lleva U y salio con U)');
        if (caso.lleva_u && conU && gemelo && gemelo[base] !== true)
          sobraU.push(sin + ' (el maestro de Tango no tiene ese hermano con U)');
      }
      /* Y LOS DOS RENGLONES TIENEN QUE ESTAR LOS DOS. Un control que solo mira
         el precio de los renglones que SALIERON no puede ver el que falta: es
         el defecto del 14/11 con la fila de totales, que dio 0 fallas sin
         haber mirado ninguna. */
      if (caso.lleva_u && gemelo) {
        for (const [base, p] of Object.entries(pdf)) {
          if (!esPar(base, p)) continue;
          if (!(base in arch.filas)) continue;   // el de la caja no entro: ya lo dice otra falla
          if (!((base + 'U') in arch.filas))
            faltaU.push(base + ' (caja de ' + (Number(p.unidades_caja) || 1) + ')');
        }
      }
      midio.push(caso.nombre + ': la regla medida sobre ' + Object.keys(arch.filas).length
        + ' renglones del archivo contra el PDF'
        + (gemelo ? ', y el maestro tiene de a dos ' + Object.values(gemelo).filter(Boolean).length
                    + ' de los ' + Object.keys(pdf).length + ' codigos de la lista' : ''));
      if (sinPdf.length)
        fallas.push(caso.nombre + ' · ' + sinPdf.length + ' codigo(s) del archivo NO estan en el PDF: '
          + sinPdf.slice(0, 8).join(', '));
      if (malPrecio.length)
        fallas.push(caso.nombre + ' · ' + malPrecio.length + ' PRECIO(S) QUE NO SON EL QUE PUBLICA EL PDF: '
          + malPrecio.slice(0, 8).join(' | '));
      if (faltaU.length)
        fallas.push(caso.nombre + ' · ' + faltaU.length + ' codigo(s) que Tango tiene de a dos y al archivo le FALTA el renglon con U: '
          + faltaU.slice(0, 8).join(', '));
      if (sobraU.length)
        fallas.push(caso.nombre + ' · ' + sobraU.length + ' renglon(es) con la U de mas: '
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
  /* ====== EL ARNES SE CALIFICA AL REVES, Y POR LA CLASE DE FALLA ======
     No alcanza con que grite: tiene que gritar POR EL DEFECTO QUE SE PLANTO.
     Si pasara por otro motivo estaria dando verde de casualidad (15/11). */
  if (process.env.CONTROL_PLANTAR) {
    const pl = process.env.CONTROL_PLANTAR;
    const exige = { precio_por_unidad: 'PRECIO(S) QUE NO SON EL QUE PUBLICA EL PDF',
                    con_descuento:     'PRECIO(S) QUE NO SON EL QUE PUBLICA EL PDF',
                    sin_renglon_u:     'le FALTA el renglon con U' }[pl];
    console.log('ARNES «' + pl + '»');
    plantado.forEach(p => console.log('  planto: ' + p));
    fallas.forEach(f => console.log('  grito: ' + f));
    if (!plantado.length) {
      console.log('  NO PLANTO NADA: el arnes no probo nada.');
      process.exit(1);
    }
    if (!fallas.some(f => f.includes(exige))) {
      console.log('  NO LA AGARRO con su clase de falla («' + exige + '»): LA PUERTA ESTA CIEGA.');
      process.exit(1);
    }
    console.log('  LA AGARRO, y por su propia clase de falla.');
    process.exit(0);
  }

  if (fallas.length) {
    console.log('EL EXCEL CONTRA LA PANTALLA: ' + fallas.length + ' falla(s)');
    fallas.forEach(f => console.log('  - ' + f));
    process.exit(1);
  }
  console.log('EL EXCEL CONTRA LA PANTALLA: 0 fallas. Los codigos y los precios del archivo');
  console.log('son EXACTAMENTE los de la pantalla, ni uno mas ni uno menos.');
})();
