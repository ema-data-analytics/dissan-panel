/* ===================================================================
   AYUDA INTELIGENTE  —  el modulo de Apps Script, tal cual, en la
   plataforma nueva.
   -------------------------------------------------------------------
   El marcado, la hoja de estilo y TODA la logica de pantalla (los
   ejemplos, el sello, la tabla, el grafico de barras, la lectura, el
   pulgar, el reporte, el imprimir) son los del modulo viejo, copiados
   verbatim. Lo unico que cambia son los SIETE puentes que iban por
   google.script.run:

     apiPreguntar      -> rpc api_preguntar_estricto  (la lista, solo si cubre
                          la pregunta entera; si no, devuelve entendio=false)
     apiAyudaIA        -> Edge Function «preguntar4» (el circuito con el mapa,
                          los ejemplos y la memoria. Trae la lectura adentro)
     apiAyudaLectura   -> Edge Function «leer»    (+ api_preguntar_todo)
                          SOLO para lo que contesto la lista: lo del circuito
                          ya viene con su lectura y pedirla seria pagar dos veces
     apiAyudaPulgar    -> rpc api_ayuda_pulgar
     apiAyudaExcelVale -> Edge Function «excel»   (+ api_preguntar_todo)
     apiAyudaHtmlVale  -> se arma y baja acá, sin servidor
     apiAyudaFilas     -> rpc api_preguntar_todo (tope 5000)

   POR QUE DESAPARECEN EL VALE Y LA FUNCION «bajar»: ese rodeo existia
   porque el panel viejo vive en un iframe con sandbox y ahi un blob no
   baja. Esta pagina no tiene sandbox. Ademas app_vale_excel_crear pide
   el uuid de «sesiones», que en esta plataforma no existe.

   Y NO SE USA sb.functions.invoke: con payloads grandes devuelve
   «Edge Function returned a non-2xx status code» mientras un fetch
   crudo al mismo endpoint devuelve 200 y el archivo entero (medido el
   20/10). Va fetch, con el codigo HTTP y el cuerpo del error a la vista.
   =================================================================== */

var AY_TOPE = 5000;   /* lo que se LLEVA al archivo; la pantalla muestra lo que trae la intencion */

/* Una rpc que ademas deja el tiempo medido adentro de la respuesta,
   porque el pie de la pantalla lo muestra. */
function AY_RPC(fn, args){
  var t0 = performance.now();
  return sb.rpc(fn, args).then(function(res){
    if (res.error) throw new Error(res.error.message || 'no contesto');
    var d = res.data;
    var ms = Math.round(performance.now() - t0);
    if (d && typeof d === 'object' && d.ms == null) d.ms = ms;
    return d;
  });
}

/* Edge Function por fetch crudo, con un reintento. */
function AY_FN(nombre, cuerpo, intento){
  intento = intento || 1;
  return sb.auth.getSession().then(function(s){
    var ses = s && s.data ? s.data.session : null;
    if (!ses) throw new Error('La sesion vencio. Volve a entrar.');
    return fetch(SB_URL + '/functions/v1/' + nombre, {
      method: 'POST',
      headers: { 'Content-Type':'application/json',
                 'Authorization':'Bearer ' + ses.access_token,
                 'apikey': SB_KEY },
      body: JSON.stringify(cuerpo)
    });
  }).then(function(r){
    return r.text().then(function(txt){
      if (!r.ok) throw new Error('HTTP ' + r.status + ' · ' + txt.slice(0,160));
      try { return JSON.parse(txt); }
      catch(e){ throw new Error('contesto algo que no se pudo leer'); }
    });
  }).catch(function(e){
    if (intento < 2) return AY_FN(nombre, cuerpo, intento + 1);
    throw e;
  });
}

/* =====================================================================
   LA MISMA LLAMADA, PERO PINTANDO LOS PASOS MIENTRAS TRABAJA
   =====================================================================
   POR QUE. Medido el 13/11 con una pregunta real: 56 SEGUNDOS, 5 llamadas
   al modelo, 3 bloques. Hoy la persona mira un cartel que dice "Buscando..."
   los 56 segundos sin saber si se colgo. A esa altura RECARGA LA PAGINA, y
   la pregunta se paga dos veces. O sea que esto no es adorno.

   DOS FRENOS, los dos aprendidos a los golpes:

   1. SI EL VIVO NO ARRANCA, SE VUELVE SOLO A preguntar4. Navegador sin
      ReadableStream, un proxy que corta el stream, la funcion que no
      levanta: cualquiera de esas y se contesta por el camino de siempre.
      Una mejora de presentacion no puede dejar la pantalla muda.

   2. SI SE CORTA A MITAD, NO SE REINTENTA. Un reintento despues de que el
      modelo ya corrio PAGA LA PREGUNTA DOS VECES. En cuanto llego un solo
      evento, el modelo ya esta trabajando: ahi se informa el corte y se
      dice que la respuesta pudo haber quedado guardada. Reintentar seria
      el 12/11 otra vez, cuando el conductor siguio 92 llamadas despues
      del primer error.
   ===================================================================== */
function AY_FN_VIVO(nombre, cuerpo, alPaso){
  if (!window.ReadableStream || !window.TextDecoder) return AY_FN('preguntar4', cuerpo);

  var hubo = false;   /* ¿llego algun evento? = ¿el modelo ya arranco? */

  return sb.auth.getSession().then(function(s){
    var ses = s && s.data ? s.data.session : null;
    if (!ses) throw new Error('La sesion vencio. Volve a entrar.');
    return fetch(SB_URL + '/functions/v1/' + nombre, {
      method: 'POST',
      headers: { 'Content-Type':'application/json',
                 'Authorization':'Bearer ' + ses.access_token,
                 'apikey': SB_KEY,
                 'Accept': 'text/event-stream' },
      body: JSON.stringify(cuerpo)
    });
  }).then(function(r){
    if (!r.ok || !r.body) throw new Error('el vivo no abrio');
    var lec = r.body.getReader(), dec = new TextDecoder(), buf = '', fin = null;
    function vuelta(){
      return lec.read().then(function(res){
        if (res.value) buf += dec.decode(res.value, { stream: true });
        var partes = buf.split('\n\n');
        buf = partes.pop();
        for (var i = 0; i < partes.length; i++){
          var t = (partes[i].match(/^event: (.+)$/m) || [])[1];
          var d = (partes[i].match(/^data: (.+)$/m) || [])[1];
          var x = null; try { x = JSON.parse(d); } catch(e){}
          if (t === 'fin') { fin = x; continue; }
          hubo = true;
          /* si pintar un paso rompe, se traga: el aviso no puede llevarse
             puesta la respuesta que el modelo ya pago */
          if (alPaso && t) { try { alPaso(t, x || {}); } catch(e){} }
        }
        if (res.done) return fin;
        return vuelta();
      });
    }
    return vuelta();
  }).then(function(fin){
    if (!fin) throw new Error('el vivo no trajo la respuesta');
    return fin;
  }).catch(function(e){
    if (!hubo) return AY_FN('preguntar4', cuerpo);   /* freno 1 */
    return {                                          /* freno 2 */
      ok: false, origen: 'vivo_cortado',
      respuesta: 'Se cortó la conexión mientras se armaba la respuesta. ' +
                 'Volvé a preguntar lo mismo: si el modelo llegó a contestar, ' +
                 'la respuesta ya quedó guardada y no se cobra de nuevo.',
      detalle: String((e && e.message) || e)
    };
  });
}

/* Los pasos, dichos como los diria una persona. El del control va con todas
   las letras a proposito: es lo unico que este sistema hace y los demas no. */
var AY_NOMBRE_PASO = {
  consultar_base:    'Consultando la base',
  buscar_en_el_mapa: 'Buscando en el mapa de las 627 tablas',
  ver_columnas:      'Confirmando los nombres de las columnas',
  contestar:         'Armando la respuesta'
};

function ayPintarPaso(tipo, d){
  var c = document.getElementById('ayCargandoTxt');
  if (!c) return;
  if (tipo === 'arranca'){ c.textContent = 'Mirando si ya lo sé contestar…'; return; }
  if (tipo === 'controla'){
    c.textContent = (d && d.de === 'la memoria')
      ? 'Ya lo sabía. Controlando las cifras…'
      : 'Controlando cada cifra contra su fuente independiente…';
    return;
  }
  if (tipo === 'piensa'){
    c.textContent = 'Pensando…' + (d && d.paso > 1 ? ' (paso ' + d.paso + ' de ' + d.de + ')' : '');
    return;
  }
  if (tipo === 'usa'){
    var h = (d && d.herramientas) || [];
    if (!h.length) return;
    var nombres = [], vistos = {};
    for (var i = 0; i < h.length; i++){
      var n = AY_NOMBRE_PASO[h[i]] || h[i];
      if (!vistos[n]){ vistos[n] = true; nombres.push(n); }
    }
    var cuantas = h.filter(function(x){ return x === 'consultar_base'; }).length;
    c.textContent = nombres.join(' · ') + (cuantas > 1 ? ' (' + cuantas + ' a la vez)' : '') + '…';
  }
}

/* Las filas COMPLETAS de una pregunta que resolvio una intencion.
   api_preguntar_todo es igual a api_preguntar salvo el tope, y NO anota en
   ayuda.registro: la pantalla ya anoto la pregunta. */
function AY_TODAS(pregunta){
  return AY_RPC('api_preguntar_todo',
                { p_texto: pregunta, p_contexto: null, p_tope: AY_TOPE });
}

/* El titulo y el aviso que la Edge Function pone en el encabezado. */
function AY_TITULO(p){
  var q = (p && p.entendido && p.entendido.que)    ? p.entendido.que    : {};
  var c = (p && p.entendido && p.entendido.cuando) ? p.entendido.cuando : {};
  var partes = [];
  if (q.titulo)   partes.push(q.titulo);
  if (c.etiqueta) partes.push(c.etiqueta);
  return partes.join(' · ');
}

/* Baja un archivo ya armado acá. Sin sandbox, un blob baja. */
function AY_BAJAR_BLOB(bytes, tipo, nombre){
  var url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
  var a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 20000);
  return url;
}

function AY_B64_BYTES(b64){
  var bin = atob(b64), buf = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf;
}

/* core.js llama calcular() al entrar. Acá eso es armar la pantalla. */
var AY_ARMADO = false;
function calcular(){
  if (AY_ARMADO) { document.getElementById('ayQ').focus(); return; }
  AY_ARMADO = true;
  iniciarAyuda();
}

var AY = { item:null, enviando:false, gasto:0, lectura:0 };
/* EL PRECIO NO SE SUPONE ACA.                                22/10/2026
   Esto tenia cableado 1,00 / 5,00 / 0,10 US$ por millon, que es el precio de
   Haiku 4.5, el modelo con el que se armo la Ayuda el 02/10. El 15/10 la
   lectura paso a claude-opus-5-5 y este numero se quedo donde estaba: la
   pantalla mostraba centavos mientras se consumia el credito de la cuenta.
   Ahora el precio vive en la base (ayuda.precio_modelo) y el costo lo calcula
   api_lectura_anotar y lo devuelve la Edge Function. Si el modelo no tiene
   precio cargado, se muestran los TOKENS y no se inventan dolares. */
var AY_PRECIO = null;

var AY_EJEMPLOS = [
  ['Stock',   ['cuántos artículos tienen stock cero',
               'cuáles son los 10 artículos con más stock',
               'dame los 3 depósitos con más artículos']],
  ['Ventas',  ['cuáles son los 5 clientes con más facturas',
               'cuáles son los 10 artículos más vendidos',
               'cuáles son las 5 provincias con más clientes']],
  ['Compras', ['cuáles son los 5 proveedores a los que más les compramos',
               'cuántas órdenes de compra hay',
               'cuántos proveedores tenemos']]
];

function ayNum(n, d){ return Number(n).toLocaleString('es-AR',
  { minimumFractionDigits:d||0, maximumFractionDigits:(d===undefined?2:d) }); }
function ayEsNum(v){ return typeof v === 'number' && isFinite(v); }
/* 31/10/2026 — LAS FECHAS DE LA TABLA SALIAN 2025-09-30.
   Es el mismo defecto que arregle el 20/10 en el panel viejo y que esta
   pantalla nunca tuvo: ayValor no sabia de fechas, asi que toda columna de
   fecha de CUALQUIER consulta de la Ayuda salia en ISO. Va aca, en el
   formateador generico, no en una lista de nombres de columna: la Ayuda
   consulta 580 tablas y una lista se queda corta sin avisar.
   SOLO CAMBIA LO QUE SE MUESTRA: el dato que viaja al grafico, al Excel y
   al modelo sigue siendo el original. El grafico agrupa por YYYY-MM con
   slice(0,7) sobre el dato, no sobre esto. */
function ayFechaISO(v){
  var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(v));
  if (!m) return null;
  var d = m[3] + '/' + m[2] + '/' + m[1];
  /* La hora solo si no es medianoche: una fecha sin hora no tiene que
     mostrar 00:00, que hace pensar que el dato trae hora y es cero. */
  if (m[4] !== undefined && !(m[4] === '00' && m[5] === '00')) d += ' ' + m[4] + ':' + m[5];
  return d;
}
function ayValor(v){
  if (v === null || v === undefined) return '<span class="ay-nulo">—</span>';
  if (ayEsNum(v)) return esc(ayNum(v));
  if (typeof v === 'object') return esc(JSON.stringify(v));
  var f = ayFechaISO(v);
  return esc(f !== null ? f : v);
}
function ayPlata(u){ return 'US$ ' + u.toLocaleString('es-AR',{minimumFractionDigits:4, maximumFractionDigits:4}); }
/* Sin tabla de precios no hay dolares: devuelve 0 y el pie muestra los tokens.
   Un costo supuesto es peor que ningun costo — hace creer que se gasto poco. */
function ayCosto(tk){
  if (!tk || !AY_PRECIO) return 0;
  return ((tk.entrada||0)*AY_PRECIO.entrada + (tk.salida||0)*AY_PRECIO.salida
        + (tk.cache_lectura||0)*AY_PRECIO.cache) / 1e6;
}
function ayTokens(tk){
  if (!tk) return '';
  var e = Number(tk.entrada||0), s = Number(tk.salida||0);
  if (!e && !s) return '';
  return ayNum(e,0) + ' + ' + ayNum(s,0) + ' tokens';
}

/** ¿Se puede dibujar? Una columna de texto, una de números, entre 2 y 30 filas. */
function ayGraficable(datos){
  if (!datos || datos.length < 2 || datos.length > 30) return null;
  var cols = Object.keys(datos[0]);
  var num = cols.filter(function(c){ return datos.every(function(f){ return f[c]===null || ayEsNum(f[c]); }); });
  var txt = cols.filter(function(c){ return num.indexOf(c) < 0; });
  if (!num.length || !txt.length) return null;
  return { etiqueta: txt[0], valor: num[0] };
}

/** Barras horizontales desde el cero. Si hay negativos, el cero va al medio. */
function ayBarras(datos, ej, ancho){
  var ALTO=20, SEP=7, IZQ=Math.min(220, ancho*0.33), ARR=4;
  var vals = datos.map(function(f){ return Number(f[ej.valor]) || 0; });
  var hayNeg = vals.some(function(v){ return v < 0; });
  var DER = hayNeg ? 140 : 84;
  var util = Math.max(60, ancho - IZQ - DER);
  var bajo = Math.min.apply(null,[0].concat(vals)), alto = Math.max.apply(null,[0].concat(vals));
  var rango = (alto-bajo) || 1;
  var x = function(v){ return IZQ + ((v-bajo)/rango)*util; };
  var x0 = x(0), col = IZQ + util + 9;
  var h = ARR + datos.length*(ALTO+SEP);

  var s = '<svg viewBox="0 0 '+ancho+' '+h+'" role="img" aria-label="'+esc(ej.valor+' por '+ej.etiqueta)+'">';
  s += '<line class="eje" x1="'+x0.toFixed(1)+'" y1="'+ARR+'" x2="'+x0.toFixed(1)+'" y2="'+(h-SEP+2)+'"/>';
  datos.forEach(function(f,i){
    var y = ARR + i*(ALTO+SEP), v = vals[i];
    var ini = Math.min(x0,x(v)), fin = Math.max(x0,x(v)), w = Math.max(2, fin-ini);
    var et = String(f[ej.etiqueta] === null || f[ej.etiqueta] === undefined ? '' : f[ej.etiqueta]);
    var corto = et.length > 28 ? et.slice(0,27)+'…' : et;
    var txt = esc(ayNum(v));
    s += '<g class="f'+(v<0?' neg':'')+'" data-tip="'+esc(et+' · '+ayNum(v))+'">';
    s += '<text class="et" x="'+(IZQ-10)+'" y="'+(y+ALTO/2+4)+'" text-anchor="end">'+esc(corto)+'</text>';
    s += '<rect class="b" x="'+ini.toFixed(1)+'" y="'+y+'" width="'+w.toFixed(1)+'" height="'+ALTO+'"/>';
    s += hayNeg ? '<text class="val" x="'+col+'" y="'+(y+ALTO/2+4)+'">'+txt+'</text>'
                : '<text class="val" x="'+(fin+8).toFixed(1)+'" y="'+(y+ALTO/2+4)+'">'+txt+'</text>';
    s += '<rect class="z" x="0" y="'+(y-SEP/2)+'" width="'+ancho+'" height="'+(ALTO+SEP)+'"/></g>';
  });
  return s + '</svg>';
}

function ayMontarGrafico(cont, datos, ej){
  cont.innerHTML = '<p class="tit">'+esc(ej.valor)+' por '+esc(ej.etiqueta)+'</p>'
                 + ayBarras(datos, ej, Math.max(420, cont.clientWidth - 40))
                 + '<div class="ay-tip"></div>';
  var tip = cont.querySelector('.ay-tip');
  Array.prototype.forEach.call(cont.querySelectorAll('g.f'), function(g){
    g.addEventListener('mouseenter', function(){ tip.textContent = g.getAttribute('data-tip'); tip.style.opacity='1'; });
    g.addEventListener('mousemove', function(e){
      var r = cont.getBoundingClientRect(), m = tip.offsetWidth/2 + 4;
      tip.style.left = Math.min(Math.max(e.clientX-r.left, m), r.width-m)+'px';
      tip.style.top  = Math.max(tip.offsetHeight+2, e.clientY-r.top-8)+'px';
    });
    g.addEventListener('mouseleave', function(){ tip.style.opacity='0'; });
  });
}

/* ---------- preguntar ---------- */
/* =====================================================================
   CONTESTA LA IA. LA LISTA SOLO SI CUBRE LA PREGUNTA ENTERA.  11/11/2026
   =====================================================================
   HASTA HOY ERA AL REVES, y estaba mal medido. Decia aca que las
   intenciones entendian el 96,8%: eso media si CAIA en alguna intencion,
   no si la respuesta contestaba la pregunta. Medido hoy sobre 64 preguntas
   reales de 30 dias: 52 las intercepto la lista y SOLO 8 llegaron a la IA.
   Y dos de cada seis que probe contestaban OTRA COSA con confianza alta:

     "cuantos proveedores distintos nos facturaron en 2026"
        -> "proveedores cargados: 999". Confianza ALTA.
     "que articulo compramos mas caro este año"
        -> "$ 936.965", sin nombrar ningun articulo.

   AHORA: api_preguntar_estricto llama a la misma api_preguntar y despues
   mide cuanto de la pregunta mira la intencion que gano. Si queda UNA sola
   palabra de contenido sin mirar, la intencion no contesta y la pregunta
   va a la IA. Gratis queda lo que calza entero ("cuanto facturamos en
   2026" cubre el 100%) y lo que la IA ya contesto una vez, que
   preguntar4 guarda y vuelve a servir SIN LLAMAR AL MODELO.

   SIGUE SIENDO CIERTO lo que paso el 14/10 y por eso la IA de hoy NO es la
   de entonces: aquella daba un tiro a ciegas y servia de su memoria un SQL
   que ligaba cpa36.observaciones EN CRUDO contra gva21.nro_pedido -- cero
   coincidencias -- y filtraba extract(month)=8 sin anio. preguntar4
   ejecuta, MIRA EL RESULTADO y corrige, y ninguna cifra la escribe el
   modelo: salen del resumen que calcula la base en SQL.
   ===================================================================== */

function ayPreguntar(){
  if (AY.enviando) return;
  /* Si estaba dictando, se corta: un microfono abierto mientras se contesta
     sigue escribiendo arriba de la pregunta que ya se mando. */
  if (typeof ayVozParar === 'function' && AY_VOZ && AY_VOZ.escuchando) ayVozParar();
  var texto = document.getElementById('ayQ').value.trim();
  if (!texto){ document.getElementById('ayQ').focus(); return; }

  AY.enviando = true;
  document.getElementById('ayEnviar').disabled = true;
  document.getElementById('ayResp').hidden = true;
  document.getElementById('ayEjemplos').hidden = true;
  document.getElementById('ayCargando').hidden = false;
  document.getElementById('ayCargandoTxt').textContent = 'Buscando en lo que ya sé contestar…';

  AY_RPC('api_preguntar_estricto', { p_texto: texto, p_contexto: null })
    .then(function(p){
      var sirve = p && p.entendio === true && Number(p.filas || 0) > 0;
      if (sirve){ ayTerminar(texto, ayDesdeIntencion(p)); return; }
      ayPreguntarModelo(texto, p);
    })
    .catch(function(){ ayPreguntarModelo(texto, null); });
}

/* pasa la respuesta de api_preguntar a la forma que pinta la pantalla */
function ayDesdeIntencion(p){
  var ent = (p.entendido && p.entendido.que) ? p.entendido.que : {};
  var cuando = (p.entendido && p.entendido.cuando) ? p.entendido.cuando : {};
  var nota = [];
  if (ent.titulo)      nota.push(ent.titulo);
  if (cuando.etiqueta) nota.push(cuando.etiqueta);
  return {
    ok: true, origen: 'intencion',
    respuesta: p.respuesta || '', datos: p.datos || [],
    columnas: p.columnas || [], sql: p.sql || '',
    aviso: p.aviso || '', nota: nota.join(' · '),
    confianza: p.confianza || '', tokens: null, ms: p.ms
  };
}

function ayPreguntarModelo(texto, deIntencion){
  document.getElementById('ayCargandoTxt').textContent = 'Buscando entre las 580 tablas…';
  /* El cartel de antes era un reloj de mentira: cambiaba a los 1,4 s dijera
     lo que dijera el servidor. Ahora los pasos son los de verdad, asi que el
     temporizador se queda SOLO como respaldo: si el vivo no arranca y se
     vuelve a preguntar4, algo tiene que moverse igual. 13/11/2026 */
  var lento = setTimeout(function(){
    var c = document.getElementById('ayCargandoTxt');
    if (c && /Buscando entre/.test(c.textContent)) c.textContent = 'Armando la consulta…';
  }, 1400);

  AY_FN_VIVO('preguntar5', { pregunta: texto }, ayPintarPaso)
    .then(function(r){
      clearTimeout(lento);
      if (r && r.ok === false && (r.error === 'sin_sesion' || r.error === 'sin_permiso')){
        r = { ok:false, origen: r.error,
              respuesta: r.error === 'sin_sesion' ? 'Tu sesión venció. Volvé a entrar.'
                                                  : 'Tu usuario no tiene habilitado este módulo.' };
      }
      /* el modelo no pudo pero la intención SI había entendido: lo que dijo
         la intención suele ser la respuesta correcta, y es mejor que un error. */
      if ((!r || r.ok === false) && deIntencion && deIntencion.entendio === true &&
          deIntencion.respuesta){
        ayTerminar(texto, ayDesdeIntencion(deIntencion)); return;
      }
      /* =================================================================
         SI LA IA NO PUEDE, CONTESTA LA LISTA GRATIS.        12/11/2026
         =================================================================
         El 12/11 se acabo el credito de la API a mitad del dia y la Ayuda
         quedo MUDA: el portero estricto (api_preguntar_estricto) manda a la
         IA todo lo que la lista no cubre entero -el 89,5% de las preguntas
         reales-, asi que sin IA no contestaba casi nada.

         Una pantalla muda es peor que una respuesta parcial declarada. Si la
         IA falla por cualquier motivo -sin credito, sin presupuesto, la API
         caida- se vuelve a preguntar SIN el portero estricto: contesta la
         lista, GRATIS, y la respuesta sale rotulada diciendo que la contesto
         la lista y que puede estar incompleta. Lo que no se hace nunca es
         mostrarla como si fuera la respuesta de la IA. */
      var seQuedoSinIA = r && r.ok === false &&
        /sin_presupuesto|api|configuracion|excepcion/.test(String(r.origen || '')) ;
      if (seQuedoSinIA){
        var porQue = /credit|saldo|balance/i.test(JSON.stringify(r || {}))
          ? 'No hay crédito en la API, así que la IA no pudo contestar.'
          : 'La IA no pudo contestar (' + (r.respuesta || r.origen) + ').';
        AY_RPC('api_preguntar', { p_texto: texto, p_contexto: null })
          .then(function(p){
            if (p && p.entendio === true && Number(p.filas || 0) > 0){
              var q = ayDesdeIntencion(p);
              q.aviso = porQue + ' Esto lo contestó la lista de siempre, sin costo. ' +
                        'Puede quedarse corta: mirá qué entendió antes de usarla.';
              ayTerminar(texto, q);
            } else {
              ayTerminar(texto, r);
            }
          })
          .catch(function(){ ayTerminar(texto, r); });
        return;
      }
      ayTerminar(texto, r || { ok:false, origen:'api', respuesta:'No llegó respuesta.' });
    })
    .catch(function(err){
      clearTimeout(lento);
      if (deIntencion && deIntencion.entendio === true){
        ayTerminar(texto, ayDesdeIntencion(deIntencion)); return;
      }
      ayTerminar(texto, { ok:false, origen:'red',
        respuesta:'No se pudo llegar al servidor. Probá de nuevo en un momento.',
        motivo: (err && err.message) ? err.message : '' });
    });
}

function ayTerminar(pregunta, r){
  /* El orden de las columnas lo da la base, UNA sola vez y para todos:
     tabla, grafico, informe y el .xlsx salen del mismo objeto. Ver
     ordenarColumnasDeLaBase() en core.js. */
  ordenarColumnasDeLaBase(r.datos || []).then(function(d){
    r.datos = d;
    ayTerminar2(pregunta, r);
  });
}

function ayTerminar2(pregunta, r){
  AY.enviando = false;
  document.getElementById('ayEnviar').disabled = false;
  document.getElementById('ayCargando').hidden = true;
  var costo = ayCosto(r.tokens);
  AY.gasto += costo;
  AY.item = { pregunta: pregunta, r: r, costo: costo, vista: 'tabla' };
  ayPintar(AY.item);
  document.getElementById('ayQ').value = '';
  ayAjustar();
  ayPedirLectura(AY.item);
  ayControlarCifras(AY.item);
  ayAnotarPregunta(pregunta, r);
}

/* =====================================================================
   CADA PREGUNTA DEJA SU FILA                               12/12/2026
   =====================================================================
   `ayuda.registro` no se escribia desde el 12/11 a las 19:36. Medido hoy:
   0 filas en siete dias. Un mes sin saber que se pregunto, que costo, ni
   cuales se contestaron mal — y la revision semanal de la Ayuda se arma
   JUSTO con esa tabla, asi que venia informando sobre la nada.

   Lo anotaba la Edge Function vieja; el circuito nuevo (preguntar5) no lo
   hace, y nadie lo noto porque nada medía que la tabla creciera. Lo anota
   el panel, que es el que tiene todo en la mano cuando termina: la
   pregunta, el origen, los tokens, los milisegundos y la consulta.

   TRES FRENOS, porque esto corre en la maquina del usuario:
     · va al final, despues de pintar, asi que no demora la respuesta;
     · si falla SE TRAGA EN SILENCIO — un registro que rompe la pantalla
       que vigila es peor que no tenerlo (misma regla que el aviso en vivo
       de core.js, 10/11). Y JUSTAMENTE POR ESO va por AY_RPC y no por
       `rpc`: la primera version llamaba a `rpc`, que en esta pantalla no
       existe, y el try/catch se habria comido el ReferenceError — el
       registro seguia vacio y desde afuera se veia arreglado. Un freno que
       tapa errores tapa tambien los mios;
     · no inventa el costo: si la respuesta no dice con que modelo se
       contesto, el precio queda NULO y se guardan los tokens igual. Un
       numero medido sin precio es util; un precio supuesto no (22/10).
   ===================================================================== */
function ayAnotarPregunta(pregunta, r){
  try {
    r = r || {};
    var tk = r.tokens || {};
    AY_RPC('api_ayuda_anotar_v1', {
      p_pregunta: String(pregunta || '').slice(0, 500),
      p_origen:   String(r.origen || '?'),
      p_ok:       r.ok !== false,
      p_modelo:   r.modelo || null,
      p_in:       Number(tk.entrada || 0),
      p_out:      Number(tk.salida  || 0),
      p_ms:       (r.ms == null ? null : Math.round(Number(r.ms))),
      p_filas:    (r.datos && r.datos.length != null) ? r.datos.length : null,
      p_motivo:   r.ok === false ? String(r.respuesta || r.origen || '').slice(0, 300) : null,
      p_sql:      r.sql ? String(r.sql).slice(0, 4000) : null
    }).catch(function(){ /* en silencio, a proposito */ });
  } catch (e){ /* en silencio, a proposito */ }
}

/* =====================================================================
   LA CIFRA SE CONTROLA CONTRA UNA FUENTE QUE NO ES LA QUE LA CALCULO
   =====================================================================
                                                           12/11/2026
   Que la consulta corra no dice que la cifra sea la correcta. Lo unico
   que este proyecto acepta como control es una FUENTE INDEPENDIENTE, y
   esas ya existen: las 22 identidades, que comparan contra la
   contabilidad de DISSAN, contra cpa63 y contra los saldos de Tango.
   Vivian aparte y nadie las miraba al publicar un numero.

   api_ia_control_cifra corre las dos fuentes EN EL MOMENTO -no lee la
   corrida de anoche, porque las cifras se mueven durante el dia y eso
   marcaba en rojo lo que estaba bien- y devuelve cuatro veredictos:
   coincide · no_coincide · no_se_pudo · no_cubierta.

   `no_cubierta` NO se esconde. Que ninguna identidad cubra una cifra no
   quiere decir que este bien: quiere decir que nadie la controla, y el
   que la lee tiene derecho a saberlo.

   Corre DESPUES de pintar y nunca puede romper la pantalla: si falla,
   no se muestra nada y la respuesta queda como estaba.
   ===================================================================== */
function ayControlarCifras(item){
  var r = item && item.r;
  if (!r || r.ok !== true) return;
  var t = (r.tarjetas && r.tarjetas.length) ? r.tarjetas[0] : null;
  if (!t || t.valor === null || t.valor === undefined) return;

  var sello = AY.lectura;
  var etiqueta = (t.etiqueta || '') + ' ' + (item.pregunta || '');

  AY_RPC('api_ia_control_cifra', { p_etiqueta: etiqueta, p_valor: Number(t.valor), p_seg: 20 })
    .then(function(c){
      if (!c || sello !== AY.lectura) return;
      var caja = document.getElementById('ayResp');
      if (!caja || caja.querySelector('.ay-control')) return;

      var clase = c.controlado === 'coincide'     ? 'ok'
                : c.controlado === 'no_coincide'  ? 'mal'
                : '';
      var texto;
      if (c.controlado === 'coincide'){
        texto = '<b>Cifra controlada</b> contra ' + esc(c.fuente_b || c.fuente_a || 'una fuente independiente') +
                ': coincide' + (Number(c.diferencia_mas_chica) ? ' (diferencia ' +
                ayNum(c.diferencia_mas_chica, 2) + ')' : ' exacto') + '.';
      } else if (c.controlado === 'no_coincide'){
        texto = '<b>NO COINCIDE</b> con ' + esc(c.fuente_b || c.fuente_a || 'la fuente independiente') +
                ', que da ' + ayNum(c.valor_b, 2) + '. Diferencia ' +
                ayNum(c.diferencia_mas_chica, 2) + ' sobre una tolerancia de ' +
                ayNum(c.tolerancia, 2) + '. <b>No publiques esta cifra sin mirarla.</b>';
      } else if (c.controlado === 'no_se_pudo'){
        texto = 'La fuente independiente no se pudo correr ahora, así que <b>esta cifra no está controlada</b>.';
      } else {
        texto = 'Esta cifra <b>no la controla ninguna fuente independiente</b>. No quiere decir que esté mal: ' +
                'quiere decir que nadie la verifica contra otra cosa.';
      }
      var div = document.createElement('div');
      div.className = 'ay-aviso ay-control ' + clase;
      div.innerHTML = '<div>' + texto + '</div>' +
        (c.identidad ? '<div class="det">Identidad: ' + esc(c.identidad) + '</div>' : '');
      var lec = document.getElementById('ayLectura');
      if (lec && lec.parentNode) lec.parentNode.insertBefore(div, lec.nextSibling);
      else caja.appendChild(div);
    })
    .catch(function(){ /* un control que rompe la pantalla que vigila es peor que no tenerlo */ });
}

/* =====================================================================
   LA LECTURA                                           15/10/2026
   =====================================================================
   La intencion traia el dato en 0,8 s y dejaba una tabla de 23 columnas
   para que la lea el usuario. El no pregunta para ver una tabla:
   pregunta para que le digan QUE PASA.

   Esto corre DESPUES de pintar, no antes: la tabla ya esta a los 0,8 s y
   la lectura se completa arriba a los ~28 s. Si se hace otra pregunta
   mientras tanto, la lectura vieja se descarta por el sello AY.lectura.

   Los totales los calcula la base (api_ia_resumen_datos); el modelo solo
   lee. Por eso ninguna cifra de la lectura sale de una estimacion.
   ===================================================================== */
function ayPedirLectura(item){
  var r = item.r;
  if (!r || r.ok !== true) return;
  var datos = (r.datos && r.datos.length) ? r.datos : [];
  if (!datos.length) return;

  var sello = ++AY.lectura;
  var caja  = document.getElementById('ayLectura');
  if (!caja) return;

  /* PREGUNTAR4 YA TRAE LA LECTURA ESCRITA.                    11/11/2026
     El circuito la escribe en el mismo recorrido, mirando el resumen que
     calculo la base. Volver a pedirla a `leer` es pagar DOS VECES por lo
     mismo: una llamada entera al modelo por pregunta, de gusto. Y cuando
     la respuesta salio de la memoria, esa segunda llamada convertia en
     pago una respuesta que no costaba nada. */
  if (r.lectura && (r.origen === 'circuito' || r.origen === 'memoria')){
    ayLecturaOk({ lectura: r.lectura, de_memoria: r.origen === 'memoria',
                  filas_leidas: datos.length, filas_totales: r.filas || datos.length,
                  total_medido: r.filas || datos.length });
    return;
  }

  caja.className = 'ay-lectura pensando';
  caja.innerHTML = '<div class="enc">La lectura<span class="de">leyendo ' +
    ayNum(datos.length,0) + (datos.length === 1 ? ' renglón' : ' renglones') +
    '…</span></div>' +
    '<div class="txt">Tarda unos segundos: mira los renglones uno por uno antes de ' +
    'contestar. La tabla de abajo ya está.</div>';

  /* cuando la respuesta salio de una INTENCION el servidor vuelve a buscar las
     filas solo (0,8 s) y no hay que subir 200 KB al servidor. Cuando
     salio del modelo, el servidor no sabe como conseguirlas sin volver a gastar
     tokens, asi que van desde aca. */
  var deLaPantalla = (r.origen === 'intencion') ? null : datos;

  /* Cuando la respuesta salio de una INTENCION se vuelven a buscar las filas
     COMPLETAS: la pantalla muestra 50 y la lectura tiene que leerlas todas.
     Cuando salio del modelo, las filas de la pantalla son las unicas que hay
     sin volver a gastar tokens. */
  var traer = deLaPantalla
    ? Promise.resolve({ datos: deLaPantalla, titulo: '', aviso: '' })
    : AY_TODAS(item.pregunta).then(function(p){
        if (p && p.entendio === true && p.datos && p.datos.length)
          return { datos: p.datos, titulo: AY_TITULO(p), aviso: p.aviso || '',
                   total: Number(p.total) || 0 };
        return { datos: datos, titulo: '', aviso: r.aviso || '', total: 0 };
      });

  /* =====================================================================
     NADA ES MAS BARATO QUE NO LLAMAR AL MODELO.            22/10/2026
     =====================================================================
     Antes de pagar una lectura se mira si esa misma pregunta ya tiene la
     suya escrita (ayuda.lectura_guardada). La clave es la pregunta
     NORMALIZADA mas la CANTIDAD DE FILAS: si el resultado cambio de tamaño
     el dato cambio, y una lectura vieja sobre datos nuevos seria una cifra
     equivocada disfrazada de respuesta. Por eso no alcanza con la pregunta.
     ===================================================================== */
  traer.then(function(x){
      if (sello !== AY.lectura) return null;
      if (!x.datos || !x.datos.length) throw new Error('No hay filas que leer.');
      /* LA CLAVE ES EL TOTAL MEDIDO, NO LAS FILAS QUE VINIERON.
                                                             01/11/2026
         Encontrado en pantalla hoy: «cuantos articulos tienen stock cero»
         servia la lectura escrita el 23/10, que dice «5.000 articulos con
         existencia cero ... a la foto del 21/10/2026». Hoy la base mide
         12.077. La clave era `pregunta#filas_traidas`, y las filas traidas
         SON EL TOPE (5.000): o sea que cuando el resultado llega al tope la
         clave se queda clavada y la lectura vieja se sirve para siempre,
         justo en el caso donde el numero mas cambia. Con el total medido la
         clave se mueve sola: 12.077 no es 5.000, asi que se vuelve a
         escribir. Es la regla del denominador otra vez — el numero que
         identifica una medicion tiene que ser el que la medicion afirma. */
      AY.filasDeLaLectura = x.total || x.datos.length;
      return AY_RPC('api_lectura_memoria',
                    { p_pregunta: item.pregunta, p_filas: AY.filasDeLaLectura })
        .catch(function(){ return null; })      /* si falla la memoria, se paga */
        .then(function(m){
          if (m && m.lectura) return m;         /* ya estaba escrita: gratis */
          /* `total` es el total MEDIDO por la base, que puede ser mayor que
             las filas que llegaron: sin el, la lectura publica el tope como
             si fuera el total (01/11/2026). */
          return AY_FN('leer', { pregunta: item.pregunta, datos: x.datos,
                                 titulo: x.titulo, aviso: x.aviso,
                                 total: x.total || x.datos.length });
        });
    })
    .then(function(j){
      if (j === null || sello !== AY.lectura) return;
      if (j && j.ok === true && j.lectura){
        ayLecturaOk(j);
        /* se guarda SOLO la que acaba de escribir el modelo */
        if (j.de_memoria !== true){
          AY_RPC('api_lectura_guardar', { p_pregunta: item.pregunta,
                  p_filas: AY.filasDeLaLectura || (j.filas_totales || 0),
                  p_lectura: j.lectura, p_modelo: j.modelo || null })
            .catch(function(){});
        }
      }
      else ayLecturaMal((j && j.motivo) ? j.motivo : 'No salió.',
                        (j && j.detalle) ? j.detalle : '');
    })
    .catch(function(err){
      if (sello !== AY.lectura) return;
      ayLecturaMal('No se pudo llegar al servidor.',
                   (err && err.message) ? err.message : '');
    });
}

function ayLecturaOk(j){
  var caja = document.getElementById('ayLectura');
  if (!caja) return;
  var de = [];
  /* La que salio de la memoria se dice que salio de la memoria, y se dice
     cuando se escribio: si no, parece que se acaba de pagar. */
  if (j.de_memoria === true){
    de.push('ya estaba escrita · sin costo');
    if (j.veces) de.push('usada ' + ayNum(j.veces,0) + (j.veces === 1 ? ' vez' : ' veces'));
    if (j.escrita_en) de.push('del ' + new Date(j.escrita_en)
      .toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'}));
  }
  /* EL PIE DICE LOS TRES NUMEROS CUANDO SON TRES.             01/11/2026
     Decia "40 de 5.000 renglones" sobre un resultado de 12.077: hacia creer
     que 5.000 era el total, que es justo el defecto que se arreglo hoy un
     piso mas abajo. Si la base midio mas de lo que vino, se dicen los dos. */
  if (j.filas_leidas){
    var tot = Number(j.total_medido) || 0;
    de.push(ayNum(j.filas_leidas,0) + ' de ' + ayNum(j.filas_totales,0) +
            (tot > Number(j.filas_totales)
              ? ' traidas, de ' + ayNum(tot,0) + ' medidas'
              : ' renglones'));
  }
  if (j.modelo) de.push(j.modelo);
  if (j.ms != null) de.push(ayNum(j.ms/1000,1) + ' s');
  /* LO QUE SALIO ESTA LECTURA, A LA VISTA.                    22/10/2026
     Hasta hoy la lectura no mostraba ni tokens ni costo y no anotaba nada:
     el gasto no se veia por ningun lado. Los tokens los informa la API; el
     costo lo calcula la base con ayuda.precio_modelo. Si ese modelo no tiene
     precio cargado, van los tokens solos — no se inventa un dolar. */
  var tk = ayTokens(j.tokens);
  if (tk) de.push(tk);
  if (j.tiene_precio === true && j.costo_usd != null) de.push(ayPlata(Number(j.costo_usd)));
  else if (tk) de.push('precio no cargado');
  caja.className = 'ay-lectura';
  caja.innerHTML = '<div class="enc">La lectura<span class="de">' + esc(de.join(' · ')) +
                   '</span></div>' +
                   '<div class="txt">' + ayLecturaHtml(j.lectura) + '</div>';
  /* queda guardada: va adentro del Excel y arriba del informe */
  if (AY.item) AY.item.lecturaTexto = j.lectura;
  ayAjustar();
}

function ayLecturaMal(motivo, detalle){
  var caja = document.getElementById('ayLectura');
  if (!caja) return;
  caja.className = 'ay-lectura nope';
  caja.innerHTML = '<div class="enc">La lectura no salió</div>' +
    '<div class="txt">' + esc(motivo) + ' Los datos de abajo sí están.' +
    (detalle ? '<br><span style="color:#9FB4C4;font-size:12px">' + esc(detalle) + '</span>' : '') +
    '</div>';
  ayAjustar();
}

/* Pasa el texto del modelo a HTML. Tres cosas y nada mas: **negrita**, listas
   con guion, y parrafos. Todo lo demas se escapa: el texto viene de un modelo,
   asi que no se inyecta HTML desde ahi. */
function ayLecturaHtml(t){
  var lineas = String(t || '').replace(/\r/g,'').split('\n');
  var out = [], buf = [], lista = [];
  function cerrarP(){
    if (buf.length){ out.push('<p>' + ayNegrita(buf.join(' ')) + '</p>'); buf = []; }
  }
  function cerrarL(){
    if (lista.length){
      out.push('<ul>' + lista.map(function(x){ return '<li>' + ayNegrita(x) + '</li>'; }).join('') + '</ul>');
      lista = [];
    }
  }
  for (var i = 0; i < lineas.length; i++){
    var l = lineas[i].trim();
    if (!l){ cerrarP(); cerrarL(); continue; }
    var m = l.match(/^[-•·*+]\s+(.*)$/);
    if (m){ cerrarP(); lista.push(m[1]); }
    else   { cerrarL(); buf.push(l); }
  }
  cerrarP(); cerrarL();
  return out.join('');
}

function ayNegrita(s){
  return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}

/* ---------- pintar ---------- */
function ayPintar(item){
  var r = item.r, caja = document.getElementById('ayResp');
  caja.hidden = false;

  if (!r.ok){
    var duro = ['no_valida','error_sql','api','excepcion','configuracion','red','sin_sesion','sin_permiso']
                 .indexOf(r.origen) >= 0;
    var titulos = { no_se:'No puedo contestar eso', sin_contexto:'No encontré de dónde sacarlo',
      no_valida:'La consulta no pasó el control', error_sql:'La consulta no pudo ejecutarse',
      api:'Problema con la ayuda', configuracion:'Falta configurar la ayuda',
      vacia:'Escribí una pregunta', excepcion:'Algo falló', red:'No pude llegar al servidor',
      sin_sesion:'Sesión vencida', sin_permiso:'Sin permiso' };
    caja.innerHTML =
      '<div class="ay-enc"><h3>'+esc(item.pregunta)+'</h3>' +
      '<span class="ay-sello '+(duro?'err':'no')+'">'+esc(titulos[r.origen]||'No salió')+'</span></div>' +
      '<div class="ay-aviso '+(duro?'mal':'')+'"><div>'+esc(r.respuesta||'No se pudo resolver.')+'</div>' +
      (r.motivo ? '<div class="det">Detalle: '+esc(r.motivo)+'</div>' : '') +
      (!duro ? '<div class="det">Probá nombrando la tabla o el dato con otras palabras.</div>' : '') +
      '</div>' +
      (r.sql ? '<details class="ay-sql"><summary>Ver la consulta que se intentó</summary><pre>'+esc(r.sql)+'</pre></details>' : '') +
      ayPie(item, undefined);
  ayArriba(caja, item);
    ayEnganchar(item);
    return;
  }

  var datos = (r.datos && r.datos.length !== undefined) ? r.datos : [];
  var cols = datos.length ? Object.keys(datos[0]) : [];
  var ej = ayGraficable(datos);
  item.ej = ej;
  var cuerpo, filas = datos.length;

  if (datos.length === 1 && cols.length === 1){
    cuerpo = '<div class="ay-grande"><b>'+ayValor(datos[0][cols[0]])+'</b><span>'+esc(cols[0])+'</span></div>';
    filas = undefined;
  } else if (!datos.length){
    cuerpo = '<div class="ay-aviso"><div>La consulta corrió bien pero no trajo ninguna fila.</div>' +
             '<div class="det">Puede ser que no haya datos para eso, o que el filtro deje todo afuera.</div></div>';
  } else {
    var esN = cols.map(function(c){ return datos.every(function(f){ return f[c]===null || ayEsNum(f[c]); }); });
    var tabla = '<div class="ay-tabla"><table class="ay-tb"><thead><tr>' +
      cols.map(function(c,i){ return '<th'+(esN[i]?' class="ay-n"':'')+'>'+esc(c)+'</th>'; }).join('') +
      '</tr></thead><tbody>' +
      datos.map(function(f){ return '<tr>' + cols.map(function(c,i){
        return '<td'+(esN[i]?' class="ay-n"':'')+'>'+ayValor(f[c])+'</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
    cuerpo = (ej ? '<div class="ay-vistas">' +
        '<button class="ay-btn sec" id="ayVTabla" aria-pressed="'+(item.vista==='tabla')+'">Tabla</button>' +
        '<button class="ay-btn sec" id="ayVGraf"  aria-pressed="'+(item.vista==='grafico')+'">Gráfico</button>' +
      '</div>' : '') +
      '<div class="ay-panel" id="ayPTabla"'+(item.vista==='tabla'?'':' hidden')+'>'+tabla+'</div>' +
      (ej ? '<div class="ay-panel" id="ayPGraf"'+(item.vista==='grafico'?'':' hidden')+'><div class="ay-graf" id="ayGraf"></div></div>' : '');
  }

  /* `memoria` es preguntar4 sirviendo una respuesta que la IA ya dio: vuelve
     a correr la consulta, asi que los datos son de ahora, y no cuesta nada.
     Si no se dijera, parecería que se acaba de pagar.          11/11/2026 */
  var rec = r.origen === 'recordada' || r.origen === 'memoria';
  var intn = r.origen === 'intencion';
  var sello = intn ? 'Resuelta sin costo — la sé contestar'
            : rec  ? 'Ya la sabía — sin costo'
                   : 'Resuelta';
  /* la intención dice qué entendió y de qué período: sin eso, una respuesta
     con el período equivocado se lee igual que una correcta. */
  var cabeza = (intn && (r.nota || r.aviso))
    ? '<div class="ay-aviso"><div>' + esc(r.nota || '') + '</div>' +
      (r.aviso ? '<div class="det">' + esc(r.aviso) + '</div>' : '') + '</div>'
    : '';
  /* la caja de la lectura va ARRIBA de todo lo demas y arranca vacia: la
     tabla aparece en 0,8 s y la lectura se completa sola cuando llega. */
  var hayQueLeer = datos.length > 0;
  caja.innerHTML =
    '<div class="ay-enc"><h3>'+esc(item.pregunta)+'</h3>' +
    '<span class="ay-sello '+(intn||rec?'cache':'')+'">'+esc(sello)+'</span></div>' +
    (hayQueLeer ? '<div class="ay-archivo" id="ayArchivo" hidden></div>' : '') +
    (hayQueLeer ? '<div class="ay-lectura pensando" id="ayLectura"></div>' : '') +
    cabeza + cuerpo +
    '<details class="ay-sql"><summary>Ver la consulta que usó</summary><pre>'+esc(r.sql||'')+'</pre></details>' +
    ayPie(item, filas);
  ayArriba(caja, item);
  ayEnganchar(item);
  if (ej && item.vista === 'grafico') ayMontarGrafico(document.getElementById('ayGraf'), datos, ej);
}

// Sube la barra de acciones (Armar reporte / Bajar a Excel) al principio
// del resultado: con tablas largas quedaba fuera de pantalla.
function ayArriba(c, item){
  try{
    // la barra de datos y acciones va ARRIBA del resultado: con tablas largas
    // quedaba fuera de pantalla y nadie la encontraba.
    var pie = c.querySelector(".ay-pie");
    if (pie && pie !== c.firstChild){
      pie.classList.add("ay-pie-arriba");
      c.insertBefore(pie, c.firstChild);
    }
    if (!pie || !item) return;
    var datos = (item.r && item.r.datos) || [];
    var acc = pie.querySelector(".ay-acc");
    if (!acc) return;

    // Grafico y Dashboard, siempre disponibles: que la persona elija como verlo,
    // en vez de que el sistema decida por ella.
    if (datos.length && !acc.querySelector(".ay-bgraf")){
      var bg = document.createElement("button");
      bg.className = "ay-btn sec ay-bgraf"; bg.textContent = "Grafico";
      bg.onclick = function(){ ayPanelExtra(c, item, "graf"); };
      var bd = document.createElement("button");
      bd.className = "ay-btn sec ay-bgraf"; bd.textContent = "Dashboard";
      bd.onclick = function(){ ayPanelExtra(c, item, "dash"); };
      acc.insertBefore(bd, acc.firstChild);
      acc.insertBefore(bg, acc.firstChild);
    }

    // Pulgar: si una respuesta quedo mal aprendida, el usuario la saca de circulacion.
    if (datos.length && !pie.querySelector(".ay-pulg")){
      var p = document.createElement("span");
      p.className = "ay-pulg";
      var si = document.createElement("button"); si.textContent = "\u00a1Sirve!"; si.title = "La respuesta es correcta";
      var no = document.createElement("button"); no.textContent = "Esta mal";   no.title = "No volver a usar esta respuesta";
      si.className = "ok"; no.className = "no";
      si.onclick = function(){ ayPulgar(item, 1, p); };
      no.onclick = function(){ ayPulgar(item, -1, p); };
      p.appendChild(si); p.appendChild(no);
      acc.appendChild(p);
    }
  }catch(e){}
}
function ayEjes(datos){
  if (!datos || !datos.length) return null;
  var cols = Object.keys(datos[0]);
  var distintos = function(c){ var d={},n=0; datos.forEach(function(f){
      var k=String(f[c]); if(!(k in d)){d[k]=1;n++;} }); return n; };
  var esNum = function(c){ var v=0,n=0; datos.forEach(function(f){ var x=f[c];
      if(x!==null&&x!==undefined&&x!==''){ v++; if(!isNaN(Number(x))&&typeof x!=='boolean') n++; } });
      return v>0 && (n/v)>0.8; };
  var esFecha = function(c){ var n=0; datos.forEach(function(f){
      if(/^\d{4}-\d{2}-\d{2}/.test(String(f[c]))) n++; }); return n > datos.length*0.6; };
  var nums = cols.filter(esNum);
  var txts = cols.filter(function(c){ return nums.indexOf(c)<0; });
  var ident = /codigo|cod_|numero|comprobante|^id$|_id$|partida|n_comp|renglon/i;

  // el numero: el de mayor magnitud que no parezca un identificador
  var cand = nums.filter(function(c){ return !ident.test(c); });
  if (!cand.length) cand = nums.slice();
  var valor=null, mejor=-1;
  cand.forEach(function(c){ var s=0; datos.forEach(function(f){
      var x=Number(f[c]); if(!isNaN(x)) s+=Math.abs(x); });
      if(s>mejor){ mejor=s; valor=c; } });
  if (!valor) return null;

  // la etiqueta: texto con pocos valores distintos, o un mes, o agrupar por fecha
  var etiqueta=null, porFecha=null;
  txts.forEach(function(c){ if(!etiqueta){ var d=distintos(c); if(d>=2 && d<=24) etiqueta=c; } });
  if (!etiqueta) nums.forEach(function(c){ if(!etiqueta && c!==valor && !ident.test(c)){
      var d=distintos(c); if(d>=2 && d<=24) etiqueta=c; } });
  if (!etiqueta) cols.forEach(function(c){ if(!etiqueta && esFecha(c)){ etiqueta=c; porFecha=c; } });
  if (!etiqueta) txts.forEach(function(c){ if(!etiqueta && distintos(c)>=2) etiqueta=c; });
  if (!etiqueta) return null;
  // si la etiqueta resulto ser una fecha, se agrupa por mes: una barra por dia
  // no se lee, y ademas el orden tiene que ser cronologico.
  if (!porFecha && esFecha(etiqueta)) porFecha = etiqueta;
  return {etiqueta:etiqueta, valor:valor, porFecha:porFecha};
}

/** Agrupa por la etiqueta y suma el numero. Si la etiqueta es una fecha, agrupa por mes. */
function ayAgrupar(datos, ej){
  var mapa = {}, orden = [];
  datos.forEach(function(f){
    var k = f[ej.etiqueta];
    if (ej.porFecha) k = String(k).slice(0,7);
    k = (k===null||k===undefined||k==='') ? '(sin dato)' : String(k);
    var v = Number(f[ej.valor]); if (isNaN(v)) v = 0;
    if (!(k in mapa)){ mapa[k]=0; orden.push(k); }
    mapa[k] += v;
  });
  var filas = orden.map(function(k){ return {k:k, v:mapa[k]}; });
  var temporal = /^(mes|meses|periodo|anio|ano|a\u00f1o|month|trimestre)$/i.test(ej.etiqueta);
  if (ej.porFecha) filas.sort(function(a,b){ return a.k<b.k?-1:1; });
  else if (temporal) filas.sort(function(a,b){ return Number(a.k)-Number(b.k); });
  else filas.sort(function(a,b){ return Math.abs(b.v)-Math.abs(a.v); });
  return filas.slice(0,24);
}

function ayNumCorto(n){
  var a = Math.abs(n);
  try{
    // Todo en millones, una sola unidad: mezclar MM y M en la misma lista
    // hace que dos numeros parecidos se lean al reves.
    if (a>=1e6) return (n/1e6).toLocaleString('es-AR',{maximumFractionDigits:1})+' M';
    if (a>=1e3) return n.toLocaleString('es-AR',{maximumFractionDigits:0});
    return n.toLocaleString('es-AR',{maximumFractionDigits:2});
  }catch(e){ return String(n); }
}

/** Dibuja las barras en SVG. Nada de librerias: la pantalla vive adentro de Apps Script. */
function ayGrafSVG(filas, titulo){
  if (!filas.length) return '<div class="ay-sinmas">No hay con que armar un grafico.</div>';
  var W=760, izq=170, der=24, alto=26, sep=6;
  var H = 16 + filas.length*(alto+sep) + 10;
  var vals = filas.map(function(f){ return f.v; });
  var max = Math.max.apply(null, vals.concat([0]));
  var min = Math.min.apply(null, vals.concat([0]));
  var rango = (max-min)||1;
  var ancho = W-izq-der;
  var x0 = izq + (0-min)/rango*ancho;   // donde cae el cero
  var s = ['<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="'+H+'" role="img" aria-label="'+
           String(titulo||'').replace(/"/g,'')+'">'];
  s.push('<line x1="'+x0.toFixed(1)+'" y1="8" x2="'+x0.toFixed(1)+'" y2="'+(H-8)+'" stroke="rgba(255,255,255,.18)" stroke-width="1"/>');
  filas.forEach(function(f,i){
    var y = 14 + i*(alto+sep);
    var w = Math.abs(f.v)/rango*ancho;
    var x = f.v>=0 ? x0 : x0-w;
    if (w<2) w=2;
    var col = f.v<0 ? '#C0303A' : '#18A37C';
    var et = f.k.length>26 ? f.k.slice(0,25)+'…' : f.k;
    s.push('<text x="'+(izq-10)+'" y="'+(y+alto*0.68)+'" text-anchor="end" font-size="12" fill="#9FB3C8">'+
           et.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</text>');
    s.push('<rect x="'+x.toFixed(1)+'" y="'+y+'" width="'+w.toFixed(1)+'" height="'+alto+'" rx="4" fill="'+col+'">'+
           '<title>'+et.replace(/&/g,'&amp;').replace(/</g,'&lt;')+': '+ayNumCorto(f.v)+'</title></rect>');
    var tx = f.v>=0 ? x+w+6 : x-6;
    s.push('<text x="'+tx.toFixed(1)+'" y="'+(y+alto*0.68)+'" text-anchor="'+(f.v>=0?'start':'end')+
           '" font-size="12" fill="#C8D6E3" font-variant-numeric="tabular-nums">'+ayNumCorto(f.v)+'</text>');
  });
  s.push('</svg>');
  return s.join('');
}

/** Las tarjetas de arriba del dashboard. */
function ayKpis(datos, ej, filas){
  var total=0, max=-Infinity, min=Infinity;
  filas.forEach(function(f){ total+=f.v; if(f.v>max)max=f.v; if(f.v<min)min=f.v; });
  var k = [
    {e:'Filas', n:Number(datos.length).toLocaleString('es-AR')},
    {e:(/^total/i.test(ej.valor) ? '' : 'Total ') + ej.valor.replace(/_/g,' '), n:ayNumCorto(total)},
    {e:'Mayor', n:ayNumCorto(max)},
    {e:'Menor', n:ayNumCorto(min)}
  ];
  return '<div class="ay-kpis">' + k.map(function(x){
    return '<div class="ay-kpi"><div class="et">'+x.e+'</div><div class="nu">'+x.n+'</div></div>';
  }).join('') + '</div>';
}

/** Arma el panel de grafico o de dashboard debajo de la barra de opciones. */
function ayPanelExtra(caja, item, modo){
  var viejo = caja.querySelector('.ay-extra'); if (viejo) viejo.parentNode.removeChild(viejo);
  var datos = (item && item.r && item.r.datos) || [];
  var d = document.createElement('div'); d.className = 'ay-extra';
  var ej = ayEjes(datos);
  if (!ej){
    d.innerHTML = '<div class="ay-sinmas">Con estos datos no se puede armar un grafico: ' +
      'hacen falta una columna que agrupe (un mes, un cliente, un articulo) y un numero. ' +
      'Volve a preguntar en forma de resumen, por ejemplo “por mes” o “por cliente”.</div>';
  } else {
    var filas = ayAgrupar(datos, ej);
    var tit = (ej.valor+' por '+ej.etiqueta).replace(/_/g,' ');
    d.innerHTML = '<h4>'+tit+(ej.porFecha?' (por mes)':'')+'</h4>' +
      (modo==='dash' ? ayKpis(datos, ej, filas) : '') +
      ayGrafSVG(filas, tit);
  }
  var pie = caja.querySelector('.ay-pie');
  if (pie && pie.nextSibling) caja.insertBefore(d, pie.nextSibling); else caja.appendChild(d);
}

/** Marca la respuesta como buena o mala. La mala deja de usarse al instante. */
function ayPulgar(item, valor, cont){
  try{
    AY_RPC('api_ayuda_pulgar', { p_pregunta: item.pregunta,
                                 p_valor: (Number(valor) < 0 ? -1 : 1) })
      .then(function(r){
        cont.innerHTML = '<span style="font-size:12px;color:'+(valor<0?'#C0303A':'#18A37C')+'">'+
          (valor<0 ? 'marcada como mala — no se va a volver a usar' : 'gracias, queda confirmada')+'</span>';
      })
      .catch(function(){ cont.innerHTML = '<span style="font-size:12px;color:#C0303A">no se pudo marcar</span>'; });
  }catch(e){}
}

function ayPie(item, filas){
  var r = item.r, p = [];
  if (filas !== undefined) p.push(ayNum(filas,0) + (filas===1?' fila':' filas'));
  if (r.ms != null) p.push(ayNum(r.ms/1000,1) + ' s');
  /* «sin costo» SOLO cuando de verdad no se toco el modelo —es decir, cuando
     contesto una intencion. Si contesto el modelo y no hay precio cargado, van
     los tokens: decir «sin costo» ahi es la mentira que se comio el credito. */
  if (item.costo > 0) p.push(ayPlata(item.costo));
  else if (r.tokens && (r.tokens.entrada || r.tokens.salida)) p.push(ayTokens(r.tokens));
  else if (r.ok && r.origen === 'intencion') p.push('sin costo');
  if (AY.gasto > 0) p.push('acumulado ' + ayPlata(AY.gasto));
  var hay = r.ok && r.datos && r.datos.length;
  return '<div class="ay-pie"><span>' + p.join('</span><span style="opacity:.4"> · </span><span>') + '</span>' +
    '<span class="ay-acc">' +
      (hay ? '<button class="ay-btn sec" id="ayRep">Armar reporte</button>' : '') +
      (hay ? '<button class="ay-btn sec" id="ayCsv">Bajar a Excel</button>' : '') +
    '</span></div>';
}

function ayEnganchar(item){
  var vt = document.getElementById('ayVTabla'), vg = document.getElementById('ayVGraf');
  var rp = document.getElementById('ayRep'),    cs = document.getElementById('ayCsv');
  if (vt) vt.onclick = function(){ ayVista(item,'tabla'); };
  if (vg) vg.onclick = function(){ ayVista(item,'grafico'); };
  if (rp) rp.onclick = function(){ ayReporte(item); };
  if (cs) cs.onclick = function(){ ayExcel(item); };
}

/* =====================================================================
   EL EXCEL                                             15/10/2026
   =====================================================================
   Antes este boton tiraba un CSV de UNA hoja con los nombres crudos de
   la base (oc_nro, precio_oc_neto). Ahora pide el archivo de verdad:
   cinco hojas, titulos en castellano, formato por columna, panel
   congelado, autofiltro y FORMULAS VIVAS sobre la hoja Detalle, igual
   que el que arma DISSAN a mano.

   Si el servidor no contesta, se baja el CSV de antes: es preferible un
   CSV a quedarse sin nada.
   ===================================================================== */
function ayExcel(item){
  var b = document.getElementById('ayCsv');
  var rotulo = b ? b.textContent : '';
  if (b){ b.disabled = true; b.textContent = 'Preparando…'; }

  var r = item.r;
  var deLaPantalla = (r.origen === 'intencion') ? null : (r.datos || []);

  function listo(){ if (b){ b.disabled = false; b.textContent = rotulo || 'Bajar a Excel'; } }

  /* Las filas del archivo son TODAS, no las 50 de la pantalla. */
  var traer = deLaPantalla
    ? Promise.resolve({ datos: deLaPantalla, titulo: '' })
    : AY_TODAS(item.pregunta).then(function(p){
        if (p && p.entendio === true && p.datos && p.datos.length)
          return { datos: p.datos, titulo: AY_TITULO(p) };
        return { datos: (r.datos || []), titulo: '' };
      });

  traer.then(function(x){
      if (!x.datos || !x.datos.length) throw new Error('No hay filas que escribir.');
      AY.ultimasFilas = x.datos.length;
      return AY_FN('excel', { pregunta: item.pregunta, datos: x.datos,
                              lectura: item.lecturaTexto || '', titulo: x.titulo });
    })
    .then(function(j){
      listo();
      if (!j || j.ok !== true || !j.base64){
        ayExcelFallo(item, (j && j.motivo) ? j.motivo : 'No salió.');
        return;
      }
      var bytes = AY_B64_BYTES(j.base64);
      if (!(bytes[0] === 0x50 && bytes[1] === 0x4B)){
        ayExcelFallo(item, 'El archivo vino dañado.');
        return;
      }
      var nombre = ayNombreArchivo(item.pregunta) + '.xlsx';
      var url = AY_BAJAR_BLOB(bytes,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', nombre);
      ayOfrecerEnlace(url, nombre, 'El Excel está listo',
        ayNum(j.filas || AY.ultimasFilas, 0) + ' renglones · ' +
        ((j.hojas && j.hojas.length) ? j.hojas.length + ' hojas · ' : '') +
        Math.round(bytes.length/1024) + ' KB · ya se bajó; el enlace lo vuelve a bajar');
    })
    .catch(function(e){
      listo();
      ayExcelFallo(item, (e && e.message) ? e.message : 'No se pudo llegar al servidor.');
    });
}

/* El Excel no salio: se dice POR QUE, no en silencio.
   NO se cae al CSV: el CSV bajaba por blob, y el blob NO BAJA desde este
   iframe (probado el 15/10). Un respaldo que tampoco baja es una mentira
   mas, no una red. */
function ayExcelFallo(item, motivo){
  var caja = document.getElementById('ayLectura');
  if (caja && caja.className.indexOf('nope') < 0){
    var aviso = document.createElement('div');
    aviso.className = 'ay-lectura nope';
    aviso.style.marginTop = '10px';
    aviso.innerHTML = '<div class="enc">El Excel no salió</div>' +
      '<div class="txt">' + esc(motivo) + '</div>';
    caja.parentNode.insertBefore(aviso, caja.nextSibling);
  }
}

function ayNombreArchivo(pregunta){
  return String(pregunta || '').toLowerCase()
           .replace(/[^a-z0-9áéíóúñ ]/gi,'')
           .trim().replace(/\s+/g,'-').slice(0,50) || 'consulta';
}

/* =====================================================================
   EL ARCHIVO BAJA DE UNA URL DE VERDAD                 15/10/2026
   =====================================================================
   Un enlace comun, con su URL, que el usuario aprieta con la mano. El
   servidor contesta con Content-Disposition y el navegador lo baja como
   baja cualquier archivo. Sin blob, sin clic automatico, sin JavaScript
   en el medio: las tres cosas que el sandbox de este iframe bloquea.

   target="_blank" NO es un detalle: el sandbox trae allow-popups y
   allow-popups-to-escape-sandbox, asi que la pestaña nueva sale SIN
   sandbox y la descarga ocurre con las reglas normales del navegador.

   La URL lleva un vale de hasta 5 usos que vence a los 15 minutos
   (app_vale_excel_crear). No lleva ninguna clave: una URL queda en el
   historial y en los registros del servidor.
   ===================================================================== */
function ayOfrecerEnlace(url, nombre, titulo, detalle){
  var caja = document.getElementById('ayArchivo');
  if (!caja) return;
  caja.hidden = false;
  caja.innerHTML =
    '<div class="txt"><b>' + esc(titulo || 'El archivo está listo') + '</b>' +
    (detalle ? '<br><span class="de">' + esc(detalle) + '</span>' : '') + '</div>' +
    '<a class="baja" id="ayBajar" rel="noopener" download="' +
      esc(nombre) + '" href="' + esc(url) + '">↓ Bajarlo</a>';
  ayAjustar();
}

/* El modulo viejo tenia aca ayOfrecerArchivo(), que bajaba por blob y quedo
   marcada NO USAR: adentro del iframe con sandbox de Apps Script el blob no
   bajaba ni con el clic a mano. Esta pagina NO tiene sandbox, el blob baja, y
   es el camino que usan el Excel y el informe. No se arrastra la funcion
   muerta: su comentario decia lo contrario de lo que pasa aca. */

function ayVista(item, v){
  item.vista = v;
  document.getElementById('ayPTabla').hidden = (v !== 'tabla');
  var g = document.getElementById('ayPGraf'); if (g) g.hidden = (v !== 'grafico');
  document.getElementById('ayVTabla').setAttribute('aria-pressed', v === 'tabla');
  document.getElementById('ayVGraf').setAttribute('aria-pressed', v === 'grafico');
  if (v === 'grafico' && item.ej) ayMontarGrafico(document.getElementById('ayGraf'), item.r.datos, item.ej);
}

/* ---------- el reporte ----------
   Se arma dentro de la misma pantalla. Para imprimirlo o guardarlo en PDF se
   usa un iframe oculto: adentro de Apps Script las ventanas nuevas se bloquean,
   y window.print() a secas imprimiría toda la aplicación, no el reporte. */
function ayReporteHtml(item){
  var r = item.r, datos = r.datos || [], cols = Object.keys(datos[0] || {});
  var esN = cols.map(function(c){ return datos.every(function(f){ return f[c]===null || ayEsNum(f[c]); }); });
  var ej = ayGraficable(datos);
  var hoy = new Date();
  var uno = datos.length === 1 && cols.length === 1;

  return '<p class="emp">DISSAN SRL</p>' +
    '<h3>' + esc(item.pregunta) + '</h3>' +
    '<p class="fec">' + hoy.toLocaleDateString('es-AR',{day:'2-digit',month:'long',year:'numeric'}) +
      ' · ' + hoy.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}) +
      ' · ' + ayNum(datos.length,0) + (datos.length===1?' fila':' filas') + '</p>' +
    /* LA LECTURA ARRIBA DE TODO. El informe que arma DISSAN a mano no es una
       tabla: empieza con "Lo que hay que mirar". Esto es eso, escrito sobre
       los totales que calculo la base. */
    (item.lecturaTexto
      ? '<div style="border-left:3px solid #17525F;background:#F6F9FA;padding:12px 16px;' +
        'margin:0 0 18px;font-size:13.5px;line-height:1.65;color:#17303A">' +
        '<div style="font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;' +
        'color:#17525F;margin:0 0 8px">Lo que hay que mirar</div>' +
        ayLecturaHtml(item.lecturaTexto) + '</div>'
      : '') +
    (uno
      ? '<div class="hero"><b>' + ayValor(datos[0][cols[0]]) + '</b><span>' + esc(cols[0]) + '</span></div>'
      // 1000 de ancho para que la escala quede cerca de 1:1 con el ancho real
      // de la hoja: así la columna de nombres no se sale por la izquierda.
      : (ej ? '<p style="font-size:12.5px;color:#64748B;margin:0 0 12px">' +
                esc(ej.valor) + ' por ' + esc(ej.etiqueta) + '</p>' +
              ayBarras(datos, ej, 1000) : '') +
        '<table><thead><tr>' + cols.map(function(c,i){
            return '<th'+(esN[i]?' style="text-align:right"':'')+'>'+esc(c)+'</th>'; }).join('') +
        '</tr></thead><tbody>' + datos.map(function(f){ return '<tr>' + cols.map(function(c,i){
            return '<td'+(esN[i]?' style="text-align:right"':'')+'>'+ayValor(f[c])+'</td>'; }).join('') +
        '</tr>'; }).join('') + '</tbody></table>') +
    '<div class="nota">Generado por la ayuda inteligente de DISSAN sobre la base Tango en Supabase. ' +
      'El dato sale de una consulta ejecutada en el momento, no de un archivo guardado.</div>';
}

function ayReporte(item){
  var caja = document.getElementById('ayResp');
  caja.innerHTML =
    '<div class="ay-repbar">' +
      '<button class="ay-btn sec" id="ayVolver">&#8592; Volver</button>' +
      '<button class="ay-btn sec" id="ayImprimir">Imprimir o guardar PDF</button>' +
      '<button class="ay-btn sec" id="ayBajarHtml">Bajar el informe (.html)</button>' +
    '</div>' +
    '<div class="ay-archivo" id="ayArchivo" hidden></div>' +
    '<div class="ay-rep" id="ayRepCuerpo">' + ayReporteHtml(item) + '</div>';
  document.getElementById('ayVolver').onclick = function(){ ayPintar(item); };
  document.getElementById('ayImprimir').onclick = function(){ ayImprimir(item); };
  document.getElementById('ayBajarHtml').onclick = function(){ ayBajarInforme(item); };
}

/* Los estilos del informe, en un solo lugar: los usan la impresión y el
   archivo .html que se baja. Si estuvieran duplicados, el que se imprime y el
   que se baja podrían salir distintos. */
function ayEstilosInforme(){
  return (
    'body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#16263D;' +
      'font-size:13px;line-height:1.55;-webkit-font-smoothing:antialiased}' +
    '.emp{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#64748B;margin:0 0 9px}' +
    'h3{font-size:20px;font-weight:600;margin:0 0 5px}' +
    '.fec{color:#64748B;font-size:12px;margin:0 0 22px;padding-bottom:15px;border-bottom:2px solid #16263D}' +
    'table{width:100%;border-collapse:collapse;font-size:12.5px}' +
    'th{text-align:left;padding:7px 9px;color:#64748B;font-size:11px;font-weight:500;border-bottom:1px solid #C3CCD8}' +
    'td{padding:6px 9px;border-bottom:1px solid #DCE2EA}' +
    '.hero b{display:block;font-size:46px;font-weight:600}' +
    '.hero span{display:block;color:#64748B;font-size:13px;margin-top:7px}' +
    '.nota{margin-top:24px;padding-top:14px;border-top:1px solid #DCE2EA;color:#64748B;font-size:11px}' +
    'svg{width:100%;overflow:visible}.et{fill:#2B3F5C;font-size:11.5px}' +
    '.val{fill:#16263D;font-size:11.5px;font-weight:600}.eje{stroke:#C3CCD8}' +
    'rect.b{fill:#2a78d6}g.f.neg rect.b{fill:#eb6834}rect.z{fill:none}' +
    '@page{margin:18mm}');
}

/* El documento entero, el mismo que se imprime y el mismo que se baja. */
function ayDocumentoInforme(item){
  return '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
         '<meta name="viewport" content="width=device-width, initial-scale=1">' +
         '<title>' + esc(item.pregunta) + '</title><style>' + ayEstilosInforme() +
         '</style></head><body>' + ayReporteHtml(item) + '</body></html>';
}

/* Baja el informe como archivo .html, por la misma vía que el Excel: un vale
   y una URL de verdad. El documento se arma ACÁ, que es donde está el dato
   pintado, y viaja adentro del vale. */
function ayBajarInforme(item){
  var b = document.getElementById('ayBajarHtml');
  var rotulo = b ? b.textContent : '';
  if (b){ b.disabled = true; b.textContent = 'Preparando…'; }
  function listo(){ if (b){ b.disabled = false; b.textContent = rotulo || 'Bajar el informe (.html)'; } }

  /* El documento se arma con TODAS las filas, no con las 50 de la pantalla.
     Un informe que dice 50 de 219 sin decirlo es un recorte con pinta de
     completo. Si el servidor no las puede traer, se avisa y se usa lo que hay
     —nunca en silencio. */
  /* El documento se arma acá mismo y baja como archivo: no hace falta pasar
     por el servidor para que escriba un HTML que ya esta escrito. */
  function mandar(conTodas, cuantas){
    try{
      var doc = ayDocumentoInforme(conTodas);
      var bytes = new TextEncoder().encode(doc);
      var nombre = ayNombreArchivo(item.pregunta) + '.html';
      var url = AY_BAJAR_BLOB(bytes, 'text/html;charset=utf-8', nombre);
      listo();
      ayOfrecerEnlace(url, nombre, 'El informe está listo',
        ayNum(cuantas,0) + ' renglones · ' + Math.round(bytes.length/1024) +
        ' KB · ya se bajó; el enlace lo vuelve a bajar');
    }catch(e){
      listo();
      ayAvisoInforme((e && e.message) ? e.message : 'No salió.');
    }
  }

  var enPantalla = (item.r.datos || []).length;
  if (item.r.origen !== 'intencion'){ mandar(item, enPantalla); return; }

  AY_TODAS(item.pregunta)
    .then(function(f){
      if (!f || f.entendio !== true || !f.datos || !f.datos.length){
        mandar(item, enPantalla); return;
      }
      var todo = { pregunta: item.pregunta, lecturaTexto: item.lecturaTexto,
                   costo: item.costo,
                   r: { ok:true, origen:item.r.origen, ms:item.r.ms,
                        sql:item.r.sql, datos: f.datos } };
      mandar(todo, f.datos.length);
    })
    .catch(function(){ mandar(item, enPantalla); });
}

function ayAvisoInforme(motivo){
  var caja = document.getElementById('ayArchivo');
  if (!caja) return;
  caja.hidden = false;
  caja.innerHTML = '<div class="txt"><b>El informe no salió</b><br>' +
                   '<span class="de">' + esc(motivo) + '</span></div>';
  ayAjustar();
}

function ayImprimir(item){
  var estilos = ayEstilosInforme();

  var f = document.createElement('iframe');
  f.setAttribute('aria-hidden','true');
  f.style.cssText = 'position:fixed;right:100%;bottom:100%;width:800px;height:600px;border:0';
  document.body.appendChild(f);
  var d = f.contentDocument || f.contentWindow.document;
  d.open();
  d.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' +
          esc(item.pregunta) + '</title><style>' + estilos + '</style></head><body>' +
          ayReporteHtml(item) + '</body></html>');
  d.close();
  setTimeout(function(){
    try { f.contentWindow.focus(); f.contentWindow.print(); }
    catch (e) {
      var b = document.getElementById('ayImprimir');
      if (b) { b.textContent = 'No se pudo abrir la impresión'; }
    }
    setTimeout(function(){ if (f.parentNode) f.parentNode.removeChild(f); }, 1500);
  }, 300);
}

/* ---------- bajar a Excel ---------- */
function ayCsv(item){
  var datos = item.r.datos, cols = Object.keys(datos[0]);
  var celda = function(v){
    if (v === null || v === undefined) return '';
    if (ayEsNum(v)) return String(v).replace('.', ',');
    var s = String(v);
    return /[;"\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
  };
  var csv = [cols.join(';')].concat(datos.map(function(f){
    return cols.map(function(c){ return celda(f[c]); }).join(';'); })).join('\r\n');
  var nombre = ayNombreArchivo(item.pregunta) + '.csv';
  /* por el mismo motivo que el Excel: el clic automatico lo bloquea el
     navegador, asi que el archivo queda a la vista con su enlace. */
  var BOM = String.fromCharCode(0xFEFF);   /* para que Excel lea los acentos */
  var url = URL.createObjectURL(new Blob([BOM + csv], {type:'text/csv;charset=utf-8'}));
  try {
    var a = document.createElement('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click();
    if (a.parentNode) a.parentNode.removeChild(a);
  } catch (e) {}
  var caja = document.getElementById('ayArchivo');
  if (caja){
    caja.hidden = false;
    caja.innerHTML =
      '<div class="txt"><b>El CSV está listo</b><br>' +
      '<span class="de">' + ayNum(datos.length,0) + ' renglones · ' +
      Math.round(csv.length/1024) + ' KB</span></div>' +
      '<a class="baja" id="ayBajar" download="' + esc(nombre) + '">↓ Bajarlo</a>';
    var enl = document.getElementById('ayBajar');
    if (enl) enl.href = url;
    ayAjustar();
  }
}

/* ---------- varios ---------- */
function ayAjustar(){
  var t = document.getElementById('ayQ');
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 150) + 'px';
}

/* =====================================================================
   DICTAR LA PREGUNTA                                       13/11/2026
   =====================================================================
   LO QUE HAY QUE SABER ANTES DE PRENDERLO: el reconocimiento de voz de
   Chrome NO corre en la maquina. Chrome manda el audio a los servidores
   de Google y devuelve el texto. O sea que la pregunta dictada sale de
   la empresa. Para "cuanto facturamos en octubre" da igual, pero esta
   escrito aca para que nadie se entere despues.

   TRES FRENOS, porque esto corre en la maquina del usuario:
     1. El boton arranca [hidden] y solo se prende si SpeechRecognition
        existe DE VERDAD. Un boton que esta y no anda es peor que nada.
     2. NO se manda la pregunta sola al terminar de dictar. El texto cae
        en el campo y la manda el. Una pregunta nueva cuesta plata y una
        frase mal escuchada no la va a pagar nadie.
     3. Se corta sola a los 45 segundos. Un microfono abierto que nadie
        cerro es un problema, no una funcion.
   ===================================================================== */
var AY_VOZ = { rec:null, escuchando:false, base:'', reloj:null, pista:'' };

function ayVozHay(){
  return typeof window.SpeechRecognition === 'function' ||
         typeof window.webkitSpeechRecognition === 'function';
}

function ayVozPista(txt, alerta){
  var p = document.getElementById('ayPista');
  if (!p) return;
  if (txt === null){ p.textContent = AY_VOZ.pista; p.classList.remove('escuchando'); return; }
  p.textContent = txt;
  if (alerta) p.classList.add('escuchando'); else p.classList.remove('escuchando');
}

function ayVozParar(){
  if (AY_VOZ.reloj){ clearTimeout(AY_VOZ.reloj); AY_VOZ.reloj = null; }
  if (AY_VOZ.rec && AY_VOZ.escuchando){
    try { AY_VOZ.rec.stop(); } catch (e) {}
  }
}

function ayVozFin(){
  AY_VOZ.escuchando = false;
  if (AY_VOZ.reloj){ clearTimeout(AY_VOZ.reloj); AY_VOZ.reloj = null; }
  var b = document.getElementById('ayMic');
  if (b) b.setAttribute('aria-pressed','false');
}

function ayVozArrancar(){
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var r   = new Rec();
  r.lang            = 'es-AR';
  r.continuous      = true;
  r.interimResults  = true;
  r.maxAlternatives = 1;

  r.onstart = function(){
    AY_VOZ.escuchando = true;
    document.getElementById('ayMic').setAttribute('aria-pressed','true');
    ayVozPista('Escuchando… tocá el micrófono otra vez para terminar', true);
  };

  r.onresult = function(ev){
    /* El texto que ya estaba escrito NO se pisa: se le suma lo dictado. */
    var dicho = '';
    for (var i = 0; i < ev.results.length; i++) dicho += ev.results[i][0].transcript;
    var q = document.getElementById('ayQ');
    q.value = (AY_VOZ.base ? AY_VOZ.base + ' ' : '') + dicho.replace(/^\s+/,'');
    ayAjustar();
  };

  r.onerror = function(ev){
    ayVozFin();
    var m = ev && ev.error;
    if (m === 'not-allowed' || m === 'service-not-allowed')
      ayVozPista('Chrome no dio permiso al micrófono. Se habilita en el candado de la barra de direcciones.', true);
    else if (m === 'no-speech')
      ayVozPista('No se escuchó nada. Probá de nuevo.', true);
    else if (m === 'network')
      ayVozPista('El dictado necesita internet y no pudo salir. Escribí la pregunta.', true);
    else if (m !== 'aborted')
      ayVozPista('No se pudo dictar (' + (m || 'motivo desconocido') + '). Escribí la pregunta.', true);
    else
      ayVozPista(null);
  };

  r.onend = function(){
    var habia = AY_VOZ.escuchando;
    ayVozFin();
    if (habia) ayVozPista(null);
    document.getElementById('ayQ').focus();
  };

  AY_VOZ.rec  = r;
  AY_VOZ.base = document.getElementById('ayQ').value.trim();
  try { r.start(); }
  catch (e){ ayVozFin(); ayVozPista('No se pudo abrir el micrófono. Escribí la pregunta.', true); }

  /* El freno de los 45 segundos. */
  AY_VOZ.reloj = setTimeout(function(){
    if (AY_VOZ.escuchando){ ayVozParar(); ayVozPista('Se cortó el dictado a los 45 segundos.', false); }
  }, 45000);
}

function ayVozArmar(){
  var b = document.getElementById('ayMic');
  if (!b) return;
  var p = document.getElementById('ayPista');
  AY_VOZ.pista = p ? p.textContent : '';
  if (!ayVozHay()) return;          /* queda [hidden]: no existe el boton */
  b.hidden = false;
  b.onclick = function(){
    if (AY_VOZ.escuchando) ayVozParar(); else ayVozArrancar();
  };
}

function iniciarAyuda(){
  document.getElementById('ayEjemplos').innerHTML = AY_EJEMPLOS.map(function(g){
    return '<p class="ay-grupo">'+esc(g[0])+'</p><div class="ay-chips">' +
      g[1].map(function(t){ return '<button type="button" data-q="'+esc(t)+'">'+esc(t)+'</button>'; }).join('') +
      '</div>';
  }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('#ayEjemplos button'), function(b){
    b.onclick = function(){ document.getElementById('ayQ').value = b.getAttribute('data-q'); ayPreguntar(); };
  });

  var q = document.getElementById('ayQ');
  q.addEventListener('input', ayAjustar);
  q.addEventListener('keydown', function(e){
    if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); ayPreguntar(); }
  });
  document.getElementById('ayEnviar').onclick = ayPreguntar;
  ayVozArmar();
  q.focus();
}
