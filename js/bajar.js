/* ===================================================================
   BAJAR A EXCEL Y A PDF — para TODA grilla de TODA pantalla
   23/10/2026
   -------------------------------------------------------------------
   Pedido del usuario: "en cada ventana, lo que traen informacion en
   grilla, tablas, quiero que pongas para cada una, la opcion de
   descargar en excel y en pdf, segun los filtros que ponen arriba. Y
   eso para todas las pantallas... que ninguna este sin tener la opcion".

   POR QUE ESTO RECORRE EL DOM Y NO SE ENGANCHA TABLA POR TABLA.
   Hay doce grillas repartidas en seis pantallas y cada una arma su
   HTML a su manera. Engancharlas de a una es una lista escrita a mano:
   se queda corta sin avisar, y la pantalla nueva de mañana nace sin
   botones. Acá se recorre `#contenido`, y TODA tabla que aparezca —hoy
   o el año que viene— recibe su barra sola.

   Y "segun los filtros" sale gratis por el mismo motivo: lo que está en
   la pantalla ES el resultado filtrado. No se vuelve a consultar la
   base, así que el archivo no puede diferir de lo que el usuario mira.
   Igual el archivo lleva escrito arriba qué filtros estaban puestos.

   LA TRAMPA QUE ESTE ARCHIVO TIENE QUE ESQUIVAR, Y YA ESTÁ ANOTADA EN
   EL PROYECTO: un importe de un millón para arriba se MUESTRA cortado
   ("$2,64 M") y el monto exacto vive en `data-v` o en el `title`. Si el
   Excel se llevara el texto de la celda, bajaría 2,64 en vez de
   2.638.992 — mil veces menos, que es justo el defecto del 14/10. Por
   eso el orden para leer una celda es SIEMPRE:
        data-v  →  title (si el texto viene abreviado)  →  texto
   y el número se parsea de es-AR a número de verdad, nunca se escribe
   como texto en la hoja: un número guardado como texto no se suma.
   =================================================================== */

/* Los formatos los arma js/bajar-formatos.js, a mano y sin ninguna
   biblioteca: ver ahi por que. */

/* ---------- leer un número escrito en castellano ----------
   1.234.567,89 · $1.234,56 · 34,1% · -1.234 · 1.234,5 ×
   Devuelve null si no es un número: así una descripción nunca se
   convierte en cifra por accidente. */
function bajarNumero(txt){
  if (txt === null || txt === undefined) return null;
  var s = String(txt).trim();
  if (!s || s === '—' || s === '-') return null;
  s = s.replace(/ | /g, ' ')
       .replace(/\$/g, '').replace(/%/g, '').replace(/×/g, '')
       .replace(/\s/g, '').trim();
  /* es-AR: el punto separa miles y la coma los decimales */
  if (!/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(s) && !/^-?\d+(,\d+)?$/.test(s)) return null;
  var n = Number(s.replace(/\./g, '').replace(',', '.'));
  return isFinite(n) ? n : null;
}

function bajarFecha(txt){
  var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(txt || '').trim());
  if (!m) return null;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

/* ---------- leer UNA celda, con el orden que no miente ---------- */
function bajarCelda(td){
  var texto = (td.textContent || '').trim();

  /* 1. el valor exacto puesto a proposito por la pantalla */
  if (td.hasAttribute('data-v')){
    var crudo = td.getAttribute('data-v');
    if (crudo === '' || crudo === null) return { v: null, t: 'vacio' };
    var nd = Number(crudo);
    if (crudo !== '' && isFinite(nd)) return { v: nd, t: 'num', pct: /%/.test(texto) };
    return { v: crudo, t: 'texto' };
  }

  /* 2. el texto viene ABREVIADO ("$2,64 M"): el exacto está en el title */
  if (/\sM$/.test(texto) || /^no pierde/.test(texto)){
    var tt = bajarNumero(td.getAttribute('title') || '');
    if (tt !== null){
      /* "no pierde (gana $X)" guarda el positivo pero el valor es negativo */
      if (/^no pierde/.test(texto)) tt = -Math.abs(tt);
      return { v: tt, t: 'num' };
    }
  }

  /* UN CODIGO NO ES UN NUMERO. La OC 5245, el pedido 14834 y el codigo
     JHO0566 son identificadores: si se los parsea como numero, el PDF
     los escribe "5.245" y el Excel los alinea a la derecha como si
     fueran plata. La pantalla ya los marca con la clase ...-cod. */
  if (/\bcod\b|-cod\b|mv-cod|db-cod|rt-cod/.test(td.className || ''))
    return { v: texto, t: texto ? 'texto' : 'vacio', cod: true };

  /* 3. el texto, parseado */
  /* El guion largo es como esta pantalla escribe "no hay dato". Si se
     bajara como texto, la columna entera dejaria de ser numerica y en
     Excel no se podria sumar. Va como celda vacia. */
  if (texto === '\u2014' || texto === '-' || texto === '') return { v:null, t:'vacio' };
  var f = bajarFecha(texto);
  if (f) return { v: f, t: 'fecha' };
  var n = bajarNumero(texto);
  /* `txt` es LO QUE DICE LA PANTALLA, y viaja al lado del numero.
     01/11/2026: la columna Año del comparativo de Ventas muestra 2024 y
     bajaba 2.024,00 en el Excel y 2.024 en el PDF. El numero estaba bien;
     lo que estaba mal era el formato. Sin el texto original no hay con que
     comparar, asi que de aca en adelante viaja siempre. */
  if (n !== null) return { v: n, t: 'num', pct: /%$/.test(texto), txt: texto };
  return { v: texto, t: texto ? 'texto' : 'vacio' };
}

/* ---------- leer la tabla entera ---------- */
function bajarLeerTabla(tabla){
  /* UNA COLUMNA PUEDE SER DE PANTALLA Y NO DE ARCHIVO.        10/11/2026
     El `th` marcado con `data-no-baja` se ve en la grilla y NO entra al Excel
     ni al PDF. Lo pidio el usuario para el subdiario: el archivo tiene que
     quedar columna por columna igual al del contador, y las tres columnas de
     CONTROL son nuestras, no suyas. Se lee del DOM y no de una lista escrita
     al lado: si manana se agrega una columna de control, alcanza con marcarla.
     Los indices se saltean en el encabezado Y en cada fila, con el mismo
     corrimiento: si se saltearan solo en uno, el archivo saldria con las
     columnas corridas y cada numero debajo del titulo equivocado. */
  var enc = [], saltar = {}, iCtrl = [], encCtrl = [], iClave = [], encClave = [];
  var ths = tabla.querySelectorAll('thead th');
  for (var i = 0; i < ths.length; i++){
    var tx = (ths[i].textContent || '').trim() || ('Columna ' + (i + 1));
    /* `data-clave` identifica el renglon y se REPITE en la hoja de controles:
       una hoja de control sin fecha ni numero de comprobante no sirve para
       ir a buscar el renglon en la otra hoja. */
    if (ths[i].hasAttribute('data-clave')) { iClave.push(i); encClave.push(tx); }
    if (ths[i].hasAttribute('data-no-baja')) {
      saltar[i] = true; iCtrl.push(i);
      /* El motivo viaja pegado al rotulo: si la pantalla declaro que ese
         control es una DERIVA conocida y no un defecto, el Excel lo tiene
         que decir en vez de meterlo bajo «Renglones que NO cierran». */
      encCtrl.push({ r: tx, deriva: ths[i].getAttribute('data-deriva') || null });
      continue;
    }
    enc.push(tx);
  }
  var filas = [], ctrl = [], claves = [], trs = tabla.querySelectorAll('tbody tr');
  for (var r = 0; r < trs.length; r++){
    var tds = trs[r].children, fila = [], fc = [], fk = [];
    /* una fila de "no hay datos" ocupa una sola celda con colspan: no es dato */
    if (tds.length === 1 && ths.length > 1) continue;
    for (var c = 0; c < tds.length; c++){
      if (saltar[c]) continue;
      fila.push(bajarCelda(tds[c]));
    }
    for (var m = 0; m < iCtrl.length; m++)  fc.push(bajarCelda(tds[iCtrl[m]]));
    for (var n2 = 0; n2 < iClave.length; n2++) fk.push(bajarCelda(tds[iClave[n2]]));
    filas.push(fila); ctrl.push(fc); claves.push(fk);
  }
  /* LA FILA DE TOTALES DEL <tfoot>.                            14/11/2026
     Hasta hoy esto leía sólo `tbody tr`, así que el TOTAL no entraba al
     archivo. Es la otra cara del 05/11: entonces el total estaba DENTRO del
     tbody y se bajaba como si fuera un comprobante más —la palabra TOTAL en
     la columna FECHA—, se lo mudó a tfoot y con eso desapareció del Excel.
     El contador lo quiere adentro, pero como fila de totales DE LA TABLA,
     que es lo que hacen sus archivos. Se saltean las MISMAS columnas que en
     los datos: si se saltearan distinto, el total caería bajo otro título.  */
  var totales = null;
  var tft = tabla.querySelector('tfoot tr');
  if (tft){
    totales = [];
    for (var y = 0; y < tft.children.length; y++){
      if (saltar[y]) continue;
      totales.push(bajarCelda(tft.children[y]));
    }
  }
  /* el tipo de cada columna: el que más se repite entre sus celdas con valor */
  var tipos = [];
  for (var k = 0; k < enc.length; k++){
    var cuenta = { num:0, fecha:0, texto:0 }, pct = 0, con = 0;
    for (var j = 0; j < filas.length; j++){
      var cel = filas[j][k];
      if (!cel || cel.t === 'vacio') continue;
      cuenta[cel.t] = (cuenta[cel.t] || 0) + 1;
      if (cel.pct) pct++;
      con++;
    }
    var t = 'texto';
    if (con && cuenta.num >= con * 0.8) t = 'num';
    else if (con && cuenta.fecha >= con * 0.8) t = 'fecha';
    /* una columna de codigos tampoco se recorta en el PDF: media OC
       ("5.2...") o medio pedido ("14...") no identifica nada */
    var cods = 0;
    for (var m = 0; m < filas.length; m++) if (filas[m][k] && filas[m][k].cod) cods++;
    tipos.push({ tipo: t, pct: con > 0 && pct >= con * 0.8,
                 cod: con > 0 && cods >= con * 0.8 });
  }
  return { encabezados: enc, filas: filas, tipos: tipos, totales: totales,
           encCtrl: encCtrl, ctrl: ctrl, encClave: encClave, claves: claves };
}

/* ---------- qué filtros están puestos arriba ----------
   Se leen los controles de verdad, no una lista escrita a mano: si
   mañana se agrega un filtro, aparece solo en el archivo. */
function bajarFiltros(){
  var partes = [], vistos = {};
  var campos = document.querySelectorAll('#contenido input, #contenido select');
  for (var i = 0; i < campos.length; i++){
    var el = campos[i];
    if (el.type === 'hidden' || el.disabled) continue;
    if (el.closest && el.closest('.modal-fondo')) continue;   /* los modales no son filtros */
    /* un control que solo cambia COMO se ve (filas por pagina) no cambia QUE
       datos hay: se declara con data-no-filtro y no entra al archivo */
    if (el.hasAttribute('data-no-filtro')) continue;
    if (el.closest && el.closest('[data-no-filtro]')) continue;

    var rot = bajarRotulo(el);
    var val = '';
    if (el.type === 'checkbox'){ if (!el.checked) continue; val = 'sí'; }
    else if (el.tagName === 'SELECT'){
      if (!el.value) continue;
      val = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : el.value;
    } else {
      if (!el.value) continue;
      val = el.type === 'date' ? bajarFechaCorta(el.value) : el.value;
    }
    if (!rot || vistos[rot + '=' + val]) continue;
    vistos[rot + '=' + val] = true;
    partes.push(rot + ': ' + val);
  }
  /* los chips elegidos (artículo, cliente, zona…) */
  var chips = document.querySelectorAll('#contenido .mv-chips .mv-chip > span');
  var porCampo = {};
  for (var c = 0; c < chips.length; c++){
    var caja = chips[c].closest('.mv-campo');
    var lab = caja ? caja.querySelector('label') : null;
    var nom = lab ? (lab.textContent || '').trim() : 'Filtro';
    (porCampo[nom] = porCampo[nom] || []).push((chips[c].textContent || '').trim());
  }
  for (var nk in porCampo) if (porCampo.hasOwnProperty(nk))
    partes.push(nk + ': ' + porCampo[nk].join(', '));

  return partes;
}

function bajarRotulo(el){
  if (el.id){
    var l = document.querySelector('#contenido label[for="' + el.id + '"]');
    if (l) return (l.textContent || '').trim().replace(/\s*[:：]\s*$/, '');
  }
  var p = el.closest('label');
  if (p){
    /* OJO: p.textContent trae el texto del propio control. Un <select>
       aporta todas sus opciones y el rotulo sale "Filas por pagina
       3060120250500". Van solo los nodos de texto DIRECTOS del label. */
    var t = '';
    for (var k = 0; k < p.childNodes.length; k++){
      var nd = p.childNodes[k];
      if (nd.nodeType === 3) t += nd.nodeValue;
      else if (nd.nodeType === 1 && !/^(SELECT|INPUT|TEXTAREA|OPTION)$/.test(nd.tagName)
               && !nd.querySelector('select, input, textarea')) t += nd.textContent;
    }
    t = t.trim().replace(/\s+/g, ' ').replace(/\s*[:：]\s*$/, '');
    if (t) return t;
  }
  var caja = el.closest('.fg, .mv-campo, .hil-campo');
  var lab = caja ? caja.querySelector('label') : null;
  if (lab) return (lab.textContent || '').trim().replace(/\s*[:：]\s*$/, '');
  return el.placeholder || '';
}

function bajarFechaCorta(iso){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? m[3] + '/' + m[2] + '/' + m[1] : iso;
}

/* ---------- el título de la grilla ----------
   El encabezado más cercano hacia arriba. Si no hay ninguno, el módulo. */
function bajarTitulo(tabla){
  /* El rotulo de la seccion que esta JUSTO ARRIBA de la grilla. Cada
     pantalla lo escribe a su manera: .mv-sec en Margen, .db-sec en el
     Tablero, .rt-sec en el Informe, un <h3> en el Hilo.
     LA BUSQUEDA NO PUEDE SALIRSE DE #contenido: la primera version
     trepaba hasta el <h1> de la caja de login y los archivos salian
     llamados "ingresar-al-panel-dissan". */
  /* LA LISTA DE CLASES ESCRITA A MANO SE QUEDO CORTA.         14/11/2026
     Decia `.mv-sec,.db-sec,.rt-sec,.seg-titulo-h,.mv-titulo` y `.sd-sec`
     —el rotulo de los subdiarios— NO estaba. Con una sola grilla eso no se
     notaba: caia al nombre del modulo y el archivo salia
     "subdiario-de-iva-compras". Con DOS grillas en la misma pantalla se
     vuelve un defecto de verdad, medido hoy en el panel publicado: las dos
     bajaban con EL MISMO NOMBRE, y el PDF del detalle por tipo de gasto
     salia titulado "Subdiario de IVA — Compras". Un rotulo que miente sobre
     lo que hay abajo es de la misma clase que la columna mal rotulada del
     14/10 —"gano $70 M vendiendo $4,9 M"—.
     Es la TERCERA lista escrita a mano que muerde hoy, despues de la de
     control/pantallas.js. Asi que no se le agrega `.sd-sec`: se saca la
     lista. La regla pasa a ser la CONVENCION de la casa —una clase que
     termina en `-sec` o en `-titulo` es un rotulo de seccion— y asi la
     pantalla que se escriba manana nace con el nombre bien.
     `sd-sec-pie` NO entra, y por eso la regla exige que TERMINE ahi: el pie
     ("289 renglones · leidos en 1.589 ms") esta mas cerca de la tabla que el
     rotulo, asi que una regla floja lo agarraria primero y el archivo se
     llamaria con el pie. */
  var ROTULOS = 'h1,h2,h3,h4,h5,h6,.mv-sec,.db-sec,.rt-sec,.seg-titulo-h,.mv-titulo';
  function esRotulo(el){
    if (!el || !el.matches) return false;
    if (el.matches(ROTULOS)) return true;
    var cs = String(el.className || '').split(/\s+/);
    for (var i = 0; i < cs.length; i++)
      if (/(^|-)(sec|titulo)$/.test(cs[i])) return true;
    return false;
  }
  function buscarAdentro(el){
    if (!el || !el.querySelectorAll) return null;
    var todos = el.querySelectorAll('*');
    for (var i = 0; i < todos.length; i++) if (esRotulo(todos[i])) return todos[i];
    return null;
  }
  var tope = document.getElementById('contenido');
  var n = tabla, pasos = 0;
  while (n && n !== tope && pasos++ < 10){
    var a = n.previousElementSibling;
    while (a){
      if (esRotulo(a)){
        var t = bajarPrimeraLinea(a);
        if (t) return t;
      }
      var h = buscarAdentro(a);
      if (h){
        var t2 = bajarPrimeraLinea(h);
        if (t2) return t2;
      }
      a = a.previousElementSibling;
    }
    n = n.parentElement;
  }
  var tm = document.getElementById('tituloModulo');
  return tm ? (tm.textContent || '').trim() : 'Detalle';
}

/* El rotulo suele traer colgado un contador ("De donde sale el costo
   4 calidades"): se queda con la primera linea, que es el nombre. */
function bajarPrimeraLinea(el){
  var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
  var hijo = el.firstChild;
  if (hijo && hijo.nodeType === 3 && hijo.nodeValue.trim())
    t = hijo.nodeValue.replace(/\s+/g, ' ').trim();
  return t.slice(0, 90);
}

function bajarNombreArchivo(t){
  return String(t || 'detalle').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').trim().replace(/\s+/g, '-').slice(0, 60) || 'detalle';
}

/* El importe para el texto del resumen de la hoja de controles. Va con
   separador de miles y dos decimales, igual que la pantalla: un numero suelto
   en un titulo se lee mal. */
function bajarPlataTxt(n){
  var v = Number(n) || 0;
  return '$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function bajarHoy(){
  var d = new Date();
  return d.toLocaleDateString('es-AR', { day:'2-digit', month:'2-digit', year:'numeric' }) +
         ' ' + d.toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit' });
}

function bajarArchivo(bytes, tipo, nombre){
  var url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
  var a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 20000);
}

/* =====================================================================
   EXCEL
   El archivo lleva arriba de todo QUÉ es, CON QUÉ FILTROS y CUÁNDO se
   bajó. Sin eso, una planilla suelta en un mail no se puede volver a
   atar a la pantalla que la produjo.
   Los números van como números y las fechas como fechas: una cifra
   guardada como texto no se suma, y eso ya pasó una vez en este
   proyecto con `ultima_venta`.
   ===================================================================== */
function bajarAExcel(tabla, boton){
  var rotulo = boton.textContent;
  boton.disabled = true; boton.textContent = 'Armando\u2026';
  Promise.resolve().then(function(){
    var d = bajarLeerTabla(tabla);
    if (!d.filas.length) throw new Error('No hay renglones para bajar.');
    var titulo = bajarTitulo(tabla), filtros = bajarFiltros();
    var modulo = ((document.getElementById('tituloModulo') || {}).textContent || 'DISSAN').trim();

    var filas = d.filas.map(function(f){
      return d.encabezados.map(function(_, c){
        var cel = f[c];
        return (cel && cel.t !== 'vacio') ? cel : { v:null, t:'vacio' };
      });
    });

    /* el formato de cada columna sale de lo que de verdad tiene adentro */
    var formatos = d.tipos.map(function(t, k){
      if (t.tipo !== 'num') return '';
      if (t.pct) return 'pct';
      var entero = true;
      for (var r = 0; r < filas.length; r++){
        var v = filas[r][k];
        if (v && v.t === 'num' && !Number.isInteger(v.v)) { entero = false; break; }
      }
      return entero ? 'ent' : 'num';
    });

    var anchos = d.encabezados.map(function(e, k){
      var a = Math.max(10, e.length + 3);
      for (var r = 0; r < Math.min(filas.length, 300); r++){
        var cel = filas[r][k];
        if (!cel || cel.t === 'vacio') continue;
        var L = (cel.t === 'num') ? String(Math.round(cel.v)).length + 5
              : (cel.t === 'fecha' ? 11 : String(cel.v).length);
        if (L + 2 > a) a = L + 2;
      }
      return Math.min(44, a);
    });

    var libro = [{
      nombre: 'Detalle',
      titulo: ['DISSAN \u00b7 ' + modulo, titulo,
               filtros.length ? 'Filtros: ' + filtros.join('  \u00b7  ') : 'Sin filtros',
               d.filas.length + (d.filas.length === 1 ? ' rengl\u00f3n' : ' renglones') +
               ' \u00b7 bajado el ' + bajarHoy()],
      encabezados: d.encabezados, filas: filas, formatos: formatos, anchos: anchos,
      /* si la pantalla muestra totales, el archivo los trae como fila de
         totales de una tabla de Excel. Si no los muestra, no se inventa una:
         `totales` queda en null y la hoja sale como siempre. */
      totales: d.totales
    }];

    /* ---------- LA HOJA DE CONTROLES ----------                 10/11/2026
       Las columnas marcadas `data-no-baja` salen de la hoja 1 -que tiene que
       quedar igual a la planilla del contador- y vienen a parar aca, con las
       columnas `data-clave` al lado para poder ir a buscar el renglon.
       Pedido textual del usuario: "NO LAS SAQUES SI ES QUE SIRVEN, MANDALAS A
       UN REPORTE EN OTRA HOJA DEL LIBRO EXCEL".
       Arriba van SOLO los renglones que no cierran, del peor al mejor: una
       hoja con 3.125 ceros no se mira. Si cierran todos, la hoja lo dice en
       una linea en vez de quedar vacia -una hoja vacia no se distingue de una
       hoja rota-. */
    if (d.encCtrl.length){
      var peor = function(fc){
        var p = 0;
        for (var i = 0; i < fc.length; i++)
          if (fc[i] && fc[i].t === 'num' && Math.abs(fc[i].v) > p) p = Math.abs(fc[i].v);
        return p;
      };
      var idx = [];
      for (var i2 = 0; i2 < d.ctrl.length; i2++) if (peor(d.ctrl[i2]) >= 0.005) idx.push(i2);
      idx.sort(function(a, b){ return peor(d.ctrl[b]) - peor(d.ctrl[a]); });

      var sumas = d.encCtrl.map(function(){ return 0; });
      var cuenta = d.encCtrl.map(function(){ return 0; });
      for (var r2 = 0; r2 < d.ctrl.length; r2++){
        for (var c2 = 0; c2 < d.encCtrl.length; c2++){
          var ce = d.ctrl[r2][c2];
          if (ce && ce.t === 'num' && Math.abs(ce.v) >= 0.005){
            sumas[c2] += Math.abs(ce.v); cuenta[c2]++;
          }
        }
      }
      /* CUANTOS DE CADA CONTROL SON CENTAVOS. Lo pregunto porque el resumen
         \u00ab231 renglones, $495,20\u00bb asusta y no dice nada: medido sobre octubre
         2026, 224 de esos 231 son de CINCO CENTAVOS o menos y la mediana es
         DOS CENTAVOS. Sin ese dato, una deriva de redondeo se lee como plata
         que falta.                                              17/11/2026 */
      var centavos = d.encCtrl.map(function(){ return 0; });
      var peorCol  = d.encCtrl.map(function(){ return 0; });
      for (var r3 = 0; r3 < d.ctrl.length; r3++){
        for (var c3 = 0; c3 < d.encCtrl.length; c3++){
          var ce3 = d.ctrl[r3][c3];
          if (!ce3 || ce3.t !== 'num') continue;
          var a3 = Math.abs(ce3.v);
          if (a3 < 0.005) continue;
          if (a3 > peorCol[c3]) peorCol[c3] = a3;
          if (a3 <= 1) centavos[c3]++;
        }
      }

      /* EL RESUMEN SEPARA LO QUE ES UN DEFECTO DE LO QUE ES UNA DERIVA.
         Hasta hoy los metia a los tres bajo el mismo rotulo: \u00abRenglones que
         NO cierran\u00bb. Para 224 de 231 eso era FALSO \u2014cierran, con dos centavos
         de redondeo\u2014 y mezclar una alarma real con una deriva explicada es
         como se apaga una alarma. Quien dice cual es cual es LA PANTALLA, con
         `data-deriva`: aca no hay ninguna lista de nombres. */
      var resumen = [];
      d.encCtrl.forEach(function(e, k){
        var nom = e.r || e;
        if (!e.deriva){
          /* UN CONTROL DE DEFECTO QUE GRITA POR CENTAVOS SE APAGA IGUAL QUE
             UNO DE DERIVA. La primera version de esta hoja decia \u00abESTO SI ES
             UN DEFECTO\u00bb sobre CINCO CENTAVOS repartidos en 5 renglones de
             octubre 2024: acabo de hacer, del otro lado, lo mismo que estaba
             arreglando. Lo encontre abriendo la hoja, no mirando el codigo.
             El corte es el MISMO que usa la puerta `el archivo bajado` \u2014un
             peso\u2014 asi que no hay un numero nuevo inventado aca.   17/11/2026 */
          if (cuenta[k] === 0){
            resumen.push('\u2713 ' + nom + ': CIERRA EN LOS ' + d.filas.length +
              ' RENGLONES. Si alguna vez no diera cero, seria plata que falta.');
          } else if (peorCol[k] <= 1){
            resumen.push('\u2713 ' + nom + ': cierra en los ' + d.filas.length +
              ' renglones salvo ' + cuenta[k] + ' de CENTAVOS (el peor, ' +
              bajarPlataTxt(peorCol[k]) + '; ' + bajarPlataTxt(sumas[k]) +
              ' entre todos). Es el redondeo de Tango, no plata que falte.');
          } else {
            resumen.push('\u2716 ' + nom + ': ' + cuenta[k] +
              (cuenta[k] === 1 ? ' rengl\u00f3n' : ' renglones') + ', ' +
              bajarPlataTxt(sumas[k]) + ' en valor absoluto, el peor ' +
              bajarPlataTxt(peorCol[k]) + '. ESTO SI ES UN DEFECTO: las partes ' +
              'del renglon no dan su total. Mirar los que pasan de un peso.');
          }
          return;
        }
        if (cuenta[k] === 0){
          resumen.push('\u2713 ' + nom + ': sin deriva en esta corrida.');
          return;
        }
        resumen.push('\u2022 ' + nom + ' (DERIVA DECLARADA, no es un defecto): ' +
          cuenta[k] + (cuenta[k] === 1 ? ' rengl\u00f3n' : ' renglones') + ', ' +
          bajarPlataTxt(sumas[k]) + ' en valor absoluto, de los cuales ' + centavos[k] +
          ' son de UN PESO O MENOS y el peor es ' + bajarPlataTxt(peorCol[k]) + '. ' +
          e.deriva);
      });

      var encC = d.encClave.concat(d.encCtrl.map(function(e){ return e.r || e; }));
      var filC = idx.map(function(i3){
        return d.claves[i3].concat(d.ctrl[i3]).map(function(cel){
          return (cel && cel.t !== 'vacio') ? cel : { v:null, t:'vacio' };
        });
      });
      if (!filC.length){
        var vacio = encC.map(function(_, k){
          return k === 0 ? { v:'Cierran todos los renglones', t:'texto' } : { v:null, t:'vacio' };
        });
        filC = [vacio];
      }
      libro.push({
        nombre: 'Controles',
        titulo: ['DISSAN \u00b7 ' + modulo + ' \u00b7 CONTROLES', titulo,
                 'Cada control dice abajo si lo suyo es un DEFECTO o una DERIVA declarada. ' +
                 'Se listan los renglones con alguna diferencia, del peor al mejor; los que ' +
                 'no tienen ninguna no se listan.']
                .concat(resumen)
                .concat([d.filas.length + ' renglones controlados \u00b7 ' + idx.length +
                         ' con diferencia \u00b7 bajado el ' + bajarHoy()]),
        encabezados: encC,
        filas: filC,
        formatos: encC.map(function(_, k){ return k < d.encClave.length ? '' : 'num'; }),
        anchos: encC.map(function(e){ return Math.min(32, Math.max(14, e.length + 4)); })
      });
    }

    return bajarXlsx(libro).then(function(bytes){
      bajarArchivo(bytes,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        bajarNombreArchivo(titulo) + '.xlsx');
      boton.textContent = 'Bajado \u00b7 ' + d.filas.length;
      setTimeout(function(){ boton.textContent = rotulo; }, 5000);
      bajarAvisoVistaProtegida(boton);
    });
  }).catch(function(e){
    boton.textContent = 'No se pudo: ' + (e.message || e);
    setTimeout(function(){ boton.textContent = rotulo; }, 7000);
  }).then(function(){ boton.disabled = false; });
}

/* =====================================================================
   PDF
   Apaisado siempre: estas tablas tienen hasta 24 columnas y en vertical
   no entra ninguna. El encabezado repite en cada hoja y el pie numera,
   para que un informe impreso de 30 páginas siga siendo legible.
   ===================================================================== */
function bajarAPDF(tabla, boton){
  var rotulo = boton.textContent;
  boton.disabled = true; boton.textContent = 'Armando\u2026';
  Promise.resolve().then(function(){
    var d = bajarLeerTabla(tabla);
    if (!d.filas.length) throw new Error('No hay renglones para bajar.');
    var titulo = bajarTitulo(tabla), filtros = bajarFiltros();
    var modulo = ((document.getElementById('tituloModulo') || {}).textContent || 'DISSAN').trim();

    /* el texto que va al PDF es EL QUE SE VE EN PANTALLA, para que el
       papel y la pantalla digan lo mismo; el Excel se lleva el exacto. */
    var filas = d.filas.map(function(f){
      return f.map(function(cel, k){
        if (!cel || cel.t === 'vacio') return '';
        if (cel.t === 'fecha' && cel.v instanceof Date)
          return cel.v.toLocaleDateString('es-AR', {day:'2-digit',month:'2-digit',year:'numeric'});
        if (cel.t === 'num'){
          /* UN AÑO NO ES UN IMPORTE.                          01/11/2026
             Si la COLUMNA no es numerica, este numero esta ahi de prestado
             —la columna Año del comparativo de Ventas, que ademas termina
             en "Total"— y formatearlo le mete un separador de miles que la
             pantalla no tiene: 2024 salia "2.024". Es la OC 5245 que salia
             5.245 (23/10) un piso mas abajo. En esa columna va el texto de
             la pantalla, tal cual, que es justo lo que este PDF promete. */
          if (!(d.tipos[k] && d.tipos[k].tipo === 'num'))
            return cel.txt !== undefined ? cel.txt : String(cel.v);
          return cel.v.toLocaleString('es-AR', { maximumFractionDigits:2 }) +
                 (d.tipos[k] && d.tipos[k].pct ? '%' : '');
        }
        return String(cel.v);
      });
    });

    var bytes = bajarPdf({
      titulo: 'DISSAN \u00b7 ' + modulo,
      subtitulo: titulo,
      pie: [ filtros.length ? 'Filtros: ' + filtros.join('  \u00b7  ') : 'Sin filtros',
             d.filas.length + ' renglones \u00b7 ' + bajarHoy() ],
      encabezados: d.encabezados,
      filas: filas,
      alinear: d.tipos.map(function(t){ return t.tipo === 'num' ? 'der' : 'izq'; }),
      /* las fechas tampoco se recortan: ver la nota en bajar-formatos.js */
      fijas:   d.tipos.map(function(t){ return t.tipo === 'fecha' || t.cod; })
    });
    bajarArchivo(bytes, 'application/pdf', bajarNombreArchivo(titulo) + '.pdf');
    boton.textContent = 'Bajado \u00b7 ' + d.filas.length;
    setTimeout(function(){ boton.textContent = rotulo; }, 5000);
  }).catch(function(e){
    boton.textContent = 'No se pudo: ' + (e.message || e);
    setTimeout(function(){ boton.textContent = rotulo; }, 7000);
  }).then(function(){ boton.disabled = false; });
}

/* =====================================================================
   LA BARRA, PUESTA SOLA EN TODA TABLA
   Un MutationObserver sobre #contenido: cada vez que una pantalla
   repinta (apretar Calcular, cambiar de vista, abrir un detalle) las
   tablas nuevas reciben su barra. Ninguna queda sin la opción, que es
   exactamente lo que se pidió.
   ===================================================================== */
/* true si la tabla no tiene ni un renglón de datos: todas sus filas son
   carteles ("Cargando...", "No se encontraron usuarios"), o sea una sola
   celda abarcando todas las columnas. Se mide contra la cantidad de
   columnas del encabezado; si no hay encabezado, alcanza con que la fila
   tenga una celda sola con colspan. */
function bajarSoloCartel(t){
  var ths = t.querySelectorAll('thead th').length;
  var trs = t.querySelectorAll('tbody tr');
  if (!trs.length) return true;
  for (var i = 0; i < trs.length; i++){
    var celdas = trs[i].children;
    if (celdas.length !== 1) return false;               /* hay datos */
    var span = parseInt(celdas[0].getAttribute('colspan') || '1', 10);
    if (!(span > 1 || (ths && span >= ths))) return false;
  }
  return true;
}

function bajarPonerBotones(){
  var cont = document.getElementById('contenido');
  if (!cont) return;
  var tablas = cont.querySelectorAll('table');
  for (var i = 0; i < tablas.length; i++){
    var t = tablas[i];
    if (t.dataset.bajar === '1') continue;
    if (t.closest('.modal-fondo')) continue;        /* los modales no son grillas */
    if (!t.querySelector('tbody tr')) continue;     /* todavía no tiene datos */
    /* UN CARTEL NO ES UNA GRILLA.                              02/11/2026
       Encontrado por la puerta del archivo bajado, al destaparse la pantalla
       de Usuarios: su tabla tenía un solo renglón que decía "No se
       encontraron usuarios", le poníamos los botones igual, y al apretarlos
       contestaban "No hay renglones para bajar". Un botón que no puede
       funcionar nunca es peor que no tenerlo: el usuario lo aprieta, no pasa
       nada, y deja de confiar en los que sí andan.
       La regla es genérica, no una lista de pantallas: un renglón de aviso es
       una fila con UNA sola celda que abarca todas las columnas (colspan).
       Si TODAS las filas son así, no hay datos. */
    if (bajarSoloCartel(t)) continue;
    t.dataset.bajar = '1';

    var barra = document.createElement('div');
    barra.className = 'bajar-barra';
    barra.innerHTML =
      '<button type="button" class="bajar-btn" data-que="excel">' + BAJAR_ICONO_XLS +
      'Excel</button>' +
      '<button type="button" class="bajar-btn" data-que="pdf">' + BAJAR_ICONO_PDF +
      'PDF</button>' +
      /* ARRANCA OCULTO Y SE PRENDE RECIEN DESPUES DE BAJAR.      02/12/2026
         El aviso no es un cartel permanente: en 23 pantallas y ~40 grillas
         seria ruido, y un cartel que esta siempre se deja de leer -la misma
         razon por la que una puerta que grita siempre se apaga-. Aparece en
         el momento en que sirve: cuando el archivo ya esta en Descargas. */
      '<span class="bajar-nota" hidden>' + BAJAR_AVISO_VISTA + '</span>';

    (function(tabla, barra){
      barra.addEventListener('click', function(ev){
        var b = ev.target.closest('.bajar-btn');
        if (!b) return;
        if (b.getAttribute('data-que') === 'excel') bajarAExcel(tabla, b);
        else bajarAPDF(tabla, b);
      });
    })(t, barra);

    /* la barra va arriba de la caja que envuelve la tabla, no adentro:
       adentro queda atrapada por el scroll horizontal y no se encuentra */
    var caja = t.parentElement;
    var envoltorio = (caja && caja !== cont && /caja|wrap|tb/.test(caja.className || ''))
                     ? caja : t;
    envoltorio.parentNode.insertBefore(barra, envoltorio);

    /* y recien ahora se prende el «el Excel y el PDF bajan las N» del paginado
       de ESA tabla, que filas.js escribe oculto. La funcion vive en filas.js,
       que es el dueño del span: UNA sola copia, llamada desde los dos lados,
       porque los dos archivos corren con MutationObserver y no hay orden
       garantizado entre ellos.                                  16/11/2026 */
    if (typeof filasAvisoDeBajar === 'function') filasAvisoDeBajar(t);
  }
}

var BAJAR_ICONO_XLS =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/>' +
  '<path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4 18v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/></svg>';
var BAJAR_ICONO_PDF = BAJAR_ICONO_XLS;

/* EL AVISO DE LA VISTA PROTEGIDA DE EXCEL.                       02/12/2026

   DISSAN aviso que el Excel que baja el panel "no te permite hacer nada: ni
   copiar, ni agregar hojas". MEDIDO sobre el archivo que genera este mismo
   codigo, abriendolo como lo que es -un zip-: NO trae `sheetProtection`, ni
   `workbookProtection`, ni `lockStructure`, ni `fileSharing
   readOnlyRecommended`, ni `protectedRange`. Y se puede usar entero: se le
   copio un bloque, se le AGREGO UNA HOJA, se guardo y se volvio a abrir con
   las 3 hojas y los 257 renglones intactos; LibreOffice tambien lo abrio y lo
   reescribio sin un solo aviso de reparacion.

   O sea que el candado no esta en el archivo: es la VISTA PROTEGIDA de Excel,
   que Windows le aplica a TODO archivo bajado de internet (la marca de zona
   que el navegador le pega al descargarlo). En ese modo Excel bloquea copiar,
   editar y agregar hojas a proposito, y por eso se ve igual que un archivo
   protegido. No hay nada que se pueda escribir ADENTRO del .xlsx que lo
   evite: la marca la pone el sistema, afuera.

   Lo unico que si esta de nuestro lado es DECIRLO en el momento en que pasa,
   en vez de que lo averigüen preguntandonos. La salida definitiva -agregar el
   panel a Sitios de confianza, una sola vez- es de la maquina de ellos y esta
   escrita en el documento del dia. */
var BAJAR_AVISO_VISTA =
  'Si Excel lo abre en Vista protegida, apretá «Habilitar edición» ' +
  'en la barra amarilla y quedá editable. Para que no vuelva a pasar: botón ' +
  'derecho sobre el archivo → Propiedades → Desbloquear.';

/* UNA SOLA COPIA, llamada desde donde la descarga de verdad termino bien
   (30/10, `listas`). Si el boton no esta en una barra -no deberia pasar- no
   hace nada y no rompe la descarga: un aviso que rompe lo que acompaña es
   peor que no tenerlo (10/11). */
function bajarAvisoVistaProtegida(boton){
  try {
    var barra = boton && boton.closest && boton.closest('.bajar-barra');
    var nota  = barra && barra.querySelector('.bajar-nota');
    if (nota) nota.removeAttribute('hidden');
  } catch (e){ /* en silencio */ }
}

(function(){
  function arrancar(){
    var cont = document.getElementById('contenido');
    if (!cont) return;
    bajarPonerBotones();
    var pendiente = null;
    new MutationObserver(function(){
      clearTimeout(pendiente);
      pendiente = setTimeout(bajarPonerBotones, 120);
    }).observe(cont, { childList:true, subtree:true });
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
/* 13/12/2026: github.io lo servia VACIO (HTTP 200, 0 bytes) mientras el repositorio lo tenia entero. Esta linea cambia el contenido para que el CDN de Pages lo reponga en todos sus nodos. */
