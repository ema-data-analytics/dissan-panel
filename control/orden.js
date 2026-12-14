#!/usr/bin/env node
/* =========================================================================
   PUERTA 27 — LO QUE PIDIO EL USUARIO, CON SU NUMERO
   =========================================================================
   POR QUE EXISTE, dicho por el usuario el 10/12/2026, textual:
   «EL CONTROL TUYO ES AL MOMENTO DEL CHAT, NO HAGAS MAS CAGADAS».

   Las 26 puertas corren cuando yo pusheo. La cagada pasa ANTES: en el segundo
   en que leo su mensaje y decido algo que no me pidio. Hoy mismo: el 15/11
   decidi POR MI CUENTA que los articulos por bulto llevaran el precio de la
   caja, sacado de lo que Tango ya tenia cargado (cpa44) en vez de leerlo del
   PDF del proveedor; despues valide esa deduccion contra la MISMA fuente con
   la que decidia, asi que cerraba siempre; y cuando el me corrigio el 08/12
   lei su mensaje como si me diera la razon.

   Y EL 09/12 LA PUERTA QUE MIRA «LO QUE PIDIO EL CLIENTE» PASO EN VERDE sobre
   una orden que habia escrito YO con mis palabras, ya entendida al reves. Un
   control alimentado por mi interpretacion no controla nada.

   QUE HACE ESTA PUERTA:
     1. Lee las ordenes abiertas: el mensaje del usuario COPIADO Y PEGADO
        (ema.orden_del_usuario.textual). Mi resumen vive al lado y NO lo mira.
     2. Lee los valores que EL dijo. El trigger de la base rechaza cualquier
        fila cuyo valor o clave no aparezca LITERAL en su texto, asi que no
        puedo inventar un valor esperado ni «interpretar» el pedido.
     3. Busca ese numero ADENTRO DE LO QUE SE ENTREGA. No me pregunta a mi si
        esta hecho.
     4. CORTA si falta uno, si no se pudo medir (no medido no es limpio), o si
        una orden abierta no tiene un solo numero que buscar — eso ultimo me
        obliga a ir a preguntarle en vez de adivinar.
     5. Y EXIGE LAS TRES CARAS EN CADA CORRIDA (api_orden_caras_v1): limpio 0,
        con el armador roto de ayer mas de 0, y de vuelta a limpio 0. Una
        identidad que nunca corrio es una puerta que no existe (08/12).
   ========================================================================= */

if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' })
  });
  process.exit(r.status === null ? 1 : r.status);
}

const sesion = require('./sesion.js');

(async () => {
  const fallas = [], midio = [], plantado = [];

  const ses = await sesion.entrar();
  if (!ses || !ses.ok) {
    console.log('LO QUE PIDIO EL USUARIO: NO MEDIDO — ' + ((ses && ses.porque) || 'sin sesion'));
    console.log('  No es un pase: es que no se pudo entrar a la base a mirarlo.');
    process.exit(1);
  }

  /* ---- las tres caras, antes que nada ---- */
  const rc = await sesion.rpc('api_orden_caras_v1', {});
  if (!rc || !rc.ok || !Array.isArray(rc.datos)) {
    fallas.push('no se pudieron correr las tres caras del control: ' +
      ((rc && rc.porque) || 'contesto algo que no es una lista'));
  } else {
    const ver = rc.datos.find(x => x.cara === 'VEREDICTO');
    rc.datos.filter(x => x.cara !== 'VEREDICTO')
            .forEach(x => midio.push('cara ' + x.cara + ': ' + x.resultado));
    if (!ver || !/LAS TRES CARAS BIEN/.test(String(ver.resultado))) {
      fallas.push('LAS TRES CARAS NO DAN: ' + ((ver && ver.resultado) || 'sin veredicto') +
        '. El control no puede demostrar que agarra el defecto, asi que su verde no vale.');
    } else {
      midio.push('las tres caras: ' + ver.resultado);
    }
  }

  /* ---- y lo que pidio el usuario ---- */
  const r = await sesion.rpc('api_orden_medir_v1', {});
  if (!r || !r.ok || !r.datos) {
    console.log('LO QUE PIDIO EL USUARIO: NO MEDIDO — ' + ((r && r.porque) || 'sin respuesta'));
    process.exit(1);
  }
  const d = r.datos;
  let valores = Array.isArray(d.valores) ? d.valores.slice() : [];
  let ordenes = Array.isArray(d.ordenes) ? d.ordenes.slice() : [];

  /* ---- EL ARNES, sobre la respuesta ya leida ----
     La base tiene sus propias tres caras (arriba). Esto prueba el OTRO lado:
     que ESTA puerta corte cuando la base le dice que un numero no esta. Si el
     arnes no encuentra donde plantar, revienta: un arnes que no planta nada da
     verde sin haber probado (14/11). */
  if (process.env.CONTROL_PLANTAR) {
    const pl = process.env.CONTROL_PLANTAR;
    if (pl === 'valor_que_falta') {
      if (!valores.length) throw new Error('el arnes «' + pl + '» no encontro un solo valor esperado: no planto nada');
      valores[0] = Object.assign({}, valores[0], { ok: false, encontrado: 'OTRO NUMERO' });
      plantado.push(pl + ': el valor ' + valores[0].clave + ' marcado como que no da');
    } else if (pl === 'valor_sin_medir') {
      if (!valores.length) throw new Error('el arnes «' + pl + '» no encontro un solo valor esperado: no planto nada');
      valores[0] = Object.assign({}, valores[0], { ok: null, encontrado: 'no se pudo medir' });
      plantado.push(pl + ': el valor ' + valores[0].clave + ' sin medir (ok null)');
    } else if (pl === 'orden_sin_numero') {
      if (!ordenes.length) throw new Error('el arnes «' + pl + '» no encontro una sola orden abierta: no planto nada');
      ordenes[0] = Object.assign({}, ordenes[0], { tiene_valor: false });
      plantado.push(pl + ': la orden ' + ordenes[0].id + ' marcada sin ningun numero que buscar');
    } else {
      throw new Error('arnes desconocido: ' + pl);
    }
  }

  const noDan = valores.filter(v => v.ok === false);
  const sinMedir = valores.filter(v => v.ok !== true && v.ok !== false);
  const sinNumero = ordenes.filter(o => !o.tiene_valor);

  midio.push(ordenes.length + ' orden(es) abierta(s) del usuario, con ' + valores.length +
             ' valor(es) que el dijo, buscados adentro de lo que se entrega');
  valores.filter(v => v.ok === true).forEach(v =>
    midio.push('  ' + v.clave + ': pidio ' + v.esperaba + ' y el archivo trae ' + v.encontrado));

  if (noDan.length)
    fallas.push(noDan.length + ' numero(s) QUE PIDIO EL USUARIO Y NO ESTAN EN LO QUE SE ENTREGA: ' +
      noDan.map(v => v.clave + ': pidio ' + v.esperaba + ' y hay «' + v.encontrado + '»').slice(0, 8).join(' | '));
  if (sinMedir.length)
    fallas.push(sinMedir.length + ' valor(es) QUE NO SE PUDIERON MEDIR (no medido no es limpio): ' +
      sinMedir.map(v => v.clave + ': ' + v.encontrado).slice(0, 8).join(' | '));
  if (sinNumero.length)
    fallas.push(sinNumero.length + ' orden(es) abierta(s) SIN UN SOLO NUMERO QUE BUSCAR, asi que no se ' +
      'pueden controlar — hay que ir a preguntarle un ejemplo con el valor que tiene que salir: ' +
      sinNumero.map(o => '#' + o.id + ' «' + String(o.textual).slice(0, 90) + '…»').slice(0, 5).join(' | '));

  console.log('LO QUE PIDIO EL USUARIO, CON SU NUMERO');
  midio.forEach(m => console.log('  midio: ' + m));
  console.log('  NO midio: si el pedido esta BIEN ENTENDIDO. Mide que el numero que el escribio');
  console.log('    aparezca en lo que se entrega. Si su mensaje no trae un numero, esta puerta');
  console.log('    corta y obliga a preguntarle: no lo interpreta.');
  console.log('');

  if (process.env.CONTROL_PLANTAR) {
    const pl = process.env.CONTROL_PLANTAR;
    const exige = { valor_que_falta: 'NO ESTAN EN LO QUE SE ENTREGA',
                    valor_sin_medir: 'NO SE PUDIERON MEDIR',
                    orden_sin_numero: 'SIN UN SOLO NUMERO QUE BUSCAR' }[pl];
    console.log('ARNES «' + pl + '»');
    plantado.forEach(p => console.log('  planto: ' + p));
    fallas.forEach(f => console.log('  grito: ' + f));
    if (!plantado.length) { console.log('  NO PLANTO NADA: no probo nada.'); process.exit(1); }
    if (!fallas.some(f => f.includes(exige))) {
      console.log('  NO LA AGARRO con su clase de falla («' + exige + '»): LA PUERTA ESTA CIEGA.');
      process.exit(1);
    }
    console.log('  LA AGARRO, y por su propia clase de falla.');
    process.exit(0);
  }

  if (fallas.length) {
    console.log('LO QUE PIDIO EL USUARIO: ' + fallas.length + ' falla(s)');
    fallas.forEach(f => console.log('  - ' + f));
    process.exit(1);
  }
  console.log('LO QUE PIDIO EL USUARIO: 0 fallas. Cada numero que escribio esta en lo que se entrega.');
})().catch(e => { console.log('LO QUE PIDIO EL USUARIO: revento — ' + e.message); process.exit(1); });
/* 13/12/2026: github.io lo servia VACIO (HTTP 200, 0 bytes) mientras el repositorio lo tenia entero. Esta linea cambia el contenido para que el CDN de Pages lo reponga en todos sus nodos. */
