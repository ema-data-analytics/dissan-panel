
/* =====================================================================
   TABLERO GENERAL — DISSAN 14/10/2026
   ===================================================================== */

var DB = { datos:null, cargando:false, listasCargadas:false, listas:{},
           elegido:{ Cliente:[], Zona:[] } };

/* Las calidades firmes. 'A. orden de compra del pedido' es el metodo que
   rige: dejarla afuera borra la mitad de lo facturado.
   Eran cuatro; el 10/11 se cayo 'A. ultimo costo reciente', que no es un
   costo medido sino el respaldo que inventa uno con el precio de la ultima
   compra cuando el PEPS se queda sin capas. Medido en 2026: 38 renglones,
   $24.646.475,71 facturados contra $55.794.012,63 de "costo". El detalle
   esta en js/core.js, arriba de CALIDAD_FIRME. */
var DB_CALIDAD = ['A. orden de compra del pedido',
                  'A. lote exacto',
                  'A. peps'];

var DB_MESES = ['', 'enero','febrero','marzo','abril','mayo','junio','julio',
                'agosto','septiembre','octubre','noviembre','diciembre'];

function dbNum(n){
  if (n === null || n === undefined || n === '') return '—';
  return Number(n).toLocaleString('es-AR');
}
function dbPesos(n){
  if (n === null || n === undefined || n === '') return '—';
  return '$' + Math.round(Number(n)).toLocaleString('es-AR');
}
function dbPrecio(n){
  if (n === null || n === undefined || n === '') return '—';
  return '$' + Number(n).toLocaleString('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2});
}
/* Las dos tablas de abajo entran en media pantalla y los importes grandes
   quedaban CORTADOS por el ancho: $2.638.992,00 se leia "$2.638.99" — mil
   veces menos y sin ninguna senal de que faltaban digitos. Por eso de un
   millon para arriba van en millones, con el monto exacto en el tooltip. */
function dbCelPrecio(n){
  if (n === null || n === undefined || n === '')
    return '<td class="db-num">—</td>';
  var v = Number(n), exacto = dbPrecio(v);
  var corto = Math.abs(v) >= 1e6
    ? '$' + (v/1e6).toLocaleString('es-AR', {maximumFractionDigits:2}) + ' M'
    : exacto;
  /* el exacto tambien en data-v: la descarga no puede llevarse "$2,64 M" */
  return '<td class="db-num" data-v="' + v + '" title="' + dbEsc(exacto) + '">' +
         dbEsc(corto) + '</td>';
}

function dbMillones(n){
  var v = Number(n || 0);
  if (Math.abs(v) >= 1e6) return '$' + (v/1e6).toLocaleString('es-AR', {maximumFractionDigits:1}) + ' M';
  return dbPesos(v);
}
function dbDec(n){
  if (n === null || n === undefined || n === '') return '—';
  return Number(n).toLocaleString('es-AR', {minimumFractionDigits:1, maximumFractionDigits:1});
}
function dbEsc(s){
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
/* el rango de tildes se arma con codigos y no con un escape ni con los
   caracteres combinantes escritos: en el fuente son invisibles y cualquier
   copiado los rompe sin que se vea. */
var RX_TILDES = new RegExp('[' + String.fromCharCode(768) + '-' +
                                 String.fromCharCode(879) + ']', 'g');
function dbPlano(s){
  return String(s === null || s === undefined ? '' : s)
    .toLowerCase().normalize('NFD').replace(RX_TILDES,'');
}
function dbFecha(iso){
  if (!iso) return '';
  var p = String(iso).split('-');
  return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso);
}

/* ---------- buscador (clientes y zonas) ---------- */
function dbArmarPicker(nombre, clave){
  var inp   = document.getElementById('db' + nombre + '_i');
  var lista = document.getElementById('db' + nombre + '_l');
  var chips = document.getElementById('db' + nombre + '_c');
  var caja  = inp.closest('.db-busca');
  var foco  = -1;

  function opciones(){
    var L = DB.listas[clave] || [];
    return L.filter(function(x){ return DB.elegido[nombre].indexOf(x) < 0; });
  }
  function pintar(){
    var q = dbPlano(inp.value);
    var todas = opciones();
    var hay = q ? todas.filter(function(x){ return dbPlano(x).indexOf(q) >= 0; }) : todas;
    var ver = hay.slice(0, 40);
    foco = -1;
    if (!todas.length){
      lista.innerHTML = '<div class="db-op nada">Todavía no se cargaron las opciones. ' +
                        'Apretá Ver una vez.</div>';
    } else if (!ver.length){
      lista.innerHTML = '<div class="db-op nada">Nada coincide con «' + dbEsc(inp.value) + '».</div>';
    } else {
      var h = [];
      for (var i = 0; i < ver.length; i++){
        var t = dbEsc(ver[i]);
        if (q){
          var p = dbPlano(ver[i]).indexOf(q);
          if (p >= 0){
            t = dbEsc(ver[i].substring(0,p)) + '<span class="coincide">' +
                dbEsc(ver[i].substring(p, p+q.length)) + '</span>' +
                dbEsc(ver[i].substring(p+q.length));
          }
        }
        h.push('<div class="db-op" data-v="' + dbEsc(ver[i]) + '">' + t + '</div>');
      }
      if (hay.length > ver.length){
        h.push('<div class="db-mas-op">y ' + (hay.length - ver.length) +
               ' más. Escribí para achicar la lista.</div>');
      }
      lista.innerHTML = h.join('');
    }
    lista.hidden = false;
  }
  function pintarChips(){
    var el = DB.elegido[nombre], h = [];
    for (var i = 0; i < el.length; i++){
      h.push('<span class="db-chip"><span title="' + dbEsc(el[i]) + '">' + dbEsc(el[i]) +
             '</span><button type="button" data-q="' + i + '" title="Sacar">&times;</button></span>');
    }
    chips.innerHTML = h.join('');
  }
  function elegir(v){
    if (!v) return;
    if (DB.elegido[nombre].indexOf(v) < 0) DB.elegido[nombre].push(v);
    inp.value = ''; pintarChips(); lista.hidden = true;
  }

  inp.addEventListener('focus', pintar);
  inp.addEventListener('input', pintar);
  inp.addEventListener('keydown', function(ev){
    var ops = lista.querySelectorAll('.db-op[data-v]');
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp'){
      ev.preventDefault();
      if (!ops.length) return;
      if (foco >= 0) ops[foco].classList.remove('foco');
      foco = ev.key === 'ArrowDown' ? (foco + 1) % ops.length
                                    : (foco <= 0 ? ops.length - 1 : foco - 1);
      ops[foco].classList.add('foco');
      ops[foco].scrollIntoView({block:'nearest'});
    } else if (ev.key === 'Enter'){
      ev.preventDefault();
      if (foco >= 0 && ops[foco]) elegir(ops[foco].getAttribute('data-v'));
      else if (ops.length === 1)  elegir(ops[0].getAttribute('data-v'));
      else if (String(inp.value).trim()) elegir(String(inp.value).trim());
    } else if (ev.key === 'Escape'){ lista.hidden = true; }
  });
  lista.addEventListener('mousedown', function(ev){
    var op = ev.target.closest('.db-op[data-v]');
    if (op){ ev.preventDefault(); elegir(op.getAttribute('data-v')); }
  });
  chips.addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-q]');
    if (!b) return;
    DB.elegido[nombre].splice(Number(b.getAttribute('data-q')), 1);
    pintarChips();
  });
  document.addEventListener('mousedown', function(ev){
    if (caja && !caja.contains(ev.target)) lista.hidden = true;
  });

  DB['tomarEscrito' + nombre] = function(){
    var t = String(inp.value || '').trim();
    if (t && DB.elegido[nombre].indexOf(t) < 0) DB.elegido[nombre].push(t);
    inp.value = ''; pintarChips(); lista.hidden = true;
  };
  DB['limpiar' + nombre] = function(){
    DB.elegido[nombre] = []; inp.value = ''; pintarChips(); lista.hidden = true;
  };
}

/* ---------- el periodo que eligio ---------- */
function dbPeriodo(){
  var a = document.getElementById('dbAnio').value;
  var m = document.getElementById('dbMes').value;
  if (!a) return { desde:null, hasta:null, etiqueta:'todo el período' };
  a = Number(a);
  if (!m) return { desde: a + '-01-01', hasta: a + '-12-31', etiqueta: 'el año ' + a };
  m = Number(m);
  var ult = new Date(a, m, 0).getDate();
  var p = function(n){ return (n < 10 ? '0' : '') + n; };
  return { desde: a + '-' + p(m) + '-01', hasta: a + '-' + p(m) + '-' + p(ult),
           etiqueta: DB_MESES[m] + ' de ' + a };
}

function dbFiltros(){
  var per = dbPeriodo();
  return {
    desde: per.desde, hasta: per.hasta,
    clientes: DB.elegido.Cliente.slice(),
    zonas:    DB.elegido.Zona.slice(),
    calidad:  DB_CALIDAD.slice(),
    soloProductos: true,
    soloBajoCosto: false
  };
}

function dbCargar(){
  if (DB.cargando) return;
  if (DB.tomarEscritoCliente) DB.tomarEscritoCliente();
  if (DB.tomarEscritoZona)    DB.tomarEscritoZona();

  DB.cargando = true;
  var estado = document.getElementById('dbEstado');
  var cuerpo = document.getElementById('dbCuerpo');
  document.getElementById('dbAplicar').disabled = true;
  estado.innerHTML = '<div class="db-vacio">Calculando contra la base…</div>';
  cuerpo.hidden = true;

  /* La misma funcion que llamaba Apps Script, con los mismos parametros con nombre.
     Aca va directo por PostgREST con el JWT del usuario. */
  var f = dbFiltros();
  rpc('api_margen_tablero_v3', {
    p_desde:           f.desde || null,
    p_hasta:           f.hasta || null,
    p_clientes:        f.clientes.length ? f.clientes : null,
    p_solo_bajo_costo: f.soloBajoCosto === true,
    p_texto:           null,
    p_articulos:       null,
    p_vendedores:      null,
    p_zonas:           f.zonas.length ? f.zonas : null,
    p_provincias:      null,
    p_localidades:     null,
    p_talonarios:      null,
    p_calidad:         f.calidad,
    p_margen_min:      null,
    p_margen_max:      null,
    p_venta_min:       null,
    p_solo_productos:  f.soloProductos !== false,
    p_solo_con_prueba: false
  }).then(function(res){
      DB.cargando = false;
      document.getElementById('dbAplicar').disabled = false;
      var d = res.data;
      if (!d){
        estado.innerHTML = '<div class="db-aviso mal">La base no devolvio datos.</div>';
        return;
      }
      DB.datos = d;
      if (!DB.listasCargadas && d.listas){
        DB.listas = d.listas; DB.listasCargadas = true;
      }
      dbDibujar(d, estado, cuerpo);
    })
    .catch(function(err){
      DB.cargando = false;
      document.getElementById('dbAplicar').disabled = false;
      estado.innerHTML = '<div class="db-aviso mal">No se pudo calcular: ' +
                         dbEsc((err && err.message) ? err.message : 'error') + '</div>';
    });
}

/* ---------- dibujar ---------- */
function dbDibujar(d, estado, cuerpo){
  d = d || {};
  var r = d.resumen || {};
  var h = [];
  var per = dbPeriodo();

  /* encabezado con los valores literales */
  var p = ['<span class="f">' + dbEsc(per.etiqueta) + '</span>'];
  if (DB.elegido.Cliente.length){
    p.push('cliente' + (DB.elegido.Cliente.length > 1 ? 's' : '') + ' <span class="f">' +
           dbEsc(DB.elegido.Cliente.slice(0,3).join(', ')) +
           (DB.elegido.Cliente.length > 3 ? ' y ' + (DB.elegido.Cliente.length-3) + ' más' : '') +
           '</span>');
  }
  if (DB.elegido.Zona.length){
    p.push('zona' + (DB.elegido.Zona.length > 1 ? 's' : '') + ' <span class="f">' +
           dbEsc(DB.elegido.Zona.join(', ')) + '</span>');
  }
  h.push('<div class="db-titulo"><span class="q">Tablero general — ' + dbNum(r.medidos) +
         ' renglones medidos</span>' + p.join(' · ') + '</div>');

  var act = d.actualizado || {};
  if (act.cuando){
    var viejo = Number(act.horas) >= 30;
    h.push('<div class="db-aviso' + (viejo ? '' : ' ok') + '">Datos al <b>' +
           dbEsc(act.cuando) + '</b>' +
           (viejo ? ' — <b>hace ' + dbNum(act.horas) + ' horas</b>. El refresco de la madrugada ' +
                    'no corrió: puede faltar lo de hoy.'
                  : '. Se refresca solo todas las mañanas.') + '</div>');
  }

  /* tarjetas */
  h.push('<div class="db-tarjetas">');
  h.push(dbTarjeta(dbDec(r.margen_pct) + '%', 'margen sobre el precio',
                   'ganancia ÷ facturado', 'ok'));
  if (r.margen_sobre_costo !== null && r.margen_sobre_costo !== undefined){
    h.push(dbTarjeta(dbDec(r.margen_sobre_costo) + '%', 'margen sobre el costo',
                     'así lo calcula DISSAN', 'ok'));
  }
  h.push(dbTarjeta(dbMillones(r.facturado), 'facturado medido',
                   dbPesos(r.facturado) + ' · ' + dbNum(r.medidos) + ' de ' +
                   dbNum(r.renglones_totales) + ' renglones', ''));
  h.push(dbTarjeta(dbMillones(r.margen_bruto), 'ganancia bruta',
                   dbPesos(r.margen_bruto) + ' · costo ' + dbPesos(r.costo), 'ok'));
  /* LA COBERTURA VA SOBRE TODO LO FACTURADO, NO SOBRE SI MISMA.  10/11/2026
     Hasta hoy esta tarjeta mostraba 98,1% y ese numero salia de dividir lo
     medido por lo medible — el denominador ya tenia aplicado el filtro de
     calidad y el de "solo productos", asi que se comparaba el grupo A contra
     el grupo A. Sobre TODO lo que se facturo en el periodo da 61,8%. Es el
     mismo defecto del 08/10 (92,8% que en realidad era 56,5%), que volvio
     cuando la v3 empezo a recibir p_calidad. */
  h.push(dbTarjeta(dbDec(r.cobertura_sobre_todo_pct) + '%', 'cobertura sobre TODO lo facturado',
                   dbPesos(r.facturado) + ' medidos de ' + dbPesos(r.facturado_universo),
                   Number(r.cobertura_sobre_todo_pct) < 60 ? 'mal' : 'ojo'));
  if (Number(r.consignacion_monto || 0) > 0){
    h.push(dbTarjeta(dbMillones(r.consignacion_monto), 'consignación — fuera del margen',
                     dbPesos(r.consignacion_monto) + ' · ' + dbDec(r.consignacion_pct) +
                     '% de lo facturado · ' + dbNum(r.consignacion_renglones) + ' renglones',
                     'ojo'));
  }
  h.push(dbTarjeta(dbNum(r.bajo_costo_n), 'renglones bajo el costo',
                   dbPesos(r.perdida) + ' perdidos ahí',
                   Number(r.bajo_costo_n) > 0 ? 'mal' : 'ok'));
  if (Number(r.cuarentena_n || 0) > 0){
    h.push(dbTarjeta(dbNum(r.cuarentena_n), 'apartados en cuarentena',
                     dbPesos(r.cuarentena_monto) + ' — no sumados', 'ojo'));
  }
  h.push('</div>');

  h.push('<div class="db-aviso"><b>El margen de arriba se mide sobre ' +
         dbDec(r.cobertura_sobre_todo_pct) + '% de lo facturado del período, no sobre todo.</b> ' +
         'De <b>' + dbPesos(r.facturado_universo) + '</b> facturados se miden <b>' +
         dbPesos(r.facturado) + '</b> — ' + dbNum(r.medidos) + ' de ' +
         dbNum(r.renglones_universo) + ' renglones. Queda afuera:<br>' +
         '· <b>' + dbPesos(r.consignacion_monto) + '</b> de <b>consignación</b> (' +
         dbDec(r.consignacion_pct) + '% de lo facturado, ' + dbNum(r.consignacion_renglones) +
         ' renglones). El proveedor deja el material, DISSAN no lo compra: ' +
         'no tiene costo de compra porque <b>ese costo no existe</b>, no porque falte el dato. ' +
         'Son los sistemas e implantes que se facturan armados.<br>' +
         '· <b>' + dbPesos(r.stock_propio_sin_costo) + '</b> de mercadería <b>propia</b> sin costo. ' +
         'Eso sí es un dato que falta y se está resolviendo.<br>' +
         'Dentro de lo medible la cobertura es ' + dbDec(r.cobertura_pct) + '%. ' +
         '<b>Nada de esto dice que el resto esté bien: dice que no se puede saber.</b></div>');

  /* CADA SECCION APARECE SIEMPRE QUE HAYA ALGO QUE MOSTRAR.      16/11/2026
     Hoy el usuario abrio Listas con ICU, dos secciones no estaban —vacias con
     razon, y la pantalla callaba— y perdio la maniana buscando que le habia
     roto yo. Una seccion que desaparece se lee como «falta algo».
     Las cinco secciones de aca abajo tenian el mismo defecto y lo encontro
     control/vacio.js, que carga la pantalla con datos y sin datos.

     LA DISTINCION QUE HAY QUE HACER, Y QUE NO ES OBVIA: cuando NO HAY NADA de
     nada, esta pantalla ya saca todo y escribe «Ningun renglon entra en esos
     filtros». Eso esta BIEN y no se toca: pintar cinco secciones vacias ahi
     seria ruido. El defecto es que se vaya UNA mientras las otras se quedan,
     porque ahi el que mira no puede distinguir «esta vacia» de «se rompio».
     Por eso `hayAlgo`: con datos, todas aparecen; sin nada, manda el cartel. */
  var hayAlgo = !!((d.mejores || []).length || (d.peores || []).length ||
                   (d.por_cliente || []).length || (d.calidad || []).length ||
                   (d.por_mes || []).length);

  /* margen mes a mes */
  var pm = (d.por_mes || []).filter(function(m){ return Number(m.n || 0) > 0; });
  if (hayAlgo){
    h.push('<div class="db-sec">Margen mes a mes' +
           '<small>Porcentaje sobre lo facturado de cada mes, medido contra el costo real.' +
           '</small></div>');
    if (pm.length > 1){
      h.push(dbGrafBarras(pm, 'mes', 'margen', function(f){
        return f.mes + ' — margen ' + dbDec(f.margen) + '% en ' + dbNum(f.n) + ' renglones';
      }, function(f){ return dbDec(f.margen) + '%'; }, 'v', 58));
    } else {
      h.push('<div class="db-pie"><b>No hay serie que dibujar.</b> ' +
             (pm.length === 1
               ? 'Los filtros dejan un solo mes con renglones (' + dbEsc(pm[0].mes) + '), ' +
                 'así que no hay contra qué compararlo.'
               : 'Ningún mes quedó con renglones dentro de estos filtros.') + '</div>');
    }
  }

  /* los diez que mas ganaron y los diez que mas perdieron */
  var me = (d.mejores || []).slice(0, 10);
  var pe = (d.peores  || []).slice(0, 10);

  if (me.length || pe.length){
    h.push('<div class="db-aviso"><b>Cómo leer estas dos tablas.</b> ' +
           '«Precio venta» y «Costo» son <b>por unidad</b>; «Ganó» y «Perdió» son el total ' +
           '<b>del renglón</b> — cantidad × (precio − costo). Por eso un renglón puede ganar ' +
           '$70 millones con un precio unitario de $4,9 millones: son 30 unidades.</div>');
  }

  h.push('<div class="db-dos">');

  if (hayAlgo){
    h.push('<div><div class="db-sec">Los diez que más ganaron' +
           '<small>Con qué se gana de verdad, y con quién.</small></div>');
    if (!me.length)
      h.push('<div class="db-pie"><b>Ninguno.</b> Con estos filtros ningún renglón ' +
             'terminó con ganancia medible.</div></div>');
  }
  if (me.length){
    h.push('<div class="db-tb-caja"><table class="db-tb"><thead><tr>' +
           '<th>Artículo</th><th>Descripción</th><th>Cliente</th><th>Fecha</th>' +
           '<th class="db-num">Cant.</th><th class="db-num">Precio venta<br>(x unidad)</th>' +
           '<th class="db-num">Costo<br>(x unidad)</th><th class="db-num">Margen</th>' +
           '<th class="db-num">Ganó<br>(el renglón)</th></tr></thead><tbody>');
    for (var k = 0; k < me.length; k++){
      h.push('<tr class="bien"><td class="db-cod">' + dbEsc(me[k].articulo) + '</td>' +
             '<td class="db-desc" title="' + dbEsc(me[k].detalle) + '">' +
                dbEsc(me[k].detalle) + '</td>' +
             '<td class="db-desc" title="' + dbEsc(me[k].cliente) + '">' +
                dbEsc(me[k].cliente) + '</td>' +
             '<td>' + dbEsc(me[k].fecha) + '</td>' +
             '<td class="db-num">' + dbNum(me[k].cantidad) + '</td>' +
             dbCelPrecio(me[k].vendio) +
             dbCelPrecio(me[k].costo) +
             '<td class="db-num">' + dbDec(me[k].margen) + '%</td>' +
             dbCelPrecio(me[k].gano) + '</tr>');
    }
    h.push('</tbody></table></div></div>');
  }

  if (hayAlgo){
    h.push('<div><div class="db-sec">Los diez que más perdieron' +
           '<small>Renglones vendidos por debajo del costo real.</small></div>');
    if (!pe.length)
      h.push('<div class="db-pie"><b>Ninguno.</b> Con estos filtros ningún renglón se ' +
             'vendió por debajo del costo real. Es una buena noticia, no un dato que ' +
             'falte.</div></div>');
  }
  if (pe.length){
    h.push('<div class="db-tb-caja"><table class="db-tb"><thead><tr>' +
           '<th>Artículo</th><th>Descripción</th><th>Cliente</th><th>Fecha</th>' +
           '<th class="db-num">Cant.</th><th class="db-num">Precio venta<br>(x unidad)</th>' +
           '<th class="db-num">Costo<br>(x unidad)</th>' +
           '<th class="db-num">Perdió<br>(el renglón)</th></tr></thead><tbody>');
    for (var j = 0; j < pe.length; j++){
      h.push('<tr class="alerta"><td class="db-cod">' + dbEsc(pe[j].articulo) + '</td>' +
             '<td class="db-desc" title="' + dbEsc(pe[j].detalle) + '">' +
                dbEsc(pe[j].detalle) + '</td>' +
             '<td class="db-desc" title="' + dbEsc(pe[j].cliente) + '">' +
                dbEsc(pe[j].cliente) + '</td>' +
             '<td>' + dbEsc(pe[j].fecha) + '</td>' +
             '<td class="db-num">' + dbNum(pe[j].cantidad) + '</td>' +
             dbCelPrecio(pe[j].vendio) +
             dbCelPrecio(pe[j].costo) +
             dbCelPrecio(pe[j].perdio) + '</tr>');
    }
    h.push('</tbody></table></div></div>');
  }
  h.push('</div>');

  /* quien compra por debajo del costo */
  var pc = d.por_cliente || [];
  if (hayAlgo){
    h.push('<div class="db-sec">Quién compra por debajo del costo' +
           '<small>' + (pc.length ? 'Los ' + pc.length + ' primeros. ' : '') +
           'El porcentaje es sobre el total de la ' +
           'pérdida medida en este período.</small></div>');
    if (!pc.length)
      h.push('<div class="db-pie"><b>Ninguno.</b> Ningún cliente compró por debajo del ' +
             'costo dentro de estos filtros.</div>');
  }
  if (pc.length){
    h.push(dbGrafBarras(pc.slice(0,10), 'cliente', 'perdida', function(f){
      return f.cliente + ' — ' + dbPesos(f.perdida) + ' en ' + dbNum(f.ventas) + ' ventas';
    }, function(f){ return dbMillones(f.perdida); }, 'r', 155, 24));
    h.push('<div class="db-tb-caja" style="margin-top:9px"><table class="db-tb"><thead><tr>' +
           '<th>Cliente</th><th class="db-num">Ventas bajo costo</th>' +
           '<th class="db-num">Pérdida</th><th class="db-num">%</th>' +
           '<th class="db-num">Acumulado</th></tr></thead><tbody>');
    var acum = 0;
    for (var i = 0; i < pc.length; i++){
      acum += Number(pc[i].pct || 0);
      h.push('<tr><td>' + dbEsc(pc[i].cliente) + '</td>' +
             '<td class="db-num">' + dbNum(pc[i].ventas) + '</td>' +
             '<td class="db-num">' + dbPesos(pc[i].perdida) + '</td>' +
             '<td class="db-num">' + dbDec(pc[i].pct) + '%</td>' +
             '<td class="db-num">' + dbDec(acum) + '%</td></tr>');
    }
    h.push('</tbody></table></div>');
  }

  /* de donde sale el costo */
  var cal = d.calidad || [];
  if (hayAlgo){
    h.push('<div class="db-sec">De dónde sale el costo' +
           '<small>Sólo se suman las filas que empiezan con A. Las B no entran: o usan un '  +
           'costo de más de 180 días —en pesos nominales eso infla el margen— o lo '  +
           'tomaron del precio de la última compra porque el PEPS se quedó sin capas, '+
           'y ese no es el costo de lo que salió. Las C no tienen ninguna compra '     +
           'con la que medirse.</small></div>');
    if (!cal.length)
      h.push('<div class="db-pie"><b>Ninguno.</b> Con estos filtros no quedó ningún ' +
             'renglón costeado, así que no hay calidades que separar.</div>');
  }
  if (cal.length){
    h.push('<div class="db-tb-caja"><table class="db-tb"><thead><tr>' +
           '<th>Calidad del costo</th><th class="db-num">Renglones</th>' +
           '<th class="db-num">Venta</th><th class="db-num">% de la venta</th>' +
           '<th class="db-num">Margen</th></tr></thead><tbody>');
    for (var ci = 0; ci < cal.length; ci++){
      var c = cal[ci];
      var fuera = String(c.calidad || '').charAt(0) !== 'A';
      h.push('<tr' + (fuera ? ' class="aparte"' : '') + '><td>' + dbEsc(c.calidad) + '</td>' +
             '<td class="db-num">' + dbNum(c.renglones) + '</td>' +
             '<td class="db-num">' + dbPesos(c.venta) + '</td>' +
             '<td class="db-num">' + dbDec(c.pct_venta) + '%</td>' +
             '<td class="db-num">' + (c.margen_pct === null ? '—' : dbDec(c.margen_pct) + '%') +
             '</td></tr>');
    }
    h.push('</tbody></table></div>');
  }

  /* LA SECCION APARECE SIEMPRE, aunque todavia no haya llegado su cifra: una
     seccion que desaparece se lee como «falta algo» (16/11). */
  h.push('<div id="dbCostoViejo"></div>');

  if (!me.length && !pe.length){
    h.push('<div class="db-vacio">Ningún renglón entra en esos filtros. Probá con otro ' +
           'período o sin el cliente.</div>');
  }

  estado.innerHTML = '';
  cuerpo.innerHTML = h.join('');
  cuerpo.hidden = false;
  dbConectarTips(cuerpo);
  dbPintarCostoViejo();
}

/* CUANTO DEL MARGEN SE APOYA EN UN COSTO VIEJO.                10/12/2026
   =========================================================================
   POR QUE EXISTE. La seccion «De dónde sale el costo» ya DECIA en prosa que
   un costo de mas de 180 dias infla el margen en pesos nominales. Lo decia y
   no lo medía: el numero no estaba en ninguna pantalla. Medido en 2026, son
   996 renglones por $1.131 millones con un costo de 660 dias de antiguedad
   promedio, y el margen de esos renglones pasa de 59,19% a 24,99% si ese
   mismo costo se mide en pesos de hoy. Sobre todo 2026, el margen publicado
   va de 39,04% a 32,77%: 6,27 puntos, $386.884.097 de costo que no se ven.

   NO CAMBIA LA CIFRA PUBLICADA. El costo historico es el que esta en el
   documento de la compra. Esto hace que ese numero no viaje solo.

   VA EN SU PROPIA LLAMADA, no adentro de api_margen_tablero_v3: tocar esa
   funcion dejo el Tablero caido nueve horas el 10/11. Y si esta llamada
   falla, la pantalla NO se rompe: la seccion lo dice y el resto queda igual.

   RESPETA SOLO EL RANGO DE FECHAS, no los demas filtros, y LO ESCRIBE: si
   alguien elige un cliente y esto no lo dijera, leeria la cifra como si fuera
   de ese cliente (la misma decision que las seis alertas del 24/11). */
function dbPintarCostoViejo(){
  var caja = document.getElementById('dbCostoViejo');
  if (!caja) return;
  var f = dbFiltros();
  caja.innerHTML = '<div class="db-sec">Cuánto del margen se apoya en un costo viejo' +
                   '<small>midiendo contra la base…</small></div>';

  rpc('api_margen_calidad_v1', { p_desde: f.desde || null, p_hasta: f.hasta || null })
    .then(function(res){
      var d = res.data || {}, t = d.todo || {}, v = d.costo_viejo || {}, s = d.sin_capa || {};
      var g = [];
      g.push('<div class="db-sec">Cuánto del margen se apoya en un costo viejo' +
             '<small>El costo que se publica es el del documento de la compra, y así ' +
             'corresponde. Pero con inflación, un costo de hace dos años en pesos de ' +
             'entonces hace parecer que se ganó más. Acá está cuánto. ' +
             '<b>Mira todo el período ' + dbEsc(String(d.desde || '')) + ' a ' +
             dbEsc(String(d.hasta || '')) + ', sin el cliente ni la zona que estén ' +
             'elegidos arriba.</b> El índice es el IPC del INDEC, hasta ' +
             dbEsc(String(d.ipc_hasta || '—')) + '.</small></div>');

      if (!v.renglones){
        g.push('<div class="db-pie"><b>Ninguno.</b> En este período no hay un solo ' +
               'renglón costeado con una compra de más de 180 días, así que el margen ' +
               'no se apoya en ningún costo viejo. Es una buena noticia, no un dato que ' +
               'falte.</div>');
      } else {
        /* La primera columna LLEVA ENCABEZADO. Sin el, mirando la foto, se lee
           como que falta algo — y los rotulos largos se partian en cinco
           renglones. Lo vi al MIRAR LA FOTO, no en ninguna cifra (23/11). */
        g.push('<div class="db-tb-caja"><table class="db-tb"><thead><tr>' +
               '<th>Qué se mide</th><th class="db-num">Renglones</th><th class="db-num">Venta</th>' +
               '<th class="db-num">Costo como se publica</th>' +
               '<th class="db-num">Ese costo en pesos de hoy</th>' +
               '<th class="db-num">Margen publicado</th>' +
               '<th class="db-num">Margen en pesos de hoy</th></tr></thead><tbody>');
        g.push('<tr class="aparte"><td>Costo de más de 180 días ' +
               '<small>(' + dbNum(v.dias_promedio) + ' días en promedio)</small></td>' +
               '<td class="db-num">' + dbNum(v.renglones) + '</td>' +
               '<td class="db-num">' + dbPesos(v.facturado) + '</td>' +
               '<td class="db-num">' + dbPesos(v.costo_publicado) + '</td>' +
               '<td class="db-num">' + dbPesos(v.costo_en_pesos_de_hoy) + '</td>' +
               '<td class="db-num">' + dbDec(v.margen_publicado_pct) + '%</td>' +
               '<td class="db-num">' + dbDec(v.margen_en_pesos_de_hoy_pct) + '%</td></tr>');
        g.push('<tr><td><b>Todo el período</b></td>' +
               '<td class="db-num">' + dbNum(t.renglones) + '</td>' +
               '<td class="db-num">' + dbPesos(t.facturado_con_costo) + '</td>' +
               '<td class="db-num">' + dbPesos(t.costo_publicado) + '</td>' +
               '<td class="db-num">' + dbPesos(t.costo_con_los_viejos_a_hoy) + '</td>' +
               '<td class="db-num"><b>' + dbDec(t.margen_publicado_pct) + '%</b></td>' +
               '<td class="db-num"><b>' + dbDec(t.margen_con_los_viejos_a_hoy_pct) + '%</b></td>' +
               '</tr>');
        g.push('</tbody></table></div>');
        g.push('<div class="db-pie">La diferencia entre las dos últimas columnas es ' +
               'costo que no se ve: <b>' +
               dbPesos((t.costo_con_los_viejos_a_hoy || 0) - (t.costo_publicado || 0)) +
               '</b>. No se cambia la cifra publicada; se muestra contra qué se la ' +
               'controla.' +
               (v.sin_indice_no_ajustables
                 ? ' <b>' + dbNum(v.sin_indice_no_ajustables) + ' renglón(es) no se ' +
                   'pudieron llevar a pesos de hoy</b> porque su mes no tiene índice ' +
                   'del INDEC, y entran con su costo tal cual: se declara en vez de ' +
                   'hacerlos desaparecer de la suma.'
                 : '') +
               '</div>');
      }

      if (s.renglones){
        g.push('<div class="db-pie"><b>Y al revés:</b> ' + dbNum(s.renglones) +
               ' renglón(es) por ' + dbPesos(s.facturado) + ' de venta llevan ' +
               dbPesos(s.costo_publicado) + ' de costo porque al PEPS se le acabaron ' +
               'las capas y cayó al precio de la última compra, que suele ser una ' +
               'reposición chica y cara. Ahí la pérdida que se muestra puede no ' +
               'existir.</div>');
      }
      caja.innerHTML = g.join('');
      dbConectarTips(caja);
    })
    .catch(function(err){
      /* NO se deja muda ni se rompe el resto: se declara que no se midio. */
      caja.innerHTML = '<div class="db-sec">Cuánto del margen se apoya en un costo viejo' +
        '<small>NO SE PUDO MEDIR en esta carga: ' +
        dbEsc((err && err.message) ? err.message : 'error') +
        '. El resto del tablero no cambia. No medido no es limpio: esto no es un cero.' +
        '</small></div>';
    });
}

function dbTarjeta(n, r, p, clase){
  return '<div class="db-t"><div class="n ' + (clase||'') + '">' + n + '</div>' +
         '<div class="r">' + dbEsc(r) + '</div>' +
         (p ? '<div class="p">' + dbEsc(p) + '</div>' : '') + '</div>';
}

/* LAS BARRAS Y SUS CARTELITOS VIVEN EN js/graf.js.          20/11/2026
   Estaban aca adentro. El Detalle de ventas necesita las mismas —la hoja
   RESUMEN del Excel de Tango tiene un grafico— y copiarlas habria dejado
   DOS COPIAS que se separan con el tiempo, que es el defecto del 30/10 con
   `listas`. Se movieron tal cual, sin cambiar un pixel, y las dos pantallas
   cargan ese archivo. `dbGrafBarras` y `dbConectarTips` siguen llamandose
   igual, asi que ninguna llamada de aca cambio. */

/* ---------- arranque ----------
   core.js llama calcular() al entrar: la primera vez arma los buscadores y engancha los
   controles; despues cada Ver pasa por dbCargar(), igual que en el panel de siempre. */
var DB_ARMADO = false;
function calcular(){
  if (DB_ARMADO) { dbCargar(); return; }
  DB_ARMADO = true;
  /* los años que hay en la base: 2022 es el primero migrado */
  var sel = document.getElementById('dbAnio');
  var hoy = new Date();
  var h = ['<option value="">todos los años</option>'];
  for (var a = hoy.getFullYear(); a >= 2022; a--){
    h.push('<option value="' + a + '">' + a + '</option>');
  }
  sel.innerHTML = h.join('');
  sel.value = String(hoy.getFullYear());

  dbArmarPicker('Cliente', 'clientes');
  dbArmarPicker('Zona', 'zonas');

  document.getElementById('dbAplicar').addEventListener('click', dbCargar);
  document.getElementById('dbAnio').addEventListener('change', dbCargar);
  document.getElementById('dbMes').addEventListener('change', dbCargar);
  document.getElementById('dbLimpiar').addEventListener('click', function(){
    document.getElementById('dbAnio').value = '';
    document.getElementById('dbMes').value  = '';
    if (DB.limpiarCliente) DB.limpiarCliente();
    if (DB.limpiarZona)    DB.limpiarZona();
    dbCargar();
  });

  dbCargar();
}
