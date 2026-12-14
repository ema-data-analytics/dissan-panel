#!/usr/bin/env node
/* PUERTA 27 — LOS PEDIDOS DEL CLIENTE.
   =========================================================================

   POR QUE EXISTE, Y ES LA CAGADA DE FONDO DEL PROYECTO

   El 09/12 el usuario escribio: «PORQUE ES ALGO REPETITIVO, Y SIEMPRE ES LO
   MISMO, RESPONDES CUALQUIER PELOTUDEZ, SIN ANTES HABER CONTROLADO TODO...
   NECESITO QUE TENGAS LOS MENOS ERRORES POSIBLES».

   El proyecto tenia 26 puertas y ~100 identidades. **Las 26 miden lo que YO
   toque. Las 100 miden que MIS cifras cierren. Ninguna mira lo que EL pidio.**
   Su pedido vivia en el chat y moria ahi, asi que al terminar no habia contra
   que comparar: yo contestaba «esta todo bien» mirando mis propias cifras, y
   volvia sobre lo ya hecho porque tampoco tenia como saber que ya estaba hecho.

   Y LO PEOR, MEDIDO EL 09/12: esto ya lo habia construido. `ema.pedido` existe
   desde el 01/11/2026 con sus palabras textuales, y en su propio comentario yo
   habia escrito «la puerta control/pedido.js corta el push». **Ese archivo no
   existia.** No estaba en el pre-push ni en el reloj. La tabla se lleno dos
   dias y se abandono el 02/11: treinta y siete dias.
   Escribi la promesa y no el freno — que es textual lo que dice el CLAUDE.md:
   «las 16 reglas que escribi antes eran promesas sobre mi conducta y las rompi;
   las que nunca rompi son las que frenan solas».

   QUE MIDE

   Corre `ema.pedido_medir()`, que ejecuta la medicion de CADA pedido contra la
   base de verdad (no el juguete) y devuelve su semaforo. Corta si:

   1. un pedido ENTREGADO no tiene `sql_medicion` — no hay con que demostrar
      que esta hecho, y un pedido sin controlar suena igual que uno roto;
   2. la medicion revienta o devuelve nulo;
   3. la medicion no da lo que dice `verde_si`;
   4. el pedido tiene `declare_por_que` — «LO DECLARO» NO CUENTA COMO HECHO.
      El 14/11 el cliente pidio sacarle el espacio al sinonimo del archivo, yo
      escribi «no se le saco el espacio al sinonimo» y segui: declarar era mi
      salida, y sobrevivio 25 dias. Ahora es una alarma que no se apaga sola.

   QUE NO MIDE, DECLARADO

   **No puede saber si entendi bien el pedido.** Mide que la medicion que YO
   escribi para ese pedido de verde — y si escribi la medicion equivocada, la
   puerta pasa. Por eso la columna `pedido` guarda las palabras TEXTUALES del
   cliente al lado: para que se pueda leer una contra otra.
   Lo que si garantiza es que **no se puede entregar sin construir como se
   mide**, y que lo que una vez dio verde se vuelve a medir en cada push y
   todas las noches.

   **Los pedidos viejos (01/11 y 02/11) no tienen medicion** y por eso salen en
   rojo. Es la verdad y no se tapa: son siete, estan nombrados, y cada uno hay
   que medirlo o declararlo con el cliente. Para que la puerta no grite por
   ellos desde el dia uno —una puerta que grita siempre se apaga— arranca con
   un piso: no corta por los que ya estaban sin medicion el 09/12, pero LOS
   IMPRIME en cada corrida y corta si aparece UNO NUEVO.
*/
'use strict';
const ses = require('./sesion.js');

/* EL PISO. Los pedidos que ya estaban sin medicion cuando se construyo la
   puerta, el 09/12/2026. No cortan, pero se imprimen todas las veces. Si
   aparece uno nuevo sin medicion, ESE si corta. Se identifican por su `id`,
   que no cambia. */
const VIEJOS_SIN_MEDICION = [1, 2, 3, 4, 5, 6, 7, 8];

function clasificar(filas){
  const f = [], viejos = [];
  for (const r of filas){
    const esViejo = VIEJOS_SIN_MEDICION.indexOf(Number(r.id)) >= 0;
    if (r.semaforo === 'verde') continue;
    /* UN PEDIDO `descartado` NO CORTA, PERO SE IMPRIME.         09/12/2026
       Esta linea faltaba y la puerta corto su PRIMER push por dos filas que
       habia dejado su propio arnes. La identidad de la base ya las excluia
       (`p.estado <> 'descartado'`) y esta copia en JS no: dos copias de la
       misma regla separandose el mismo dia que nacieron (30/10). Lo agarro
       la puerta cortandose a si misma, que es para lo que esta. */
    if (r.estado === 'descartado') continue;
    const linea = '[' + (r.clave || 'id ' + r.id) + '] ' + r.detalle
                + ' — pedido: «' + String(r.pedido || '').slice(0, 90) + '»';
    if (esViejo && !r.tiene_medicion) { viejos.push(linea); continue; }
    f.push(linea);
  }
  return { fallas: f, viejos: viejos };
}

(async function(){
  const PLANTAR = process.env.CONTROL_PLANTAR || '';

  /* MEDIR Y LEER SON DOS LLAMADAS, Y SE MIDE DE A UNO.         10/12/2026
     api_pedidos_del_cliente corria las 16 mediciones EN VIVO y tardaba 21,9 s
     con la cache fria; medirlas todas juntas despues de la carga completa de
     Tango tardo 52 s. El reloj del rol del panel es de 8 s, asi que los dos
     cortaron el push por NO PODER MEDIR, que es el peor modo de falla: no
     medido se confunde con roto. De a uno cada medicion entra sobrada.
     La puerta mide primero: leer sin medir seria dar por bueno el resultado de
     otra corrida. */
  const lista = await ses.rpc('api_pedidos_del_cliente', {});
  if (!lista.ok){
    console.log('CONTROL DE LOS PEDIDOS DEL CLIENTE: 1 falla(s).');
    console.log('  - no se pudo leer la lista de pedidos: ' + lista.porque +
                ' — NO MEDIDO NO ES LIMPIO.');
    process.exit(1);
  }
  const sinMedir = [];
  for (const p of (lista.datos || [])){
    const m = await ses.rpc('api_medir_un_pedido', { p_id: p.id });
    if (!m.ok) sinMedir.push('[id ' + p.id + '] ' + m.porque);
  }
  if (sinMedir.length){
    console.log('CONTROL DE LOS PEDIDOS DEL CLIENTE: ' + sinMedir.length + ' falla(s).');
    sinMedir.forEach(s => console.log('  - no se pudo MEDIR ' + s + ' — NO MEDIDO NO ES LIMPIO.'));
    process.exit(1);
  }

  const r = await ses.rpc('api_pedidos_del_cliente', {});
  if (!r.ok){
    console.log('CONTROL DE LOS PEDIDOS DEL CLIENTE: 1 falla(s).');
    console.log('  - no se pudo leer api_pedidos_del_cliente: ' + r.porque +
                ' — NO MEDIDO NO ES LIMPIO.');
    process.exit(1);
  }
  let filas = r.datos || [];

  /* EL ARNES. Planta las tres clases que esta puerta existe para agarrar, y
     REVIENTA si no encuentra donde plantarlas: un arnes que no planta nada da
     verde sin haber probado (14/11). */
  if (PLANTAR){
    const copia = JSON.parse(JSON.stringify(filas));
    const conMedicion = copia.filter(function(x){ return x.tiene_medicion; });
    if (!conMedicion.length){
      console.log('  ARNES ROTO: no hay un solo pedido CON medicion donde plantar nada.');
      process.exit(1);
    }
    let espero = '';
    if (PLANTAR === 'entregado_sin_medicion'){
      conMedicion[0].tiene_medicion = false;
      conMedicion[0].estado = 'entregado';
      conMedicion[0].semaforo = 'rojo';
      conMedicion[0].detalle = 'ENTREGADO Y SIN MEDICION: no hay con que demostrar que esta hecho';
      espero = 'SIN MEDICION';
    } else if (PLANTAR === 'medicion_en_rojo'){
      conMedicion[0].semaforo = 'rojo';
      conMedicion[0].valor = 7;
      conMedicion[0].detalle = 'la medicion dio 7 y tenia que ser igual_a_cero';
      espero = 'tenia que ser';
    } else if (PLANTAR === 'declarado_no_hecho'){
      conMedicion[0].semaforo = 'rojo';
      conMedicion[0].detalle = 'DECLARADO, NO HECHO: no se le saco el espacio al sinonimo';
      espero = 'DECLARADO, NO HECHO';
    } else {
      console.log('  ARNES ROTO: no conozco «' + PLANTAR + '».');
      process.exit(1);
    }
    const c = clasificar(copia);
    console.log('  ARNES «' + PLANTAR + '»: ' + c.fallas.length + ' falla(s).');
    for (const x of c.fallas) console.log('    - ' + x);
    if (!c.fallas.length){
      console.log('  ARNES ROTO: plante el defecto y la puerta NO lo agarro.');
      process.exit(1);
    }
    if (!c.fallas.some(function(x){ return x.indexOf(espero) >= 0; })){
      console.log('  ARNES ROTO: corto, pero por otro motivo. Esperaba «' + espero + '».');
      process.exit(1);
    }
    const limpio = clasificar(filas);
    if (limpio.fallas.length){
      console.log('  ARNES ROTO: los pedidos de verdad ya suenan con ' +
                  limpio.fallas.length + ' falla(s), asi que esta corrida no prueba nada.');
      process.exit(1);
    }
    console.log('  ARNES: la cara limpia no suena. Las dos caras, bien.');
    process.exit(0);
  }

  const c = clasificar(filas);
  const verdes = filas.filter(function(x){ return x.semaforo === 'verde'; });

  console.log('CONTROL DE LOS PEDIDOS DEL CLIENTE: ' +
              (c.fallas.length ? c.fallas.length + ' falla(s).' : '0 fallas.'));
  for (const x of c.fallas) console.log('  - ' + x);

  console.log('  midio: ' + (await ses.conQueEntre()) + '. ' +
    filas.length + ' pedido(s) del cliente en ema.pedido, ' + verdes.length +
    ' con su medicion EN VERDE contra la base de verdad:');
  for (const v of verdes)
    console.log('    · ' + v.clave + ' = ' + v.valor + ' (' + v.verde_si + ')');

  /* DESCARTAR NO PUEDE SER UNA SALIDA SILENCIOSA. Un pedido en `descartado`
     deja de contar en la identidad, asi que si no se imprimiera yo tendria una
     forma de apagar una alarma sin que se note. Van con su nota. */
  const descartados = filas.filter(function(x){ return x.estado === 'descartado'; });
  if (descartados.length){
    console.log('  DESCARTADOS (' + descartados.length + '): no cuentan en la ' +
      'identidad, por eso se imprimen siempre — descartar no puede ser una forma ' +
      'de apagar una alarma sin que se vea.');
    for (const d of descartados)
      console.log('    · [id ' + d.id + '] «' + String(d.pedido || '').slice(0, 80) + '»');
  }

  if (c.viejos.length){
    console.log('  NO midio, y es lo que falta: ' + c.viejos.length + ' pedido(s) del ' +
      '01/11 y 02/11 SIN MEDICION. No cortan porque ya estaban asi cuando se ' +
      'construyo esta puerta el 09/12 —una puerta que grita siempre se apaga— pero ' +
      'no es un pase: hay que medirlos o declararlos con el cliente. Si aparece ' +
      'UNO NUEVO sin medicion, ese SI corta.');
    for (const x of c.viejos) console.log('    · ' + x);
  }

  process.exit(c.fallas.length ? 1 : 0);
})().catch(function(e){
  console.log('CONTROL DE LOS PEDIDOS DEL CLIENTE: 1 falla(s).');
  console.log('  - revento: ' + (e && e.message || e));
  process.exit(1);
});
/* 13/12/2026: github.io lo servia VACIO (HTTP 200, 0 bytes) mientras el repositorio lo tenia entero. Esta linea cambia el contenido para que el CDN de Pages lo reponga en todos sus nodos. */
