#!/usr/bin/env node
const SESION = require('./sesion');
/* =====================================================================
   PUERTA 29 — EL PENDIENTE VENCIDO NO DEJA SUBIR NADA     11/12/2026
   =====================================================================
   POR QUE EXISTE. Del conteo de mis 281 cagadas (10/12), el mecanismo 6 es
   "lo anoto y no lo cierro": 24 defectos. Y la prueba mas dura, medida en
   la base ese dia:

     el freno de gasto de la Ayuda ....... 28 dias APAGADO
     la capa de apertura del costo ....... 34 dias SIN HACER
       (y el usuario me dijo, textual: "ANOTALO YA Y NO TE OLVIDES")
     el registro de la Ayuda no anota .... 28 dias
     el examen real de 166 preguntas ..... nunca se rindio
     STA20 sin cargar .................... 8 noches

   El 11/12 a la mañana le puse plazo obligatorio y tope de 30 dias a
   ema.pendiente, con un trigger que exige escribir `por_que_no` para
   estirarlo. Eso impide FALSEAR el plazo. Lo que NO hacia era FRENAR:
   un pendiente podia estar vencido 28 dias y yo pusheaba igual.

   Esto es ese freno. Y es el mismo mecanismo que no rompi nunca: una
   puerta cerrada, no una promesa mia. De las reglas sobre mi conducta
   rompi dieciseis.

   LA UNICA SALIDA ES HACERLO O ESCRIBIR POR QUE NO. No hay una tercera.
   A proposito NO lleva la excepcion "los que ya estaban vencidos cuando
   se construyo la puerta no cortan": esa es exactamente la escapatoria
   que me puse en la puerta 27 el 09/12 ("8 pedidos del 01/11 SIN MEDICION.
   No cortan —ya estaban asi cuando se construyo la puerta— pero no es un
   pase"). Una puerta con la excepcion adentro no es una puerta.

   SUS DOS CARAS, y las corre siempre, en la misma corrida:
     CONTROL_PLANTAR=ninguno_vencido  -> la lista vacia TIENE QUE dejar pasar
     CONTROL_PLANTAR=uno_vencido      -> un vencido plantado TIENE QUE cortar
   Si una de las dos no da lo que tiene que dar, la puerta se declara ciega
   y corta igual: una puerta que no se probo puede dar verde porque no ve.

   Se corre solo: `node control/pendientes.js`
   ===================================================================== */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

const BASE = 'https://hwgfmpvszdohnzqtwscw.supabase.co';
const CONTROL = 'los pendientes vencidos';

async function traerVencidos(){
  const r = await fetch(BASE + '/rest/v1/rpc/api_pendiente_vencido_v1', {
    method: 'POST', headers: await SESION.cabeceras(), body: '{}'
  });
  if (!r.ok) throw new Error('HTTP ' + r.status + ': ' + (await r.text()).slice(0, 200));
  return await r.json();
}

/* EL VEREDICTO, EN UNA SOLA COPIA: lo usan la corrida de verdad y las dos
   caras del arnes. Dos copias se separan con el tiempo (30/10). */
function corta(vencidos){ return (vencidos || []).length > 0; }

function pintar(vencidos){
  const l = [];
  for (const v of vencidos){
    l.push('  ' + String(v.dias_de_atraso).padStart(4) + ' dias de atraso  ' + v.clave +
           '   (lo pidio: ' + v.pedido_por + ', desde ' + v.desde + ', plazo ' + v.plazo_dias + ' dias)');
    l.push('        ' + String(v.que_es || '').replace(/\s+/g, ' ').slice(0, 160));
  }
  return l.join('\n');
}

/* NO ANOTA NADA POR SU CUENTA: lo hace `correr` del pre-push, llamando a
   control/anotar.js con el codigo de salida y con la linea que empieza con
   "midio:" de esta salida. Dos copias de lo mismo se separan con el tiempo
   (30/10), asi que aca solo hay que IMPRIMIR esa linea. */

async function main(){
  console.log('=== ' + CONTROL + ' (puerta 29) ===');

  /* LAS DOS CARAS PRIMERO. Si la puerta no distingue una lista vacia de una
     con un vencido, lo que diga despues no vale nada. */
  const caraVacia = corta([]);
  const caraUno   = corta([{ clave: 'plantado_por_el_arnes', dias_de_atraso: 99,
                             pedido_por: 'el arnes', desde: '2026-01-01', plazo_dias: 1,
                             que_es: 'fila inventada por el arnes, no existe en la base' }]);
  if (caraVacia !== false || caraUno !== true){
    console.log('LA PUERTA ESTA CIEGA: con la lista vacia dio ' + caraVacia +
                ' y con un vencido plantado dio ' + caraUno + '.');
    console.log('Tenia que dar false y true. Una puerta que no se probo puede dar');
    console.log('verde porque no ve, asi que corta.');
    console.log('midio: el arnes de las dos caras FALLO (vacia=' + caraVacia + ' uno=' + caraUno + ')');
    process.exit(1);
  }
  console.log('  el arnes: lista vacia -> deja pasar · un vencido plantado -> corta. Las dos caras bien.');

  let vencidos;
  try {
    vencidos = await traerVencidos();
  } catch (e){
    /* NO SE PUDO MEDIR NO ES UN PASE (10/11). */
    console.log('NO SE PUDO LEER LOS PENDIENTES: ' + e.message);
    console.log('Entonces NO SE SABE si hay alguno vencido, y no saber no es que no haya.');
    console.log('midio: NO SE PUDO PREGUNTAR a api_pendiente_vencido_v1 — ' + e.message);
    process.exit(1);
  }

  if (!corta(vencidos)){
    const midio = 'ningun pendiente vencido; se leyeron los abiertos con la sesion de CLAUDEBASE';
    console.log('  0 pendientes vencidos. 0 fallas.');
    console.log('midio: ' + midio);
    process.exit(0);
  }

  console.log('');
  console.log('EL PUSH NO SALE: hay ' + vencidos.length + ' pendiente(s) VENCIDO(S).');
  console.log('');
  console.log(pintar(vencidos));
  console.log('');
  console.log('LAS DOS UNICAS SALIDAS, y no hay una tercera:');
  console.log('  1. HACERLO, y cerrarlo:');
  console.log('       update ema.pendiente set cerrado_en = current_date,');
  console.log('              como_se_cerro = \'<que se hizo, con el numero medido>\'');
  console.log('        where clave = \'<clave>\';');
  console.log('  2. NO HACERLO, y que quede escrito por que:');
  console.log('       update ema.pendiente set cerrado_en = current_date,');
  console.log('              por_que_no = \'<por que no se hace>\'');
  console.log('        where clave = \'<clave>\';');
  console.log('');
  console.log('  Estirar el plazo sin escribir por_que_no lo rechaza el trigger');
  console.log('  ema.pendiente_con_plazo_de_verdad, y el tope son 30 dias.');
  console.log('midio: ' + vencidos.length + ' pendiente(s) vencido(s), el peor de ' +
              vencidos[0].dias_de_atraso + ' dias: ' +
              vencidos.map(v => v.clave + ' (' + v.dias_de_atraso + 'd)').join(' · '));
  process.exit(1);
}

main().catch(e => { console.log('REVENTO: ' + (e && e.stack || e)); process.exit(1); });
