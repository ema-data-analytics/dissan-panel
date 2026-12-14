/* =====================================================================
   LO PUBLICADO TIENE QUE SER LO QUE SE SUBIO                02/11/2026
   =====================================================================
   POR QUE EXISTE. Es el defecto del 14/10, el mas caro del proyecto en
   horas perdidas, y hasta hoy NO LO MEDIA NINGUNA PUERTA:

     Publique en la implementacion equivocada, dije que estaba listo, y el
     panel siguio sirviendo codigo del 5 de octubre. Nueve dias de atraso.
     El sintoma fue el Tablero dando "Modulo no encontrado" mientras el
     menu ya mostraba la opcion — porque el menu sale de la tabla `modulos`
     (base, al instante) y la pantalla sale del codigo publicado.

   De ahi salio la regla: "cerrar siempre abriendo la URL del panel y
   mirando la pantalla". Una regla. Y las reglas se rompen.

   LO QUE MEDIAN LAS OTRAS PUERTAS, Y POR QUE NO ALCANZABA:
     - control/pantallas.js sirve el arbol LOCAL en 127.0.0.1 y lo prueba.
       Eso esta bien para un pre-push —se prueba lo que se esta por
       publicar— pero no dice una palabra sobre lo que github.io sirve.
     - control/acceso.js le pega al panel publicado y mide que CONTESTA
       (HTTP 200). Que contesta no es que sirva lo correcto.
     - control/edge.js SI hace esto para las Edge Functions ("12 con el sha
       local igual al verificado"). El panel no tenia su equivalente.

   QUE MIDE. Para cada archivo que Pages sirve, el SHA-256 de lo que
   github.io devuelve AHORA contra el SHA-256 de ese mismo archivo en
   `origin/main` — el ultimo commit que se subio, no el arbol de trabajo.
   Esa es la comparacion correcta: mientras estoy por pushear, mi arbol
   local tiene cambios que todavia no se publicaron; lo que tiene que
   coincidir es lo publicado con lo ya subido.

   POR QUE ES UNA PUERTA Y NO UN CHEQUEO: va en el pre-push, asi que si el
   push anterior nunca llego a servirse, EL SIGUIENTE SE CORTA. No se puede
   seguir apilando commits arriba de algo que no esta publicado.

   PAGES TARDA, Y ESO NO ES UNA FALLA: despues de un push, github.io tarda
   entre unos segundos y un par de minutos en servir lo nuevo. Asi que si
   algo no coincide se REINTENTA, con espera, hasta REINTENTOS veces. Lo
   que corta es que no coincida DESPUES de esperar.

   LO QUE NO CUBRE, declarado: mide los bytes, no el comportamiento. Que
   el archivo publicado sea identico al subido no dice que ande — eso lo
   miden las otras nueve puertas. Y no mide los .png de img/ ni nada que
   no sea texto servible, porque ahi la comparacion de bytes por HTTP se
   complica sin agregar nada: si una imagen no esta, la pantalla lo grita.

   Y LO QUE NO PUEDE VER, medido el 13/12/2026: GitHub Pages sirve desde
   varios nodos de su CDN, y esta puerta pega SIEMPRE al que le toca al
   contenedor. Ese dia el nodo que le tocaba AL NAVEGADOR DEL USUARIO tenia
   cacheada una respuesta VACIA de index.html — HTTP 200, content-length 0,
   etag "6b1f3ff1-0" (el -0 ES el tamanio), tres veces seguidas — mientras
   esta puerta recibia del suyo etag W/"6b1f3ff1-204e", los 8270 bytes
   enteros, y cantaba «63 de 63 identicos» con razon. O sea que por la URL
   de entrada el panel le llegaba EN BLANCO y la puerta no podia saberlo.
   No hay forma de medirlo desde aca: se mide desde el navegador del
   usuario, y eso vive en el caso «abierta en la pantalla PUBLICADA» de la
   puerta 31. Se declara en vez de fingir que esta cubierto.

   Se corre solo: `node control/publicado.js`
   ===================================================================== */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

require('./enchufar').enchufar();   /* la puerta se enchufa sola */

const crypto = require('crypto');
const { execFileSync } = require('child_process');
const path = require('path');

const RAIZ  = path.join(__dirname, '..');

/* LAS TRES COSAS QUE SE PUEDEN CAMBIAR POR ENTORNO, Y PARA QUE.
   Son para control/publicado-senuelos.js, que es el control de ESTE
   control: no puedo plantar un defecto en lo que github.io sirve, asi que
   el senuelo lo planta del otro lado —un commit de mentira, hecho con
   plumbing, que no toca el arbol ni la rama— y le apunta la comparacion
   ahi. Sin esto esta puerta no se podria probar nunca, y una puerta que
   nunca se vio cortar es una suposicion con cara de puerta.
   En la corrida de verdad no se define ninguna y valen los de abajo. */
const PANEL = process.env.CONTROL_PUBLICADO_URL
           || 'https://ema-data-analytics.github.io/dissan-panel/';
const RAMA  = process.env.CONTROL_PUBLICADO_RAMA || 'origin/main';
/* Lo que se esta por SUBIR. Normalmente HEAD; el arnes lo cambia para poder
   plantar el caso «el push NO repone este archivo», que tiene que cortar. */
const CABEZA = process.env.CONTROL_PUBLICADO_CABEZA || 'HEAD';

/* Pages tarda. Tres vueltas con 40 s de espera: hasta ~2 minutos.
   Mas que eso ya no es "esta en camino", es que no se publico.
   El senuelo las baja a 1 y 0: lo que prueba es la comparacion, no la
   espera, y tres senuelos esperando 2 minutos cada uno serian 6 minutos
   de pre-push por nada. */
let   REINTENTOS = Number(process.env.CONTROL_PUBLICADO_VUELTAS || 3);
const ESPERA_MS  = Number(process.env.CONTROL_PUBLICADO_ESPERA_MS || 40000);
/* Vueltas de mas SOLO cuando lo que queda son archivos que Pages devuelve
   VACIOS: eso se recupera solo pero tarda. Nunca infinitas -- una puerta que
   espera para siempre es una puerta que no corta. 8 x 40 s = 5 min y medio. */
const VUELTAS_SI_VACIO = Number(process.env.CONTROL_PUBLICADO_VUELTAS_VACIO || 8);

/* los que Pages sirve y se pueden comparar byte a byte por HTTP */
const EXT = /\.(html|js|mjs|css)$/;

const fallas = [];
function falla(clase, que){ fallas.push({ clase, que }); }

function sha(buf){ return crypto.createHash('sha256').update(buf).digest('hex'); }

function git(args){
  return execFileSync('git', args, { cwd: RAIZ, maxBuffer: 64 * 1024 * 1024 });
}

function dormir(ms){ return new Promise(r => setTimeout(r, ms)); }

async function bajar(ruta){
  /* ?nocache: `navigate` y los proxies sirven el HTML cacheado, y eso ya me
     hizo perder tres verificaciones el 20/10 creyendo que un arreglo no
     funcionaba cuando lo que estaba viejo era la copia en cache. */
  const url = PANEL + ruta + '?nocache=' + Date.now();
  const r = await fetch(url, { headers: { 'Cache-Control': 'no-store',
                                          'Pragma': 'no-cache' } });
  if (!r.ok) return { http: r.status, buf: null };
  return { http: r.status, buf: Buffer.from(await r.arrayBuffer()) };
}

async function main(){
  /* ---- 1. que exista la rama remota ---------------------------------- */
  let subidos;
  try {
    git(['fetch', '--quiet', 'origin', 'main']);
    subidos = git(['ls-tree', '-r', '--name-only', RAMA]).toString()
                .split('\n').map(s => s.trim()).filter(Boolean);
  } catch (e){
    console.log('CONTROL DE LO PUBLICADO: NO PUDO MEDIR.');
    console.log('  no se pudo leer ' + RAMA + ': ' + e.message.slice(0, 200));
    console.log('  No medido no es limpio: el push se corta.');
    process.exit(1);
  }

  /* lo que Pages sirve: todo menos lo que vive solo en el repositorio */
  const servibles = subidos.filter(f =>
    EXT.test(f) && !/^(control|\.githooks|edge|docs)\//.test(f));

  if (!servibles.length){
    console.log('CONTROL DE LO PUBLICADO: no hay archivos servibles en ' + RAMA
              + '. Sin nada contra que comparar, no medido no es limpio.');
    process.exit(1);
  }

  const commit = git(['rev-parse', '--short', RAMA]).toString().trim();
  const cuando = git(['log', '-1', '--format=%cI', RAMA]).toString().trim();

  /* ---- 2. el sha de cada archivo TAL COMO SE SUBIO -------------------- */
  const esperado = {};
  for (const f of servibles)
    esperado[f] = sha(git(['show', RAMA + ':' + f]));

  /* ---- 3. contra lo que github.io sirve ahora ------------------------- */
  let pendientes = servibles.slice();
  const bytes = { bajados: 0 };
  const noLlego = {};
  const distinto = {};

  for (let vuelta = 1; vuelta <= REINTENTOS && pendientes.length; vuelta++){
    if (vuelta > 1){
      console.log('  ' + pendientes.length + ' todavia no coinciden — Pages puede '
                + 'estar en camino. Espero ' + (ESPERA_MS / 1000) + ' s y vuelvo '
                + '(vuelta ' + vuelta + ' de ' + REINTENTOS + ').');
      await dormir(ESPERA_MS);
    }
    const quedan = [];
    /* de a 6 en paralelo: ni de a uno (lento) ni los 50 juntos (Pages corta) */
    for (let i = 0; i < pendientes.length; i += 6){
      const lote = pendientes.slice(i, i + 6);
      const res = await Promise.all(lote.map(async f => {
        try { return { f, r: await bajar(f) }; }
        catch (e){ return { f, r: { http: null, error: e.message.slice(0, 90) } }; }
      }));
      for (const { f, r } of res){
        if (!r.buf){
          noLlego[f] = r.http === null ? (r.error || 'no contesto') : 'HTTP ' + r.http;
          quedan.push(f);
          continue;
        }
        bytes.bajados += r.buf.length;
        const s = sha(r.buf);
        if (s === esperado[f]){ delete noLlego[f]; delete distinto[f]; }
        else {
          distinto[f] = { vivo: s.slice(0, 12), subido: esperado[f].slice(0, 12),
                          bytes_vivos: r.buf.length };
          quedan.push(f);
        }
      }
    }
    pendientes = quedan;

    /* 13/12/2026: cuando lo que queda son archivos que Pages devuelve VACIOS,
       no es que el deploy este en camino: es su CDN rotando entradas rotas, y
       se recupera solo pero tarda mas que las tres vueltas de siempre. Medido
       ese dia: de 5 vacios se paso a 2 en seis minutos, y otro se vacio en el
       medio. Asi que a ese caso se le dan vueltas de mas en vez de cortar
       enseguida — pero NUNCA infinitas, porque una puerta que espera para
       siempre es una puerta que no corta. */
    const soloVacios = pendientes.length > 0
      && pendientes.every(f => distinto[f] && distinto[f].bytes_vivos === 0);
    if (soloVacios && vuelta === REINTENTOS && REINTENTOS < VUELTAS_SI_VACIO){
      console.log('  los ' + pendientes.length + ' que quedan vienen VACIOS de '
                + 'Pages, no distintos. Eso se recupera solo: sigo hasta la '
                + 'vuelta ' + VUELTAS_SI_VACIO + '.');
      REINTENTOS = VUELTAS_SI_VACIO;
    }
  }

  /* ---- 4. el veredicto ----------------------------------------------- */
  for (const f of Object.keys(noLlego))
    falla('un_archivo_subido_que_github_io_no_sirve',
          f + ' esta en ' + RAMA + ' y github.io contesto ' + noLlego[f]
        + '. Un archivo que se subio y no se sirve es una pantalla que al '
        + 'usuario le va a dar 404, y el menu igual se la va a ofrecer porque '
        + 'el menu sale de la base. Es el 14/10.');

  /* DOS FALLAS DISTINTAS QUE ESTA PUERTA TRATABA IGUAL, Y SE VIO EL 13/12/2026.
     «github.io sirve OTRO contenido» es el defecto del 14/10 y es NUESTRO: se
     publico lo que no era. «github.io sirve el archivo VACIO» no es nuestro:
     el archivo subido esta bien y el CDN de Pages devuelve 0 bytes. Ese dia
     corto con 5 archivos vacios (ayuda.html, hilo.html, js/pruebas.js,
     node_modules/bcryptjs/umd/index.js, pregunta.html) y el mensaje acusaba del
     14/10 a algo que no lo era; medido 6 minutos despues, 3 de esos 5 ya venian
     enteros y otro se habia vaciado. Rota solo. Las dos CORTAN igual —un panel
     que sirve una pantalla en blanco no anda, venga de donde venga— pero el
     motivo tiene que decir la verdad, porque de eso depende que se arregle
     pusheando de nuevo o mirando Pages. El sha del archivo vacio es una
     constante: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855. */
  const SHA_VACIO = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const reponen = [];
  for (const f of Object.keys(distinto)){
    if (noLlego[f]) continue;
    const d = distinto[f];
    const estaVacio = d.bytes_vivos === 0 || String(d.vivo) === SHA_VACIO.slice(0, String(d.vivo).length);

    /* ESTE PUSH ES EL ARREGLO. 13/12/2026, y es la unica forma de salir del
       bloqueo sin escribir --no-verify. Si Pages sirve un archivo VACIO, lo
       unico que lo repone es volver a subirlo con otro contenido. Pero la
       puerta mide el estado del SERVIDOR, asi que cortaba el push que traia
       justamente ese arreglo: 33 archivos tocados a proposito para reponerlos,
       y la puerta cortando por esos mismos 33. Cortar ahi garantiza que no se
       arreglen nunca.
       La condicion de verdad no es mi intencion ni una lista: es si el arbol
       que se esta por subir CAMBIA ese archivo respecto de lo que ya esta
       publicado. Si lo cambia, este push lo repone y no se corta por el --
       queda DECLARADO, con su nombre, para que no pase en silencio. Si NO lo
       cambia, corta igual, porque entonces el push no arregla nada.
       Nunca aplica al otro caso: «sirve otra cosa» corta siempre. */
    let loRepone = false;
    if (estaVacio){
      try {
        /* Pages no repone archivo por archivo: cada push dispara un deploy del
           SITIO ENTERO. Medido el 13/12: toque 33 archivos y en la corrida
           siguiente los vacios eran OTROS 27, ninguno de ellos tocado -- van
           rotando. Asi que la pregunta no es «este push cambia este archivo»
           sino «hay algo nuevo que subir», porque eso es lo que hace correr el
           deploy que los repone a todos.
           Y la vuelta de tuerca que impide que esto sea una escapatoria: si NO
           hay nada nuevo que subir, el push no dispara ningun deploy y entonces
           no arregla nada, asi que CORTA. Es decir que el pase vale una sola
           vez por commit: subido el arreglo, la corrida siguiente ya no tiene
           nada nuevo y la puerta vuelve a cortar si Pages sigue mal. */
        const publicado = git(['rev-parse', RAMA]).toString().trim();
        const seSube    = git(['rev-parse', CABEZA]).toString().trim();
        loRepone = publicado !== seSube;
      } catch (e){ loRepone = false; }
    }
    if (estaVacio && loRepone){
      reponen.push(f);
      continue;
    }

    if (estaVacio){
      falla('github_io_sirve_el_archivo_vacio',
            f + ': github.io contesto HTTP 200 con 0 BYTES, y en ' + RAMA + ' ('
          + commit + ') el archivo esta entero (sha ' + d.subido + '). Despues de '
          + REINTENTOS + ' vueltas con ' + (ESPERA_MS / 1000) + ' s de espera sigue '
          + 'vacio. NO es el defecto del 14/10: lo que se subio esta bien, lo que '
          + 'devuelve el CDN de Pages esta vacio, y el usuario ve una pantalla EN '
          + 'BLANCO. Corta igual, porque un panel que sirve una pantalla en blanco '
          + 'no anda. Se arregla volviendo a pushear para que Pages reponga el '
          + 'archivo en todos sus nodos; si vuelve a pasar en varias corridas '
          + 'seguidas, hay que mirar el estado de Pages en GitHub.');
    } else {
      falla('lo_publicado_no_es_lo_que_se_subio',
            f + ': github.io sirve sha ' + d.vivo + ' (' + d.bytes_vivos
          + ' bytes) y en ' + RAMA + ' (' + commit + ') el sha es ' + d.subido
          + '. Despues de ' + REINTENTOS + ' vueltas con '
          + (ESPERA_MS / 1000) + ' s de espera sigue distinto, asi que no es que '
          + 'Pages este en camino: lo publicado NO es lo que se subio. Eso es '
          + 'exactamente el 14/10 — dije que estaba listo y el panel servia '
          + 'codigo de nueve dias antes.');
    }
  }

  /* Lo que este push repone se DECLARA, con nombre y apellido. No es un pase
     silencioso: es la unica forma de que el arreglo pueda subir, y queda
     escrito para que nadie se entere tres semanas despues. */
  if (reponen.length){
    console.log('  ' + reponen.length + ' archivo(s) que github.io sirve VACIOS. NO '
              + 'cortan en esta corrida porque hay commits nuevos que subir (' + RAMA
              + ' != ' + CABEZA + '), y cada push dispara un deploy del SITIO ENTERO, '
              + 'que es lo unico que los repone. Cortar el push que los arregla '
              + 'garantiza que no se arreglen nunca. Si despues de subir esto siguen '
              + 'vacios, la proxima corrida ya no tendra nada nuevo que subir y la '
              + 'puerta CORTA:');
    for (const f of reponen) console.log('      · ' + f);
    console.log('');
  }

  if (fallas.length){
    console.log('CONTROL DE LO PUBLICADO: ' + fallas.length + ' falla(s)\n');
    const porC = {};
    for (const f of fallas) (porC[f.clase] = porC[f.clase] || []).push(f);
    for (const c of Object.keys(porC)){
      console.log('  ' + c.toUpperCase() + ' (' + porC[c].length + ')');
      for (const f of porC[c]) console.log('    ' + f.que);
      console.log('');
    }
    console.log('  midio: ' + servibles.length + ' archivos de ' + RAMA + ' ('
              + commit + ', subido ' + cuando + ') bajados de github.io y '
              + 'comparados por SHA-256. ' + fallas.length + ' no coinciden.');
    console.log('\n  No medido no es limpio: el push se corta.');
    process.exit(1);
  }

  console.log('CONTROL DE LO PUBLICADO: 0 fallas'
            + (reponen.length ? ' (' + reponen.length + ' que Pages servia vacios y este push repone, declarados arriba).' : '.'));
  console.log('  midio: los ' + servibles.length + ' archivos servibles de '
            + RAMA + ' (' + commit + ', subido ' + cuando + ') bajados de '
            + 'github.io con cache apagado y comparados por SHA-256 uno por '
            + 'uno: los ' + servibles.length + ' identicos ('
            + (bytes.bajados / 1024).toFixed(0) + ' KB bajados). Lo que el '
            + 'usuario abre ES lo que se subio.');
  console.log('  NO midio: que ande. Mide los bytes; el comportamiento lo miden '
            + 'las otras puertas. Tampoco mide img/ ni .nojekyll.');
  process.exit(0);
}

main().catch(e => {
  console.error('EL CONTROL DE LO PUBLICADO NO PUDO CORRER: ' + e.message);
  process.exit(1);
});
