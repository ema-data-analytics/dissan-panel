#!/usr/bin/env node
const SESION = require('./sesion');

/* =====================================================================
   PUERTA 31 — "PROBAR" ES PROBAR TODAS LAS OPCIONES     13/12/2026
   =====================================================================
   POR QUE EXISTE, dicho por el usuario el 13/12/2026, textual:

     «QUE CUANDO TE DIGA PROBA, PROBA, Y PROBA TODO, TODAS LAS
      POSIBILIDADES DE PRUEBAS SOBRE EL TEMA QUE TE CONSULTO, Y SI ES UN
      TEMA NUEVO, ANALIZAR TODAS LAS OPCIONES DE ESE TEMA Y NO MANDARTE
      CAGADAS... Y NO ME RESPONDAS LO PROBE, Y NO HICISTE UNA BOSTA»

   Las 30 puertas que habia miden EL PRODUCTO: que la pantalla no se
   rompa, que las cifras cierren, que los archivos abran. Lo que NINGUNA
   miraba es si, cuando digo "lo probe", probe el tema ENTERO o el unico
   caso que a mi me cerraba. El registro de las 281 cagadas lo tiene
   contado como mecanismo 5, "pruebo una copia y lo llamo probado", 25
   defectos, con la linea mas recta de todas:

     24/09  probe la base            -> dije "probado 100%" del paquete
     16/11  probe la funcion por     -> dije "probada la pantalla", y el
            consola con COLOPLAST       usuario la abrio con ICU y faltaban
                                        dos secciones enteras
     09/12  probe dos tablas de      -> dije "probado, 4 de 4"
            mentira que cree yo

   QUE MIDE
   --------
   1. Los cuatro arneses nuevos, en la base, cada uno con sus caras.
   2. Que no haya UN SOLO tema dado por cerrado con casos sin medir. Eso
      es exactamente la frase "lo probe" sin haber probado, y CORTA.
   3. Las tres identidades nuevas, por su nombre.
   4. Declara los temas ABIERTOS con lo que les falta. Un tema abierto no
      corta: es trabajo en curso. Lo que corta es darlo por terminado.

   LA PIEZA QUE HACE QUE ESTO NO SEA UNA PROMESA MIA
   -------------------------------------------------
   Los casos de cada tema NO los escribo yo: los genera `ema.prueba_abrir`
   preguntandole al catalogo de la base. Para una funcion saca un caso por
   CADA argumento (pg_get_function_arguments), mas los diez que ya mordieron
   antes: la firma en PostgREST, los permisos de anon, el portero de modulo,
   los argumentos por nombre, el caso lleno, el caso vacio, los tipos del
   RETURNS TABLE, la fuente independiente y los 8 segundos del servidor.
   Si la lista la tipeara yo, me faltaria uno — el 13/12 tipee a mano la
   lista de funciones del repositorio y se me comieron DOCE.

   Y la base no deja mentir:
     · un caso marcado bueno SIN decir que se midio          -> rechazado
     · un caso que dice "no se puede" Y trae veredicto       -> rechazado
     · marcar un caso que no existe                          -> rechazado
     · declarar "no se puede" con una palabra en vez de un
       motivo de 25 caracteres                               -> rechazado
     · cerrar un tema con un caso sin medir                  -> rechazado
     · cerrar un tema con un caso FALLADO                    -> rechazado

   Se corre solo:  node control/probado.js
   ===================================================================== */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

const BASE = 'https://hwgfmpvszdohnzqtwscw.supabase.co';
const CONTROL = 'probar es probar todo';

const ARNESES = [
  ['temporales',            'el trigger que vacia las temporales de Tango'],
  ['carga_sin_falla_real',  'la carga no grita por una tabla que no lee nadie'],
  ['temporales_vaciadas',   'las temporales quedan vacias despues de cada carga'],
  ['probado_a_medias',      'nada queda dado por probado con casos sin medir']
];

const IDENTIDADES = [
  'carga_de_tango_sin_falla_real',
  'temporales_de_tango_vaciadas',
  'nada_dado_por_probado_a_medias'
];

async function rpc(fn, args){
  const r = await fetch(BASE + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: await SESION.cabeceras(), body: JSON.stringify(args || {})
  });
  const txt = await r.text();
  if (!r.ok) throw new Error('HTTP ' + r.status + ': ' + txt.slice(0, 300));
  try { return JSON.parse(txt); } catch(e){ return txt; }
}

function pintarCaras(titulo, filas){
  const malas = filas.filter(f => f.ok === false);
  console.log('  ' + titulo + ': ' + (filas.length - malas.length) + ' de ' + filas.length + ' caras');
  for (const f of malas) console.log('      FALLO ' + f.cara + ' -> dio ' + f.valor + ' | ' + (f.esperado || ''));
  return malas.length === 0 && filas.length > 0;
}

async function main(){
  console.log('=== ' + CONTROL + ' (puerta 31) ===');
  let midio = [];

  /* 1. LAS CARAS PRIMERO: si los arneses no distinguen limpio de roto, lo
        que digan despues no vale nada. */
  let ok = true;
  for (const [clave, titulo] of ARNESES){
    let filas;
    try { filas = await rpc('api_caras_v1', { p_cual: clave }); }
    catch (e){
      console.log('NO SE PUDO CORRER EL ARNES ' + clave + ': ' + e.message);
      console.log('No medido no es limpio: el push se corta.');
      console.log('midio: NO SE PUDO correr el arnes ' + clave + ' — ' + e.message);
      process.exit(1);
    }
    ok = pintarCaras(titulo, filas) && ok;
    midio.push(clave + ' ' + filas.filter(f => f.ok !== false).length + '/' + filas.length);
  }
  if (!ok){
    console.log('LA PUERTA ESTA CIEGA: una cara no dio lo que tenia que dar.');
    console.log('midio: el arnes de alguna identidad FALLO');
    process.exit(1);
  }

  /* 2. LO QUE CORTA: un tema dado por cerrado con casos sin medir. */
  let enRojo = [];
  for (const clave of IDENTIDADES){
    let r;
    try { r = await rpc('api_correr_una_identidad_v1', { p_clave: clave }); }
    catch (e){
      console.log('NO SE PUDO CORRER LA IDENTIDAD ' + clave + ': ' + e.message);
      console.log('midio: NO SE PUDO correr ' + clave);
      process.exit(1);
    }
    const f = Array.isArray(r) ? r[0] : r;
    const estado = (f && (f.estado || f.semaforo)) || JSON.stringify(f);
    console.log('  identidad ' + clave + ': ' + estado);
    if (!/verde/i.test(String(estado))) enRojo.push(clave + ' -> ' + estado);
    midio.push(clave + '=' + estado);
  }
  if (enRojo.length){
    console.log('');
    console.log('CORTA: ' + enRojo.length + ' identidad(es) en rojo:');
    for (const x of enRojo) console.log('   · ' + x);
    console.log('midio: ' + midio.join(' | '));
    process.exit(1);
  }

  /* 3. LOS TEMAS ABIERTOS SE DECLARAN. Un tema abierto es trabajo en
        curso y no corta; lo que corta es darlo por terminado a medias.
        Pero se escribe cuantos hay y que les falta, porque un control que
        pasa sin declarar que midio es media medicion (14/11). */
  let temas = [];
  try { temas = await rpc('api_temas_abiertos_v1', {}); } catch(e){ temas = []; }
  if (!Array.isArray(temas) || temas.length === 0){
    console.log('');
    console.log('  temas abiertos: NINGUNO. Eso no es un pase: quiere decir que en');
    console.log('  esta corrida la puerta no ejercito la cuenta de casos sobre ningun');
    console.log('  tema de verdad. La parte que SI midio son las caras de arriba.');
    midio.push('0 temas abiertos');
  } else {
    console.log('');
    console.log('  temas abiertos (no cortan, son trabajo en curso):');
    for (const t of temas){
      /* El veredicto lo da la BASE, no esta cuenta: api_probado_v1 es la
         unica que puede escribir la palabra SI, y lo hace solo cuando no
         queda un caso sin medir. Preguntarselo aca es lo que hace que la
         puerta no pueda tener su propia opinion sobre si algo esta probado. */
      let v = '';
      try {
        const r = await rpc('api_probado_v1', { p_tema: t.tema });
        const f = Array.isArray(r) ? r[0] : r;
        v = (f && f.veredicto) || '';
      } catch (e){ v = 'no se pudo preguntar: ' + e.message; }
      console.log('   · ' + t.tema + ' — ' + t.total + ' casos, ' + t.sin_medir +
                  ' sin medir, ' + t.fallados + ' fallados  [' + t.abierto_hace_horas + ' h]');
      console.log('       ' + v);
    }
    midio.push(temas.length + ' temas abiertos');
  }

  console.log('');
  console.log('PASA: ' + ARNESES.length + ' arneses y ' + IDENTIDADES.length + ' identidades en verde.');
  console.log('midio: ' + midio.join(' | '));
  process.exit(0);
}

main().catch(e => {
  console.log('REVENTO: ' + (e && e.message ? e.message : e));
  console.log('midio: la puerta no pudo correr — ' + (e && e.message ? e.message : e));
  process.exit(1);
});
