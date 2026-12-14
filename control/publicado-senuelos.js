/* =====================================================================
   EL CONTROL DEL CONTROL DE LO PUBLICADO                   02/11/2026
   =====================================================================
   Un control que nunca vi cortar es una suposicion con cara de puerta.
   Y este es el mas incomodo de probar de todos, porque el defecto que
   frena vive AFUERA: no puedo plantarle nada a lo que github.io sirve.

   COMO SE RESUELVE: el senuelo se planta del otro lado de la comparacion.
   Con plumbing de git se arma un COMMIT DE MENTIRA —`git hash-object`,
   `git update-index` sobre un GIT_INDEX_FILE temporal, `git write-tree`,
   `git commit-tree`— que tiene el arbol de origin/main con un archivo
   cambiado o con uno de mas. Ese commit queda en la base de objetos y en
   ningun lado mas: NO toca el arbol de trabajo, NO toca el indice de
   verdad, NO mueve ninguna rama, y nadie lo ve. Despues se le apunta la
   comparacion ahi con CONTROL_PUBLICADO_RAMA y se exige que corte
   nombrando la clase.

   Y al final el caso limpio —origin/main contra el panel de verdad— que
   NO tiene que disparar nada: una puerta que grita siempre se apaga, y
   entonces no frena nada el dia que grita de verdad.

   Se corre solo: `node control/publicado-senuelos.js`
   ===================================================================== */

const os   = require('os');
const path = require('path');
const fs   = require('fs');
const { execFileSync, spawnSync } = require('child_process');

const RAIZ  = path.join(__dirname, '..');
const RAMA  = 'origin/main';
const PANEL = 'https://ema-data-analytics.github.io/dissan-panel/';

/* OJO: DOS LECTURAS DISTINTAS, Y LA DIFERENCIA ME COMIO UN SENUELO.
   `git()` devuelve texto recortado, que sirve para leer un sha o una lista.
   `gitCrudo()` devuelve los BYTES tal cual. El senuelo del byte de
   diferencia leia el archivo con el primero —o sea recortado— y le volvia a
   pegar el '\n' que el trim le habia sacado: reconstruia el original
   identico, y el control no cortaba porque NO HABIA NADA QUE CORTAR.
   El arnes dijo "AGUJERO" y el agujero estaba en el arnes. Para eso existe:
   la primera corrida de un control del control encuentra un defecto, y la
   mitad de las veces es del propio control del control. */
function git(args, env){
  return gitCrudo(args, env).toString().trim();
}
function gitCrudo(args, env){
  return execFileSync('git', args, {
    cwd: RAIZ, maxBuffer: 64 * 1024 * 1024,
    env: Object.assign({}, process.env, env || {})
  });
}

/* ---------------------------------------------------------------------
   UN COMMIT DE MENTIRA, SIN TOCAR NADA DE LO QUE SE VE
   `cambios` es una lista de [ruta, contenido]. Si el contenido es null,
   la ruta se SACA del arbol.
   --------------------------------------------------------------------- */
function commitDeMentira(cambios){
  const indice = path.join(os.tmpdir(),
                  'senuelo-indice-' + Math.random().toString(36).slice(2));
  const env = { GIT_INDEX_FILE: indice };
  try {
    git(['read-tree', RAMA], env);
    for (const [ruta, contenido] of cambios){
      if (contenido === null){
        git(['update-index', '--force-remove', ruta], env);
      } else {
        const tmp = path.join(os.tmpdir(),
                     'senuelo-blob-' + Math.random().toString(36).slice(2));
        fs.writeFileSync(tmp, contenido);
        const blob = git(['hash-object', '-w', tmp], env);
        fs.unlinkSync(tmp);
        git(['update-index', '--add', '--cacheinfo', '100644,' + blob + ',' + ruta], env);
      }
    }
    const arbol = git(['write-tree'], env);
    return git(['commit-tree', arbol, '-p', RAMA, '-m', 'senuelo'], env);
  } finally {
    try { fs.unlinkSync(indice); } catch (e){ /* ya no esta */ }
  }
}

/* EL ARCHIVO SOBRE EL QUE SE PLANTA NO PUEDE SER UNO QUE PAGES YA SIRVA MAL.
   13/12/2026: Pages estaba devolviendo 24 archivos VACIOS de verdad, index.html
   entre ellos, asi que los senuelos que plantan «otro contenido» cortaban por la
   clase del vacio y no por la suya. Es el 16/11 otra vez: un arnes que planta el
   defecto donde la puerta no puede mirar no prueba que la puerta funcione,
   prueba que el arnes esta mal puesto. Asi que se le pregunta a github.io cual
   sirve entero y se planta sobre ese. Si NINGUNO viene entero, el arnes revienta
   en vez de dar verde: eso ya no es un problema del arnes, es Pages caido. */
let _sano = null;
async function archivoSano(){
  if (_sano) return _sano;
  const cand = git(['ls-tree', '-r', '--name-only', RAMA]).split('\n')
                 .map(s => s.trim())
                 .filter(f => /\.html$/.test(f) && !/^(control|docs|agenda)\//.test(f));
  for (const f of cand){
    try {
      const r = await fetch(PANEL.replace(/\/[^/]*$/, '/') + f, { cache: 'no-store' });
      const t = await r.text();
      if (r.status === 200 && t.length > 0){ _sano = f; return f; }
    } catch (e){ /* el que sigue */ }
  }
  throw new Error('github.io no sirve NI UN html entero: no hay donde plantar el '
                + 'senuelo. Eso no es un problema del arnes, es Pages caido, y se '
                + 'informa como tal en vez de dar verde.');
}

function correr(rama, url, cabeza){
  const p = spawnSync('node', [path.join(__dirname, 'publicado.js')], {
    cwd: RAIZ, encoding: 'utf8',
    env: Object.assign({}, process.env, {
      CONTROL_PUBLICADO_RAMA: rama,
      CONTROL_PUBLICADO_URL:  url || PANEL,
      CONTROL_PUBLICADO_CABEZA: cabeza || 'HEAD',
      /* una vuelta y sin espera: lo que se prueba es la comparacion, no la
         paciencia con Pages */
      CONTROL_PUBLICADO_VUELTAS: '1',
      CONTROL_PUBLICADO_ESPERA_MS: '0',
    })
  });
  return { codigo: p.status,
           texto: ((p.stdout || '') + (p.stderr || '')).toLowerCase() };
}

/* =====================================================================
   LOS SENUELOS
   ===================================================================== */
const SENUELOS = [

  ['un archivo publicado que NO es el que se subio',
   'lo_publicado_no_es_lo_que_se_subio', async () => {
      /* es el 14/10: el panel sirviendo una cosa y el repositorio otra */
      const f = await archivoSano();
      return { rama: commitDeMentira([[f,
               '<!doctype html><html><body>otra cosa</body></html>\n']]) };
   }],

  ['un byte de diferencia, nada mas',
   'lo_publicado_no_es_lo_que_se_subio', async () => {
      /* si la comparacion fuera por tamaño o "parecido", esto pasaria.
         Un archivo que difiere en un salto de linea YA es otro archivo.
         Se lee CRUDO: con el texto recortado se reconstruye el original. */
      const f = await archivoSano();
      const vivo = gitCrudo(['show', RAMA + ':' + f]);
      return { rama: commitDeMentira([[f,
               Buffer.concat([vivo, Buffer.from('\n')])]]) };
   }],

  ['un archivo que se subio y github.io no sirve',
   'un_archivo_subido_que_github_io_no_sirve', async () => {
      return { rama: commitDeMentira([['pantalla-que-no-existe.html',
               '<!doctype html><html><body>404</body></html>\n']]) };
   }],

  ['github.io sirviendo el archivo VACIO (y el push NO lo repone)',
   'github_io_sirve_el_archivo_vacio', async () => {
      /* 13/12/2026: Pages devolvio HTTP 200 con 0 BYTES en 5 archivos a la vez
         —ayuda.html, hilo.html, js/pruebas.js, node_modules/bcryptjs/umd/index.js
         y pregunta.html— mientras el repositorio los tenia enteros, y el usuario
         veia la pantalla EN BLANCO. La puerta corto con razon pero acusando del
         14/10, que es otra cosa: ahi se publico lo que no era, aca se publico lo
         correcto y el CDN lo sirve vacio. Como no se puede vaciar lo que sirve
         github.io, el senuelo hace lo inverso y equivale: deja el repositorio
         con el archivo VACIO. La puerta lo ve como «sirve 0 bytes de un lado y
         del otro hay contenido», que es la misma comparacion al reves, y tiene
         que nombrar ESTA clase y no la del 14/10. Si nombrara la otra, el
         mensaje mandaria a buscar un defecto nuestro que no existe.
         Y va con cabeza = la MISMA rama, a proposito: asi el push NO cambia
         ese archivo y la puerta no puede usar el pase de «este push lo
         repone». Ese pase vale SOLO para lo que el push cambia de verdad; si
         valiera para cualquier archivo seria la escapatoria del 09/12 otra
         vez, un «ya lo arreglo» que tapa todo. */
      const f = await archivoSano();
      const r = commitDeMentira([[f, Buffer.alloc(0)]]);
      return { rama: r, cabeza: r };
   }],

  ['el panel entero contestando 404',
   'un_archivo_subido_que_github_io_no_sirve', async () => {
      /* si manaña Pages se cae o cambia la URL, esto NO puede pasar en
         silencio diciendo "0 fallas" */
      return { rama: RAMA,
               url: 'https://ema-data-analytics.github.io/dissan-panel-que-no-existe/' };
   }],

  ['una rama que no existe: NO PUDO MEDIR tiene que cortar igual',
   'no medido no es limpio', async () => {
      return { rama: 'origin/rama-que-no-existe-senuelo' };
   }],

  ['un arbol sin un solo archivo servible',
   'no hay archivos servibles', async () => {
      /* todo borrado menos lo que Pages no sirve: si el control se quedara
         callado con cero archivos, diria "0 fallas" sin haber mirado nada */
      const todos = git(['ls-tree', '-r', '--name-only', RAMA]).split('\n')
                      .map(s => s.trim()).filter(Boolean);
      const borrar = todos
        .filter(f => /\.(html|js|mjs|css)$/.test(f))
        .filter(f => !/^(control|\.githooks|edge|docs)\//.test(f))
        .map(f => [f, null]);
      return { rama: commitDeMentira(borrar) };
   }],
];

/* =====================================================================
   LA CORRIDA
   ===================================================================== */
let ok = 0, mal = 0;

/* El bucle va adentro de una async: este archivo es CommonJS (usa require), asi
   que no puede llevar await en el nivel de arriba -- Node corta con
   ERR_AMBIGUOUS_MODULE_SYNTAX antes de ejecutar una sola linea. */
async function correrSenuelos(){
console.log('EL CONTROL DEL CONTROL DE LO PUBLICADO — cada senuelo tiene que CORTAR\n');

for (const [nombre, clase, plantar] of SENUELOS){
  let s;
  try { s = await plantar(); }
  catch (e){
    console.log('  NO PUDO PLANTARSE  ' + nombre + ' -> ' + e.message.slice(0, 120));
    mal++; continue;
  }
  const r = correr(s.rama, s.url, s.cabeza);
  const rot = '  ' + nombre.padEnd(56);
  if (r.codigo === 0){
    console.log('NO CORTO' + rot + '-> el control dijo 0 fallas. AGUJERO.');
    mal++;
  } else if (r.texto.includes(clase)){
    console.log('  OK  ' + rot + '-> ' + clase);
    ok++;
  } else {
    console.log('OTRA CLASE' + rot + '-> corto, pero no nombro "' + clase + '"');
    console.log(r.texto.split('\n').slice(0, 8).map(l => '        ' + l).join('\n'));
    mal++;
  }
}

/* ---- y origin/main contra el panel de VERDAD: no dispara nada -------- */
const rl = correr(RAMA, PANEL);
if (rl.codigo === 0){
  console.log('  OK  ' + 'origin/main contra el panel de verdad NO dispara'.padEnd(56)
            + '-> 0 fallas, como tiene que ser');
  ok++;
} else {
  console.log('FALSA FALLA  origin/main contra el panel de verdad disparo. O el');
  console.log('             panel esta desincronizado de verdad —y entonces esto');
  console.log('             no es falsa falla, es LA falla— o el control grita al');
  console.log('             aire, y la puerta que grita siempre se apaga.');
  console.log(rl.texto.split('\n').slice(0, 14).map(l => '    ' + l).join('\n'));
  mal++;
}

console.log('\n  ' + ok + ' de ' + (ok + mal) + '. '
          + (mal === 0 ? 'Las ' + SENUELOS.length + ' clases cortan y el limpio pasa.'
                       : 'HAY ' + mal + ' QUE NO SE PORTAN: el control no esta probado.'));
console.log('  midio: ' + SENUELOS.length + ' defectos plantados en commits de '
          + 'mentira hechos con plumbing (sin tocar el arbol, el indice ni ninguna '
          + 'rama) y en una URL que no sirve el panel, mas origin/main contra el '
          + 'panel de verdad: ' + ok + ' de ' + (ok + mal) + ' se portaron'
          + (mal === 0 ? ' (las ' + SENUELOS.length + ' clases cortan nombrando su '
             + 'clase, y el limpio no dispara)'
                       : ' — ' + mal + ' NO, el control no esta probado') + '.');
process.exit(mal === 0 ? 0 : 1);
}

correrSenuelos().catch(e => {
  console.log('EL ARNES REVENTO: ' + (e && e.message ? e.message : e));
  console.log('  Un arnes que no pudo correr NO es un arnes en verde.');
  process.exit(1);
});
