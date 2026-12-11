
/* =====================================================================
   LA BASE DE TANGO, TABLA POR TABLA                         11/12/2026
   =====================================================================
   Pedido del usuario, textual: "QUIERO LA CERTEZA DEL PUTO ANALISIS DE LA
   BASE DE DATOS COMPLETA TODA. PERO TODA.. NADA DE EXCEPCIONES". Y su regla
   para dar algo por hecho: "esto es hecho o no hecho, y si no esta todo
   controlado es no hecho".

   Entonces la pantalla no muestra un informe lindo: muestra UNA FILA POR
   TABLA y, al lado, LA COLUMNA QUE DICE QUE LE FALTA. Mientras esa columna
   tenga algo en alguna fila, es no hecho, y se ve sin preguntarme.

   Lee `api_base_ficha_v1`, que pasa por el portero del panel: si el usuario
   no tiene el modulo, la funcion falla y no devuelve nada.

   LAS SECCIONES APARECEN SIEMPRE Y DICEN "NINGUNA" CON EL MOTIVO (16/11): una
   seccion que desaparece se lee como "falta algo", y el que mira no puede
   distinguir "no hay" de "se rompio".

   NO LLEVA data-plata EN NINGUNA COLUMNA (20/11): `data-plata` significa "esta
   columna es una PARTE del total del renglon", y esta grilla no tiene
   descomposicion aditiva. Ponerselo haria que la puerta del archivo bajado
   sumara filas con campos y gritara con razon.
   ===================================================================== */

var BF = { cargando:false, armado:false, filas:[], resumen:{} };

function bfEsc(s){
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function bfNum(n){
  if (n === null || n === undefined || n === '') return '—';
  return Number(n).toLocaleString('es-AR');
}
function bfSinTildes(s){
  return String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

/* el chip de como se controla. El rotulo dice la palabra entera, no una
   abreviatura: una abreviatura mia no se distingue de un dato cortado (20/11) */
function bfChipControl(c){
  var cl = 'bt-chip';
  if (c === 'directo')   cl += ' bt-medicion';
  if (c === 'indirecto') cl += ' bt-accion';
  if (c === 'declarada') cl += ' bt-decision';
  if (c === 'SIN NADA')  cl += ' bt-error bt-mio';
  return '<span class="' + cl + '">' + bfEsc(c === 'SIN NADA' ? 'sin nada' : c) + '</span>';
}

function bfFiltrar(){
  var txt  = bfSinTildes(document.getElementById('bfTexto').value).trim();
  var ctrl = document.getElementById('bfControl').value;
  var qui  = document.getElementById('bfQuien').value;
  var flt  = document.getElementById('bfFalta').value;

  return BF.filas.filter(function(t){
    if (ctrl && t.como_se_controla !== ctrl) return false;
    if (qui === 'panel'  && !t.la_lee_el_panel) return false;
    if (qui === 'alguna' && !(t.la_leen > 0))   return false;
    if (qui === 'nadie'  && t.la_leen > 0)      return false;
    if (flt === 'si' && !t.falta) return false;
    if (flt === 'no' &&  t.falta) return false;
    if (txt){
      var heno = bfSinTildes(t.tabla + ' ' + (t.que_registra || '') + ' ' +
                             (t.contra_que || '') + ' ' + (t.quien_la_lee || '') + ' ' +
                             (t.falta || ''));
      if (heno.indexOf(txt) < 0) return false;
    }
    return true;
  });
}

function bfCargar(){
  if (BF.cargando) return;
  BF.cargando = true;
  var estado = document.getElementById('bfEstado');
  var cuerpo = document.getElementById('bfCuerpo');
  document.getElementById('bfVer').disabled = true;
  estado.innerHTML = '<div class="db-vacio">Leyendo la ficha de cada tabla…</div>';
  cuerpo.hidden = true;

  var t0 = Date.now();
  rpc('api_base_ficha_v1', {}).then(function(r){
    var d = (r && r.data) || {};
    BF.filas = d.tablas || [];
    BF.resumen = d.resumen || {};
    bfDibujar(Date.now() - t0);
  }).catch(function(e){
    estado.innerHTML = '<div class="db-aviso mal"><b>No se pudo leer la ficha de las tablas.</b> ' +
                       bfEsc(e && e.message ? e.message : e) + '</div>';
  }).then(function(){
    BF.cargando = false;
    document.getElementById('bfVer').disabled = false;
  });
}

function bfKpi(rotulo, valor, nota){
  return '<div class="vi-kpi"><div class="vi-kpi-t">' + bfEsc(rotulo) + '</div>' +
         '<div class="vi-kpi-v">' + bfEsc(valor) + '</div>' +
         (nota ? '<div class="vi-kpi-n">' + bfEsc(nota) + '</div>' : '') + '</div>';
}

function bfDibujar(ms){
  var estado = document.getElementById('bfEstado');
  var cuerpo = document.getElementById('bfCuerpo');
  var r = BF.resumen;
  var filas = bfFiltrar();
  var h = [];

  var baj = document.getElementById('bfBajada');
  if (baj){
    baj.innerHTML = '<b>' + bfNum(r.tablas) + '</b> tablas de Tango &middot; <b>' +
      bfNum(r.filas) + '</b> filas &middot; <b>' + bfNum(r.campos) + '</b> campos' +
      ' &middot; medido el ' + bfEsc(r.medido_en || '—') +
      ' &middot; leído en ' + bfNum(ms) + ' ms';
  }

  /* LO PRIMERO ES EL NUMERO QUE DECIDE SI ESTA HECHO O NO */
  var falta = Number(r.con_algo_que_falta || 0);
  h.push('<div class="db-aviso ' + (falta === 0 ? 'bien' : 'mal') + '">' +
    (falta === 0
      ? '<b>Las ' + bfNum(r.tablas) + ' tablas tienen la ficha completa.</b> Ninguna quedó con ' +
        'algo sin medir y ninguna quedó sin decir contra qué se controla o por qué no hay nada ' +
        'contra qué. Si Tango agrega una tabla, aparece sola acá y este cartel se pone en rojo.'
      : '<b>' + bfNum(falta) + ' de ' + bfNum(r.tablas) + ' tablas tienen algo pendiente.</b> ' +
        'Están abajo, con lo que les falta escrito. Con la regla de la casa, esto es NO HECHO.') +
    '</div>');

  h.push('<div class="vi-kpis">');
  h.push(bfKpi('Tablas de Tango', bfNum(r.tablas), 'las que el cargador trae todas las noches'));
  h.push(bfKpi('Ficha completa', bfNum(r.ficha_completa),
               'las seis cosas medidas, sin blancos sin explicar'));
  h.push(bfKpi('Con algo pendiente', bfNum(falta),
               falta === 0 ? 'ninguna' : 'mirá la columna «qué le falta»'));
  h.push(bfKpi('Control directo', bfNum(r.control_directo),
               'una cifra suya se compara contra un papel de afuera'));
  h.push(bfKpi('Control indirecto', bfNum(r.control_indirecto),
               'alimentan una cifra que sí cierra contra un papel'));
  h.push(bfKpi('Declaradas', bfNum(r.declaradas),
               'no hay papel de afuera posible, y está escrito por qué'));
  h.push(bfKpi('Sin nada', bfNum(r.sin_nada),
               Number(r.sin_nada || 0) === 0
                 ? 'ninguna: o se controla, o dice por qué no'
                 : 'ESTAS SON EL TRABAJO: ni control ni motivo escrito'));
  h.push(bfKpi('Las lee el panel', bfNum(r.las_lee_el_panel),
               'de estas salen las cifras que ve DISSAN'));
  h.push(bfKpi('No las lee nadie', bfNum(r.no_las_lee_nadie),
               'funcionalidad de Tango que DISSAN no usa — es un dato, no un pendiente'));
  h.push('</div>');

  /* ---- lo que falta. LA SECCION APARECE SIEMPRE (16/11) ---- */
  var conFalta = BF.filas.filter(function(t){ return !!t.falta; });
  h.push('<div class="vi-sec"><h2>Lo que falta' +
         '<small> &middot; tabla por tabla, y qué le falta a cada una</small></h2></div>');
  if (!conFalta.length){
    h.push('<p class="vi-nota"><b>Ninguna.</b> Las ' + bfNum(r.tablas) + ' tablas tienen la ' +
           'ficha completa. No es que no se haya mirado: es que se miró y no quedó nada. ' +
           'Que esta sección esté vacía es la buena noticia.</p>');
  } else {
    h.push('<div class="vi-tb-caja"><table class="bf-falta"><thead><tr>' +
           '<th>Tabla</th><th>Filas</th><th>Qué le falta</th>' +
           '</tr></thead><tbody>');
    for (var k = 0; k < conFalta.length; k++){
      h.push('<tr><td class="cod">' + bfEsc(conFalta[k].tabla) + '</td>' +
             '<td class="num">' + bfNum(conFalta[k].filas) + '</td>' +
             '<td>' + bfEsc(conFalta[k].falta) + '</td></tr>');
    }
    h.push('</tbody></table></div>');
  }

  /* ---- la grilla ---- */
  h.push('<div class="vi-sec"><h2>Ficha de cada tabla' +
         '<small> &middot; primero las que lee el panel, después por tamaño</small></h2></div>');
  /* EL AVISO DICE QUE BAJA Y QUE NO.                             11/12/2026
     Tres columnas de esta grilla son texto largo —«Qué registra», «Contra qué,
     o por qué no» y «Quién la lee»— y van marcadas `data-no-baja`: se ven en la
     pantalla y NO entran al Excel ni al PDF. El motivo es medido, no estético:
     la puerta del archivo bajado cortó el push porque en el PDF
     «iva_ventas_01_vs_contabilidad» salía recortada con puntos suspensivos, y
     lleva dígitos, así que se lee como un número cortado. La regla de la casa es
     del 14/10: AL NÚMERO NUNCA SE LE CORTA. Y el aviso tiene que decirlo, o es
     el defecto del 16/11 — el pie prometiendo un Excel que la grilla no tiene. */
  h.push('<p class="vi-nota">Los botones <b>Excel</b> y <b>PDF</b> de arriba de la tabla bajan ' +
         '<b>lo que está filtrado</b>, sin volver a consultar la base. <b>Tres columnas no ' +
         'bajan</b> —«Qué registra», «Contra qué, o por qué no» y «Quién la lee»—: son textos ' +
         'largos y en el PDF salían recortadas con puntos suspensivos, y un texto recortado que ' +
         'tiene números se lee como un número cortado. Ésas se leen <b>acá</b>.</p>');

  if (!filas.length){
    h.push('<p class="vi-nota"><b>Ninguna tabla entra en esos filtros.</b> Probá sin el texto o ' +
           'poniendo «todas» en los desplegables. No es que no haya datos: es el filtro.</p>');
  } else {
    h.push('<div class="vi-tb-caja"><table><thead><tr>' +
           '<th>Tabla</th><th>Filas</th><th>Campos</th>' +
           '<th data-no-baja>Qué registra</th>' +
           '<th>Relaciones</th><th>Duplicados</th>' +
           '<th>Cómo se controla</th>' +
           '<th data-no-baja>Contra qué, o por qué no</th>' +
           '<th data-no-baja>Quién la lee</th>' +
           '<th>Qué le falta</th>' +
           '</tr></thead><tbody>');
    for (var i = 0; i < filas.length; i++){
      var t = filas[i];
      h.push('<tr' + (t.falta ? ' class="bt-fila-mia"' : '') + '>');
      h.push('<td class="cod">' + bfEsc(t.tabla) + '</td>');
      h.push('<td class="num">' + bfNum(t.filas) + '</td>');
      h.push('<td class="num">' + bfNum(t.campos) + '</td>');
      h.push('<td class="bt-det">' + bfEsc(t.que_registra) + '</td>');
      h.push('<td class="num">' + (Number(t.relaciones || 0) > 0
               ? bfNum(t.relaciones)
               : (t.relacion_declarada ? 'declarado' : '—')) + '</td>');
      h.push('<td class="num">' + bfNum(t.duplicados) + '</td>');
      h.push('<td class="cod">' + bfChipControl(t.como_se_controla) + '</td>');
      h.push('<td class="bt-det">' + bfEsc(t.contra_que) +
             (t.que_seria ? ' <i>— la fuente sería: ' + bfEsc(t.que_seria) + '</i>' : '') + '</td>');
      h.push('<td class="bt-det">' + (Number(t.la_leen || 0) === 0
               ? 'nadie' : bfEsc(t.quien_la_lee)) + '</td>');
      h.push('<td>' + (t.falta ? bfEsc(t.falta) : '—') + '</td>');
      h.push('</tr>');
    }
    h.push('</tbody></table></div>');
  }

  /* ---- lo que esta pantalla no puede ver, escrito ---- */
  h.push('<div class="vi-sec"><h2>Lo que esta pantalla no puede ver' +
         '<small> &middot; declarado, no omitido</small></h2></div>');
  h.push('<p class="vi-nota">Una tabla que Tango tiene y el cargador <b>no trae</b> no puede ' +
         'aparecer acá: una lista no dice qué no está en ella. Medido el 11/12/2026 por las claves ' +
         'foráneas que el cargador capturó de SQL Server: Tango nombra <b>1.257</b> tablas, se ' +
         'traen <b>598</b>, y de las <b>842</b> que no se traen <b>sólo 3 se usan</b> — REGIMEN, ' +
         'ESCOLARIDAD y TIPO_UNIDAD, las tres de Sueldos, las tres declaradas. ' +
         'Lo que esa vía no ve es un módulo entero nuevo que no toque ninguna tabla nuestra, y ' +
         'cerrarlo necesita preguntarle a SQL Server cuáles tienen filas: está anotado con plazo.</p>');

  estado.innerHTML = '';
  cuerpo.innerHTML = h.join('');
  cuerpo.hidden = false;
}

/* ---------- arranque ----------
   core.js llama calcular() al entrar, y NO lo llama si el modulo esta apagado
   para el usuario: por eso la consulta no corre cuando el portero tapa. */
function calcular(){
  if (BF.armado){ bfCargar(); return; }
  BF.armado = true;

  document.getElementById('bfVer').addEventListener('click', bfCargar);
  document.getElementById('bfControl').addEventListener('change', function(){ bfDibujar(0); });
  document.getElementById('bfQuien').addEventListener('change', function(){ bfDibujar(0); });
  document.getElementById('bfFalta').addEventListener('change', function(){ bfDibujar(0); });

  var espera = null;
  document.getElementById('bfTexto').addEventListener('input', function(){
    clearTimeout(espera); espera = setTimeout(function(){ bfDibujar(0); }, 250);
  });

  document.getElementById('bfSoloPanel').addEventListener('click', function(){
    document.getElementById('bfQuien').value = 'panel';
    document.getElementById('bfControl').value = '';
    document.getElementById('bfFalta').value = '';
    bfDibujar(0);
  });
  document.getElementById('bfSoloFalta').addEventListener('click', function(){
    document.getElementById('bfFalta').value = 'si';
    document.getElementById('bfQuien').value = '';
    document.getElementById('bfControl').value = '';
    bfDibujar(0);
  });
  document.getElementById('bfTodo').addEventListener('click', function(){
    document.getElementById('bfTexto').value = '';
    document.getElementById('bfControl').value = '';
    document.getElementById('bfQuien').value = '';
    document.getElementById('bfFalta').value = '';
    bfDibujar(0);
  });

  bfCargar();
}
