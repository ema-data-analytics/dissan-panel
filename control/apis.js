#!/usr/bin/env node
const SESION = require('./sesion');
const { execSync } = require('child_process');
const path = require('path');

/* =====================================================================
   PUERTA 30 — LO QUE NO USA NADIE NO QUEDA LLAMABLE        13/12/2026
   =====================================================================
   POR QUE EXISTE. El 16/11/2026 se cerro la base entera: de 667 tablas y
   170 funciones que podia leer CUALQUIERA con la clave publishable del
   repositorio —que GitHub Pages sirve publico— se paso a 0 y 0. Eso
   arreglo el agujero de `anon`.

   Lo que NADIE habia mirado es el otro lado: cuantas funciones puede
   llamar un usuario LOGUEADO cualquiera. Medido el 13/12/2026:

     252  funciones api_ que authenticated podia llamar
     112  de ellas NO las nombra ni un solo archivo del repositorio

   Entre esas 112 estaban `api_ventas_fact_total` (la facturacion entera)
   y `api_ventas_fact_por_cliente` (los nombres de los clientes con su
   importe). Son las mismas dos que el 16/11 figuraban abiertas a anonimos:
   se les saco anon y se les dejo authenticated, y nadie volvio a mirar.

   Y aparecio tambien el caso que ninguna puerta veia: una funcion
   RETIRADA POR RENOMBRE se lleva sus permisos puestos (regla escrita el
   16/11). `api_refrescar_margen_real_antes_del_18_11_identidades` seguia
   ABIERTA A ANONIMOS casi un mes despues de retirarla. Eran 26 retiradas
   con permiso, 11 de ellas a anonimos.

   QUE MIDE. Saca del repositorio, con grep y sin ninguna lista escrita a
   mano, todos los nombres `api_*` que el panel, los controles y las edge
   functions nombran de verdad; se los manda a la base con
   `api_registrar_api_del_repo`, que rehace la foto; y despues pregunta
   por las tres identidades:

     api_sin_uso_sin_permiso   lo llamable que no usa nadie
     public_cerrada_a_anon     lo que se puede llamar SIN sesion
     retiradas_sin_permiso     lo retirado que quedo con permiso

   POR QUE LA FOTO LA REHACE LA PUERTA Y NO YO. Porque una lista que hay
   que acordarse de actualizar envejece, y una identidad alimentada por
   una foto vieja grita en falso hasta que se apaga. Ademas, el mismo
   13/12 tipee esa lista a mano y se me comieron 12 nombres que el panel
   SI llama (api_control_rotulos, api_mis_modulos_v2, api_ventas_fact_detalle
   y nueve mas): si hubiera revocado sobre esa lista, rompia el panel. Por
   eso la base RECHAZA una lista de menos de 50 nombres.

   SUS CARAS, y las corre siempre, en la misma corrida:
     el arnes de la base: ema.api_sin_uso_caras()  (5 caras)
                          ema.permisos_caras()     (6 caras)
     el arnes del grep:   CONTROL_PLANTAR=grep_corto -> la base TIENE que
                          rechazar la lista corta; si la aceptara, la foto
                          se podria pisar con cualquier cosa.
   Si una cara no da lo que tiene que dar, la puerta se declara ciega y
   corta igual: una puerta que no se probo puede dar verde porque no ve.

   Se corre solo: `node control/apis.js`
   ===================================================================== */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

const BASE = 'https://hwgfmpvszdohnzqtwscw.supabase.co';
const CONTROL = 'las api sin uso';
const RAIZ = path.join(__dirname, '..');
const PLANTAR = process.env.CONTROL_PLANTAR || '';

/* Los nombres salen del CODIGO, nunca de mi memoria (14/10, 14/11).
   Se buscan las tres formas en que el repositorio puede nombrar una
   funcion: 'api_x' entre comillas simples, "api_x" entre dobles, y el
   texto pelado dentro de edge/ y control/, donde viajan en plantillas. */
function nombresDelRepo(){
  const cmd =
    /* 14/12/2026: FALTABA .claude/. El hook Stop llama a api_midio_algo_recien_v1
       desde .claude/hooks/, que es codigo del repositorio igual que js/ o
       control/, y el grep no lo miraba: la funcion quedaba como «no la nombra
       nadie» y la puerta corto el push teniendo razon a medias -- se usa, pero
       ella no podia verlo. Es la misma falta del 13/12 con los doce nombres
       tipeados a mano, en su version «la lista de DONDE buscar». */
    "{ grep -rhoE \"'api_[a-z0-9_]+'\" js/ *.html control/ .claude/ 2>/dev/null | tr -d \"'\" ; " +
    "  grep -rhoE '\"api_[a-z0-9_]+\"' js/ *.html control/ edge/ .claude/ 2>/dev/null | tr -d '\"' ; " +
    "  grep -rhoE 'api_[a-z0-9_]+' edge/ control/ .claude/ 2>/dev/null ; } " +
    "| sort -u | grep -vE '_vacia$|_filtrado$'";
  const salida = execSync(cmd, { cwd: RAIZ, shell: '/bin/bash', encoding: 'utf8' });
  return salida.split('\n').map(s => s.trim()).filter(Boolean);
}

/* La tarea nocturna de Supabase no vive en el repositorio, asi que sus
   llamadas se declaran aca, con el motivo escrito al lado. */
const DE_LA_TAREA_NOCTURNA = [
  'api_remedir_mapa_distintos', 'api_remedir_mapa_llenado', 'api_correr_identidades',
  'api_refrescar_margen_real', 'api_entrenar_ayuda', 'api_marcador_control_v1',
  'api_hasta_cuando_hay_datos', 'api_pesos_constantes', 'api_volcado_esquema',
  'api_anotar_identidad', 'api_registrar_api_del_repo'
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
  const malas = filas.filter(f => !f.ok);
  console.log('  ' + titulo + ': ' + (filas.length - malas.length) + ' de ' + filas.length + ' caras');
  for (const f of malas) console.log('      FALLO ' + f.cara + ': dio ' + f.valor + ', esperaba ' + f.esperado);
  return malas.length === 0;
}

async function main(){
  console.log('=== ' + CONTROL + ' (puerta 30) ===');

  /* 1. LA FOTO DEL REPOSITORIO VA PRIMERO, Y ESO LO ENCONTRO LA PUERTA
        CORTANDO MAL EL 13/12 A LA NOCHE. Tenia el arnes arriba, y el arnes
        de api_sin_uso_sin_permiso mide contra la foto: con la foto del push
        ANTERIOR, cada funcion api_ creada en ESTE commit cuenta como «no la
        nombra nadie». La cara «1. limpio» dio 2 en vez de 0 —las dos
        funciones nuevas de la puerta 31— y la puerta se declaro ciega
        teniendo razon la base. Es el mismo defecto que ya mordio el 15/11 y
        el 16/11: un control que compara contra una FOTO VIEJA da un
        veredicto sobre algo que ya no existe. La foto se rehace antes, y
        recien entonces el arnes mide. El arnes del grep sigue yendo primero
        que la foto, porque es el que prueba que una lista corta no la pueda
        pisar. */
  let nombres = nombresDelRepo().concat(DE_LA_TAREA_NOCTURNA);
  nombres = Array.from(new Set(nombres));
  console.log('  el repositorio nombra ' + nombres.length + ' funciones api_ (grep, sin lista escrita a mano)');

  /* ARNES DEL GREP: la base TIENE que rechazar una lista corta. Si la
     aceptara, un grep roto pisaria la foto y marcaria como "sin uso"
     funciones que el panel si llama. */
  let rechazoLaCorta = false;
  try {
    await rpc('api_registrar_api_del_repo', { p_nombres: nombres.slice(0, 5) });
  } catch (e){ rechazoLaCorta = /demasiado pocos/.test(e.message); }
  if (!rechazoLaCorta){
    console.log('LA PUERTA ESTA CIEGA: la base ACEPTO una lista de 5 nombres.');
    console.log('midio: api_registrar_api_del_repo no rechazo la lista corta');
    process.exit(1);
  }
  console.log('  el arnes del grep: la base rechaza una lista de 5 nombres. Bien.');

  if (PLANTAR === 'grep_corto'){
    console.log('  (arnes grep_corto: la cara ya se probo arriba y la base la rechazo)');
    console.log('midio: solo el arnes del grep, por CONTROL_PLANTAR=grep_corto');
    process.exit(0);
  }

  let foto;
  try { foto = await rpc('api_registrar_api_del_repo', { p_nombres: nombres }); }
  catch (e){
    console.log('NO SE PUDO REHACER LA FOTO DEL REPOSITORIO: ' + e.message);
    console.log('Sin foto fresca la identidad no puede medir, y no medir no es limpio.');
    console.log('midio: NO SE PUDO llamar api_registrar_api_del_repo — ' + e.message);
    process.exit(1);
  }
  console.log('  foto rehecha: ' + foto.vigentes + ' vigentes · ' +
              foto.ya_no_se_nombran + ' que ya no se nombran · medida el ' + foto.medido_el);

  /* 2. LAS CARAS, AHORA QUE LA FOTO ES DE ESTA CORRIDA. Si las identidades
        no distinguen limpio de roto, lo que digan despues no vale nada. */
  let ok = true;
  try {
    ok = pintarCaras('arnes de api_sin_uso_sin_permiso', await rpc('api_caras_v1', { p_cual: 'api_sin_uso' })) && ok;
    ok = pintarCaras('arnes de los permisos',            await rpc('api_caras_v1', { p_cual: 'permisos'   })) && ok;
  } catch (e){
    console.log('NO SE PUDO CORRER EL ARNES: ' + e.message);
    console.log('No medido no es limpio: el push se corta.');
    console.log('midio: NO SE PUDO correr api_caras_v1 — ' + e.message);
    process.exit(1);
  }
  if (!ok){
    console.log('LA PUERTA ESTA CIEGA: una cara no dio lo que tenia que dar.');
    console.log('midio: el arnes de las identidades FALLO');
    process.exit(1);
  }

  /* 3. LAS TRES IDENTIDADES, corridas AHORA contra la foto de recien. */
  const claves = ['api_sin_uso_sin_permiso', 'public_cerrada_a_anon', 'retiradas_sin_permiso'];
  const fallas = [];
  const dicho = [];
  for (const c of claves){
    let r;
    try { r = await rpc('api_correr_una_identidad_v1', { p_clave: c }); }
    catch (e){
      console.log('NO SE PUDO CORRER LA IDENTIDAD ' + c + ': ' + e.message);
      console.log('midio: NO SE PUDO correr ' + c + ' — ' + e.message);
      process.exit(1);
    }
    const fila = Array.isArray(r) ? r[0] : r;
    const val = Number(fila && fila.valor_a);
    dicho.push(c + '=' + (Number.isFinite(val) ? val : '?'));
    if (!(val === 0)) fallas.push({ clave: c, valor: val, nombre: fila && fila.nombre });
  }

  if (fallas.length === 0){
    console.log('  las tres identidades en cero. 0 fallas.');
    console.log('midio: ' + dicho.join(' · ') + ' · foto del repositorio rehecha en esta corrida con ' +
                nombres.length + ' nombres sacados del codigo');
    process.exit(0);
  }

  console.log('');
  console.log('EL PUSH NO SALE:');
  for (const f of fallas) console.log('  ' + f.clave + ' dio ' + f.valor + ' — ' + (f.nombre || ''));
  console.log('');
  console.log('QUE HACER, segun cual grito:');
  console.log('  api_sin_uso_sin_permiso : o el panel la usa y hay que nombrarla en el codigo,');
  console.log('                            o no la usa nadie y va revoke execute ... from authenticated.');
  console.log('  public_cerrada_a_anon   : revoke execute on function <f> from public, anon.');
  console.log('                            El default ACL de Supabase se lo da a anon de fabrica.');
  console.log('  retiradas_sin_permiso   : una funcion retirada por renombre se lleva sus permisos');
  console.log('                            puestos (16/11). Van los tres revoke: public, anon, authenticated.');
  console.log('midio: ' + dicho.join(' · '));
  process.exit(1);
}

main().catch(e => { console.log('REVENTO: ' + (e && e.stack || e)); process.exit(1); });
