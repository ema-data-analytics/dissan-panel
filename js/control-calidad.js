/* =====================================================================
   CONTROL DE CALIDAD — el numero que el usuario mira sin preguntarme
                                                            14/12/2026
   =====================================================================
   Pedido por el usuario, textual: «COMO MIERDA VOY A HACER, COMO VOY A
   ESTAR SEGURO, QUE VAS A MINIMIZAR AL MAXIMO TUS CAGADAS... NECESITO CON
   HECHOS, POR SUPUESTO QUE NO TE CREO UNA MIERDA LO QUE ME DECIS, PERO
   QUIERO CERTEZA, NO ME LA DE AL 100% PORQUE NO SE PUEDE, PERO SI CERTEZA
   CERCANA».

   La certeza no puede salir de mi palabra: escribi 17 reglas sobre mi
   propia conducta y las rompi. Sale de numeros que yo no puedo tocar:

     · los cortes de puerta los escribe el pre-push, no yo
     · quien encontro cada cagada no se puede reescribir a mi favor
       (trigger ema.cagada_no_se_maquilla)
     · cuantas llegaron al cliente solo puede SUBIR
     · y el freno de cada familia tiene que EXISTIR como identidad, puerta
       o trigger, o la base rechaza la fila (ema.familia_con_freno_real)

   La pantalla solo pinta lo que devuelve la base. No calcula nada: si
   calculara, seria yo midiendome a mi mismo otra vez.
   ===================================================================== */

var CG = { cargando:false };

function cgEsc(s){
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function cgNum(n){
  if (n === null || n === undefined || n === '') return '—';
  var x = Number(n);
  if (!isFinite(x)) return '—';
  return x.toLocaleString('es-AR');
}

/* El color NO lo decide un umbral tipeado por mi: lo decide que mide la
   fila. «las encontraste vos» y «llegaron al cliente» en cero son buenas
   noticias; en uno o mas son malas. El resto va sin color. */
function cgClase(dato, n){
  var malSiHay = /encontraste vos|llegaron al cliente/i.test(dato);
  if (!malSiHay) return '';
  if (n === null || n === undefined) return '';
  return Number(n) === 0 ? 'ok' : 'mal';
}

function calcular(){
  if (CG.cargando) return;
  CG.cargando = true;
  var est = document.getElementById('cgEstado');
  var blo = document.getElementById('cgBloques');
  var fam = document.getElementById('cgFamilias');
  est.innerHTML = '<div class="db-vacio">Leyendo el marcador…</div>';
  blo.innerHTML = '';
  fam.innerHTML = '';

  var t0 = Date.now();
  Promise.all([
    rpcTodo('api_control_calidad_v1', {}),
    rpcTodo('api_control_calidad_familias_v1', {})
  ]).then(function(r){
    cgDibujar(r[0].data || [], r[1].data || [], Date.now() - t0);
  }).catch(function(e){
    est.innerHTML = '<div class="db-aviso mal"><b>No se pudo leer el marcador.</b> ' +
                    cgEsc(e && e.message ? e.message : e) + '</div>';
  }).then(function(){ CG.cargando = false; });
}

function cgDibujar(filas, familias, ms){
  var est = document.getElementById('cgEstado');
  var blo = document.getElementById('cgBloques');
  var fam = document.getElementById('cgFamilias');

  if (!filas.length){
    est.innerHTML = '<div class="db-aviso mal"><b>La base no devolvio ninguna fila.</b> ' +
                    'Eso no es un cero: es que no se pudo medir.</div>';
    return;
  }

  est.innerHTML = '<div class="db-vacio">' + filas.length + ' mediciones leidas en ' +
                  cgNum(ms) + ' ms. Ninguna la calcula esta pantalla: todas salen de la base.</div>';

  /* agrupar por bloque, manteniendo el orden en que vinieron */
  var orden = [], porBloque = {};
  for (var i = 0; i < filas.length; i++){
    var b = filas[i].bloque;
    if (!porBloque[b]){ porBloque[b] = []; orden.push(b); }
    porBloque[b].push(filas[i]);
  }

  var h = [];
  for (var k = 0; k < orden.length; k++){
    var nb = orden[k], fs = porBloque[nb];
    h.push('<div class="cg-bloque"><h3>' + cgEsc(nb) + '</h3>');
    for (var j = 0; j < fs.length; j++){
      var f = fs[j];
      h.push('<div class="cg-fila">' +
               '<div class="cg-num ' + cgClase(f.dato, f.numero) + '">' + cgNum(f.numero) + '</div>' +
               '<div class="cg-txt">' +
                 '<div class="cg-dato">' + cgEsc(f.dato) + '</div>' +
                 (f.detalle ? '<div class="cg-det">' + cgEsc(f.detalle) + '</div>' : '') +
               '</div>' +
             '</div>');
    }
    h.push('</div>');
  }
  blo.innerHTML = h.join('');

  /* Las familias. La seccion aparece SIEMPRE y dice «Ninguna» con el
     motivo si viene vacia: una seccion que desaparece se lee como «falta
     algo» (16/11). */
  if (!familias.length){
    fam.innerHTML = '<div class="db-aviso mal"><b>Ninguna familia cargada.</b> ' +
                    'No quiere decir que no haya: quiere decir que no estan clasificadas.</div>';
    return;
  }

  var g = ['<div class="vi-tb-caja"><table class="db-tb" data-bajar="1"><thead><tr>' +
           '<th>Familia</th><th class="num">Cuantas</th><th>Que la frena hoy</th>' +
           '<th>Como</th></tr></thead><tbody>'];
  for (var m = 0; m < familias.length; m++){
    var x = familias[m];
    var frena = x.que_la_frena
      ? '<b>' + cgEsc(x.que_la_frena) + '</b>'
      : '<span style="color:#E5484D">no se puede frenar</span>';
    g.push('<tr>' +
             '<td class="db-cod">' + cgEsc(x.familia) + '</td>' +
             '<td class="num" data-plata="0">' + cgNum(x.cuantas) + '</td>' +
             '<td>' + frena + '</td>' +
             '<td>' + cgEsc(x.clase_de_freno || x.no_se_puede || '') + '</td>' +
           '</tr>');
  }
  g.push('</tbody></table></div>');
  fam.innerHTML = g.join('');
}
