#!/usr/bin/env node
const SESION = require('./sesion');

/* =====================================================================
   PROBAR UN TEMA — la herramienta, no la puerta        13/12/2026
   =====================================================================
   La puerta 31 (control/probado.js) MIRA que ningun tema quede dado por
   probado con casos sin medir. Esto es lo otro: la herramienta con la que
   se abre un tema, se miden sus casos y se pregunta el veredicto. Son dos
   cosas distintas a proposito -- una vigila, la otra trabaja.

   POR QUE EXISTE, dicho por el usuario el 13/12/2026, textual:
     «QUE CUANDO TE DIGA PROBA, PROBA, Y PROBA TODO, TODAS LAS
      POSIBILIDADES DE PRUEBAS SOBRE EL TEMA QUE TE CONSULTO»

   Y por que es un archivo del repositorio y no un comando suelto: porque
   la puerta 30 corto el push justamente por eso. api_prueba_abrir_v1,
   api_prueba_medir_v1 y api_prueba_declarar_v1 estaban creadas y NINGUN
   archivo del repositorio las nombraba -- las habia usado desde la consola.
   Una funcion que nadie llama no queda llamable: o se usa desde el codigo,
   o se cierra. La puerta tenia razon.

   COMO SE USA

     node control/probar.js abrir "<tema>" "<lo que pediste, TEXTUAL>" \
          <funcion|tabla|pantalla|identidad|cifra> <objeto>
         Abre el tema y GENERA SUS CASOS desde el catalogo de la base: para
         una funcion, uno por cada argumento mas los diez que ya mordieron
         antes. La lista no la escribe nadie a mano -- el 13/12 tipee la de
         funciones del repositorio y se me comieron DOCE nombres.

     node control/probar.js medir "<tema>" "<pedazo del caso>" "<que medi>" si|no
         Marca un caso. La base RECHAZA un «si» sin decir que se midio.

     node control/probar.js declarar "<tema>" "<pedazo del caso>" "<por que no se puede>"
         Para lo que no se puede medir. Exige un motivo de 25 caracteres:
         lo que no se puede medir se declara, lo que no se quiso medir no.

     node control/probar.js ver "<tema>"
         Contesta SI o NO y lista lo que falta. La palabra «probado» sale
         de aca y de ningun otro lado.

     node control/probar.js abiertos
         Los temas abiertos con lo que les falta a cada uno.
   ===================================================================== */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

const BASE = 'https://hwgfmpvszdohnzqtwscw.supabase.co';

async function rpc(fn, args){
  const r = await fetch(BASE + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: await SESION.cabeceras(), body: JSON.stringify(args || {})
  });
  const txt = await r.text();
  if (!r.ok) throw new Error('HTTP ' + r.status + ': ' + txt.slice(0, 300));
  try { return JSON.parse(txt); } catch(e){ return txt; }
}

function uso(){
  console.log('  node control/probar.js abrir    "<tema>" "<lo que pediste>" <clase> <objeto>');
  console.log('  node control/probar.js medir    "<tema>" "<pedazo del caso>" "<que medi>" si|no');
  console.log('  node control/probar.js declarar "<tema>" "<pedazo del caso>" "<por que no se puede>"');
  console.log('  node control/probar.js ver      "<tema>"');
  console.log('  node control/probar.js abiertos');
  console.log('  clases: funcion · tabla · pantalla · identidad · cifra');
  process.exit(1);
}

async function main(){
  const [accion, a, b, c, d] = process.argv.slice(2);
  if (!accion) uso();

  if (accion === 'abrir'){
    if (!a || !b || !c) uso();
    const casos = await rpc('api_prueba_abrir_v1',
      { p_tema: a, p_pediste: b, p_clase: c, p_objeto: d || '' });
    console.log('TEMA ABIERTO: ' + a);
    console.log('  ' + (Array.isArray(casos) ? casos.length : 0) + ' casos, sacados del '
              + 'catalogo de la base. Ninguno escrito a mano:');
    for (const k of (casos || [])) console.log('   · ' + k.el_caso + '   [sale de: ' + k.sale_de + ']');
    return;
  }

  if (accion === 'medir'){
    if (!a || !b || !c || !d) uso();
    if (d !== 'si' && d !== 'no'){ console.log('  el ultimo argumento es si o no'); uso(); }
    console.log(await rpc('api_prueba_medir_v1',
      { p_tema: a, p_caso_contiene: b, p_resultado: c, p_ok: d === 'si' }));
    return;
  }

  if (accion === 'declarar'){
    if (!a || !b || !c) uso();
    console.log(await rpc('api_prueba_declarar_v1',
      { p_tema: a, p_caso_contiene: b, p_por_que: c }));
    return;
  }

  if (accion === 'ver'){
    if (!a) uso();
    const r = await rpc('api_probado_v1', { p_tema: a });
    const f = Array.isArray(r) ? r[0] : r;
    console.log(f.veredicto);
    console.log('  ' + f.total + ' casos: ' + f.buenos + ' buenos · ' + f.fallados
              + ' fallados · ' + f.sin_medir + ' sin medir · ' + f.declarados + ' declarados');
    if (f.lo_que_falta){ console.log('\nLO QUE FALTA:'); console.log(f.lo_que_falta); }
    process.exit(/^SI/.test(f.veredicto) ? 0 : 1);
  }

  if (accion === 'abiertos'){
    const t = await rpc('api_temas_abiertos_v1', {});
    if (!Array.isArray(t) || !t.length){ console.log('No hay ningun tema abierto.'); return; }
    for (const x of t)
      console.log('  · ' + x.tema + ' — ' + x.total + ' casos, ' + x.sin_medir
                + ' sin medir, ' + x.fallados + ' fallados  [' + x.abierto_hace_horas + ' h]');
    return;
  }

  uso();
}

main().catch(e => { console.log('REVENTO: ' + (e && e.message ? e.message : e)); process.exit(1); });
