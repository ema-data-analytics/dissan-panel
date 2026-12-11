/* ===================================================================
   ARMAR UN .xlsx Y UN .pdf SIN NINGUNA BIBLIOTECA         23/10/2026
   -------------------------------------------------------------------
   POR QUE A MANO Y NO CON SheetJS / jsPDF.

   Dos razones, y la segunda es la que manda:

   1. El panel es una pagina publica que muestra los margenes de la
      empresa. Cada script de terceros que se le cuelga es una pieza
      mas que puede caerse o cambiar debajo de los pies.

   2. NO PUEDO PROBAR LO QUE NO PUEDO CORRER. El contenedor donde
      trabajo no llega a cdnjs, asi que una biblioteca traida de un CDN
      se subiria SIN haberla ejecutado una sola vez. La regla del
      proyecto es que no se entrega nada sin verlo funcionar. Escrito
      a mano, el archivo se arma, se baja y se ABRE en el control
      local, renglon por renglon, antes de subir.

   Lo que hay aca:
     bajarZip(archivos)   -> Uint8Array con un ZIP valido (deflate-raw
                             nativo del navegador, STORED si no esta)
     bajarXlsx(hoja)      -> Uint8Array con un libro de Excel
     bajarPdf(doc)        -> Uint8Array con un PDF apaisado

   LAS DOS TRAMPAS QUE ESTE ARCHIVO TIENE QUE RESPETAR:
     - Un numero guardado como TEXTO no se suma en Excel. Ya paso en
       este proyecto con `ultima_venta`. Por eso cada celda declara su
       tipo y los numeros van como numeros.
     - Las fechas de Excel son un SERIAL desde el 31/12/1899, y Excel
       arrastra el error del 29/02/1900 que no existio. Por eso el
       serial se calcula con esa base y no con una resta ingenua.
   =================================================================== */

/* ---------- CRC32, que el ZIP exige por archivo ---------- */
var BAJAR_CRC_TABLA = (function(){
  var t = new Uint32Array(256);
  for (var n = 0; n < 256; n++){
    var c = n;
    for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function bajarCrc32(bytes){
  var c = 0xFFFFFFFF;
  for (var i = 0; i < bytes.length; i++)
    c = BAJAR_CRC_TABLA[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function bajarUtf8(s){ return new TextEncoder().encode(s); }

/* deflate-raw nativo. Si el navegador no lo tiene, el archivo va sin
   comprimir: mas grande, pero valido. Nunca se cae por esto. */
function bajarDeflate(bytes){
  if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
  try {
    var cs = new CompressionStream('deflate-raw');
    return new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer()
      .then(function(ab){ return new Uint8Array(ab); })
      .catch(function(){ return null; });
  } catch (e) { return Promise.resolve(null); }
}

/* ---------- el ZIP ---------- */
function bajarZip(archivos){
  var trabajos = archivos.map(function(a){
    var crudo = (a.datos instanceof Uint8Array) ? a.datos : bajarUtf8(a.datos);
    return bajarDeflate(crudo).then(function(comp){
      var usa = (comp && comp.length < crudo.length) ? comp : null;
      return { nombre: a.nombre, crudo: crudo, cuerpo: usa || crudo,
               metodo: usa ? 8 : 0, crc: bajarCrc32(crudo) };
    });
  });

  return Promise.all(trabajos).then(function(fs){
    var partes = [], central = [], off = 0;

    function u16(n){ return [n & 0xFF, (n >>> 8) & 0xFF]; }
    function u32(n){ return [n & 0xFF, (n >>> 8) & 0xFF, (n >>> 16) & 0xFF, (n >>> 24) & 0xFF]; }

    fs.forEach(function(f){
      var nom = bajarUtf8(f.nombre);
      var loc = [].concat([0x50,0x4B,0x03,0x04], u16(20), u16(0x0800), u16(f.metodo),
                          u16(0), u16(0), u32(f.crc), u32(f.cuerpo.length),
                          u32(f.crudo.length), u16(nom.length), u16(0));
      partes.push(new Uint8Array(loc), nom, f.cuerpo);
      central.push({ f: f, nom: nom, off: off });
      off += loc.length + nom.length + f.cuerpo.length;
    });

    var inicioCentral = off, largoCentral = 0;
    central.forEach(function(c){
      var cab = [].concat([0x50,0x4B,0x01,0x02], u16(20), u16(20), u16(0x0800),
                          u16(c.f.metodo), u16(0), u16(0), u32(c.f.crc),
                          u32(c.f.cuerpo.length), u32(c.f.crudo.length),
                          u16(c.nom.length), u16(0), u16(0), u16(0), u16(0),
                          u32(0), u32(c.off));
      partes.push(new Uint8Array(cab), c.nom);
      largoCentral += cab.length + c.nom.length;
    });

    var fin = [].concat([0x50,0x4B,0x05,0x06], u16(0), u16(0),
                        u16(central.length), u16(central.length),
                        u32(largoCentral), u32(inicioCentral), u16(0));
    partes.push(new Uint8Array(fin));

    var total = partes.reduce(function(a, p){ return a + p.length; }, 0);
    var salida = new Uint8Array(total), p = 0;
    partes.forEach(function(x){ salida.set(x, p); p += x.length; });
    return salida;
  });
}

/* ---------- el .xlsx ----------
   hoja = { nombre, encabezados:[...], filas:[[celda,...]], formatos:[...],
            anchos:[...], titulo:[lineas de arriba] }
   celda = { v, t } con t en 'num' | 'fecha' | 'texto' | 'vacio'        */
function bajarXmlEsc(s){
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
    /* los caracteres de control rompen el XML y Excel se niega a abrir */
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

/* El serial de Excel: dias desde el 31/12/1899, con el salteo del bug
   del 29/02/1900 (Excel cree que existio; antes de esa fecha hay que
   restar uno). */
function bajarSerialFecha(d){
  var utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  var base = Date.UTC(1899, 11, 30);
  return Math.round((utc - base) / 86400000);
}

function bajarCol(n){                /* 0 -> A, 26 -> AA */
  var s = '';
  n += 1;
  while (n > 0){ var r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = (n - r - 1) / 26; }
  return s;
}

/* El envoltorio: acepta una hoja o un arreglo de hojas y arma el libro.
   `bajarUnaHoja` devuelve el XML de una sola; aca se juntan y se escriben las
   piezas del .xlsx con tantas sheetN.xml como hojas haya. */
/* LOS ESTILOS SON LOS MISMOS PARA TODAS LAS HOJAS DEL LIBRO.  10/11/2026
   Estaban adentro del armador de la hoja; al pasar a varias hojas tienen
   que salir una sola vez, porque xl/styles.xml es uno solo para el libro. */
function bajarEstilosXlsx(){
  var FMT = ['#,##0.00', '#,##0', '0.0"%"', 'dd/mm/yyyy', '#,##0.0000'];
  var numFmts = FMT.map(function(f, i){
    return '<numFmt numFmtId="' + (164 + i) + '" formatCode="' + bajarXmlEsc(f) + '"/>';
  }).join('');
  /* El '' + va PEGADO al return a proposito.  10/11/2026
     Un `return` solo en su renglon devuelve undefined: JavaScript le inserta
     el punto y coma antes de la cadena. `node --check` lo da por bueno porque
     es sintaxis valida. Dejo asi los 13 Excel del panel con styles.xml en 0
     bytes, y la puerta "el archivo bajado" los abrio con openpyxl y corto el
     push. No se parte este renglon nunca. */
  return '' +
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="' + FMT.length + '">' + numFmts + '</numFmts>' +
    '<fonts count="3">' +
      '<font><sz val="11"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="12"/><color rgb="FF123252"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="3">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF123252"/>' +
      '<bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="8">' +
      '<xf numFmtId="0"   fontId="0" fillId="0" borderId="0" xfId="0"/>' +            /* 0 texto  */
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="0"   fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' + /* 5 titulo */
      '<xf numFmtId="0"   fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" ' +
          'applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="168" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';
}

function bajarXlsx(hojas){
  var lista = Array.isArray(hojas) ? hojas.filter(function(h){ return h; }) : [hojas];
  if (!lista.length) lista = [{ nombre:'Detalle', encabezados:[], filas:[], formatos:[] }];

  /* `idTabla` tiene que ser UNICO en todo el libro, no por hoja: dos tablas
     con el mismo id hacen que Excel pida reparar el archivo. */
  var nTablas = 0;
  var armadas = lista.map(function(h, i){
    h.primera = (i === 0);
    if (h.totales && h.totales.length) h.idTabla = ++nTablas;
    return bajarUnaHoja(h);
  });
  var xmls   = armadas.map(function(a){ return a.sheet; });
  var tablas = armadas.map(function(a){ return a.tabla; });
  var nombres = lista.map(function(h, i){
    return bajarXmlEsc(String(h.nombre || ('Hoja' + (i+1))).slice(0, 31)
             .replace(/[\\\/\?\*\[\]:]/g, ' '));
  });

  var piezas = [
    { nombre: '[Content_Types].xml', datos:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      xmls.map(function(x, i){
        return '<Override PartName="/xl/worksheets/sheet' + (i+1) + '.xml" ' +
               'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      }).join('') +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      tablas.map(function(t, i){
        return t ? '<Override PartName="/xl/tables/table' + (i+1) + '.xml" ' +
                   'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>' : '';
      }).join('') +
      '</Types>' },
    { nombre: '_rels/.rels', datos:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>' },
    { nombre: 'xl/workbook.xml', datos:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      /* `bookViews` DICE CUAL HOJA ESTA ACTIVA, Y VA ANTES DE `sheets`.
         Sin el, la hoja activa queda librada al valor por defecto y a lo que
         diga cada `tabSelected`. Con dos o mas hojas agrupadas, Excel
         tambien contesta "Esta accion no funcionara en selecciones
         multiples" y escribe en todas a la vez. Lo escriben openpyxl y
         ExcelJS; nosotros no lo escribiamos.                     02/12/2026 */
      '<bookViews><workbookView activeTab="0"/></bookViews>' +
      '<sheets>' + nombres.map(function(n, i){
        return '<sheet name="' + n + '" sheetId="' + (i+1) + '" r:id="rId' + (i+1) + '"/>';
      }).join('') + '</sheets></workbook>' },
    { nombre: 'xl/_rels/workbook.xml.rels', datos:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      xmls.map(function(x, i){
        return '<Relationship Id="rId' + (i+1) + '" ' +
               'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" ' +
               'Target="worksheets/sheet' + (i+1) + '.xml"/>';
      }).join('') +
      '<Relationship Id="rId' + (xmls.length + 1) + '" ' +
      'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>' },
    { nombre: 'xl/styles.xml', datos: bajarEstilosXlsx() }
  ];
  xmls.forEach(function(x, i){
    piezas.push({ nombre: 'xl/worksheets/sheet' + (i+1) + '.xml', datos: x });
  });
  /* La tabla es una pieza aparte, y la hoja la alcanza por su propio
     archivo de relaciones. Sin el .rels, el <tablePart r:id="rId1"> apunta
     a la nada y Excel pide reparar el libro. */
  tablas.forEach(function(t, i){
    if (!t) return;
    piezas.push({ nombre: 'xl/tables/table' + (i+1) + '.xml', datos: t });
    piezas.push({ nombre: 'xl/worksheets/_rels/sheet' + (i+1) + '.xml.rels', datos:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" ' +
      'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" ' +
      'Target="../tables/table' + (i+1) + '.xml"/>' +
      '</Relationships>' });
  });
  return bajarZip(piezas);
}

function bajarUnaHoja(hoja){
  /* Los formatos que se usan, en el orden en que se declaran abajo.
     El 0 es el General de Excel; los nuestros empiezan en 164. */
  /* 'num4' se agregó el 27/10 para la planilla de precios de compra de Tango:
     ahí el precio viene con CUATRO decimales (6162,4152) y mostrarlo con dos
     haría creer que el archivo perdió los decimales. El valor guardado es el
     mismo; lo que cambia es lo que se ve al abrirlo.
     Los índices 0..6 NO se mueven: el nuevo va al final. */
  var IDX = { num:1, ent:2, pct:3, fecha:4, texto:0, titulo:5, enc:6, num4:7 };

  /* UN LIBRO PUEDE TENER VARIAS HOJAS.                        10/11/2026
     Hasta hoy esto armaba SIEMPRE una sola. Lo pidio el usuario para el
     subdiario: la hoja 1 tiene que quedar columna por columna igual a la del
     contador, y las columnas de CONTROL -que hoy encontraron $623.256,66 en
     compras y $8.000 en ventas- van en una segunda hoja en vez de perderse.
     Se acepta `bajarXlsx(hoja)` como siempre, o `bajarXlsx([hoja1, hoja2])`.
     Lo de abajo arma UNA hoja; el envoltorio de arriba lo llama por cada una. */
  var filas = [], nf = 1;

  (hoja.titulo || []).forEach(function(t){
    filas.push('<row r="' + nf + '"><c r="A' + nf + '" s="' + IDX.titulo +
               '" t="inlineStr"><is><t xml:space="preserve">' + bajarXmlEsc(t) +
               '</t></is></c></row>');
    nf++;
  });
  /* `sinBlanco` existe por la planilla de importacion de Tango, que es un
     formato FIJO: CUIT en A1, titulos en la fila 2 y los datos desde la 3. Un
     renglon en blanco de cortesia ahi corre todo una fila y Tango no lo lee.
     Por defecto queda como estaba, asi que ninguna otra pantalla cambia. */
  if ((hoja.titulo || []).length && !hoja.sinBlanco) nf++;   /* un renglon en blanco */

  var filaEnc = nf;
  var celdasEnc = hoja.encabezados.map(function(e, i){
    return '<c r="' + bajarCol(i) + nf + '" s="' + IDX.enc + '" t="inlineStr">' +
           '<is><t xml:space="preserve">' + bajarXmlEsc(e) + '</t></is></c>';
  }).join('');
  filas.push('<row r="' + nf + '" ht="22" customHeight="1">' + celdasEnc + '</row>');
  nf++;

  hoja.filas.forEach(function(f){
    var cs = '';
    for (var i = 0; i < hoja.encabezados.length; i++){
      var cel = f[i];
      if (!cel || cel.t === 'vacio' || cel.v === null || cel.v === undefined || cel.v === '')
        continue;
      var ref = bajarCol(i) + nf;
      if (cel.t === 'num'){
        /* EL FORMATO POR DEFECTO NO PUEDE SER PLATA.           01/11/2026
           Cuando la columna NO quedo declarada numerica (porque mezcla
           texto y numeros: el comparativo de Ventas tiene 2024, 2025, 2026
           y despues "Total"), esta linea caia igual en IDX.num, que son dos
           decimales, y el año 2024 se abria en Excel como 2.024,00.
           El primer intento de arreglo mando esos enteros a IDX.ent, que es
           `#,##0`, y la puerta lo volvio a cortar: el separador de miles
           tambien agrega algo que la pantalla no muestra — 2026 se abria
           "2.026", que es LA MISMA clase. Sin formato declarado va General,
           que muestra lo que muestra la pantalla. El valor nunca cambia:
           sigue siendo numero, se ordena y se suma igual. */
        var fmt = hoja.formatos[i] === 'pct'  ? IDX.pct
                : hoja.formatos[i] === 'ent'  ? IDX.ent
                : hoja.formatos[i] === 'num4' ? IDX.num4
                : hoja.formatos[i] === 'num'  ? IDX.num
                : IDX.texto;                 /* General: ni miles ni decimales */
        cs += '<c r="' + ref + '" s="' + fmt + '"><v>' + cel.v + '</v></c>';
      } else if (cel.t === 'fecha'){
        cs += '<c r="' + ref + '" s="' + IDX.fecha + '"><v>' +
              bajarSerialFecha(cel.v) + '</v></c>';
      } else {
        cs += '<c r="' + ref + '" s="' + IDX.texto + '" t="inlineStr">' +
              '<is><t xml:space="preserve">' + bajarXmlEsc(cel.v) + '</t></is></c>';
      }
    }
    filas.push('<row r="' + nf + '">' + cs + '</row>');
    nf++;
  });

  /* ===================================================================
     LA FILA DE TOTALES, Y LA TABLA DE EXCEL QUE LA SOSTIENE   14/11/2026
     ===================================================================
     Lo pidio el contador, y sus archivos lo muestran: "2026.09 COMPRAS
     contador asi lo envio.xlsx" no es un rango pelado — es una TABLA de
     Excel (Tabla1, A1:X405, TableStyleMedium2, rayado de filas), con
     headerRowCount=1 y **totalsRowCount=1**: 'Total' en la primera columna
     y `sum` en las 17 numericas.

     ES LA OTRA CARA DEL DEFECTO DEL 05/11. Entonces el TOTAL entraba al
     Excel como un renglon de datos mas —la palabra TOTAL en la columna
     FECHA, vacias las de CUIT y NUMERO— y se lo saco del <tbody>. Eso lo
     dejo FUERA del archivo. Ninguna de las dos era la forma correcta: la
     correcta es la fila de totales DE LA TABLA, que Excel entiende como
     tal, vuelve a sumar al filtrar y no se ordena junto con los datos.

     SE ESCRIBE LA FORMULA **Y** EL VALOR CALCULADO. Solo la formula haria
     que quien lea el archivo sin abrirlo en Excel —la puerta 12, que usa
     openpyxl con data_only— vea una celda vacia, y un total que el control
     no puede leer no es un total. Solo el valor perderia el recalculo al
     filtrar. Van los dos: <f> para Excel, <v> para todo lo demas.      */
  var hayTot = !!(hoja.totales && hoja.totales.length);
  var filaTot = 0;
  if (hayTot){
    filaTot = nf;
    var cst = '';
    for (var it = 0; it < hoja.encabezados.length; it++){
      var ct = hoja.totales[it];
      if (!ct || ct.v === null || ct.v === undefined || ct.v === '') continue;
      var reft = bajarCol(it) + nf;
      if (ct.t === 'num'){
        var fmtt = hoja.formatos[it] === 'pct'  ? IDX.pct
                 : hoja.formatos[it] === 'ent'  ? IDX.ent
                 : hoja.formatos[it] === 'num4' ? IDX.num4
                 : hoja.formatos[it] === 'num'  ? IDX.num
                 : IDX.texto;
        /* SUBTOTAL SOBRE EL RANGO, NO SOBRE LA TABLA.          17/11/2026
           Antes era SUBTOTAL(109, Tabla1[NETO 21%]) — una referencia
           ESTRUCTURADA, que sin tabla hace que Excel pida reparar el
           archivo. El rango hace exactamente lo mismo: 109 sigue
           ignorando las filas ocultas por un filtro. */
        cst += '<c r="' + reft + '" s="' + fmtt + '">' +
               '<f>SUBTOTAL(109,' + bajarCol(it) + (filaEnc + 1) +
                 ':' + bajarCol(it) + (nf - 1) + ')</f>' +
               '<v>' + ct.v + '</v></c>';
      } else {
        cst += '<c r="' + reft + '" s="' + IDX.enc + '" t="inlineStr">' +
               '<is><t xml:space="preserve">' + bajarXmlEsc(ct.v) + '</t></is></c>';
      }
    }
    filas.push('<row r="' + nf + '">' + cst + '</row>');
    nf++;
  }

  var ultima = bajarCol(hoja.encabezados.length - 1);
  var cols = '<cols>' + (hoja.anchos || []).map(function(a, i){
    return '<col min="' + (i+1) + '" max="' + (i+1) + '" width="' + a + '" customWidth="1"/>';
  }).join('') + '</cols>';

  var sheet =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    /* `tabSelected` SOLO EN LA PRIMERA. Si dos hojas dicen que estan
       seleccionadas, Excel abre el libro con las dos marcadas y cualquier cosa
       que se escriba cae en las dos a la vez. */
    '<sheetViews><sheetView workbookViewId="0"' + (hoja.primera ? ' tabSelected="1"' : '') + '>' +
      '<pane ySplit="' + filaEnc + '" topLeftCell="A' + (filaEnc + 1) +
      '" activePane="bottomLeft" state="frozen"/>' +
      /* EL PANEL CONGELADO SIN `selection` DEJA LA HOJA CON DOS PANELES
         SELECCIONADOS A LA VEZ.                                  02/12/2026
         =================================================================
         `activePane="bottomLeft"` dice cual es el panel activo y NO decia
         que hay seleccionado adentro. Sin ese dato, el `selection` que vale
         es el implicito del panel de ARRIBA (A1), asi que el libro abre con
         una celda marcada en cada panel: eso es una SELECCION MULTIPLE, y
         Excel contesta "Esta accion no funcionara en selecciones multiples"
         a la primera copia, sin que el que mira haya hecho nada raro.
         Medido el 02/12 sobre el archivo real bajado de la pantalla
         publicada (28.564 bytes): `<selection` no aparecia en ninguna de las
         dos hojas. openpyxl y ExcelJS —las dos implementaciones de
         referencia— escriben SIEMPRE el `selection` del panel activo al lado
         del `pane`. Nosotros eramos los unicos que no.
         El 17/11 se saco la tabla de Excel por ESTE MISMO mensaje y el
         mensaje siguio: la tabla no era la causa, o no era la unica. */
      '<selection pane="bottomLeft" activeCell="A' + (filaEnc + 1) +
      '" sqref="A' + (filaEnc + 1) + '"/>' +
    '</sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    ((hoja.anchos || []).length ? cols : '') +
    '<sheetData>' + filas.join('') + '</sheetData>' +
    /* NINGUNA HOJA BAJA COMO TABLA DE EXCEL.                  17/11/2026
       =================================================================
       LO PIDIO DISSAN, CON EL ERROR EN LA MANO. Al querer copiar datos
       del Excel de IVA Compras, Excel contesta "Esta accion no
       funcionara en selecciones multiples": es lo que tira cuando la
       seleccion cruza el borde de una TABLA. Textual del usuario:
       «no tomes como tablas, mandale datos nada mas asi no sale nada de
       esos problemas».

       Y LA TABLA LA HABIA PUESTO YO COPIANDO AL CONTADOR: su
       "2026.09 COMPRAS contador asi lo envio.xlsx" ES una tabla
       (Tabla1, TableStyleMedium2, totalsRowCount=1). La copie para que
       las dos planillas se pudieran poner lado a lado. El que USA el
       archivo pide lo contrario, y gana el que lo usa.

       QUE SE ROMPE CON ESTO, Y COMO QUEDA RESUELTO:
       1. La fila de totales usaba SUBTOTAL(109, Tabla1[COLUMNA]). Sin
          tabla, Excel pide reparar el libro. Ahora va sobre el RANGO.
          Sigue habiendo fila de totales y sigue sumando igual.
       2. La columna de control que DISSAN agrego a mano usa referencias
          estructuradas —=SUM(Tabla1[[#This Row],[EXENTO]:[OTROSIMP]])
          - Tabla1[[#This Row],[IMP_TOTAL]]—. Esa deja de funcionar. La
          equivalente con celdas normales hace lo mismo: en el subdiario
          de compras, con el encabezado en la fila 6, es
            =SUMA(G7:T7)-U7     y se arrastra hacia abajo.

       TAMPOCO VA AUTOFILTRO EN LAS HOJAS CON TOTALES: un filtro con una
       fila de totales pegada abajo la arrastra al ordenar. Las hojas sin
       totales siguen con su autofiltro, como hasta hoy: ahi no hay nada
       que se mueva y nadie reporto problema. */
    (hayTot ? '' : '<autoFilter ref="A' + filaEnc + ':' + ultima + (nf - 1) + '"/>') +
    '</worksheet>';

  /* Se devuelve SIEMPRE null: ninguna hoja lleva xl/tables/tableN.xml.
     `bajarNombreTabla` y `bajarRefEstruct` quedan vivas y sin uso —no se
     borra nada— por si algun dia hay que volver a armar una tabla. */
  return { sheet: sheet, tabla: null };
}

/* El nombre de la tabla NO puede tener espacios ni empezar con un numero:
   Excel rechaza el libro. Una por hoja, numeradas. */
function bajarNombreTabla(hoja){
  return 'Tabla' + (hoja.idTabla || 1);
}
/* Dentro de una referencia estructurada —Tabla1[NETO 21%]— los caracteres
   [ ] # ' se escapan con una comilla simple delante. Sin esto, un titulo
   con corchetes rompe la formula y Excel pide reparar el archivo. */
function bajarRefEstruct(nombre){
  return bajarXmlEsc(String(nombre === null || nombre === undefined ? '' : nombre)
    .replace(/(['\[\]#])/g, "'$1"));
}

/* ===================================================================
   EL PDF
   Apaisado A4. Helvetica con WinAnsiEncoding, que cubre todo el
   castellano (á é í ó ú ü ñ ¿ ¡ °) sin incrustar una fuente.
   Un caracter fuera de Latin-1 se reemplaza en vez de romper el
   archivo: un PDF que no abre es peor que uno con un simbolo de menos.
   =================================================================== */
function bajarPdfTexto(s){
  return String(s === null || s === undefined ? '' : s)
    .replace(/—|–/g, '-').replace(/·/g, '-')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/×/g, 'x').replace(/₨|…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}
function bajarPdfEsc(s){
  return bajarPdfTexto(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
/* Latin-1: un byte por caracter, que es lo que espera WinAnsiEncoding */
function bajarLatin1(s){
  var out = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xFF;
  return out;
}

/* Ancho real de un texto en Helvetica, para repartir las columnas y
   recortar lo que no entra. Tabla de anchos de las 95 imprimibles. */
var BAJAR_ANCHO_HELV = (function(){
  var w = {}, base =
    ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`' +
    'abcdefghijklmnopqrstuvwxyz{|}~';
  var tabla = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
               556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
               1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
               667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,
               556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,
               556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  for (var i = 0; i < base.length; i++) w[base[i]] = tabla[i] || 556;
  return w;
})();
function bajarAnchoTexto(s, pt){
  var t = bajarPdfTexto(s), a = 0;
  for (var i = 0; i < t.length; i++) a += (BAJAR_ANCHO_HELV[t[i]] || 556);
  return a * pt / 1000;
}
function bajarRecortar(s, pt, max){
  var completo = bajarPdfTexto(s);
  var t = completo;
  if (bajarAnchoTexto(t, pt) <= max) return t;
  while (t.length > 1 && bajarAnchoTexto(t + '...', pt) > max) t = t.slice(0, -1);

  /* UN CODIGO CORTADO SE LEE COMO OTRO CODIGO.                  11/12/2026
     Lo encontro la puerta del PDF el primer dia que llego a mirar la tabla de
     ordenes de compra del Margen: hasta hoy el juguete no tenia respuesta para
     api_oc_pedido_reporte, asi que NINGUNA puerta habia abierto nunca esa
     grilla con datos —el golpe del 10/11 con el Tablero, vivo en otra
     pantalla—. La descripcion «Picc intracraneal 1104B Dual Port 20GA» salia
     cortada terminando en «1104...», y eso rompe la promesa que este mismo
     archivo escribe en el subtitulo: «los numeros, las fechas y los codigos
     estan enteros». 1104B es un codigo metido adentro de un texto, y medio
     codigo se lee como otro codigo — la misma clase que $3.549.541.33 del
     14/10 y que «IVA 2...» del 14/11.
     Robarle ancho a los numeros para que el texto entre seria cambiar un
     defecto por otro (14/11), asi que lo que se hace es retroceder.
     Y LA PRIMERA VERSION DE ESTE ARREGLO QUEDO CORTA, lo encontro su propio
     test: miraba si el corte habia caido ADENTRO de la palabra, y da igual.
     «Bolsa 11045 2p/cv Light 70mm» recortada justo en el espacio sale
     «Bolsa 11045...», donde 11045 esta COMPLETO — y el que lo lee no tiene
     forma de saberlo: lee un numero que sigue. Asi que la regla no es «no
     cortar adentro de una palabra con digitos» sino LA ULTIMA PALABRA ANTES
     DE LOS PUNTOS NO PUEDE TENER DIGITOS, y se retrocede palabra por palabra
     hasta que no los tenga. Se pierde texto —y el subtitulo ya manda al Excel,
     que lo trae completo—; no se publica media cifra.
     LO QUE ESTO NO ARREGLA, declarado: si la celda es UNA SOLA palabra larga
     con digitos no hay a donde retroceder, y ahi sigue saliendo cortada. Esa
     columna tiene que declararse como codigo para que se lleve su ancho. */
  /* Y EL RECORTE PUEDE DEJAR UN ESPACIO ANTES DE LOS PUNTOS, asi que «la
     ultima palabra» era la cadena vacia y el bucle no retrocedia nunca:
     «Picc intracraneal 1104B ...» pasaba igual. Se le saca el espacio
     primero, y despues de cada retroceso. Lo encontro el mismo test. */
  t = t.replace(/\s+$/, '');
  var ult = t.lastIndexOf(' ');
  while (ult > 0 && /[0-9]/.test(t.slice(ult + 1))){
    t = t.slice(0, ult).replace(/\s+$/, '');
    ult = t.lastIndexOf(' ');
  }
  return t + '...';
}

/* UN CARTEL NO SE RECORTA: SE PARTE EN RENGLONES.           01/11/2026
   Encontrado por control/pdf.py en su primera corrida: en la Bitacora y en
   el detalle de Ventas habia palabras terminando en x=859,9 y x=860,4 sobre
   una hoja de 841,89. No eran de la tabla: eran del SUBTITULO, que se
   escribia en un solo renglon sin cortar y se iba del papel. Y lo peor es
   cual era ese cartel: el que avisa "ATENCION: N columnas de texto salen
   recortadas". El aviso del recorte se salia de la hoja.
   El pie si estaba clamped (`bajarRecortar(linea, 7, A - MX*2)`); el titulo
   y el subtitulo no. Un cartel recortado con "..." pierde justo el final,
   que es donde dice que hay que bajar el Excel, asi que se PARTE en
   renglones por palabra y la tabla baja lo que haga falta. */
function bajarEnvolver(s, pt, max, topeRenglones){
  var palabras = bajarPdfTexto(s).split(/\s+/).filter(function(p){ return p; });
  var renglones = [], actual = '';
  palabras.forEach(function(p){
    var prueba = actual ? actual + ' ' + p : p;
    if (bajarAnchoTexto(prueba, pt) <= max) { actual = prueba; return; }
    if (actual) renglones.push(actual);
    actual = p;
  });
  if (actual) renglones.push(actual);
  if (!renglones.length) return [''];
  if (topeRenglones && renglones.length > topeRenglones){
    var ultimo = renglones.slice(topeRenglones - 1).join(' ');
    renglones = renglones.slice(0, topeRenglones - 1);
    renglones.push(bajarRecortar(ultimo, pt, max));
  }
  return renglones;
}

/*  doc = { titulo, subtitulo, pie:[lineas], encabezados, filas:[[texto]],
           alinear:[ 'izq'|'der' ], anchos:[pt] }                        */
function bajarPdf(doc){
  /* LA HOJA LA MANDA EL DATO, IGUAL QUE EL ANCHO DE LA COLUMNA. 20/11/2026
     Hasta hoy eran siempre A4 apaisado. Con 18 columnas no entran: la puerta
     del archivo bajado corto «Lic10cmx...», una descripcion con digitos, y
     una palabra cortada con digitos no se distingue de un importe cortado —
     que es el defecto del 14/10. Achicar la letra no alcanza, y sacarle
     columnas al archivo seria tirar dato para tapar un problema de hoja.
     Desde 17 columnas va A3 apaisado. El umbral no es a ojo: 16 es el mismo
     que ya usaba `ptEnc` para bajar la letra, o sea donde esto ya apretaba.
     Las pantallas de 16 columnas o menos siguen saliendo EXACTAMENTE igual. */
  var ANCHA = doc.encabezados.length > 16;
  var A = ANCHA ? 1190.55 : 841.89;          /* apaisado: A3 o A4 */
  var L = ANCHA ?  841.89 : 595.28;
  var MX = 22, ARRIBA = 74, ABAJO = 30;
  var ptEnc = doc.encabezados.length > 16 ? 6 : 7.5;
  var ptFila = ptEnc;
  var altoFila = ptFila + 5;

  /* =================================================================
     EL ANCHO DE CADA COLUMNA — UN NUMERO NO SE CORTA NUNCA
     -----------------------------------------------------------------
     La primera version repartia el ancho a prorrata y el resultado fue
     "2.638.99..." y "161.399...": importes cortados, que es el mismo
     defecto que el 14/10 hizo leer $3.549.541.334 como $3.549.541,33.
     Un texto cortado se entiende; un numero cortado MIENTE.

     Entonces: las columnas de numeros y fechas se llevan PRIMERO todo
     el ancho que necesitan, y lo que sobra se reparte entre las de
     texto, que si se pueden recortar. Si ni siquiera los numeros
     entran, se achica la letra hasta que entren.
     ================================================================= */
  var util = A - MX * 2;
  /* "fijas" = las que NO se pueden recortar: numeros y fechas. Una fecha
     cortada ("01/...") miente igual que un importe cortado. */
  var esNum = doc.alinear.map(function(a, i){
    return a === 'der' || (doc.fijas && doc.fijas[i]);
  });
  var anchos, intentos = 0;

  function necesario(pt){
    return doc.encabezados.map(function(e, i){
      var m = bajarAnchoTexto(e, pt) + 6;
      var hasta = Math.min(doc.filas.length, 400);
      for (var r = 0; r < hasta; r++)
        m = Math.max(m, bajarAnchoTexto(doc.filas[r][i] || '', pt) + 6);
      return m;
    });
  }

  while (intentos++ < 8){
    var nec = necesario(ptFila);
    var pisoNum = 0, pideTexto = 0;
    nec.forEach(function(n, i){ if (esNum[i]) pisoNum += n; else pideTexto += n; });

    /* los numeros tienen que entrar enteros, con algo de aire para el texto */
    if (pisoNum <= util * 0.82 || ptFila <= 4.2){
      var sobra = Math.max(0, util - pisoNum);
      anchos = nec.map(function(n, i){
        if (esNum[i]) return n;
        if (!pideTexto) return 0;
        /* nunca menos de 26 pt: una columna invisible no sirve para nada */
        return Math.max(26, sobra * n / pideTexto);
      });
      /* si al poner los pisos de texto se paso, se recorta SOLO al texto */
      var total = anchos.reduce(function(a, b){ return a + b; }, 0);
      if (total > util){
        var exceso = total - util;
        var textoTotal = 0;
        anchos.forEach(function(w, i){ if (!esNum[i]) textoTotal += w; });
        if (textoTotal > 0)
          anchos = anchos.map(function(w, i){
            return esNum[i] ? w : Math.max(14, w - exceso * w / textoTotal);
          });
      }

      /* NADA SE ESCRIBE FUERA DEL PAPEL.                      01/11/2026
         Encontrado por control/pdf.py en su primera corrida: en la
         Bitacora y en el detalle de Ventas habia palabras terminando en
         x=859,9 y x=860,4 sobre una hoja de 841,89. La causa son los dos
         PISOS de arriba: `Math.max(26, ...)` y `Math.max(14, ...)`. Con
         muchas columnas de texto, catorce pisos de 14 pt suman mas que
         la hoja, y despues de aplicarlos NADIE volvia a mirar el total.
         El resultado se imprime cortado por el borde del papel y no hay
         nada que lo avise.
         Ahora, si despues de los pisos sigue sin entrar:
           1. se achica la letra y se vuelve a intentar (hay 8 vueltas), y
           2. en la ultima vuelta se bajan los pisos del texto hasta que
              entre. Una columna de 6 pt no se lee —y el subtitulo ya
              declara que las columnas de texto salieron recortadas—,
              pero el numero sigue entero y la hoja sigue siendo una hoja.
         Lo que sigue pendiente de fondo es partir el PDF en bloques de
         columnas, que es el arreglo que no pierde nada. */
      var total2 = anchos.reduce(function(a, b){ return a + b; }, 0);
      if (total2 > util + 0.5){
        if (ptFila > 4.2){ ptFila = Math.max(4.2, ptFila - 0.5); ptEnc = ptFila; continue; }
        var sobraTexto = 0;
        anchos.forEach(function(w, i){ if (!esNum[i]) sobraTexto += w; });
        var queda = Math.max(0, util - (total2 - sobraTexto));
        if (sobraTexto > 0)
          anchos = anchos.map(function(w, i){
            return esNum[i] ? w : Math.max(2, queda * w / sobraTexto);
          });
        /* si ni los numeros solos entran, se escala TODO a la hoja: una
           columna angosta se lee mal, una palabra fuera del papel no se
           lee nunca. */
        var total3 = anchos.reduce(function(a, b){ return a + b; }, 0);
        if (total3 > util){
          var k = util / total3;
          anchos = anchos.map(function(w){ return w * k; });
        }
      }
      break;
    }
    ptFila = Math.max(4.2, ptFila - 0.5);
    ptEnc = ptFila;
  }
  altoFila = ptFila + 5;

  /* ---- SI LAS COLUMNAS DE TEXTO SALIERON RECORTADAS, SE DICE ---- 28/10/2026
     Medido con la grilla de 27 columnas de Ventas: en A4 apaisado los numeros,
     fechas y codigos entran enteros (eso ya estaba resuelto el 23/10), pero las
     columnas de texto llegan al piso de 26 pt y salen como "C..." o "Se c...".
     El numero no miente, pero la hoja no se puede leer y NO HAY NADA que lo
     avise: el que la abre cree que la Observacion dice "Se c...".
     Asi que el subtitulo lo declara y manda al Excel, que las trae completas.
     PENDIENTE de fondo: partir el PDF en bloques de columnas, que es el arreglo
     que no pierde nada. Esto es la declaracion del hueco, no el arreglo. */
  var necFinal = necesario(ptFila);
  var textoRecortado = 0;
  for (var ri = 0; ri < anchos.length; ri++){
    if (!esNum[ri] && anchos[ri] < necFinal[ri] - 1) textoRecortado++;
  }
  if (textoRecortado > 0){
    doc.subtitulo = (doc.subtitulo ? doc.subtitulo + '  ·  ' : '') +
      'ATENCION: ' + textoRecortado + ' de las ' + anchos.length + ' columnas son de texto y no ' +
      'entran en la hoja, asi que salen recortadas con puntos suspensivos. Los numeros, las ' +
      'fechas y los codigos estan enteros. Para el texto completo, el Excel.';
  }

  /* el subtitulo partido en renglones, y la tabla baja lo que haga falta.
     Se calcula ACA, antes de la primera pagina, porque `nuevaPagina` arranca
     en L - ARRIBA. Tope de 3 renglones: mas que eso se come la hoja. */
  var subLineas = doc.subtitulo ? bajarEnvolver(doc.subtitulo, 9, util, 3) : [];
  ARRIBA = 74 + Math.max(0, subLineas.length - 1) * 11;

  /* UN ENCABEZADO NO SE RECORTA: SE PARTE EN DOS RENGLONES.      14/11/2026
     Encontrado por la puerta 12 el primer dia que llego a mirar los
     subdiarios: en el PDF de compras, "IVA 27%" salia "IVA 2..." en las
     SIETE paginas. Al lado de "IVA 21%" eso no es un encabezado cortado: es
     otro encabezado. Un numero cortado se lee como otro numero, y un rotulo
     cortado hace lo mismo — es la misma clase que las tarjetas del 14/10.
     El ancho de la columna lo manda el DATO (a un numero nunca se le corta),
     asi que robarle ancho al dato para el rotulo seria cambiar un defecto por
     otro. Se parte el rotulo, que es lo unico que no cuesta nada: "IVA 27%"
     entra como "IVA" / "27%" y se lee entero. */
  var encLineas = doc.encabezados.map(function(e, i){
    return bajarEnvolver(String(e == null ? '' : e), ptEnc, anchos[i] - 6, 2);
  });
  var rengEnc = 1;
  encLineas.forEach(function(ls){ if (ls.length > rengEnc) rengEnc = ls.length; });
  var altoEnc = altoFila + (rengEnc - 1) * (ptEnc + 1);

  var paginas = [], actual = null, y = 0;
  function nuevaPagina(){
    actual = { texto: [], lineas: [], cajas: [] };
    paginas.push(actual);
    y = L - ARRIBA;
    /* encabezado de la tabla, repetido en cada hoja */
    actual.cajas.push({ x: MX, y: y - altoEnc + 2, w: util, h: altoEnc,
                        c: [0.071, 0.196, 0.322] });
    var x = MX;
    doc.encabezados.forEach(function(e, i){
      var ls = encLineas[i];
      /* el ULTIMO renglon del rotulo queda donde estaba el rotulo de una sola
         linea -pegado al piso de la banda-, y los de arriba se apilan sobre
         el. Asi un rotulo de una linea sale identico a como salia antes. */
      for (var r = 0; r < ls.length; r++){
        actual.texto.push({ x: x + 3,
                            y: y - altoEnc + 6 + (ls.length - 1 - r) * (ptEnc + 1),
                            s: ls[r], pt: ptEnc, c: [0.95, 0.96, 0.95] });
      }
      x += anchos[i];
    });
    y -= altoEnc;
  }
  nuevaPagina();

  doc.filas.forEach(function(f, nf){
    if (y - altoFila < ABAJO) nuevaPagina();
    if (nf % 2 === 1)
      actual.cajas.push({ x: MX, y: y - altoFila + 2, w: util, h: altoFila,
                          c: [0.957, 0.969, 0.976] });
    var x = MX;
    f.forEach(function(v, i){
      /* a un numero NUNCA se le corta: su columna ya tiene el ancho */
      var t = esNum[i] ? bajarPdfTexto(v || '')
                       : bajarRecortar(v || '', ptFila, anchos[i] - 6);
      var px = (doc.alinear[i] === 'der')
        ? x + anchos[i] - 3 - bajarAnchoTexto(t, ptFila)
        : x + 3;
      actual.texto.push({ x: px, y: y - altoFila + 6, s: t, pt: ptFila, c: [0.1,0.1,0.1] });
      x += anchos[i];
    });
    actual.lineas.push({ x1: MX, y1: y - altoFila + 1, x2: MX + util, y2: y - altoFila + 1 });
    y -= altoFila;
  });

  /* el encabezado de la hoja y el numero de pagina */
  paginas.forEach(function(p, i){
    /* el titulo tambien se recorta: una sola linea, y nunca fuera del papel */
    p.texto.push({ x: MX, y: L - 28, s: bajarRecortar(doc.titulo || '', 12, util),
                   pt: 12, c: [0.071,0.196,0.322] });
    subLineas.forEach(function(linea, k){
      p.texto.push({ x: MX, y: L - 43 - k * 11, s: linea, pt: 9, c: [0.23,0.23,0.23] });
    });
    var yPie = L - 56 - Math.max(0, subLineas.length - 1) * 11;
    (doc.pie || []).forEach(function(linea, k){
      p.texto.push({ x: MX, y: yPie - k * 10, s: bajarRecortar(linea, 7, util),
                     pt: 7, c: [0.43,0.43,0.43] });
    });
    var n = 'Pagina ' + (i + 1) + ' de ' + paginas.length;
    p.texto.push({ x: A - MX - bajarAnchoTexto(n, 7), y: 16, s: n, pt: 7, c: [0.43,0.43,0.43] });
  });

  /* ---- a bytes ---- */
  var objetos = [], contenidos = [];
  paginas.forEach(function(p){
    var s = [];
    p.cajas.forEach(function(c){
      s.push(c.c[0].toFixed(3) + ' ' + c.c[1].toFixed(3) + ' ' + c.c[2].toFixed(3) + ' rg');
      s.push(c.x.toFixed(2) + ' ' + c.y.toFixed(2) + ' ' + c.w.toFixed(2) + ' ' +
             c.h.toFixed(2) + ' re f');
    });
    s.push('0.85 0.88 0.91 RG 0.4 w');
    p.lineas.forEach(function(l){
      s.push(l.x1.toFixed(2) + ' ' + l.y1.toFixed(2) + ' m ' +
             l.x2.toFixed(2) + ' ' + l.y2.toFixed(2) + ' l S');
    });
    s.push('BT');
    var ptAnt = null, cAnt = null;
    p.texto.forEach(function(t){
      if (t.pt !== ptAnt){ s.push('/F1 ' + t.pt + ' Tf'); ptAnt = t.pt; }
      var col = t.c.map(function(x){ return x.toFixed(3); }).join(' ');
      if (col !== cAnt){ s.push(col + ' rg'); cAnt = col; }
      s.push('1 0 0 1 ' + t.x.toFixed(2) + ' ' + t.y.toFixed(2) + ' Tm (' +
             bajarPdfEsc(t.s) + ') Tj');
    });
    s.push('ET');
    contenidos.push(s.join('\n'));
  });

  var nPag = paginas.length;
  var idCat = 1, idPaginas = 2, idFuente = 3, idPag0 = 4;
  objetos[idCat]     = '<< /Type /Catalog /Pages ' + idPaginas + ' 0 R >>';
  objetos[idPaginas] = '<< /Type /Pages /Count ' + nPag + ' /Kids [' +
    paginas.map(function(_, i){ return (idPag0 + i * 2) + ' 0 R'; }).join(' ') + '] >>';
  objetos[idFuente]  = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica ' +
                       '/Encoding /WinAnsiEncoding >>';
  paginas.forEach(function(_, i){
    var idP = idPag0 + i * 2, idC = idP + 1;
    objetos[idP] = '<< /Type /Page /Parent ' + idPaginas + ' 0 R /MediaBox [0 0 ' +
      A.toFixed(2) + ' ' + L.toFixed(2) + '] /Resources << /Font << /F1 ' + idFuente +
      ' 0 R >> >> /Contents ' + idC + ' 0 R >>';
    objetos[idC] = { flujo: contenidos[i] };
  });

  var partes = [], off = 0, posiciones = [];
  function meter(txt){
    var b = bajarLatin1(txt);
    partes.push(b); off += b.length;
  }
  meter('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  for (var i = 1; i < objetos.length; i++){
    posiciones[i] = off;
    var o = objetos[i];
    if (o && o.flujo !== undefined){
      meter(i + ' 0 obj\n<< /Length ' + bajarLatin1(o.flujo).length + ' >>\nstream\n');
      meter(o.flujo);
      meter('\nendstream\nendobj\n');
    } else {
      meter(i + ' 0 obj\n' + o + '\nendobj\n');
    }
  }
  var inicioXref = off;
  var xref = 'xref\n0 ' + objetos.length + '\n0000000000 65535 f \n';
  for (var j = 1; j < objetos.length; j++)
    xref += ('0000000000' + posiciones[j]).slice(-10) + ' 00000 n \n';
  meter(xref);
  meter('trailer\n<< /Size ' + objetos.length + ' /Root ' + idCat + ' 0 R >>\n' +
        'startxref\n' + inicioXref + '\n%%EOF\n');

  var total = partes.reduce(function(a, p){ return a + p.length; }, 0);
  var salida = new Uint8Array(total), p2 = 0;
  partes.forEach(function(x){ salida.set(x, p2); p2 += x.length; });
  return salida;
}
