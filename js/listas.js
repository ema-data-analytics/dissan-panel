/* DISSAN · Listas de precios de proveedor                       27/10/2026
   ---------------------------------------------------------------------------
   La cadena, entera desde el navegador:

     el archivo del laboratorio
        -> si es PDF:    se lee ACA, con la pdf.js del repo (js/vendor/)
           si es Excel:  Edge Function `listas`, que lee por celda con exceljs
        -> api_listas_armar         liga el codigo del laboratorio con el articulo
                                    de DISSAN por el SINONIMO, aplica la regla de
                                    costeo y devuelve las 12 columnas de Tango
        -> js/bajar.js              arma el .xlsx desde lo que esta en la pantalla

   Dos cosas que NO se repiten de otras pantallas:

   1. La Edge Function se llama con `fetch` crudo + Authorization + apikey, nunca
      con sb.functions.invoke: con payloads grandes invoke devuelve
      "Edge Function returned a non-2xx status code" mientras el mismo fetch
      devuelve 200 y el cuerpo entero (medido el 20/10 con 12.082 filas).

   2. No se usan alert, confirm ni prompt: un dialogo del navegador bloquea la
      pestaña y la automatizacion deja de responder.

   `esc` ya esta declarada con const en core.js. Acá NO se vuelve a declarar: un
   `function esc(){}` en el ambito global rompe el archivo entero con SyntaxError.
   --------------------------------------------------------------------------- */
'use strict';

var LP_PROV = [];      /* los proveedores con su regla */
var LP_LEIDO = null;   /* lo que devolvio la lectura (navegador o Edge Function) */
var LP_ARMADO = null;  /* lo que devolvio api_listas_armar */

/* Edge Function por fetch crudo, con un reintento. */
function LP_FN(nombre, cuerpo, intento) {
  intento = intento || 1;
  return sb.auth.getSession().then(function (s) {
    var ses = s && s.data ? s.data.session : null;
    if (!ses) throw new Error('La sesion vencio. Volve a entrar.');
    return fetch(SB_URL + '/functions/v1/' + nombre, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json',
                 'Authorization': 'Bearer ' + ses.access_token,
                 'apikey': SB_KEY },
      body: JSON.stringify(cuerpo)
    });
  }).then(function (r) {
    return r.text().then(function (txt) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' · ' + txt.slice(0, 200));
      try { return JSON.parse(txt); }
      catch (e) { throw new Error('el servidor contesto algo que no se pudo leer'); }
    });
  }).catch(function (e) {
    if (intento < 2) return LP_FN(nombre, cuerpo, intento + 1);
    throw e;
  });
}

/* El archivo a base64 sin reventar la pila: String.fromCharCode(...bytes) con un
   PDF de 1 MB tira "Maximum call stack size exceeded". Va por tandas.
   Sigue haciendo falta para el Excel, que se lee en la Edge Function. */
function lpBase64(buf) {
  var b = new Uint8Array(buf), s = '', i;
  for (i = 0; i < b.length; i += 8192) {
    s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  }
  return btoa(s);
}

/* ===================================================================
   EL LECTOR DE PDF, EN EL NAVEGADOR                      27/10/2026
   -------------------------------------------------------------------
   POR QUE SE MOVIO DEL SERVIDOR AL NAVEGADOR. Esta MEDIDO en los
   registros de Supabase, no supuesto:

     event loop error: ReferenceError: DOMMatrix is not defined
        en pdfjs-dist/5.7.284/legacy/build/pdf.mjs:17006
     Warning: Cannot polyfill `DOMMatrix`, rendering may be broken.
     Warning: Cannot polyfill `Path2D` / `ImageData`
     Warning: Cannot load "@napi-rs/canvas"

   pdf.js CARGA en la Edge Function pero necesita APIs del navegador que
   ese runtime no tiene y no deja poner a mano — unpdf@1.9.1 tampoco lo
   consigue: avisa `Cannot polyfill` y falla igual. Y los import()
   dinamicos no andan ahi: Supabase arma la lista de paquetes al
   desplegar, asi que todo import va fijo arriba del archivo.
   EL NAVEGADOR SI TIENE DOMMatrix: aca pdf.js es su caso de uso normal.

   EL EXCEL SIGUE EN LA EDGE FUNCTION: exceljs no necesita nada del
   navegador y ese camino esta probado. No se toca lo que anda.

   LA LIBRERIA VIVE EN EL REPO (js/vendor/, pdfjs-dist 5.7.284, la misma
   version con la que se midieron las listas), NO EN UN CDN. Dos razones:
   el contenedor de desarrollo no llega a internet y lo que no se puede
   correr no se puede probar; y servida desde el repo se prueba igual que
   en produccion, sin que un CDN cambie la version abajo de la pantalla.

   -------------------------------------------------------------------
   POR QUE SE LEE POR COORDENADA Y NO POR TEXTO PLANO

   Con el texto plano la lista de COLOPLAST da 179 de 251 productos: el
   codigo y las unidades por caja vienen pegados en el mismo renglon de
   texto y el numero no se puede separar del codigo sin adivinar.
   Leyendo por la POSICION de cada elemento en la pagina, el codigo sale
   de su columna, las unidades por caja de la suya y el precio de la suya.

   MEDIDO con esta misma pdf.js contra las listas reales (27/10):
     COLOPLAST  249 productos leidos -> 241 entran = los 241 del archivo
                que armo DISSAN a mano, con la suma de Precio identica al
                centavo.
     SILMAG 224 · GAVAMAX 79 · CAPACCIOLI 68 · ICU 40 · BD 123 · D.MEDICA 31.

   EL MAPEO NO ESTA CABLEADO ACA. Vive en cotiza.lista_proveedor.lectura
   (jsonb), una fila por laboratorio. Agregar un proveedor nuevo es
   cargar esa fila, no tocar este archivo.

   LAS FRANJAS DE x SE SOLAPAN SI NO SE MIDEN. En COLOPLAST la franja de
   'unidades por caja' estaba en [60,155] y la descripcion arranca en
   x=135 en la pagina 11: el '1' quedaba pegado a 'Brava', se leia vacio,
   y 9 articulos que Tango compra por caja se apartaban por falta de
   unidades cuando la lista SI las trae. Va [60,132]. Antes de cargar una
   franja, mirar donde arranca la de al lado.

   LA IMAGEN SE RECHAZA. De una foto no se puede leer un precio con
   seguridad, y un digito mal leido es una cotizacion perdida o una venta
   bajo el costo.
   =================================================================== */

/* La ruta de la libreria se calcula UNA VEZ, al cargar este archivo, desde
   document.currentScript, y queda ABSOLUTA. Un import() con ruta relativa
   escrito adentro de un .then() no resuelve contra este archivo sino contra
   el documento, porque ahi ya no hay "active script": la ruta caeria en otro
   lugar y el error seria un 404 de un archivo que si existe. */
var LP_PDFJS = (function () {
  var s = document.currentScript;
  var base = (s && s.src) ? s.src : new URL('js/listas.js', document.baseURI).href;
  return {
    lib: new URL('vendor/pdf.min.mjs', base).href,
    worker: new URL('vendor/pdf.worker.min.mjs', base).href
  };
})();

var LP_PDFMOD = null;

/* Se carga una sola vez y recien cuando hay un PDF: son 485 KB + 1,2 MB que
   el camino del Excel no necesita bajar. */
function lpPdfjs() {
  if (LP_PDFMOD) return Promise.resolve(LP_PDFMOD);
  return import(LP_PDFJS.lib).then(function (m) {
    var mod = m && m.getDocument ? m : (m && m.default ? m.default : m);
    if (!mod || typeof mod.getDocument !== 'function') {
      throw new Error('la libreria de PDF del repo no expone getDocument');
    }
    mod.GlobalWorkerOptions.workerSrc = LP_PDFJS.worker;
    LP_PDFMOD = mod;
    return mod;
  });
}

function lpDef(v, d) { return (v === null || v === undefined || v === '') ? d : v; }

/** '8.558,91' (castellano) o '8,558.91' (ingles), segun el fmt del laboratorio */
function lpANumero(s, fmt) {
  var t = String(s).trim();
  if (!t) return null;

  /* UN SOLO SEPARADOR Y NO EXACTAMENTE 3 DIGITOS A LA DERECHA ES UN DECIMAL EN
     LOS DOS IDIOMAS.                                           10/12/2026
     La regla ya estaba escrita el 05/11 —«con 1, 2, 4 o mas digitos a la
     derecha del separador es decimal en los dos idiomas; con exactamente 3 es
     ambiguo de verdad»— y el lector no la aplicaba: con fmt castellano sacaba
     TODOS los puntos, asi que «0.25» se volvia «025» = 25.
     MEDIDO el 10/12 en GAVAMAX: el PDF publica 0.25 para CAL3VPO, el panel leia
     25 y el archivo mandaba $20. Tango ya tiene 0,25 cargado para ese articulo
     (GAVA0077), asi que el que leia mal era el panel.
     «1.538,96» no entra por aca: trae los dos separadores y manda el idioma de
     la columna. «1.538» tampoco: tres digitos, sigue siendo ambiguo. */
  var sep = (t.match(/[.,]/g) || []).length;
  if (sep === 1) {
    var m = t.match(/^[^0-9-]*(-?\d+)[.,](\d+)[^0-9]*$/);
    if (m && m[2].length !== 3) {
      var v0 = Number(m[1] + '.' + m[2]);
      return isFinite(v0) ? v0 : null;
    }
  }

  t = fmt === 'us' ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(/,/g, '.');
  var v = Number(t);
  return isFinite(v) ? v : null;
}

var LP_HDR = {};
['CODIGO', 'COD', 'SKU', 'ARTICULO', 'PRODUCTO', 'PRECIO', 'DESCRIPCION', 'UNITARIO',
 'LISTA', 'TOTAL', 'BONIF', 'CATEGORIA', 'SSKKUU', 'PAG', 'PAGINA', 'ITEM', 'CANT',
 'MARCA', 'MODELO', 'MEDIDAS', 'PRESENTACION', 'UNIDADES', 'CAJA', 'IVA', 'SIN', 'CON',
 'MINORISTA', 'INDICE', 'MATERIAL', 'COD_ARTIC'].forEach(function (x) { LP_HDR[x] = true; });

function lpSinTildes(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
}

var LP_FRAG = /^[0-9.,]+$/;
var LP_NUMTOK = /^[0-9][0-9.,]*$/;
var LP_CUR = /^(\$|USD|U\$S|US\$)$/;
var LP_CURNUM = /^(?:\$|USD|U\$S|US\$)\s*([0-9][0-9.,]*)$/;

/**
 * Un elemento de texto de pdf.js puede traer varias palabras juntas. Se parte
 * por espacios y se reparte el ancho del elemento entre los caracteres: las
 * franjas de columna son anchas, asi que la aproximacion alcanza. Tomando los
 * elementos enteros, una linea que viene en un solo elemento rompe todas las
 * franjas.
 */
function lpPalabrasDeItems(items) {
  var out = [], k, it, s, x, y, w, n, porChar, i, j;
  for (k = 0; k < items.length; k++) {
    it = items[k];
    s = (it && typeof it.str === 'string') ? it.str : '';
    if (!s.trim()) continue;
    x = Number((it.transform && it.transform[4]) || 0);
    y = Number((it.transform && it.transform[5]) || 0);
    w = Number(it.width || 0);
    n = s.length;
    porChar = (n > 0 && w > 0) ? w / n : 0;
    i = 0;
    while (i < n) {
      if (s[i] === ' ') { i++; continue; }
      j = i;
      while (j < n && s[j] !== ' ') j++;
      out.push({ text: s.slice(i, j), x0: x + i * porChar, x1: x + j * porChar, y: y });
      i = j;
    }
  }
  return out;
}

/** agrupa por renglon: la misma linea de base, con tolerancia */
function lpRenglones(pal, tol) {
  var ord = pal.slice().sort(function (a, b) { return (b.y - a.y) || (a.x0 - b.x0); });
  var lineas = [], actual = [], yRef = Number.NaN, i, p;
  for (i = 0; i < ord.length; i++) {
    p = ord[i];
    if (isNaN(yRef) || Math.abs(p.y - yRef) <= tol) {
      if (isNaN(yRef)) yRef = p.y;
      actual.push(p);
    } else { lineas.push(actual); actual = [p]; yRef = p.y; }
  }
  if (actual.length) lineas.push(actual);
  return lineas.map(function (l) {
    return l.sort(function (a, b) { return a.x0 - b.x0; });
  });
}

function lpEnFranja(ln, r) {
  if (!r) return '';
  return ln.filter(function (w) { return w.x0 >= r[0] && w.x0 < r[1]; })
           .map(function (w) { return w.text; }).join('');
}
function lpTextoFranja(ln, r) {
  if (!r) return '';
  return ln.filter(function (w) { return w.x0 >= r[0] && w.x0 < r[1]; })
           .map(function (w) { return w.text; }).join(' ').trim();
}

/* EL SALTO DE COLUMNA, EN PUNTOS. Una sola vez, porque ya estaba escrito
   adentro de lpPrecioDeLinea y un numero en dos lugares se separa. */
var LP_SALTO = 6;

/** EL CODIGO: LOS FRAGMENTOS PEGADOS, Y SE CORTA EN EL SALTO DE COLUMNA.
    14/11/2026 — la cagada que se veia en pantalla: el codigo de ICU salia
    "14001-31Set", con la primera palabra de la descripcion pegada.

    Medido sobre "Lista III NOVIEMBRE 2026 dissan icu medical.pdf":
      Codigo       x 57,2 -> 83,1
      Descripcion  x 89,9 -> ...
    y la franja del codigo estaba configurada [0, 90]. La descripcion entraba
    por UN DECIMO DE PUNTO. Mover el 90 a 86 tapa este archivo y nada mas: la
    proxima lista que mida 89,99 vuelve a romper, y es la lista fija de
    calidades del 14/10 en version numerica.

    La regla de verdad ya estaba escrita en este archivo, en el lector del
    PRECIO: cortar cuando el hueco con el fragmento anterior pasa de 6 puntos,
    que ahi esta comentado como "salto de columna".
    Un codigo es UNA cosa; sus fragmentos vienen pegados -pdf.js
    parte una cadena en varios items, pero sin hueco-. Entre el codigo y la
    descripcion hay un hueco de verdad: 89,9 - 83,1 = 6,8 puntos. Asi que se
    corta en el primer hueco mayor que LP_SALTO, con el mismo numero que el
    precio, y el ancho de la franja deja de ser critico al decimo.

    Y NO alcanza con juntar con espacio en vez de pegar: lpLeerPdf hace
    `.replace(/\s+/g,'')` dos renglones mas abajo y lo volveria a pegar. */
function lpCodigoDeLinea(ln, r) {
  if (!r) return '';
  var dentro = ln.filter(function (w) { return w.x0 >= r[0] && w.x0 < r[1]; });
  var piezas = [], prev = null, i;
  for (i = 0; i < dentro.length; i++) {
    if (prev !== null && (dentro[i].x0 - prev) > LP_SALTO) break;
    piezas.push(dentro[i].text);
    prev = dentro[i].x1;
  }
  return piezas.join('');
}

/** EL BORDE DE LA DESCRIPCION SE MIDE DE LA PAGINA, NO SE CONFIGURA.
    14/11/2026 — y esto es lo unico que cierra el caso de ICU.

    Medido sobre los 42 renglones de la lista de ICU:
      el codigo MAS ANCHO termina en x 86,4  (LAT-MC33054)
      la descripcion arranca SIEMPRE en x 89,9  (los 42, sin una excepcion)
      el hueco mas chico entre los dos: 3,5 puntos
    O sea: ni la franja [0,90] alcanza -la descripcion entra por un decimo-,
    ni el umbral de 6 puntos del salto de columna -hay huecos de 3,5-, ni
    mover el 90 a 88 seria mas que un parche medido para ESTE archivo.

    Lo que SI es estructura, y se ve en los 42 renglones: la columna de la
    descripcion tiene UN borde izquierdo y es siempre el mismo. Eso se mide:
    por renglon se vota donde arranca la columna siguiente, y gana el mas
    votado. En ICU gana 89,9 por paliza; los pocos renglones raros (el que no
    tiene descripcion vota por la columna del precio) quedan en minoria.

    SOLO VOTA EL FRAGMENTO QUE ARRANCA ADENTRO Y TERMINA AFUERA. 08/12/2026
    Hasta hoy se votaba el x0 del SEGUNDO fragmento, con la sola condicion
    de que el hueco pasara de 1 punto, "porque un codigo partido viene sin
    hueco". Eso es verdad en ICU y es FALSO cuando el codigo lleva un
    espacio adentro. Medido sobre la lista de GAVAMAX de julio 2026:

      CA           x  48,8 ->  59,2
      2605         x  64,4 ->  85,1   hueco  5,2   <- ADENTRO del codigo
      Prolongador  x 110,7 -> 158,6   hueco 25,6   <- la otra columna

    El votador tomaba el 5,2, elegia 64,0 como borde y la franja configurada
    [0,110] se angostaba a [0,63.5]: el codigo salia "CA" a secas. En la
    lista entera eran 27 renglones "CA" y 9 "AD" — 54 de 79 no entraban al
    archivo, y DISSAN lo pidio como "quitarle el espacio al codigo".

    DOS REGLAS QUE PROBE Y NO SIRVEN, PORQUE LAS MEDI:
      · el tamaño del hueco no separa los casos: en ICU la descripcion
        arranca a 3,5 puntos del codigo y aca el espacio del codigo mide
        5,2. Se superponen.
      · "el hueco MAS GRANDE" tampoco: en ICU la franja [0,90] corta la
        descripcion al medio, asi que adentro quedan el codigo y la primera
        palabra, y el hueco ENTRE dos palabras de la descripcion (4,6) le
        gana al hueco codigo-descripcion (3,5). La puerta 17 me corto el
        push con esa version y tenia razon.

    LO QUE SI LOS SEPARA, Y ES GEOMETRIA PURA: un fragmento que ARRANCA
    adentro de la franja y TERMINA afuera no puede ser parte del codigo —
    es la columna siguiente, desbordando una franja configurada que se
    quedo corta por poco. En ICU "Extension" arranca en 89,9 (adentro de
    [0,90] por un decimo) y termina pasado el 90: vota, y gana 89,5. En
    GAVAMAX "2605" arranca en 64,4 y termina en 85,1, los dos adentro de
    [0,110]: NO vota, no hay borde medido, y rige lo configurado.

    LO QUE ESTA REGLA NO PUEDE VER, Y SE DECLARA: si el codigo mismo
    desbordara la franja (su segundo fragmento arrancando adentro y
    terminando afuera) votaria mal y angostaria de mas. No pasa en ninguna
    de las listas medidas; si apareciera, se ve como el defecto del 14/11.

    CONSERVADOR A PROPOSITO: el borde medido sólo puede ANGOSTAR la franja
    del codigo, nunca ensancharla, y hace falta que lo voten al menos 5
    renglones y un cuarto de los que votaron. Si la pagina no tiene un borde
    claro, no se toca nada y rige lo configurado — las 10 listas que hoy se
    leen bien no cambian de comportamiento por esto. */
function lpBordeDescripcion(lns, r) {
  if (!r) return null;
  var votos = {}, votantes = 0, i, j, ln, b;
  for (i = 0; i < lns.length; i++) {
    ln = lns[i];
    if (ln.length < 2) continue;
    if (ln[0].x0 < r[0] || ln[0].x0 >= r[1]) continue;   /* no arranca con codigo */
    for (j = 1; j < ln.length; j++) {
      if (ln[j].x0 >= r[1]) break;                       /* ya arranca afuera: no es el borde */
      if (ln[j].x1 <= r[1]) continue;                    /* entra entero: parte del codigo */
      if ((ln[j].x0 - ln[j - 1].x1) <= 1) break;         /* pegado al anterior: codigo partido */
      b = Math.floor(ln[j].x0 * 2) / 2;                  /* al medio punto, PARA ABAJO */
      votos[b] = (votos[b] || 0) + 1;
      votantes++;
      break;
    }
  }
  var mejor = null, mejorN = 0, k;
  for (k in votos) if (votos[k] > mejorN) { mejorN = votos[k]; mejor = Number(k); }
  if (mejor === null || mejorN < 5 || mejorN < votantes * 0.25) return null;
  return mejor;
}

/** el precio: anclado al signo de moneda, o por franja de x */
/* LAS UNIDADES POR CAJA CUANDO EL PROVEEDOR LAS ESCRIBE EN LA DESCRIPCION Y NO
   EN UNA COLUMNA.                                                 10/12/2026
   GAVAMAX no tiene columna de unidades: lo dice adentro del texto — «Llave de
   tres vias con prolongador 7 cm. (caja por 350 unid.)». Sin esto, CAL3VP y
   CAL3VPO salian al archivo SIN la U.
   UNA SOLA COPIA, porque la usan el camino del PDF y el del OCR, y dos copias
   de la misma cosa se separan con el tiempo (30/10).
   NO SE INVENTA NADA: se lee lo que el documento escribe. Si no lo escribe,
   devuelve null. */
function lpCajaDeTexto(txt) {
  if (!txt) return null;
  var m = String(txt).match(/caja\s*(?:x|por|de)?\s*(\d{1,5})\s*unid/i);
  if (!m) return null;
  var n = parseInt(m[1], 10);
  return n > 0 ? n : null;
}

function lpPrecioDeLinea(ln, pcfg) {
  var modo = (pcfg && pcfg.modo) ? pcfg.modo : 'moneda';
  if (modo === 'rango') {
    var t0 = lpEnFranja(ln, pcfg.x).trim();
    return (t0 && LP_NUMTOK.test(t0)) ? t0 : null;
  }
  var quiero = Number(lpDef(pcfg && pcfg.ocurrencia, 1));
  var vistos = 0, i, k, t, t2, m, piezas, prev;
  for (i = 0; i < ln.length; i++) {
    t = ln[i].text;
    m = LP_CURNUM.exec(t);
    if (m) { vistos++; if (vistos === quiero) return m[1]; continue; }
    if (LP_CUR.test(t)) {
      vistos++;
      piezas = [];
      prev = 0;
      for (k = i + 1; k < ln.length; k++) {
        t2 = ln[k].text;
        if (!LP_FRAG.test(t2)) break;
        if (piezas.length && (ln[k].x0 - prev) > LP_SALTO) break;  /* salto de columna */
        if (!piezas.length && !/[0-9]/.test(t2[0])) break;
        piezas.push(t2); prev = ln[k].x1;
      }
      if (vistos === quiero) return piezas.length ? piezas.join('') : null;
    }
  }
  return null;
}

/* La lectura del PDF, pagina por pagina. Identica a la que corria en la Edge
   Function: mismas franjas, misma tolerancia de y, mismos descartes. */
function lpLeerPdf(buf, cfg, diag) {
  return lpPdfjs().then(function (pdfjs) {
    var tarea = pdfjs.getDocument({
      data: new Uint8Array(buf),
      useSystemFonts: false,
      isEvalSupported: false,
      disableFontFace: true,
      useWorkerFetch: false
    });
    return tarea.promise.then(function (doc) {
      var tol = Number(lpDef(cfg.y_tol, 2));
      var maxcod = Number(lpDef(cfg.max_cod, 22));
      var fmt = String(lpDef(cfg.fmt, 'ar'));
      var codRe = cfg.cod_re ? new RegExp(cfg.cod_re) : null;
      var filas = [], descartes = [], muestra = [];
      var paginas = doc.numPages || 0;
      var p = 0;

      function unaPagina() {
        p++;
        if (p > paginas) {
          return { filas: filas, descartes: descartes, muestra: muestra,
                   paginas: paginas,
                   motor: 'pdf.js ' + (pdfjs.version || '?') + ' · en el navegador' };
        }
        return doc.getPage(p).then(function (page) {
          return page.getTextContent();
        }).then(function (tc) {
          var lns = lpRenglones(lpPalabrasDeItems((tc && tc.items) || []), tol);
          var i, ln, cod, pretxt, precio, caja, ct, c, pctxt, pc, precioCaja;

          /* el borde medido de la descripcion, por pagina: una lista puede
             cambiar de maqueta de una hoja a otra. Sólo angosta la franja
             del codigo, nunca la ensancha. */
          var borde = lpBordeDescripcion(lns, cfg.cod);
          var fCod  = cfg.cod;
          var fDesc = cfg.desc;
          if (borde !== null && cfg.cod) {
            fCod = [cfg.cod[0], Math.min(cfg.cod[1], borde - 0.5)];
            if (!fDesc) fDesc = [Math.min(cfg.cod[1], borde), 320];
          }
          if (!fDesc && cfg.cod) fDesc = [cfg.cod[1], 320];
          if (diag && p <= 4) {
            muestra.push({ pag: p, linea: 'BORDE MEDIDO de la descripcion: '
              + (borde === null ? 'no se pudo medir, rige lo configurado' : borde)
              + ' · franja del codigo usada: [' + fCod[0] + ', ' + fCod[1] + ']'
              + ' · franja de la descripcion: [' + fDesc[0] + ', ' + fDesc[1] + ']' });
          }
          if (diag && p <= 4) {
            lns.slice(0, 14).forEach(function (ln2) {
              muestra.push({ pag: p, linea: ln2.map(function (w) {
                return w.text + '@' + Math.round(w.x0);
              }).join(' | ').substring(0, 220) });
            });
          }
          for (i = 0; i < lns.length; i++) {
            ln = lns[i];
            cod = lpCodigoDeLinea(ln, fCod).trim().replace(/\s+/g, '').replace(/\*+$/, '');
            if (!cod) continue;
            if (LP_HDR[lpSinTildes(cod).toUpperCase().replace(/^[.:]+|[.:]+$/g, '')]) continue;
            if (cod.length > maxcod) continue;
            if (codRe && !codRe.test(cod)) continue;

            pretxt = lpPrecioDeLinea(ln, cfg.precio);
            if (pretxt === null) {
              descartes.push({ cod: cod, pag: p, porque: 'no hay precio en el renglon' });
              continue;
            }
            precio = lpANumero(pretxt, fmt);
            if (precio === null || precio <= 0) {
              descartes.push({ cod: cod, pag: p, porque: 'precio ilegible: ' + pretxt });
              continue;
            }
            caja = null;
            if (cfg.caja) {
              ct = lpEnFranja(ln, cfg.caja).trim();
              if (LP_NUMTOK.test(ct)) {
                c = lpANumero(ct, fmt);
                caja = (c !== null && c > 0) ? c : null;
              }
            }
            /* EL PRECIO DE LA CAJA SE LEE DEL PDF, NO SE CALCULA. 08/12/2026
               =============================================================
               La lista de COLOPLAST publica DOS precios por renglon: el de
               la unidad y el de la caja. Hasta hoy el panel leia solo el
               primero y, para los articulos que Tango compra por bulto,
               ARMABA el de la caja multiplicando por las unidades. Eso lo
               decidi yo el 15/11 y nadie lo pidio: DISSAN abrio el archivo y
               lo primero que vieron fue que los precios no eran los del PDF.
               Medido sobre los 251 renglones: la ocurrencia 2 del precio ES
               la columna de la caja en los 251, y NO es igual a multiplicar
               —120115 publica $50.874,04 y unidad x 30 da $50.874,00; 12035
               publica $202.791,71 y la cuenta da $202.791,90—. O sea que
               calcularlo nunca iba a dar el numero del proveedor.
               Si el proveedor no declara columna de caja, queda en null y se
               declara: no se inventa. */
            precioCaja = null;
            if (cfg.precio_caja) {
              pctxt = lpPrecioDeLinea(ln, cfg.precio_caja);
              if (pctxt !== null) {
                pc = lpANumero(pctxt, fmt);
                precioCaja = (pc !== null && pc > 0) ? pc : null;
              }
            }
            /* LAS UNIDADES POR CAJA, CUANDO EL PROVEEDOR LAS ESCRIBE EN LA
               DESCRIPCION Y NO EN UNA COLUMNA.                 10/12/2026
               GAVAMAX no tiene columna de unidades: lo dice adentro del
               texto — «Llave de tres vías con prolongador 7 cm. (caja por
               350 unid.)». Sin esto, CAL3VP y CAL3VPO salian al archivo SIN
               la U, y la regla de DISSAN es que la llevan: «si la caja tiene
               unidades va el precio de la unidad, y puesto al final la letra
               U» (10/12, y ya el 08/12).
               NO SE INVENTA NADA: se lee lo que el PDF escribe. Si no lo
               escribe, queda en null como antes. */
            var dsc = lpTextoFranja(ln, fDesc) || null;
            if (caja === null) caja = lpCajaDeTexto(dsc);
            filas.push({ cod: cod,
                         descripcion: dsc,
                         precio: precio, precio_caja: precioCaja,
                         caja: caja, pag: p });
          }
          return unaPagina();
        });
      }
      return unaPagina();
    });
  });
}

/* =========================================================================
   LA LISTA QUE LLEGA COMO IMAGEN (O COMO PDF ESCANEADO)
   =========================================================================
   Pedido de DISSAN, textual, 10/12/2026: «Y ESTA VIENDO ARCHIVOS EN PDF,
   EXCEL, TAMBIEN AGREGA SI MANDAN PNG, IMAGENES, ETC.. QUE SEA PARA CUALQUIER
   ARCHIVO». Hasta hoy una imagen se rechazaba con «pedirla en Excel o PDF».

   SE LEE EN EL NAVEGADOR, CON tesseract.js, Y NO CUESTA UN CENTAVO: no pasa
   por la API de ningun modelo. La libreria y los datos del idioma se bajan de
   jsdelivr la primera vez y quedan en el cache del navegador.

   Y LO QUE NO SE NEGOCIA: un precio leido por OCR SALE DECLARADO COMO TAL, en
   un aviso arriba de todo y renglon por renglon. Hoy mismo DISSAN abrio un
   archivo con precios que yo habia calculado y lo primero que vieron fue que
   no eran los del PDF; un numero que puede venir de una letra mal reconocida
   no se entrega en silencio. El que lo sube tiene que saber que eso se
   controla antes.
   ========================================================================= */
var LP_OCR_VER = '5.1.1';
var LP_OCR_JS = 'https://cdn.jsdelivr.net/npm/tesseract.js@' + LP_OCR_VER + '/dist/tesseract.min.js';
var LP_OCR_WORKER = 'https://cdn.jsdelivr.net/npm/tesseract.js@' + LP_OCR_VER + '/dist/worker.min.js';
var LP_OCR_CORE = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0';
var LP_OCR_LANG = 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/spa@1.0.0/4.0.0_best_int';

function lpTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (window.__LP_OCR_CARGA) return window.__LP_OCR_CARGA;
  window.__LP_OCR_CARGA = new Promise(function (ok, mal) {
    var s = document.createElement('script');
    s.src = LP_OCR_JS;
    s.onload = function () {
      if (window.Tesseract) ok(window.Tesseract);
      else mal(new Error('tesseract.js cargo pero no dejo nada'));
    };
    s.onerror = function () { mal(new Error('no se pudo bajar el lector de imagenes (tesseract.js)')); };
    document.head.appendChild(s);
  });
  return window.__LP_OCR_CARGA;
}

/* EL RENGLON DE TEXTO, SIN GEOMETRIA.                            10/12/2026
   El OCR devuelve renglones de texto, no items con coordenadas, asi que las
   franjas de x del camino del PDF no sirven. La regla es la que MEDI contra la
   lista de GAVAMAX de verdad: el codigo es la corrida de tokens de la
   izquierda que NO tienen una minuscula adentro, y el precio es el ultimo
   token numerico. Medido: 'AD 17 P' es AD17P y 'AD 17' a secas es otro
   articulo mas barato; 'AD 4 13' es AD413. Los 61 codigos del archivo
   publicado estan los 61 en esa extraccion.
   El numero se lee en los DOS idiomas con lpANumero (regla del 05/11): la
   misma lista trae 1.538,96 y 0.25. */
function lpLeerLineas(lineas, cfg) {
  var fmt = String(lpDef(cfg && cfg.fmt, 'ar'));
  var quiero = Number(lpDef(cfg && cfg.precio && cfg.precio.ocurrencia, 1));
  var quieroCaja = (cfg && cfg.precio_caja && cfg.precio_caja.ocurrencia)
    ? Number(cfg.precio_caja.ocurrencia) : null;
  var codRe = (cfg && cfg.cod_re) ? new RegExp(cfg.cod_re) : null;
  var maxcod = Number(lpDef(cfg && cfg.max_cod, 22));
  var filas = [], descartes = [], muestra = [];
  var i, j, ln, tk, nums, cod, desc, pos, v, precio, precioCaja;

  /* UN TOKEN DE PLATA SE DISTINGUE DE UN PEDAZO DE CODIGO POR LOS DOS DECIMALES
     O POR EL SIGNO, NO POR SER UN NUMERO. 'AD 17 P 3.264,66' tiene CUATRO
     tokens sin minusculas y el codigo son los tres primeros: si cortara en el
     primer numero, el codigo quedaria en «AD» y AD17P se confundiria con AD17,
     que es otro articulo mas barato. Medido contra la lista de GAVAMAX. */
  /* Y UN NUMERO SEGUIDO DE UNA UNIDAD DE MEDIDA NO ES PLATA.      10/12/2026
     Medido sobre la lista de GAVAMAX: «CA 2605 Prolongador calibre 2,6 mm x
     0.50 mts de largo (caja x 500 unid.).LIBRE DE LATEX 1.138,24». El 0.50 son
     metros y tiene la misma forma que un precio: sin esto, el parser leia
     $0,50 en 15 renglones. Y no se puede resolver tomando "el ultimo numero"
     nomas, porque COLOPLAST publica CUATRO precios por renglon y el que va es
     el primero. Lo que SI es mecanico es que a un precio no le sigue «mts». */
  var LP_UNIDAD = /^(mts?|m|cms?|mm|mls?|cc|lts?|grs?|kg|un|uni|unid|unidades?)\b\.?$/i;
  var esPlata = function (t, sig) {
    if (sig && LP_UNIDAD.test(sig)) return false;
    return /^(\$|USD|U\$S|US\$)/.test(t) || /[.,]\d{2}$/.test(t);
  };
  /* EL SIGNO SE SACA ANTES DE LEER EL NUMERO. lpANumero('$4.541,42') devuelve
     NULL —el signo le deja un Number('$4541.42') = NaN— y en el camino del PDF
     eso no pasa porque pdf.js trae el «$» como un item aparte. Sin esto, la
     lista de COLOPLAST leia 0 renglones de 251. */
  var sinSigno = function (t) { return String(t).replace(/^(\$|USD|U\$S|US\$)\s*/, ''); };

  for (i = 0; i < lineas.length; i++) {
    ln = String(lineas[i] || '').replace(/\s+/g, ' ').trim();
    if (!ln) continue;
    if (muestra.length < 12) muestra.push(ln);
    tk = ln.split(' ');
    /* EL CODIGO: los tokens de la izquierda sin minusculas y que no son plata,
       y nunca el ultimo token, que es el precio.
       DOS LISTAS DE VERDAD, Y SON AMBIGUAS ENTRE SI SIN GEOMETRIA:
         GAVAMAX    «AD 17 P 3.264,66»            -> el codigo son 3 tokens
         COLOPLAST  «12037 30 Protective ... $..» -> el codigo es 1 y el 30 son
                                                     las unidades por caja
       Las dos tienen la misma forma. Sin una columna que lo diga NO se puede
       resolver, asi que la regla generica toma todos los tokens —medida contra
       GAVAMAX: 78 de 78 codigos y 0 precios distintos— y el proveedor puede
       declarar `ocr: { cod_tokens: 1, unidades_token: 2 }`, que es lo que hace
       falta para COLOPLAST. Lo que NO se hace es adivinar en silencio: el aviso
       de arriba dice que la lista vino como imagen y que hay que controlarla
       renglon por renglon. */
    var nCod = (cfg && cfg.ocr && cfg.ocr.cod_tokens) ? Number(cfg.ocr.cod_tokens) : 0;
    var iUni = (cfg && cfg.ocr && cfg.ocr.unidades_token) ? Number(cfg.ocr.unidades_token) : 0;
    cod = [];
    for (j = 0; j < tk.length - 1; j++) {
      if (nCod && j >= nCod) break;
      if (/[a-z]/.test(tk[j]) || esPlata(tk[j], tk[j + 1])) break;
      cod.push(tk[j]);
    }
    cod = cod.join('');
    if (!cod || cod.length > maxcod || !/[A-Z0-9]/.test(cod)) {
      descartes.push({ linea: ln, porque: 'no arranca con algo que parezca un codigo' });
      continue;
    }
    if (codRe && !codRe.test(cod)) {
      descartes.push({ linea: ln, porque: 'el codigo no cumple cod_re' });
      continue;
    }
    /* los importes, de izquierda a derecha, DESPUES del codigo, para poder
       pedir una ocurrencia como en el camino del PDF */
    nums = [];
    for (j = 0; j < tk.length; j++) {
      if (!esPlata(tk[j], tk[j + 1])) continue;
      v = lpANumero(sinSigno(tk[j]), fmt);
      if (v !== null && v > 0) nums.push({ i: j, v: v });
    }
    if (!nums.length) {   /* ningun token con pinta de plata: el ultimo numerico */
      v = lpANumero(sinSigno(tk[tk.length - 1]), fmt);
      if (v !== null && v > 0) nums.push({ i: tk.length - 1, v: v });
    }
    if (!nums.length) { descartes.push({ linea: ln, porque: 'sin ningun importe' }); continue; }
    pos = (quiero >= 1 && quiero <= nums.length) ? nums[quiero - 1] : nums[nums.length - 1];
    precio = pos.v;
    precioCaja = (quieroCaja && quieroCaja <= nums.length) ? nums[quieroCaja - 1].v : null;
    /* la descripcion: las palabras que hay entre el codigo y el importe tomado */
    desc = tk.slice(0, pos.i).filter(function (t) { return /[a-z]/.test(t); }).join(' ') || null;
    /* LAS UNIDADES POR CAJA: la columna que el proveedor declare, y si no la
       declara, lo que diga la descripcion. Nunca una cuenta. */
    var uc = null;
    if (iUni && tk[iUni - 1] !== undefined && /^\d{1,5}$/.test(tk[iUni - 1])) {
      uc = parseInt(tk[iUni - 1], 10) || null;
    }
    if (uc === null) uc = lpCajaDeTexto(desc);
    filas.push({ cod: cod, descripcion: desc, precio: precio,
                 precio_caja: precioCaja, caja: uc, pag: 1 });
  }
  return { filas: filas, descartes: descartes, muestra: muestra, paginas: 1,
           motor: 'tesseract.js ' + LP_OCR_VER + ' (OCR) · en el navegador', ocr: true };
}

/* La imagen -> texto -> renglones. Y el PDF escaneado pasa por aca tambien,
   dibujado pagina por pagina con pdf.js, que ya esta cargado. */
function lpOcrDeImagenes(fuentes, avisar) {
  return lpTesseract().then(function (T) {
    return T.createWorker('spa', 1, {
      workerPath: LP_OCR_WORKER, corePath: LP_OCR_CORE, langPath: LP_OCR_LANG,
      logger: function (m) {
        if (avisar && m && m.status) avisar(m.status + (m.progress ? ' ' + Math.round(m.progress * 100) + '%' : ''));
      }
    }).then(function (w) {
      var textos = [], k = 0;
      function una() {
        if (k >= fuentes.length) {
          return w.terminate().then(function () { return textos; },
                                    function () { return textos; });
        }
        var f = fuentes[k++];
        if (avisar) avisar('leyendo la imagen ' + k + ' de ' + fuentes.length);
        return w.recognize(f).then(function (r) {
          textos.push((r && r.data && r.data.text) || '');
          return una();
        });
      }
      return una();
    });
  });
}

function lpLeerImagen(prov, f, cfg, diag) {
  var t0 = Date.now();
  return lpOcrDeImagenes([f], function (t) { lpCargando(true, t); })
    .then(function (textos) {
      var lineas = textos.join('\n').split('\n');
      var leido = lpLeerLineas(lineas, cfg);
      var r = lpArmarLectura(prov, f.name, leido, Date.now() - t0, cfg, diag === true);
      return r;
    });
}

/* ---- la regla de costeo del laboratorio, y la respuesta ----
   Es la MISMA que arma la Edge Function, con los mismos textos, para que la
   pantalla diga lo mismo venga la lista en PDF o en Excel. El Excel la sigue
   armando el servidor; esta copia es la del camino del PDF. */
function lpArmarLectura(prov, nombre, leido, ms, cfg, diag) {
  var factor = (prov.factor === null || prov.factor === undefined) ? 1 : Number(prov.factor);
  var moneda = String(prov.moneda || 'ARS').toUpperCase();
  var avisos = [];

  /* UN PRECIO LEIDO POR OCR SALE DECLARADO, ARRIBA DE TODO.      10/12/2026
     Hoy DISSAN abrio un archivo con precios que yo habia calculado y lo primero
     que vieron fue que no eran los del PDF. Un numero que puede venir de una
     letra mal reconocida no se entrega en silencio: el que lo sube tiene que
     saber que esto se controla renglon por renglon antes de subirlo a Tango. */
  if (leido && leido.ocr) {
    var nl = (leido.filas || []).length, nd = (leido.descartes || []).length;
    avisos.push('ESTA LISTA VINO COMO IMAGEN y los precios los leyo un OCR en el ' +
                'navegador, no salen de un archivo con texto. CONTROLAR RENGLON POR ' +
                'RENGLON abajo, en «Renglon por renglon, como salio del archivo», ' +
                'antes de subirlo a Tango: un digito mal reconocido se lee como un ' +
                'precio. De la imagen salieron ' + nl + ' renglones y quedaron ' + nd +
                ' lineas afuera. MEDIDO el 10/12 sobre dos listas de verdad: en la de ' +
                'COLOPLAST el OCR acerto los 251 precios de los 251 renglones, y en la ' +
                'de GAVAMAX —que tiene el codigo y el precio adentro de celdas ' +
                'sombreadas— leyo mal el codigo y el precio en casi todos. O sea que ' +
                'depende de como este armada la lista. Si se puede, pedirla en Excel o ' +
                'PDF con texto, que se leen exactos.');
  }

  if (prov.tipo_regla === 'pendiente') {
    avisos.push('La regla de costeo de ' + prov.proveedor + ' esta PENDIENTE de definir: ' +
                'el costo va igual al precio de lista, sin descuento.');
  }
  if (prov.tipo_regla === 'descuento_variable') {
    avisos.push(prov.proveedor + ': el descuento es por pago anticipado, no por renglon. ' +
                'El costo va al precio de la columna, sin descuento.');
  }
  if (prov.tipo_regla === 'dolar') {
    avisos.push('La lista esta en dolares y NO se convierte: el precio viaja en US$ y la ' +
                'columna Moneda dice DOLAR. No se inventa una cotizacion.');
  }
  if (prov.tipo_regla === 'columna') {
    avisos.push('El costo sale de la columna "' + lpDef(cfg.titulo_precio, '(sin titulo)') +
                '" de la lista.');
  }
  if (!prov.codigo_lista) {
    avisos.push(prov.proveedor + ' no tiene lista de precios de compra en Tango (cpa43): ' +
                'la columna Cod. Lista va vacia.');
  }

  var filas = leido.filas.map(function (f) {
    return {
      cod_proveedor: f.cod,
      descripcion: f.descripcion,
      precio_lista: f.precio,
      moneda: moneda === 'USD' ? 'USD' : 'ARS',
      unidades_caja: f.caja,
      /* el precio de la caja TAL COMO LO PUBLICA EL PROVEEDOR.   08/12/2026
         Viaja al armado para que el renglon del articulo por bulto lleve ese
         numero y no una cuenta mia. Si el proveedor no publica esa columna
         va en null, y el armado lo declara en vez de inventarlo. */
      precio_caja: (f.precio_caja === null || f.precio_caja === undefined)
        ? null : f.precio_caja,
      /* DOS DECIMALES, NO CUATRO.                             10/12/2026
         Un precio tiene dos decimales. Con cuatro, Excel lo muestra
         «4.867,0100» y DISSAN lo lee como otro numero — ademas de que la
         pantalla mostraba 2 y el archivo llevaba 4, o sea que no decian lo
         mismo. El armado de la base ya redondea a 2; esto es el otro lado. */
      costo_calculado: (f.precio === null || f.precio === undefined)
        ? null : Math.round(f.precio * factor * 100) / 100
    };
  });

  var conPrecio = filas.filter(function (f) {
    return f.precio_lista !== null && f.precio_lista > 0;
  }).length;
  var conCaja = filas.filter(function (f) { return f.unidades_caja !== null; }).length;
  if (conPrecio < filas.length) {
    avisos.push((filas.length - conPrecio) +
                ' renglones de la lista no traen precio y no van a entrar.');
  }
  if (!filas.length) {
    avisos.push('No se leyo ningun renglon. Si el laboratorio cambio el formato de la lista, ' +
                'hay que medir de nuevo las franjas de lectura antes de cargarla.');
  }

  var resp = {
    ok: filas.length > 0,
    proveedor: prov.proveedor,
    proveedor_id: Number(prov.id),
    archivo: nombre,
    regla: { tipo: prov.tipo_regla, factor: factor, texto: prov.regla, moneda: moneda },
    lectura: {
      motor: leido.motor, tipo: 'pdf',
      paginas: leido.paginas || null, hojas: null,
      filas_leidas: filas.length, con_precio: conPrecio,
      con_unidades_caja: conCaja, descartes: leido.descartes.length
    },
    avisos: avisos,
    filas: filas,
    ms: ms
  };
  if (diag) resp.diag = { muestra: leido.muestra, descartes: leido.descartes.slice(0, 20) };
  return resp;
}

var LP_IMAGEN = /\.(jpe?g|png|gif|bmp|webp|tiff?|heic)$/i;

/* Decide el camino: PDF en el navegador, todo lo demas en la Edge Function.
   Los rechazos del camino del PDF dicen lo mismo que decia el servidor. */
function lpLeer(prov, f, diag) {
  var nombre = f.name;
  var esPdf = /\.pdf$/i.test(nombre) && !LP_IMAGEN.test(nombre);

  /* LA LISTA QUE LLEGA COMO IMAGEN SE LEE, NO SE RECHAZA.         10/12/2026
     Pedido de DISSAN: «TAMBIEN AGREGA SI MANDAN PNG, IMAGENES, ETC.. QUE SEA
     PARA CUALQUIER ARCHIVO». Antes caia al camino de la Edge Function y volvia
     rechazada. Se lee con OCR en el navegador, gratis, y SALE DECLARADO. */
  if (LP_IMAGEN.test(nombre)) {
    var cfgI = (prov.lectura && prov.lectura.pdf)
      ? Object.assign({ tipo: 'pdf' }, prov.lectura.pdf)
      : (prov.lectura && prov.lectura.tipo === 'pdf') ? prov.lectura
      : { tipo: 'pdf', fmt: 'ar', precio: { modo: 'moneda', ocurrencia: 1 } };
    return lpLeerImagen(prov, f, cfgI, diag).catch(function (e) {
      return { ok: false, filas: [], proveedor: prov.proveedor, archivo: nombre,
               avisos: ['La lista vino como imagen y no se pudo leer: ' + e.message +
                        '. Si se puede, pedirla en Excel o PDF, que se leen exactos.'] };
    });
  }

  if (!esPdf) {
    return f.arrayBuffer().then(function (buf) {
      return LP_FN('listas', {
        proveedor_id: Number(prov.id),
        nombre_archivo: nombre,
        archivo_base64: lpBase64(buf),
        diag: diag === true
      });
    });
  }

  var cfg = prov.lectura || {};
  var fuera = function (texto) {
    return Promise.resolve({ ok: false, filas: [], proveedor: prov.proveedor,
                             archivo: nombre, avisos: [texto] });
  };
  if (cfg.tipo === 'imagen') {
    return fuera('La lista viene como imagen. Pedirla en Excel o PDF.');
  }

  /* EL TIPO LO DICE EL ARCHIVO, NO LA CONFIGURACION (30/10/2026).
     Antes, si el proveedor estaba cargado como 'excel' y mandaba un PDF, esto lo
     rechazaba con "manda la lista en EXCEL y este archivo es PDF". Un laboratorio
     cambia de formato sin avisarle a nadie: no se rechaza, se lee y se declara
     COMO se leyo. Espejo de lo que hace la Edge Function con el Excel. */
  var cfgUsada = null, aviso = null;
  if (cfg.tipo === 'pdf') cfgUsada = cfg;
  else if (cfg.pdf)       cfgUsada = Object.assign({ tipo: 'pdf' }, cfg.pdf);
  else {
    cfgUsada = { tipo: 'pdf', fmt: 'ar', cod: [0, 110],
                 precio: { modo: 'moneda', ocurrencia: 1 } };
    aviso = prov.proveedor + ' no tiene cargada la lectura de PDF' +
            (cfg.tipo ? ' (tiene la de ' + String(cfg.tipo).toUpperCase() + ')' : '') +
            '. Un PDF no se describe solo, asi que se leyo con la lectura generica: ' +
            'el codigo al principio del renglon y el primer importe como precio. ' +
            'Controlar los renglones antes de subirlos.';
  }

  var t0 = Date.now();
  return f.arrayBuffer().then(function (buf) {
    return lpLeerPdf(buf, cfgUsada, diag === true);
  }).then(function (leido) {
    var r = lpArmarLectura(prov, nombre, leido, Date.now() - t0, cfgUsada, diag === true);
    /* El aviso de COMO se leyo va primero, arriba de todo. */
    if (aviso) r.avisos = [aviso].concat(r.avisos || []);
    return r;
  });
}

function lpCargando(si, texto) {
  var c = $('lpCargando');
  if (!c) return;
  c.hidden = !si;
  if (texto) $('lpCargandoTxt').textContent = texto;
  $('lpProcesar').disabled = !!si;
  $('lpProcesar').textContent = si ? 'Procesando…' : 'Procesar la lista';
}

/* ---------- el selector de proveedor ---------- */

function lpPintarRegla() {
  var caja = $('lpRegla');
  var p = LP_PROV.filter(function (x) { return String(x.id) === $('lpProv').value; })[0];
  if (!p) { caja.hidden = true; caja.innerHTML = ''; return; }
  /* la fecha del campo arranca con la del proveedor, para que el que sube la
     lista vea CUAL es y la cambie por la del PDF en vez de tener que
     acordarse de que existe. Vacia si el proveedor no tiene ninguna, que es
     el caso de SULAN y BECTON DICKINSON.                      15/11/2026 */
  var fd = $('lpDesde');
  if (fd) fd.value = p.vigencia ? String(p.vigencia).slice(0, 10) : '';
  var fh = $('lpHasta');
  if (fh) fh.value = '';

  var partes = [];
  partes.push('<b>' + esc(p.proveedor) + '</b>');
  partes.push('CUIT ' + (p.cuit ? esc(p.cuit) : '<b>sin CUIT en cpa01</b>'));
  partes.push('Cód. Lista ' + (p.codigo_lista
    ? esc(p.codigo_lista) + (p.desc_lista ? ' · ' + esc(p.desc_lista) : '')
    : '<b>no tiene lista en Tango</b>'));
  partes.push('Moneda ' + (String(p.moneda).toUpperCase() === 'USD' ? 'DOLAR' : 'PESOS'));
  partes.push('Vigencia ' + (p.vigencia ? esc(lpFechaCorta(p.vigencia)) : '<b>sin fecha</b>'));
  var h = partes.join(' &nbsp;·&nbsp; ');
  h += '<br>Regla: ' + esc(p.regla || '(sin regla cargada)');
  if (p.factor !== null && p.factor !== undefined && Number(p.factor) !== 1) {
    h += ' &nbsp;→&nbsp; precio de lista × <b>' + esc(String(p.factor)) + '</b>';
  }
  if (!p.se_puede_leer) {
    h += '<br><b>Esta lista no se puede leer todavía</b>: '
      + esc((p.lectura && p.lectura.nota) || 'falta la configuración de lectura del laboratorio')
      + '.';
  } else {
    /* 31/10/2026 — DECIA "Se espera un PDF" Y DESPUES LEIA EL EXCEL SIN
       CHISTAR. Desde el 30/10 la pantalla toma los dos formatos: el que
       tiene lectura cargada se lee con ella, y el que no, Excel se reconoce
       solo por los titulos y PDF cae a la lectura generica. El rotulo decia
       otra cosa, que es justo el cartel que mando al usuario a pensar que
       su archivo no servia. Ahora dice lo que la pantalla HACE. */
    var hayPdf   = (p.lectura.tipo === 'pdf')   || !!p.lectura.pdf;
    var hayExcel = (p.lectura.tipo === 'excel') || !!p.lectura.excel;
    var cargadas = (hayPdf && hayExcel) ? 'PDF y Excel'
                 : hayPdf ? 'PDF' : hayExcel ? 'Excel' : '(ninguna)';
    h += '<br>Se puede subir el <b>PDF</b> o el <b>Excel</b>, indistinto. '
      + 'Lectura cargada del laboratorio: <b>' + cargadas + '</b>.';
    if (!(hayPdf && hayExcel)) {
      h += ' El otro formato igual se lee: el Excel se reconoce solo por los '
        + 'titulos de las columnas y el PDF cae a la lectura generica. '
        + 'La pantalla avisa cual se uso.';
    }
  }
  caja.innerHTML = h;
  caja.hidden = false;
}

function lpFechaCorta(iso) {
  var s = String(iso || '');
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.substring(8, 10) + '/' + s.substring(5, 7) + '/' + s.substring(0, 4);
  }
  return s;
}

function lpCargarProveedores() {
  return rpcTodo('api_listas_proveedores', {}).then(function (r) {
    LP_PROV = r.data || [];
    /* DOS FILAS CON EL MISMO NOMBRE NO SON UN DUPLICADO.      29/10/2026
       JOHNSON & JOHNSON tiene DOS listas: la de Distribuidores (lista L025
       de Tango, columna "Precio EA Julio Distribuidor") y la de Payers (sin
       lista en Tango, columna "Precio Payer Julio"). El desplegable las
       mostraba con el MISMO texto, asi que no habia forma de saber cual se
       estaba eligiendo, y elegir la equivocada da precios que no son los de
       esa lista. Cuando un nombre se repite se agrega lo que las diferencia:
       el titulo de la columna de precio, que es lo que de verdad las separa.
       Y la falta de lista de Tango SE ESCRIBE: una ausencia no se ve. */
    var veces = {};
    LP_PROV.forEach(function (p) { veces[p.proveedor] = (veces[p.proveedor] || 0) + 1; });
    var s = $('lpProv');
    s.innerHTML = '<option value="">Elegí el proveedor…</option>'
      + LP_PROV.map(function (p) {
          var t = p.proveedor;
          if (veces[p.proveedor] > 1) {
            var cual = (p.lectura && (p.lectura.titulo_precio || p.lectura.hoja))
                       || p.archivo || ('id ' + p.id);
            t += ' — ' + String(cual).replace(/\.(xlsx|xlsm|xls|pdf)$/i, '');
          }
          t += ' · ' + (p.codigo_lista ? p.codigo_lista : 'sin lista en Tango');
          if (!p.se_puede_leer) t += ' (no se puede leer)';
          return '<option value="' + p.id + '">' + esc(t) + '</option>';
        }).join('');
    s.addEventListener('change', lpPintarRegla);
  });
}

/* ---------- procesar ---------- */

function lpProcesar() {
  var provId = Number($('lpProv').value || 0);
  var f = $('lpArch').files && $('lpArch').files[0];
  LP_LEIDO = null; LP_ARMADO = null;
  if (!provId) return lpError('Elegí el proveedor antes de procesar.');
  if (!f) return lpError('Elegí el archivo de la lista.');
  var prov = LP_PROV.filter(function (x) { return Number(x.id) === provId; })[0];
  if (!prov) return lpError('No existe el proveedor ' + provId + '.');

  lpCargando(true, 'Leyendo ' + f.name + '…');
  $('cuerpo').innerHTML = '';

  lpLeer(prov, f).then(function (leido) {
    LP_LEIDO = leido;
    if (!leido.ok) { lpCargando(false); return lpError(null, leido); }
    lpCargando(true, 'Ligando ' + leido.lectura.filas_leidas + ' renglones con los artículos de Tango…');
    /* api_listas_armar_v2, NO la v1.                             15/11/2026
       La v1 mandaba SIEMPRE el precio por unidad. Medido contra cpa44 —el
       precio que Tango ya tiene cargado para esa lista— 15 de los 241
       renglones de COLOPLAST viajaban 10, 20, 30, 45 o 54 veces mas chicos.
       La v1 queda viva y sin tocar; todo arreglo va a la v2. */
    /* LAS DOS FECHAS VAN SIEMPRE, aunque esten vacias.          15/11/2026
       Con cuatro argumentos la llamada no puede volverse ambigua: el 16/11
       dejar una version con DEFAULT al lado de la vieja rompio la pantalla con
       "function cotiza.armar_v2(bigint, jsonb) is not unique". Vacio = null, y
       la funcion cae en la vigencia del proveedor y en el 31 de diciembre. */
    return rpc('api_listas_armar_v2', { p_lista_id: provId, p_filas: leido.filas,
                 p_desde: $('lpDesde').value || null,
                 p_hasta: $('lpHasta').value || null })
      .then(function (r) {
        LP_ARMADO = r.data;
        LP_ARMADO._ms = r.ms;
        lpCargando(false);
        lpPintar();
      });
  }).catch(function (e) {
    lpCargando(false);
    lpError('No se pudo procesar la lista: ' + (e.message || e));
  });
}

function lpError(texto, leido) {
  var h = '<div class="lp-aviso"><b>No se pudo seguir.</b>';
  if (texto) h += ' ' + esc(texto);
  if (leido && leido.avisos && leido.avisos.length) {
    h += '<ul>' + leido.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>';
  }
  h += '</div>';
  $('cuerpo').innerHTML = h;
}

/* ---------- la pantalla del resultado ----------
   El ultimo renglon de esta funcion es el que ESCRIBE. Una pintar() que corre y
   no escribe no da error en la consola y parece que anda: paso el 21/10 con la
   pantalla de Cartera. */
function lpPintar() {
  var a = LP_ARMADO, l = LP_LEIDO;
  if (!a || !a.ok) return lpError((a && a.error) || 'la base no devolvió el armado');

  var res = a.resumen || {}, lista = a.lista || {}, lec = l.lectura || {};
  var h = [];

  h.push('<div class="lp-sec">Lo que se leyó de la lista</div>');
  h.push('<div class="lp-sec-pie">' + esc(l.archivo) + ' · ' + esc(lista.proveedor)
    + ' · leída con ' + esc(lec.motor)
    + (lec.paginas ? ' · ' + lec.paginas + ' páginas' : '')
    + (lec.hojas ? ' · hoja ' + esc([].concat(lec.hojas).join(', ')) : '')
    + ' · ' + num(l.ms) + ' ms de lectura y ' + num(a._ms) + ' ms de la base</div>');

  h.push('<div class="lp-tarjetas">');
  h.push(lpT(num(res.leidas), 'renglones leídos'));
  h.push(lpT(num(res.entran), 'entran al archivo', 'lp-bien'));
  h.push(lpT(num(res.afuera), 'quedan afuera', Number(res.afuera) ? 'lp-mal' : ''));
  /* FILAS LEIDAS Y FILAS DEL ARCHIVO DEJARON DE SER EL MISMO NUMERO. 08/12
     Desde los gemelos por unidad, un renglon del PDF puede generar DOS filas.
     Si la tarjeta siguiera diciendo solo "entran", el que compara el archivo
     con la pantalla veria 261 contra 246 y pensaria que algo se duplico. */
  h.push(lpT(num(res.en_el_archivo), 'filas en el archivo',
             Number(res.en_el_archivo) > Number(res.entran) ? 'lp-bien' : ''));
  h.push(lpT(num(res.gemelos_por_unidad), 'de ellas, por unidad'));
  h.push(lpT(num(lec.con_unidades_caja), 'con unidades por caja'));
  h.push(lpT(esc(lista.codigo_lista || '—'), 'cód. lista de Tango'));
  h.push(lpT(esc(lista.vigencia), 'vigencia desde'));
  h.push('</div>');

  /* RENGLON POR RENGLON, COMO SALIO DEL ARCHIVO.                 16/11/2026
     =====================================================================
     El usuario miraba ESTO para darse cuenta de como se habia leido cada
     codigo, y podia bajarlo en Excel y en PDF. Hoy abrio ICU y no estaba, y
     me reclamo que se lo habia sacado.

     NO SE LO SAQUE, Y LA RAZON ES PEOR QUE SI SE LO HUBIERA SACADO: lo que el
     miraba era la tabla de «lo que queda afuera». Hasta el 14/11 el codigo de
     ICU se leia mal del PDF —salia `14001-31Set`, con la primera palabra de la
     descripcion pegada—, esos renglones no enganchaban con Tango y caian
     TODOS ahi. Esa tabla tenia renglones, y por eso tenia sus botones. Arregle
     la lectura y ahora ICU entra 42 de 42: la tabla quedo vacia y los botones
     se fueron con ella.

     O sea que la unica forma que tenia de mirar como cargaba cada codigo
     DEPENDIA DE QUE ALGO ESTUVIERA ROTO. Eso no es una pantalla: es una
     casualidad. Mirar lo que se leyo tiene que poder hacerse SIEMPRE, entre o
     no entre el renglon, y poder bajarse.

     Esta tabla NO lleva data-bajar="1" —a diferencia de la del archivo para
     Tango, que lo tiene desde el primer dia porque su Excel generico lleva
     titulo y filtros arriba y Tango no lo leeria—. Aca eso no importa: esto
     es para MIRAR, no para importar. Asi que bajar.js le pone sus botones de
     Excel y PDF, y filas.js su paginado, sin que haya que tocarlos. */
  {
    var leidas = l.filas || [];
    /* el por que de cada uno que no entra, indexado por su codigo: asi cada
       renglon leido dice por si mismo si entro o no, sin mandar al que mira a
       cruzar dos tablas. */
    var porQue = {};
    (a.avisos || []).forEach(function (x) {
      if (x && x.cod_proveedor !== null && x.cod_proveedor !== undefined)
        porQue[String(x.cod_proveedor)] = x.porque || 'no entra';
    });
    h.push('<div class="lp-sec">Renglón por renglón, como salió del archivo</div>');
    h.push('<div class="lp-sec-pie">'
      + (leidas.length
          ? 'Los ' + num(leidas.length) + ' renglones tal como los leyó la pantalla, '
          + '<b>antes</b> de cruzarlos con Tango. Es donde se ve si un código salió '
          + 'entero o con pedazos de la descripción pegados. Se baja en Excel y en PDF '
          + 'con los botones de acá arriba.'
          : '<b>Ninguno.</b> El archivo no devolvió un solo renglón legible.')
      + '</div>');
    if (leidas.length) {
      h.push('<div class="lp-wrap"><table class="lp-tb"><thead><tr>'
        + '<th>Código del laboratorio</th><th>Descripción de la lista</th>'
        + '<th>Precio de lista</th><th>Unidades por caja</th>'
        + '<th>¿Entra al archivo?</th></tr></thead><tbody>');
      leidas.forEach(function (f) {
        var cod = (f.cod_proveedor === null || f.cod_proveedor === undefined)
                  ? '' : String(f.cod_proveedor);
        var motivo = porQue[cod];
        var pre = f.precio_lista, caja = f.unidades_caja;
        h.push('<tr><td>' + esc(cod) + '</td>'
          + '<td>' + esc(f.descripcion || '') + '</td>'
          + '<td class="num" data-v="' + esc(pre === null || pre === undefined ? '' : pre) + '">'
          + (pre === null || pre === undefined ? '' : exacto(pre)) + '</td>'
          + '<td class="num" data-v="' + esc(caja === null || caja === undefined ? '' : caja) + '">'
          + (caja === null || caja === undefined ? '' : num(caja)) + '</td>'
          + '<td>' + (motivo ? 'NO — ' + esc(motivo) : 'sí') + '</td></tr>');
      });
      h.push('</tbody></table></div>');
    }
  }

  /* avisos: primero los de la lectura, despues el por que de cada apartado */
  var avisos = [].concat(l.avisos || []);
  if (res.regla_pendiente) {
    avisos.push('La regla de costeo de este laboratorio todavía no está definida: '
      + 'el costo va igual al precio de lista.');
  }
  if (Number(res.dif_costo_contra_la_lectura) > 0.0001) {
    avisos.push('El costo que calculó la lectura y el que calculó la base no coinciden '
      + '(máxima diferencia ' + exacto(res.dif_costo_contra_la_lectura) + '). '
      + 'Vale el de la base. Hay que revisar el factor antes de importar.');
  }
  /* LA BASE LO MEDIA Y LA PANTALLA LO TIRABA.                   15/11/2026
     `sin_codigo_de_lista` sale de api_listas_armar: dice que el codigo de lista
     del panel NO engancho con ninguna lista de Tango (cpa43), asi que las
     columnas Cod. Lista y Desc. Lista del archivo salen VACIAS. La pantalla no
     leia esa clave en ningun lado — es el defecto del 12/11, cuando el mapa
     llenaba `significado` y lo que lo consumia no lo leia. Y el aviso de la
     lectura, que mira la configuracion del panel en vez de lo que midio la
     base, decia solamente "la columna Cod. Lista va vacia": eso no le dice al
     que lo lee que el archivo NO SE PUEDE SUBIR asi. Medido sobre LECTUS
     (id 5, en dolares, sin lista en Tango): 23 leidos, 18 entran, y el primer
     renglon del archivo sale con Cod. Lista y Desc. Lista en null. */
  /* los avisos se pintan con esc(), asi que van en TEXTO PELADO: un <b> aca
     sale escrito tal cual en la pantalla. */
  if (res.vigencia_ya_vencida) {
    avisos.push('LA VIGENCIA DE ESTE ARCHIVO YA VENCIÓ hace ' + num(res.dias_vencida)
      + ' días (' + lista.vigencia + ' a ' + lista.vigencia_hasta + '). Tango carga el precio '
      + 'fuera de su ventana y no rige: el archivo entra y no cambia nada. Poné en «Vigencia '
      + 'desde» la fecha que dice el PDF del proveedor y volvé a procesar.');
  }
  if (res.sin_codigo_de_lista) {
    avisos.push('ESTE ARCHIVO NO SE PUEDE SUBIR TODAVÍA: ' + (lista.proveedor || 'el proveedor')
      + ' no tiene lista de precios de compra en Tango, así que las columnas Cód. Lista y '
      + 'Desc. Lista salen vacías y Tango no sabe en qué lista cargar los precios. Primero '
      + 'hay que crear la lista en Tango; después se enlaza con este proveedor y el archivo '
      + 'sale completo. El enlace no se edita desde esta pantalla: pedílo y queda hecho.');
  }
  /* LOS QUE TANGO GUARDA CON UN ESPACIO ADENTRO DEL CODIGO.      08/12/2026
     DISSAN pidio "a los codigos que tienen espacio y empiezan con AD y CA,
     quitarles el espacio para que Tango los tome". Lo que estaba roto era la
     LECTURA: el panel cortaba el codigo en el espacio y "CA 2605" salia como
     "CA" a secas — 54 de los 79 renglones de GAVAMAX no entraban al archivo.
     Eso ya esta arreglado. Queda un segundo caso, y NO se resuelve solo:
     353 sinonimos del maestro de Tango, de 37 proveedores, tienen un espacio
     adentro, y a uno de ellos sacarselo lo haria CHOCAR con otro que ya
     existe. Asi que el archivo manda el sinonimo como esta en Tango y aca se
     DICE, en vez de cambiarlo en silencio. */
  if (Number(res.sinonimos_con_espacio) > 0) {
    var ej = (a.sinonimo_con_espacio || []).slice(0, 4)
               .map(function (x) { return x.sinonimo; }).join(', ');
    avisos.push(num(res.sinonimos_con_espacio) + ' renglón(es) salen con un ESPACIO adentro '
      + 'del código, porque así está cargado el sinónimo en Tango (' + ej
      + (Number(res.sinonimos_con_espacio) > 4 ? ', …' : '') + '). El archivo los manda tal '
      + 'cual los tiene Tango. Si Tango no los toma así, hay que sacarle el espacio al '
      + 'sinónimo EN TANGO, no en el archivo: son 353 en todo el maestro y a uno de ellos '
      + 'sacárselo lo haría chocar con otro código que ya existe. Está medido, no es una '
      + 'suposición; avisá y se hace artículo por artículo.');
  }
  if (Number(res.por_bulto_sin_control) > 0) {
    avisos.push(num(res.por_bulto_sin_control) + ' artículo(s) vienen por bulto y Tango todavía '
      + 'no tiene precio cargado para ellos en esta lista, así que no hay con qué decidir si el '
      + 'precio va por unidad o por bulto: viajan por unidad. Están abajo, uno por uno.');
  }
  var porque = a.por_que_queda_afuera || {};
  var claves = Object.keys(porque);
  if (claves.length) {
    avisos.push('De los ' + num(res.leidas) + ' renglones leídos quedan afuera '
      + num(res.afuera) + ': ' + claves.map(function (k) {
          return num(porque[k]) + ' ' + k;
        }).join(' · ') + '.');
  }
  if (avisos.length) {
    h.push('<div class="lp-aviso"><b>Lo que hay que mirar antes de importar</b><ul>'
      + avisos.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
      + '</ul></div>');
  }

  /* LOS QUE VIENEN POR BULTO.                                   15/11/2026
     Este bloque decia: "El Precio va por unidad y la Unidad es la que tiene el
     articulo en Tango, IGUAL QUE EN EL ARCHIVO QUE ARMO DISSAN". Era mentira en
     15 de los 241 renglones de COLOPLAST: medido contra cpa44 —el precio que
     Tango ya tiene cargado para esa lista— esos 15 los tiene POR BULTO, y el
     archivo mandaba el precio de UNA unidad, 10 a 54 veces mas chico, en
     silencio. Ahora cada renglon trae su veredicto y CONTRA QUE se decidio. */
  /* UNA SECCION QUE DESAPARECE SE LEE COMO «FALTA ALGO».        16/11/2026
     Con ICU esta seccion y la de «lo que queda afuera» no se pintaban —0 por
     bulto y 0 afuera— y el usuario pregunto, con razon, que las habia sacado.
     Medido en los 9 commits desde el 27/10: nunca se saco nada, estaban
     vacias. Pero una pantalla que calla no se distingue de una rota: ahora la
     seccion aparece SIEMPRE y dice «ninguno» cuando no hay. Es la misma regla
     que el pie de la puerta 12 del 14/11 —un control que pasa sin declarar que
     midio es media medicion— aplicada a lo que ve la persona. */
  {
    /* LO QUE SE CUENTA ES CUANTOS SALEN DE A DOS, NO CUANTOS "CORREGI".
                                                                10/12/2026
       `corregidos_por_bulto` y `por_bulto_sin_control` los calculaba la base
       comparando contra cpa44, el precio que Tango ya tenia cargado: era la
       fuente con la que yo decidia, y decidir con eso fue la cagada del 15/11.
       Lo que importa ahora es cuantos articulos salen con DOS renglones, y eso
       lo dice el maestro de Tango (el hermano terminado en U), no un precio. */
    var nPar = (a.gemelos || []).length;
    var hayBulto = !!(a.por_caja && a.por_caja.length);
    /* LOS QUE VAN POR BULTO Y LA LISTA NO PUBLICA EL PRECIO DEL BULTO.
                                                                08/12/2026
       No se inventa: viajan con el precio por unidad y salen NOMBRADOS. Un
       blanco declarado no se confunde con un olvido. */
    var nSinCaja = (a.por_caja || []).filter(function (c) {
      return c.sin_precio_de_caja === true;
    }).length;
    h.push('<div class="lp-sec">Los artículos que vienen por bulto</div>');
    h.push('<div class="lp-sec-pie">'
      + (!hayBulto
          ? '<b>Ninguno.</b> Tango no compra por bulto ningún artículo de esta lista, así que '
          + 'no hay precio que corregir: los ' + num(res.entran) + ' renglones viajan con el '
          + 'precio por unidad.'
          : ((nPar ? '<b>' + num(nPar) + '</b> salen con <b>dos renglones</b>: el sinónimo tal cual '
                   + 'con el precio del bulto y el terminado en <b>U</b> con el de la unidad, los '
                   + 'dos tal como los publica la lista. '
               : '')
           + (nSinCaja ? '<b>' + num(nSinCaja) + '</b> donde <b>la lista no publica el precio '
                       + 'del bulto</b>: viajan con el precio por unidad y hay que mirarlos a '
                       + 'mano. No se calcula: la cuenta «unidad × unidades» no da el número '
                       + 'del proveedor. '
               : '')
           /* NINGUN PRECIO DE TANGO EN LA PANTALLA.                 10/12/2026
              Decia que el precio se pasaba al del bulto «porque el precio que
              Tango ya tiene cargado para esta lista está por bulto», y mostraba
              dos columnas sacadas de cpa44: «Ya en Tango» y «razón». Esa era la
              fuente con la que yo DECIDIA, y decidir con eso fue la cagada del
              15/11. Dicho por DISSAN: «no traigas ningun precio de Tango».
              Y la columna «Precio que viaja» salia de una cuenta que el ARCHIVO
              ya no usa: la pantalla podia mostrar un numero que el archivo no
              lleva, que es textual el defecto del 08/12. El precio que viaja de
              verdad esta abajo, en la grilla del archivo. */
           + 'Los dos precios —el de la unidad y el del bulto— <b>salen de las columnas que la '
           + 'lista del proveedor publica</b>; ninguno se calcula y ninguno sale de Tango. '
           + 'Quién lleva dos renglones lo dice el maestro de Tango, que tiene los dos '
           + 'artículos cargados (el de la caja y el terminado en U).'))
      + '</div>');
  }
  if (a.por_caja && a.por_caja.length) {
    h.push('<div class="lp-wrap"><table class="lp-tb"><thead><tr>'
      + '<th>Cód. Artículo</th><th>Sinónimo</th><th>Unidad</th>'
      /* EL ROTULO DICE DE DONDE SALE EL NUMERO.                 08/12/2026
         Esta columna mostraba round(precio_unidad * unidades) —una cuenta
         mia— con el rotulo «Precio del bulto», asi que la pantalla le
         CONFIRMABA al usuario un numero inventado: para 120115 escribia
         $50.874,00 donde COLOPLAST publica $50.874,04. Ahora sale el que
         publica la lista, y si no lo publica sale «—». */
      + '<th>Unidades por bulto</th><th>Precio por unidad<br><small>lo publica la lista</small></th>'
      + '<th>Precio del bulto<br><small>lo publica la lista</small></th>'
      + '<th>Qué publica la lista</th>'
      + '</tr></thead><tbody>');
    a.por_caja.forEach(function (c) {
      h.push('<tr><td>' + esc(c.cod_articulo) + '</td><td>' + esc(c.sinonimo) + '</td>'
        + '<td><span class="lp-chip lp-chip-caja">' + esc(c.unidad) + '</span></td>'
        + '<td class="num" data-v="' + esc(c.unidades_caja) + '">' + num(c.unidades_caja) + '</td>'
        + '<td class="num" data-v="' + esc(c.precio_unidad) + '">' + exacto(c.precio_unidad) + '</td>'
        + '<td class="num" data-v="' + esc(c.precio_caja === null || c.precio_caja === undefined
                                          ? '' : c.precio_caja) + '">'
        + (c.precio_caja === null || c.precio_caja === undefined
            ? '—' : exacto(c.precio_caja)) + '</td>'
        + '<td>' + esc(c.veredicto) + '</td></tr>');
    });
    h.push('</tbody></table></div>');
  }

  /* LOS QUE VAN DOS VECES: EL DE LA CAJA Y EL DE LA UNIDAD.      08/12/2026
     =====================================================================
     Pedido de DISSAN sobre la linea Brava: en Tango cada producto tiene DOS
     articulos, uno por caja y otro por unidad, y el sinonimo del segundo es
     el del primero mas la letra U (120115 y 120115U). El archivo mandaba
     solo el de la caja, asi que el de la unidad no recibia precio nunca.
     Aparece SIEMPRE y dice «ninguno» cuando no hay, igual que la de bultos:
     una seccion que desaparece se lee como «falta algo» (16/11). */
  {
    var gem = a.gemelos || [];
    h.push('<div class="lp-sec">Los que van dos veces: por caja y por unidad</div>');
    h.push('<div class="lp-sec-pie">'
      + (!gem.length
          ? '<b>Ninguno.</b> En esta lista no hay ningún artículo que Tango tenga '
          + 'duplicado con un sinónimo terminado en U, así que cada renglón del PDF '
          + 'genera una sola fila. No es que falte algo: no hay.'
          : '<b>' + num(gem.length) + '</b> artículo(s) que Tango tiene DOS veces. La fila de '
          + 'arriba lleva el precio que corresponda al código base, y estas llevan el '
          + 'precio POR UNIDAD al artículo terminado en U. Son filas que antes no se '
          + 'mandaban y había que cargar a mano.')
      + '</div>');
    if (gem.length) {
      h.push('<div class="lp-wrap"><table class="lp-tb"><thead><tr>'
        + '<th>Código base</th><th>Sinónimo que viaja</th><th>Cód. Artículo</th>'
        + '<th>Descripción</th><th>Unidad</th><th>Precio por unidad</th>'
        + '</tr></thead><tbody>');
      gem.forEach(function (g) {
        h.push('<tr><td class="db-cod">' + esc(g.base_sinonimo) + '</td>'
          + '<td class="db-cod">' + esc(g.sinonimo) + '</td>'
          + '<td class="db-cod">' + esc(g.cod_articulo) + '</td>'
          + '<td>' + esc(g.descripcion) + '</td>'
          + '<td><span class="lp-chip">' + esc(g.unidad) + '</span></td>'
          + '<td class="num" data-v="' + esc(g.precio_por_unidad) + '">'
          + exacto(g.precio_por_unidad) + '</td></tr>');
      });
      h.push('</tbody></table></div>');
    }
  }

  /* las 12 columnas, tal como van al archivo.
     La grilla lleva data-bajar="1" para que bajar.js NO le ponga su barra: el
     bajador generico antepone titulo, filtros y un renglon en blanco, asi que
     los titulos caerian en la fila 6 y Tango no lo lee. Ademas infiere el tipo
     por columna y el Sinonimo (todo digitos) saldria como NUMERO y la vigencia
     como FECHA, cuando la planilla los quiere como TEXTO. Esta pantalla arma su
     propio archivo, abajo, con el formato exacto. */
  h.push('<div class="lp-sec">El archivo para Tango</div>');
  /* VA en_el_archivo, NO entran: desde los gemelos por unidad un renglon del
     PDF puede dar DOS filas, y este pie contaba los renglones que entran. Con
     COLOPLAST decia 246 y el archivo trae 261. Un numero que no es el de la
     tabla que tiene abajo es exactamente lo que esta pantalla existe para
     evitar.                                                      08/12/2026 */
  h.push('<div class="lp-sec-pie">' + num(res.en_el_archivo) + ' renglones × 12 columnas. '
    + 'CUIT del proveedor en A1: <b>' + esc(lista.cuit || 'sin CUIT') + '</b>, '
    + 'los títulos en la fila 2 y los datos desde la fila 3. '
    + 'El archivo se arma con <b>lo que está en esta pantalla</b>, sin volver a consultar la base.</div>');
  h.push('<div class="lp-barra"><button type="button" class="lp-btn lp-btn-bajar" '
    + 'id="lpBajar">Bajar el archivo para Tango</button>'
    + '<span id="lpBajado" class="lp-bajado"></span></div>');
  h.push('<div class="lp-wrap"><table class="lp-tb" data-bajar="1"><thead><tr>');
  (a.encabezado || []).forEach(function (t) { h.push('<th>' + esc(t) + '</th>'); });
  h.push('</tr></thead><tbody>');
  (a.filas || []).forEach(function (f) {
    h.push('<tr>');
    f.forEach(function (v, i) {
      var esNum = (i === 8 || i === 9);
      h.push('<td' + (esNum ? ' class="num" data-v="' + esc(v) + '"' : '') + '>'
        + (v === null || v === undefined ? '' : (i === 8 ? exacto(v) : esc(v))) + '</td>');
    });
    h.push('</tr>');
  });
  h.push('</tbody></table></div>');

  /* lo que queda afuera, con el motivo renglon por renglon. Tambien aparece
     SIEMPRE, por lo mismo: con ICU entran los 42 de 42 y la seccion se
     esfumaba.                                                  16/11/2026 */
  {
    h.push('<div class="lp-sec">Lo que queda afuera, y por qué</div>');
    h.push('<div class="lp-sec-pie">'
      + (!(a.avisos && a.avisos.length)
          ? '<b>Ninguno.</b> Entran los ' + num(res.entran) + ' de ' + num(res.leidas)
          + ' renglones que se leyeron del archivo: ni uno queda afuera.'
          : 'Estos renglones NO van al archivo. Los que dicen «sin alta en Tango» hay que '
          + 'darlos de alta primero; los que se compran por caja necesitan que la lista diga '
          + 'cuántas unidades trae.')
      + '</div>');
  }
  if (a.avisos && a.avisos.length) {
    h.push('<div class="lp-wrap"><table class="lp-tb"><thead><tr>'
      + '<th>Código del laboratorio</th><th>Descripción de la lista</th>'
      + '<th>Precio de lista</th><th>Cód. Artículo</th><th>Por qué</th>'
      + '</tr></thead><tbody>');
    a.avisos.forEach(function (x) {
      h.push('<tr><td>' + esc(x.cod_proveedor) + '</td>'
        + '<td>' + esc(x.descripcion || '') + '</td>'
        + '<td class="num" data-v="' + esc(x.precio_lista) + '">'
        + (x.precio_lista === null ? '' : exacto(x.precio_lista)) + '</td>'
        + '<td>' + esc(x.cod_articulo || '') + '</td>'
        + '<td>' + esc(x.porque) + '</td></tr>');
    });
    h.push('</tbody></table></div>');
  }

  $('cuerpo').innerHTML = h.join('');
  var b = $('lpBajar');
  if (b) b.addEventListener('click', lpBajarTango);
}

/* ---------- el archivo para Tango ----------
   Formato FIJO de la planilla de importacion de precios de compra:
     A1            el CUIT del proveedor
     fila 2        los 12 titulos
     fila 3 en adelante  los datos

   Tres cosas que el bajador generico hace mal acá, y por eso esta pantalla
   arma el suyo (las tres medidas abriendo el archivo bajado, 27/10):
     1. antepone titulo, filtros y un renglon en blanco: los titulos quedan
        en la fila 6 y Tango no encuentra nada;
     2. el Sinonimo es todo digitos y lo infiere NUMERO: '10891' saldria 10891
        y deja de ser un codigo (el golpe de la OC 5245 que salia 5.245);
     3. la vigencia sale como FECHA de Excel y la planilla la quiere como
        TEXTO dd/mm/aaaa.
   Acá el tipo de cada columna se declara, no se adivina. */
var LP_TIPOS = ['texto', 'texto', 'texto', 'texto', 'texto', 'texto', 'texto', 'texto',
                'num',   'num',   'texto', 'texto'];
/* LA COLUMNA PRECIO VA CON DOS DECIMALES, NO CUATRO.          10/12/2026
   Estaba en 'num4' y Excel mostraba «4.867,0100». Un precio tiene dos
   decimales, la pantalla muestra dos, y el archivo tiene que decir lo
   mismo que la pantalla. DISSAN abrio el archivo y leyo otro numero. */
var LP_FORMATOS = [null, null, null, null, null, null, null, null, 'num', 'ent', null, null];
var LP_ANCHOS = [14, 34, 30, 14, 10, 22, 10, 10, 14, 8, 18, 18];

function lpBajarTango() {
  var a = LP_ARMADO;
  var aviso = $('lpBajado');
  if (!a || !a.filas || !a.filas.length) { aviso.textContent = 'No hay renglones que bajar.'; return; }
  var lista = a.lista || {};

  var filas = a.filas.map(function (f) {
    return f.map(function (v, i) {
      if (v === null || v === undefined || v === '') return { t: 'vacio' };
      if (LP_TIPOS[i] === 'num') return { t: 'num', v: Number(v) };
      return { t: 'texto', v: String(v) };
    });
  });

  var hoja = {
    nombre: 'Sheet1',
    titulo: [lista.cuit || ''],      /* A1 */
    sinBlanco: true,                 /* los titulos van en la fila 2, no en la 3 */
    encabezados: a.encabezado,
    formatos: LP_FORMATOS,
    anchos: LP_ANCHOS,
    filas: filas
  };

  aviso.textContent = 'Armando…';
  bajarXlsx(hoja).then(function (bytes) {
    /* bajarHoy() devuelve "27/10/2026 13:15": con barras y un espacio no sirve
       como nombre de archivo. La fecha sale de la vigencia, que es lo que el
       nombre tiene que decir. */
    var vig = String(lista.vigencia || '').split('/');
    var fecha = vig.length === 3 ? vig[2] + '-' + vig[1] + '-' + vig[0]
                                 : new Date().toISOString().slice(0, 10);
    var nombre = 'precios-compras-' + (lista.codigo_lista || 'SIN-LISTA') + '-'
      + String(lista.proveedor || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '')
      + '-' + fecha + '.xlsx';
    bajarArchivo(bytes,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', nombre);
    aviso.textContent = 'Bajado · ' + a.filas.length + ' renglones × 12 columnas · ' + nombre;
  }).catch(function (e) {
    aviso.textContent = 'No se pudo armar el archivo: ' + (e.message || e);
  });
}

function lpT(n, r, clase) {
  return '<div class="lp-t' + (clase ? ' ' + clase : '') + '">'
    + '<div class="n">' + n + '</div><div class="r">' + r + '</div></div>';
}

/* core.js llama a calcular() al entrar, despues del portero. */
function calcular() {
  $('cuerpo').innerHTML = '';
  $('lpProcesar').addEventListener('click', lpProcesar);
  $('lpArch').addEventListener('change', function () {
    if (LP_LEIDO || LP_ARMADO) { LP_LEIDO = null; LP_ARMADO = null; $('cuerpo').innerHTML = ''; }
  });
  return lpCargarProveedores().catch(function (e) {
    $('lpProv').innerHTML = '<option value="">—</option>';
    $('cuerpo').innerHTML = '<div class="lp-aviso">No se pudieron leer los proveedores: '
      + esc(e.message || e) + '</div>';
  });
}
