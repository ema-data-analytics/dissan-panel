/* =====================================================================
   CONTROL DE LAS PANTALLAS — corre antes de cada push      28/10/2026
   =====================================================================
   POR QUE EXISTE. Los defectos de pantalla que mas repeti son de clases
   que ya estaban escritas en las notas del proyecto, y una regla escrita
   no frena nada. Esto las convierte en una corrida que FALLA:

     1. CONTRASTE. El 28/10 subi una pantalla con tarjetas claras dentro
        de un panel oscuro: los titulos daban 1,19 a 1 y no se leian.
        Mis controles median errores y scroll, ninguno media SI SE VE.
     2. ERRORES DE CONSOLA y archivos 404.
     3. SCROLL HORIZONTAL DE PAGINA a 386 px. Una tabla tiene que
        deslizarse adentro de su caja, no mover la pagina.
     4. LA PANTALLA ESCRIBIO ALGO. El 21/10 a pintar() le faltaba la
        ultima linea, la que escribe el cuerpo: salia el reloj y debajo
        nada, SIN un error en la consola.
     5. EL ?v= AL DIA. El 20/10 perdi tres verificaciones creyendo que
        una regla no funcionaba, y lo que pasaba era que el navegador
        servia la hoja vieja. Si un css o un js cambio en el ultimo
        commit, todos los HTML que lo usan tienen que apuntar al ?v=
        nuevo.

     6. FILAS QUE NO SE PUEDEN ALCANZAR. El 28/10 la grilla pintaba 30
        filas y escondia el resto: con un mes filtrado se veia SOLO EL
        ULTIMO DIA y no habia forma de llegar al renglon 31. No alcanza
        con que exista un control: se aprieta «ultima» y se exige que el
        ULTIMO renglon se vea. Y se comprueba que el Excel siga bajando
        TODAS las filas y no la pagina de arriba.
     7. BOTONES QUE NO HACEN NADA. Se aprieta cada boton visible y se
        exige que cambie algo: el contenido, un campo o el foco. Un boton
        que no se puede apretar porque algo lo tapa tambien falla: es el
        golpe del 20/10, donde apretaba el vacio y la pantalla mostraba
        las cifras sin filtrar.

   EL CONTROL DICE QUE MIDIO, no solo que paso. "0 fallas" es tambien lo
   que imprime un control que no llego a mirar nada.

   Se corre con:  node control/pantallas.js
   Devuelve 0 si pasa todo, 1 si algo falla. El hook de pre-push lo usa.
   ===================================================================== */

const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const PUERTO = 8211;
const MINIMO_CONTRASTE = 3.0;
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

/* el juguete: supabase-js de mentira, para que las pantallas pinten sin base */
const JUGUETE = path.join(__dirname, 'supabase-de-juguete.js');

/* el arnes: con CONTROL_PLANTAR=sin_barra se le planta a esta puerta el
   defecto que tiene que agarrar, sirviendo un js/filas.js sin la barra de
   paginado. No toca el archivo del repositorio: intercepta el pedido. */
const PLANTAR = process.env.CONTROL_PLANTAR || '';

const fallas = [];
/* lo que el control MIDIO. Sin esto, "0 fallas" tambien es lo que
   imprime un control que no llego a mirar nada. */
const medido = { grillas:0, paginas:0, botones:0, descargas:0, paginados:0, avisos:0,
                 conAviso:0, sinAviso:0 };
function falla(pantalla, clase, que){ fallas.push({ pantalla, clase, que }); }

/* --------------------------------------------------------------- */
/* 5. el ?v= al dia: se mira con git, no hace falta navegador       */
/* --------------------------------------------------------------- */
function controlarVersiones(){
  let cambiados = [];
  try {
    cambiados = execSync('git diff --name-only HEAD~1 HEAD', { cwd: RAIZ })
      .toString().split('\n').filter(f => /\.(css|js)$/.test(f));
  } catch (e) { return; }   /* sin historia todavia: no se controla */
  for (const f of cambiados){
    /* LA RUTA, NO EL NOMBRE SUELTO.                              11/12/2026
       Esto comparaba con `path.basename(f)` y `.includes(...)`, o sea un
       PEDAZO DE TEXTO. Al agregar `js/base.js` salio una falla falsa en las
       20 pantallas: todas cargan `supabase.js` desde el CDN, y esa cadena
       TERMINA en «base.js». Asi que el control creia que las 20 usaban mi
       archivo, veia una sola con ?v= y cantaba «versiones distintas».
       Es la misma familia que «contROL contiene rol», encontrada el mismo dia
       en api_control_rotulos. La ruta `js/base.js` es lo que el HTML escribe
       de verdad y no la contiene ninguna URL de CDN. */
    const ruta = f.replace(/\\/g, '/');
    const usan = fs.readdirSync(RAIZ).filter(x => x.endsWith('.html'))
      .filter(x => fs.readFileSync(path.join(RAIZ, x), 'utf8').includes(ruta));
    /* todos los que lo usan tienen que traer el MISMO ?v= */
    const versiones = new Set();
    for (const h of usan){
      const m = fs.readFileSync(path.join(RAIZ, h), 'utf8')
        .match(new RegExp(ruta.replace(/[.]/g, '\\.') + '\\?v=(\\d+)'));
      versiones.add(m ? m[1] : 'SIN ?v=');
    }
    if (versiones.size > 1){
      falla('(varias)', 'version_desalineada',
        ruta + ' cambio y los ' + usan.length + ' HTML que lo usan apuntan a ' +
        'versiones distintas: ' + [...versiones].join(', ') +
        '. El navegador va a servir la hoja vieja.');
    }
  }
}

/* --------------------------------------------------------------- */
/* el control de contraste, adentro del navegador                   */
/* --------------------------------------------------------------- */
const MEDIR_CONTRASTE = function(minimo){
  function aRgb(c){
    const m = String(c).match(/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/);
    return m ? { r:+m[1], g:+m[2], b:+m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  }
  function lum(c){
    const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(c.r) + 0.7152*f(c.g) + 0.0722*f(c.b);
  }
  function sobre(frente, fondo){
    const a = frente.a;
    return { r: frente.r*a + fondo.r*(1-a), g: frente.g*a + fondo.g*(1-a),
             b: frente.b*a + fondo.b*(1-a), a: 1 };
  }
  /* el fondo EFECTIVO: se sube por los padres hasta encontrar uno opaco,
     componiendo los translucidos en el camino. Mirar solo el propio no
     sirve: casi todos son transparentes. */
  function fondoDe(el){
    let capas = [], n = el;
    while (n && n !== document.documentElement){
      const c = aRgb(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0){ capas.push(c); if (c.a === 1) break; }
      n = n.parentElement;
    }
    let base = { r:255, g:255, b:255, a:1 };
    const ultima = capas[capas.length - 1];
    if (ultima && ultima.a === 1){ base = ultima; capas.pop(); }
    for (let i = capas.length - 1; i >= 0; i--) base = sobre(capas[i], base);
    return base;
  }

  const malos = [];
  const vistos = new Set();
  document.querySelectorAll('#contenido *').forEach(el => {
    if (el.children.length && el.childNodes.length === el.children.length) return; /* sin texto propio */
    const t = (el.textContent || '').trim();
    if (!t) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const col = aRgb(cs.color); if (!col) return;
    const fondo = fondoDe(el);
    const frente = col.a < 1 ? sobre(col, fondo) : col;
    const l1 = lum(frente), l2 = lum(fondo);
    const ratio = (Math.max(l1,l2) + 0.05) / (Math.min(l1,l2) + 0.05);
    if (ratio < minimo){
      const clave = cs.color + '|' + el.className;
      if (vistos.has(clave)) return;
      vistos.add(clave);
      malos.push({ texto: t.slice(0, 48), color: cs.color,
                   fondo: 'rgb(' + Math.round(fondo.r) + ',' + Math.round(fondo.g) + ',' +
                          Math.round(fondo.b) + ')',
                   clase: el.className || el.tagName.toLowerCase(),
                   ratio: Math.round(ratio * 100) / 100 });
    }
  });
  return malos;
};

/* --------------------------------------------------------------- */
async function main(){
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]);
    if (u.endsWith('/')) u += 'index.html';
    const f = path.join(RAIZ, u);
    fs.readFile(f, (e, d) => {
      if (e){ r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
      r.end(d);
    });
  });
  await new Promise(ok => srv.listen(PUERTO, ok));

  controlarVersiones();

  /* LA PUERTA SE ENCHUFA SOLA.                                 31/10/2026
     El pre-push existia desde el 28/10 y NUNCA CORRIO: `core.hooksPath`
     es configuracion local del clon, no se versiona, y este contenedor se
     rehace en cada sesion. O sea que la puerta se desarmaba sola todos los
     dias y nadie se enteraba. Por eso el 31/10, con el control ya escrito,
     entregue seis defectos que este mismo control frena.
     Cada corrida del control repara la puerta, y lo dice. */
  try {
    const actual = require('child_process')
      .execSync('git config core.hooksPath || true', { cwd: __dirname + '/..' })
      .toString().trim();
    if (actual !== '.githooks') {
      require('child_process')
        .execSync('git config core.hooksPath .githooks', { cwd: __dirname + '/..' });
      console.log('AVISO: el pre-push estaba DESENCHUFADO (core.hooksPath = "' +
                  (actual || 'sin configurar') + '"). Lo enchufe: .githooks\n');
    }
  } catch (e) { console.log('AVISO: no pude revisar el pre-push: ' + e.message + '\n'); }

  /* Para el arnes del control: CONTROL_PANTALLAS_SOLO limita a una pantalla,
     asi plantar un senuelo y ver si corta tarda segundos en vez de minutos.
     Sin la variable corre las 15, que es como va en el pre-push. */
  const soloUna = process.env.CONTROL_PANTALLAS_SOLO || '';
  const pantallas = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html'))
    .filter(f => !soloUna || f === soloUna).sort();
  const b = await chromium.launch();

  for (const p of pantallas){
    for (const [rot, ancho, alto] of [['escritorio',1500,950], ['telefono',386,760]]){
      const ctx = await b.newContext({ viewport:{ width:ancho, height:alto } });
      const pg = await ctx.newPage();
      const errores = [], f404 = [];
      pg.on('pageerror', e => errores.push(String(e.message)));
      pg.on('response', r => { if (r.status() === 404) f404.push(r.url().split(String(PUERTO))[1]); });
      /* EL JUGUETE TIENE QUE GANARLE AL CDN.                      31/10/2026
         Defecto mio, encontrado la primera vez que este control corrio de
         verdad: el juguete hace `window.supabase = {...}` en addInitScript,
         y despues la pantalla carga supabase-js del CDN, que LO PISA. La
         pantalla terminaba hablando con la base real, donde la funcion de
         prueba no existe, y el control daba 30 fallas FALSAS en las 15
         pantallas. Un control que grita por lo que no importa entrena a
         ignorarlo, que es el peor estado posible.
         Se corta el pedido al CDN: el juguete queda solo en la cancha. */
      await pg.route('**/supabase-js@*/**', r => r.fulfill({
        status: 200, contentType: 'application/javascript',
        body: '/* supabase-js real cortado por el control: manda el juguete */'
      }));
      if (fs.existsSync(JUGUETE)) await pg.addInitScript({ path: JUGUETE });

      /* EL ARNES DE «FILAS INALCANZABLES».                       14/11/2026
         Hoy este control canto 12 veces sobre dos pantallas que SI tienen
         paginado: buscaba la barra con una lista de clases escrita a mano y
         `.sd-caja` no estaba. Lo arregle, dejo de gritar... y ahi esta la
         trampa: una puerta que deja de gritar puede estar ARREGLADA o
         CIEGA, y las dos se ven igual desde afuera. Es textual lo del 12/11
         con la identidad mal emparejada: probar solo que dejo de sonar es
         apagar la alarma y entregarla rota.
         Asi que con CONTROL_PLANTAR=sin_barra se sirve un js/filas.js al que
         se le saco la barra -las filas se siguen tapando con hidden, pero no
         queda ningun control para llegar a ellas: EXACTAMENTE el defecto que
         esta puerta tiene que agarrar- y al final se exige que haya gritado.
         El archivo del repositorio no se toca: se intercepta el pedido. */
      /* EL ARNES `promete_excel` NO VIVE ACA, Y ESO SE MIDIO.    16/11/2026
         Se planto y la puerta NO canto, y tenia razon: en las 17 pantallas
         del juguete las 16 grillas paginadas tienen botones, asi que la
         condicion «aviso visible Y sin botones» no puede darse. El unico caso
         real es la grilla de Listas, y para que exista hay que soltar un
         archivo. El arnes de verdad vive en control/listas.js, donde si hay
         caso. Aca el control se queda para el futuro, pero DECLARA cuando no
         se ejercito en vez de cantar un pase. */
      if (PLANTAR === 'sin_barra'){
        await pg.route('**/js/filas.js*', async r => {
          let cuerpo = fs.readFileSync(path.join(RAIZ, 'js', 'filas.js'), 'utf8');
          const antes = cuerpo;
          cuerpo = cuerpo
            .replace('envoltorio.parentNode.insertBefore(barra, envoltorio.nextSibling);',
                     '/* ARNES: barra no insertada */;')
            .replace('envoltorio.parentNode.appendChild(barra);',
                     '/* ARNES: barra no insertada */;');
          if (cuerpo === antes)
            throw new Error('EL ARNES NO PUDO PLANTAR EL DEFECTO (' + PLANTAR + '): no '
                          + 'encontro donde tocar js/filas.js. Un arnes que no planta nada '
                          + 'da verde sin haber probado.');
          r.fulfill({ status:200, contentType:'application/javascript', body: cuerpo });
        });
      }

      await pg.goto('http://127.0.0.1:' + PUERTO + '/' + p + '?f=' + Date.now(),
                    { waitUntil: 'load' });
      await pg.waitForTimeout(2200);

      const quien = p + ' · ' + rot;
      for (const e of errores) falla(quien, 'error_de_consola', e.slice(0, 160));
      for (const f of new Set(f404)) falla(quien, 'archivo_404', f);

      const r = await pg.evaluate(([min, medir]) => {
        const fn = new Function('return ' + medir)();
        /* misma regla que bajarSoloCartel() de js/bajar.js: una tabla cuyas
           filas son todas una celda sola con colspan es un cartel, no una
           grilla. Se repite aca porque esto corre ADENTRO de la pagina y no
           puede importar el archivo; si alguna vez cambia alla, el senuelo
           del archivo lo agarra. */
        const soloCartel = (t) => {
          const ths = t.querySelectorAll('thead th').length;
          const trs = t.querySelectorAll('tbody tr');
          if (!trs.length) return true;
          for (const tr of trs){
            if (tr.children.length !== 1) return false;
            const span = parseInt(tr.children[0].getAttribute('colspan') || '1', 10);
            if (!(span > 1 || (ths && span >= ths))) return false;
          }
          return true;
        };
        const c = document.getElementById('contenido');
        return {
          escribio: !!(c && c.innerText.replace(/\s+/g,'').length > 40),
          scrollPagina: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          /* UNA LISTA A MANO SE QUEDA CORTA SIN AVISAR.         02/11/2026
             Aca habia escrita una lista de envoltorios
             ('.vi-tb-caja,.db-tb-caja,.rt-tb,.marco'). La tabla de Usuarios
             vive en `.seg-tabla-wrap`, que no estaba, asi que el control
             buscaba la barra en el lugar equivocado y la daba por faltante.
             Ahora usa LA MISMA REGLA que bajar.js —el padre cuyo nombre de
             clase diga caja, wrap o tb— en vez de una lista paralela. Dos
             listas que tienen que decir lo mismo se desincronizan y nadie se
             entera: es el defecto del rotulo del 31/10.
             Y las tablas que son solo un cartel ("No se encontraron
             usuarios") NO cuentan: ahi bajar.js no pone barra a proposito,
             porque un boton que no puede funcionar nunca es peor que no
             tenerlo. */
          grillas: [...document.querySelectorAll('#contenido table')]
            .filter(t => !soloCartel(t)).length,
          grillasSinBajar: [...document.querySelectorAll('#contenido table')]
            .filter(t => !soloCartel(t))
            .filter(t => { const p = t.parentElement;
                           const caja = (p && p.id !== 'contenido'
                                         && /caja|wrap|tb/.test(p.className || '')) ? p : t;
                           const prev = caja.previousElementSibling;
                           return !(prev && /\bbajar-barra\b/.test(prev.className || '')); }).length,
          contraste: fn(min)
        };
      }, [MINIMO_CONTRASTE, MEDIR_CONTRASTE.toString()]);

      if (!r.escribio) falla(quien, 'pantalla_muda',
        'La pantalla cargo sin error pero #contenido quedo vacio: un pintar() que corre y no escribe.');
      if (r.scrollPagina > 0) falla(quien, 'scroll_de_pagina',
        r.scrollPagina + ' px. Una tabla tiene que deslizarse adentro de su caja.');
      if (r.grillas > 0 && r.grillasSinBajar > 0) falla(quien, 'grilla_sin_bajar',
        r.grillasSinBajar + ' de ' + r.grillas + ' grillas sin los botones de Excel y PDF.');
      for (const m of r.contraste) falla(quien, 'contraste_bajo',
        '"' + m.texto + '" · ' + m.color + ' sobre ' + m.fondo + ' = ' + m.ratio +
        ' a 1 (minimo ' + MINIMO_CONTRASTE + ') · .' + m.clase);

      /* ---- 7 bis. EL AVISO DEL MENU SE TIENE QUE PODER LEER ----
         Un modulo que se ve y no se abre tiene que decir POR QUE al pasar
         el mouse. Y decirlo no alcanza: tiene que quedar LEGIBLE.
         El 02/11, en el panel publicado, el cartel salia con el texto
         correcto y se leia el pie con el usuario POR ATRAS: el renglon se
         atenuaba con `opacity:.6`, y esa opacidad la hereda todo lo que
         tiene adentro, el cartel incluido (y ademas le crea un contexto de
         apilado propio, que le anula el z-index). Un aviso transparente es
         un aviso a medias.
         SOLO EN ESCRITORIO, y es a proposito: en el telefono no hay mouse,
         asi que no hay "pasar el mouse" que medir. Ahi el mismo texto se lo
         escribe el portero en la pantalla cuando intentan entrar, que es lo
         que mide el control del alcance. */
      if (rot === 'escritorio'){
        const abierto = await pg.evaluate(() => {
          if (!document.getElementById('menuLateral')) return { hay:false };
          let ramas = 0;
          document.querySelectorAll('#menuLateral .menu-cabeza').forEach(c => {
            const r = c.nextElementSibling;
            if (r && r.classList.contains('menu-rama') && r.hasAttribute('hidden')){
              c.click(); ramas++;
            }
          });
          return { hay:true, ramas };
        });
        if (!abierto.hay) falla(quien, 'sin_menu', 'La pantalla cargo sin #menuLateral.');
        /* El texto del cartel sale de `attr(data-aviso)`, asi que compararlo
           contra ese mismo atributo es compararlo consigo mismo: no puede
           fallar nunca, y un control que no puede fallar no controla nada.
           Se compara contra lo que DEVOLVIO la base para ese modulo. */
        const deLaBaseMapa = await pg.evaluate(async () => {
          if (typeof rpcTodo !== 'function') return null;
          try {
            const r = await rpcTodo('api_mis_modulos_v4', {});
            const m = {};
            for (const x of (r.data || [])) if (x.aviso) m[x.nombre] = x.aviso;
            return m;
          } catch (e) { return null; }
        });
        const deLaBase = (nombre, siNoHay) => {
          if (!deLaBaseMapa) return siNoHay;
          const limpio = nombre.replace(/\s*·\s*sin acceso\s*$/, '');
          return (limpio in deLaBaseMapa) ? deLaBaseMapa[limpio] : siNoHay;
        };
        await pg.waitForTimeout(150);
        const apagados = abierto.hay ? await pg.$$('#menuLateral .menu-apagado') : [];
        for (const sp of apagados){
          if (!(await sp.isVisible())){
            falla(quien, 'apagado_que_no_se_ve',
              'Un renglon apagado del menu sigue invisible con todas las ramas abiertas.');
            continue;
          }
          const antes = await sp.evaluate(e => ({
            aviso: e.getAttribute('data-aviso') || '',
            nombre: (e.textContent || '').trim().replace(/\s+/g, ' '),
            opRenglon: getComputedStyle(e).opacity,
            vis: getComputedStyle(e, '::after').visibility,
            anchoPagina: document.documentElement.scrollWidth
          }));
          if (!antes.aviso){
            falla(quien, 'apagado_sin_aviso',
              '"' + antes.nombre + '" no se puede abrir y no dice por que.');
            continue;
          }
          if (antes.vis !== 'hidden')
            falla(quien, 'aviso_siempre_a_la_vista',
              '"' + antes.nombre + '": el cartel se ve sin pasar el mouse.');
          if (antes.opRenglon !== '1')
            falla(quien, 'aviso_transparente',
              '"' + antes.nombre + '": el renglon tiene opacity ' + antes.opRenglon +
              ', que la hereda el cartel y deja ver lo de atras. Se atenua con el color.');
          await sp.hover();
          /* el cartel entra con una transicion de .12s: leerlo en el mismo
             instante del hover es leer el estado anterior. */
          await pg.waitForTimeout(300);
          const con = await sp.evaluate(e => {
            const c = getComputedStyle(e, '::after');
            const cajon = document.getElementById('sidebar') || e.offsetParent || document.body;
            return { vis:c.visibility, op:c.opacity, texto:c.content,
                     bg:c.backgroundColor, anchoPagina:document.documentElement.scrollWidth,
                     anchoCajon:cajon.scrollWidth, visibleCajon:cajon.clientWidth };
          });
          if (con.vis !== 'visible' || con.op !== '1')
            falla(quien, 'aviso_que_no_aparece',
              '"' + antes.nombre + '": con el mouse encima el cartel sigue en ' +
              con.vis + ' / opacidad ' + con.op + '.');
          else if (con.texto.replace(/^"|"$/g, '') !== deLaBase(antes.nombre, antes.aviso))
            falla(quien, 'aviso_con_otro_texto',
              '"' + antes.nombre + '": el cartel dice ' + con.texto +
              ' y la base dice "' + deLaBase(antes.nombre, antes.aviso) + '".');
          else if (/rgba\([^)]*,\s*0?\.\d+\s*\)/.test(con.bg))
            falla(quien, 'aviso_transparente',
              '"' + antes.nombre + '": el fondo del cartel es ' + con.bg +
              ', se lee lo de atras.');
          else if (con.anchoCajon > con.visibleCajon)
            falla(quien, 'aviso_recortado',
              '"' + antes.nombre + '": el cartel mide ' + con.anchoCajon +
              ' px dentro de un menu de ' + con.visibleCajon +
              ' px, asi que se lee cortado.');
          else if (con.anchoPagina > antes.anchoPagina)
            falla(quien, 'aviso_que_empuja_la_pagina',
              '"' + antes.nombre + '": el cartel ensancho la pagina de ' +
              antes.anchoPagina + ' a ' + con.anchoPagina + ' px.');
          else medido.avisos++;
        }
        await pg.mouse.move(5, 5);
      }

      /* ---- 8. EL TOPE DEL SERVIDOR ----
         El "Max rows" de la API de Supabase viene en 1.000 y recorta
         CUALQUIER consulta que devuelva filas, sin error y sin aviso. De
         las 43 consultas del panel, 31 devuelven filas. Lo encontro
         DISSAN: pidio 2026 entero en Ventas y en pantalla faltaba ENERO,
         porque de 5.108 renglones llegaban 1.000.
         El juguete corta en 1.000 igual que el servidor y tiene 5.108
         filas guardadas: si el puente `rpcTodo` no pagina, esto da 1.000
         y falla. Es el control que no existia. */
      const puente = await pg.evaluate(() => {
        if (typeof rpcTodo !== 'function') return { hay:false };
        return rpcTodo('__prueba_tope__').then(r => ({
          hay:true, filas:(r.data||[]).length, paginas:r.paginas, paso:r.paso, freno:r.freno
        })).catch(e => ({ hay:true, error:String(e.message || e) }));
      });
      if (!puente.hay) falla(quien, 'sin_puente_de_paginas',
        'La pantalla no tiene rpcTodo: cualquier consulta de mas de 1.000 filas le llega recortada.');
      else if (puente.error) falla(quien, 'puente_de_paginas_roto', puente.error.slice(0,140));
      else if (puente.filas !== 5108) falla(quien, 'tope_del_servidor',
        'El puente trajo ' + puente.filas + ' de 5.108 filas (paso ' + puente.paso +
        ', ' + puente.paginas + ' paginas): el tope del servidor esta recortando.');
      else medido.paginados++;

      /* ---- 6. FILAS QUE NO SE PUEDEN ALCANZAR ----
         Una grilla que tiene 72 renglones y muestra 30 TIENE que tener un
         control que lleve al 72. No alcanza con que el control exista: se
         aprieta «ultima» y se exige que el ULTIMO renglon se vea. */
      const controlarGrillas = async () => {
      const grillas = await pg.evaluate(() => {
        const ts = [...document.querySelectorAll('#contenido table')];
        return ts.map((t, i) => {
          t.dataset.ctrl = i;
          /* LA BARRA SE BUSCA SUBIENDO, NO CON UNA LISTA DE CLASES. 14/11/2026
             Aca habia escrito a mano `.vi-tb-caja,.db-tb-caja,.rt-tb,.marco`.
             Los subdiarios envuelven la tabla en `.sd-caja`, que no estaba en
             esa lista, asi que esta puerta no encontraba el paginado y canto
             12 veces "no hay ningun control para llegar al resto" sobre dos
             pantallas que SI lo tienen -medido en el panel publicado con la
             sesion del usuario: 30 visibles, 259 con hidden, y la `fl-barra`
             ahi puesta-.
             Es la lista fija de calidades del 14/10 otra vez: una lista
             escrita a mano se queda corta sin avisar, y la pantalla nueva de
             manana nace sin el control. La regla que la reemplaza no nombra
             ninguna clase de envoltorio: se sube desde la tabla y se mira el
             hermano siguiente de cada nivel, hasta el contenedor. Si manana
             alguien envuelve la tabla en otra cosa, esto la sigue
             encontrando. */
          let sig = null, nodo = t;
          for (let v = 0; v < 5 && nodo && nodo.id !== 'contenido'; v++){
            const h = nodo.nextElementSibling;
            if (h && /fl-barra/.test(h.className || '')){ sig = h; break; }
            nodo = nodo.parentElement;
          }
          if (sig) sig.dataset.ctrl = i;
          const trs = [...t.querySelectorAll('tbody tr')];
          const datos = trs.filter(tr => !/tot\b|\btot/.test(tr.className || '') &&
                                         !(tr.children.length === 1 && trs.length > 1));
          /* EL PIE NO PUEDE PROMETER UN EXCEL QUE NO ESTA.       16/11/2026
             «el Excel y el PDF bajan las N, no esta pagina» se escribia
             SIEMPRE que habia paginado. En Listas la grilla del archivo para
             Tango lleva data-bajar="1" desde el 27/10 —para que el bajador
             generico no le ponga su barra— asi que el pie prometia dos botones
             que ahi nunca existieron, y el usuario los busco. Ahora se mide:
             el aviso visible tiene que ir de la mano de la barra de botones. */
          let caja = t.parentElement;
          const env = (caja && caja.id !== 'contenido'
                       && /caja|wrap|tb/.test(caja.className || '')) ? caja : t;
          const ant = env.previousElementSibling;
          const baj = sig ? sig.querySelector('.fl-baj') : null;
          return {
            i, total: datos.length,
            visibles: datos.filter(tr => tr.offsetParent !== null).length,
            paginado: !!(sig && /fl-barra/.test(sig.className || '')),
            promete_excel: !!(baj && !baj.hasAttribute('hidden')),
            tiene_botones: !!(ant && /bajar-barra/.test(ant.className || '')),
            titulo: (t.querySelector('thead th') || {}).textContent || ('tabla ' + (i + 1))
          };
        });
      });
      for (const g of grillas){
        if (g.paginado){
          if (g.promete_excel) medido.conAviso++; else medido.sinAviso++;
        }
        if (g.promete_excel && !g.tiene_botones){
          falla(p, 'el_pie_promete_un_excel_que_no_esta',
                '«' + String(g.titulo).trim().slice(0, 24) + '…» dice «el Excel y el PDF '
              + 'bajan las ' + g.total + '» y esa grilla NO tiene botones de bajar');
        }
        if (g.visibles >= g.total) continue;
        const que = '«' + String(g.titulo).trim().slice(0, 24) + '…» muestra ' + g.visibles +
                    ' de ' + g.total + ' renglones';
        if (!g.paginado){
          falla(quien, 'filas_inalcanzables',
            que + ' y NO hay ningun control para llegar al resto. Esconder sin salida es recortar.');
          continue;
        }
        await pg.click('.fl-barra[data-ctrl="' + g.i + '"] [data-ir="u"]').catch(() => {});
        await pg.waitForTimeout(150);
        const llego = await pg.evaluate((i) => {
          const t = document.querySelector('#contenido table[data-ctrl="' + i + '"]');
          const trs = [...t.querySelectorAll('tbody tr')]
            .filter(tr => !/tot\b|\btot/.test(tr.className || ''));
          const ult = trs[trs.length - 1];
          return !!(ult && ult.offsetParent !== null);
        }, g.i);
        if (!llego) falla(quien, 'filas_inalcanzables',
          que + ' y apretando «ultima» el ultimo renglon SIGUE sin verse.');
        else { medido.grillas++; medido.paginas += Math.ceil(g.total / Math.max(1, g.visibles)); }

        /* 6b. Y QUE EL ARCHIVO SIGA BAJANDO TODO.
           Esta es LA trampa del paginado: si alguna vez se deja de pintar
           las filas de las otras paginas, el Excel y el PDF bajarian solo
           la pagina de arriba y dirian que son todas. Es el recorte
           informado como total, que ya aparecio dos veces este mes. Asi
           que se le pregunta al mismo lector que arma el archivo. */
        const bajan = await pg.evaluate((i) => {
          if (typeof bajarLeerTabla !== 'function') return -1;
          const t = document.querySelector('#contenido table[data-ctrl="' + i + '"]');
          try { return bajarLeerTabla(t).filas.length; } catch(e){ return -2; }
        }, g.i);
        if (bajan === -1) falla(quien, 'descarga_sin_lector',
          que + ': no se pudo comprobar que el archivo baje todo (falta bajarLeerTabla).');
        else if (bajan < g.total) falla(quien, 'descarga_recortada',
          que + ', y el Excel bajaria ' + bajan + ' de ' + g.total +
          ': el archivo se lleva la pagina, no la grilla.');
        else medido.descargas++;
      }
      };
      await controlarGrillas();

      /* ---- 7. BOTONES QUE NO HACEN NADA ----
         Se aprieta cada boton de la pantalla y se exige que algo cambie. Un
         boton que no mueve una sola cosa del DOM es un boton muerto, y el
         usuario lo aprieta creyendo que filtro. Es el golpe del 20/10, donde
         el boton se corria 27 px y yo apretaba el vacio: la pantalla mostraba
         las cifras sin filtrar y casi reporto roto el filtro.
         No se aprietan: salir (cierra la sesion) ni las descargas (arman un
         archivo y tardan). Si un boton legitimo aparece muerto, la excepcion
         se DECLARA aca, no se saltea en silencio. */
      const NO_APRETAR = ['btnSalir'];
      const bots = await pg.$$('#contenido button:not([disabled])');
      for (const bt of bots){
        const info = await bt.evaluate(el => ({
          id: el.id || '', cl: el.className || '',
          rot: (el.textContent || '').trim().slice(0, 28)
        }));
        if (NO_APRETAR.includes(info.id) || /bajar-btn/.test(info.cl)) continue;
        /* SE VUELVE A MIRAR SI SE VE, JUSTO ANTES DE APRETARLO. Un boton que
           una accion anterior escondio no es un defecto: al apretar la primera
           sugerencia la Ayuda esconde las otras ocho, que es lo correcto, y la
           primera version de este control las reportaba a las ocho como
           "no se puede apretar". El estado de la pantalla cambia mientras se
           la recorre; una foto tomada al principio miente. */
        const sigueVivo = await bt.evaluate(el => !!el.offsetParent && !el.disabled);
        if (!sigueVivo) continue;
        /* QUE CUENTA COMO "hizo algo". La primera version miraba SOLO las
           mutaciones del DOM y dio 26 falsos positivos: los botones de
           sugerencia de la Ayuda ESCRIBEN EN UN CAMPO, y cambiar el `value`
           de un input no es una mutacion; y Preguntar con la caja vacia PONE
           EL FOCO en la caja, que tampoco lo es. Las dos cosas son correctas.
           Asi que la huella son las tres: mutaciones + los valores de todos
           los campos + quien tiene el foco. */
        const huella = () => pg.evaluate(() => {
          const v = [...document.querySelectorAll('#contenido input, #contenido select, #contenido textarea')]
            .map(e => e.type === 'checkbox' || e.type === 'radio' ? (e.checked ? '1' : '0') : e.value).join('\u0001');
          const a = document.activeElement;
          return v + '\u0002' + (a ? (a.id || a.tagName) + ':' + (a.className || '') : '');
        });
        await pg.evaluate(() => {
          window.__mut = 0;
          if (window.__obs) window.__obs.disconnect();
          window.__obs = new MutationObserver(() => { window.__mut++; });
          window.__obs.observe(document.getElementById('contenido'),
            { childList:true, subtree:true, attributes:true, characterData:true });
        });
        /* se suelta el foco antes de medir: la Ayuda arranca con el cursor ya
           puesto en la caja de la pregunta, asi que «Preguntar» con la caja
           vacia la volvia a enfocar y el foco quedaba igual que antes. El
           boton hacia lo correcto y mi medidor lo llamaba muerto. */
        await pg.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
        const antes = await huella();
        /* el error del clic NO se tapa: un boton que no se puede apretar
           porque algo lo cubre es el defecto del 20/10, donde apretaba el
           vacio y la pantalla mostraba las cifras sin filtrar. */
        let porque = '';
        await bt.click({ timeout: 6000 }).catch(e => { porque = String(e.message).split('\n')[0]; });
        await pg.waitForTimeout(420);
        const mut = await pg.evaluate(() => { if (window.__obs) window.__obs.disconnect(); return window.__mut; });
        const despues = await huella();
        if (porque) falla(quien, 'boton_tapado',
          '«' + info.rot + '» no se puede apretar: ' + porque.slice(0, 120) +
          ' — si dice Timeout, la pantalla sigue ocupada pintando y el boton quedo muerto mientras tanto.');
        else medido.botones++;
        if (!porque && mut === 0 && antes === despues) falla(quien, 'boton_muerto',
          '«' + info.rot + '» se aprieta y no cambia una sola cosa de la pantalla: ' +
          'ni el contenido, ni un campo, ni el foco.');
      }

      /* y las grillas OTRA VEZ. La primera pasada corrio con la pantalla
         recien cargada, donde la grilla de Ventas todavia no existe: la
         pinta el boton «Ver», que recien se apreto arriba. Un control que
         mira antes de que el dato llegue no controla nada. */
      await controlarGrillas();

      await ctx.close();
    }
  }
  await b.close(); srv.close();

  /* ---- el informe ---- */
  /* EL ARNES CONTESTA AL REVES QUE LA PUERTA.                   14/11/2026
     Con el defecto plantado, 0 fallas NO es un pase: es la prueba de que
     esta puerta esta ciega. */
  if (PLANTAR === 'sin_barra'){
    const clase = 'filas_inalcanzables';
    const agarro = fallas.filter(f => f.clase === clase).length;
    console.log('\nARNES «' + PLANTAR + '» — se sirvio un js/filas.js con el defecto puesto.');
    if (agarro){
      console.log('  OK  la puerta lo agarro: ' + agarro + ' falla(s) ' + clase + '.');
      process.exit(0);
    }
    console.log('  LA PUERTA NO LO AGARRO: no canto ' + clase + ' ni una vez. Las que si '
              + 'hubo: ' + (fallas.length ? [...new Set(fallas.map(f => f.clase))].join(' · ')
                                          : 'ninguna'));
    console.log('  Una puerta que no ve el defecto plantado no es una puerta.');
    process.exit(1);
  }

  if (!fallas.length){
    console.log('CONTROL DE PANTALLAS: ' + pantallas.length +
                ' pantallas x 2 tamanos, 0 fallas.');
    console.log('  midio: ' + medido.botones + ' botones apretados · ' +
                medido.grillas + ' grillas paginadas recorridas hasta la ultima pagina (' +
                medido.paginas + ' paginas) · ' + medido.descargas +
                ' con el archivo comprobado que baja TODAS las filas · ' + medido.paginados +
                ' pantallas que traen las 5.108 filas enteras pese al tope de 1.000 del servidor \u00b7 ' +
                medido.avisos + ' avisos del menu leidos con el mouse encima · '
              + medido.conAviso + ' grillas con el aviso «el Excel y el PDF bajan las N» '
              + 'visible, las ' + medido.conAviso + ' con sus botones al lado.'
              + (medido.sinAviso === 0
                   ? ' NINGUNA grilla de estas 17 pantallas queda sin botones, asi que el '
                   + 'control de «el pie promete un Excel que no esta» NO SE EJERCITO aca: '
                   + 'el unico caso real es la grilla de Listas, que necesita que se suelte '
                   + 'un archivo, y lo mide control/listas.js con su propio arnes.'
                   : ' Y ' + medido.sinAviso + ' con el aviso apagado porque esa grilla no '
                   + 'tiene botones.'));
    process.exit(0);
  }
  console.log('CONTROL DE PANTALLAS: ' + fallas.length + ' falla(s)\n');
  const porClase = {};
  for (const f of fallas) (porClase[f.clase] = porClase[f.clase] || []).push(f);
  for (const clase of Object.keys(porClase).sort()){
    console.log('  ' + clase.toUpperCase() + ' (' + porClase[clase].length + ')');
    for (const f of porClase[clase].slice(0, 12))
      console.log('    ' + f.pantalla + ' :: ' + f.que);
    if (porClase[clase].length > 12)
      console.log('    ... y ' + (porClase[clase].length - 12) + ' mas');
    console.log('');
  }
  process.exit(1);
}
main().catch(e => { console.error('EL CONTROL NO PUDO CORRER:', e.message); process.exit(1); });
