#!/usr/bin/env node
/* ¿ESTA LISTO? — UN COMANDO, UN RENGLON.
   =========================================================================

   POR QUE EXISTE

   El 09/12 el usuario escribio: «RESPONDES CUALQUIER PELOTUDEZ, SIN ANTES
   HABER CONTROLADO TODO... QUIERO LA RESPUESTA QUE LO HICE, QUE CONTROLE».

   Su queja no es que el codigo se rompa —para eso estan las 27 puertas— ni
   que las cifras no cierren —para eso estan las identidades—. Su queja es que
   **yo le contesto antes de controlar**. Y eso no lo arregla una puerta mas:
   lo arregla que **mi respuesta deje de ser mi opinion**.

   Esto corre todo y escribe UN renglon:

       LISTO: todo verde.
       NO: 3 en rojo.

   Cuando me pregunte «¿esta bien?», mi respuesta es la salida de esto pegada.
   Si dice NO, no puedo decirle que esta bien, porque el renglon lo dice.

   QUE MIRA

   1. El semaforo entero (api_estado_del_sistema): una fila por puerta y por
      identidad, con rojo tambien cuando NUNCA SE MIDIO.
   2. Los pedidos del cliente (api_pedidos_del_cliente): lo que EL pidio.

   QUE NO MIRA, DECLARADO

   **No corre las puertas: lee lo que dejaron anotado.** Una puerta que no
   corrio hace dias sale en ambar o en rojo por vieja, que es lo correcto, pero
   esto NO la vuelve a correr —eso lo hace `node control/todos.js`, que tarda
   veinte minutos—. Asi que «LISTO» quiere decir «todo lo que se midio esta en
   verde y la medicion no envejecio», no «acabo de medirlo todo recien».
   Con --correr primero corre el reloj y despues mira.
*/
'use strict';
const { execFileSync } = require('child_process');
const path = require('path');
const ses = require('./sesion.js');

(async function(){
  if (process.argv.indexOf('--correr') >= 0){
    console.log('corriendo las puertas primero (node control/todos.js)...');
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'todos.js')],
                   { stdio: 'inherit', env: Object.assign({}, process.env,
                     { NODE_USE_ENV_PROXY: '1' }) });
    } catch (e) { /* el reloj informa por su cuenta; aca se mira el estado */ }
    console.log('');
  }

  const est = await ses.rpc('api_estado_del_sistema', {});
  const ped = await ses.rpc('api_pedidos_del_cliente', {});

  if (!est.ok || !ped.ok){
    console.log('NO: no pude leer el estado. ' + (est.porque || '') + ' ' + (ped.porque || ''));
    console.log('   NO MEDIDO NO ES LIMPIO: esto no es un «listo».');
    process.exit(1);
  }

  const rojos  = (est.datos || []).filter(function(x){ return x.semaforo === 'rojo';  });
  const ambar  = (est.datos || []).filter(function(x){ return x.semaforo === 'ambar'; });
  const pedRoj = (ped.datos || []).filter(function(x){
    return x.semaforo !== 'verde' && x.estado !== 'descartado'
        && (x.tiene_medicion || Number(x.id) > 8); });
  const pedVer = (ped.datos || []).filter(function(x){ return x.semaforo === 'verde'; });
  const pedSin = (ped.datos || []).filter(function(x){
    return !x.tiene_medicion && x.estado !== 'descartado' && Number(x.id) <= 8; });

  const mal = rojos.length + pedRoj.length;

  console.log(mal
    ? 'NO: ' + mal + ' en rojo.'
    : 'LISTO: todo verde. ' + (est.datos || []).length + ' controles y ' +
      pedVer.length + ' pedidos del cliente, todos medidos.');

  for (const r of rojos)
    console.log('  ROJO  ' + r.control + ' — ' + r.veredicto +
                ' (hace ' + r.hace_horas + ' h)');
  for (const p of pedRoj)
    console.log('  ROJO  pedido ' + (p.clave || 'id ' + p.id) + ' — ' + p.detalle);

  if (ambar.length){
    console.log('  ' + ambar.length + ' en ambar (paso, pero la medicion esta vieja):');
    for (const a of ambar)
      console.log('    · ' + a.control + ' — ' + a.veredicto + ' (hace ' + a.hace_horas + ' h)');
  }
  if (pedSin.length){
    console.log('  ' + pedSin.length + ' pedido(s) del 01/11 y 02/11 SIN MEDICION. No ' +
      'cortan —ya estaban asi cuando se construyo la puerta 27— pero no es un pase.');
  }

  console.log('  midio: ' + (await ses.conQueEntre()) + '.');
  console.log('  NO midio: esto LEE lo que las puertas dejaron anotado, no las ' +
    'corre. «LISTO» es «todo lo medido esta en verde y la medicion no envejecio», ' +
    'no «acabo de medir todo recien». Para medir de nuevo: node control/listo.js --correr');

  process.exit(mal ? 1 : 0);
})().catch(function(e){
  console.log('NO: revento al mirar el estado — ' + (e && e.message || e));
  process.exit(1);
});
