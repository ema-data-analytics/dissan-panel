#!/usr/bin/env node
/* LA CLAVE DEL USUARIO DE CONTROL (CLAUDEBASE), EN UN SOLO COMANDO.
   =========================================================================

   POR QUE EXISTE, Y ES UNA FALTA QUE YA MORDIO TRES VECES EN DOS DIAS

   Los controles entran a la base con CLAUDEBASE (rol `pruebas`, solo lectura,
   autorizado por el usuario por nombre). Su contrasenia vive en
   /home/claude/.claudebase.pw, FUERA del repositorio, porque el repo se sirve
   PUBLICO por GitHub Pages.

   El contenedor de la sesion es efimero. Cuando se reemplaza, ese archivo se
   va con el, y entonces:

     - control/sesion.js contesta «HTTP 400 Invalid login credentials»
     - control/estado.js imprime el encabezado y NI UNA FILA de semaforo
     - 6 de las 16 puertas no pueden medir nada contra la base
     - y las que si corren NO PUEDEN ANOTAR SU CORRIDA (HTTP 401):
       pasan sin dejar rastro, que es lo peor de todo.

   Paso el 02/12 a la maniana, otra vez el 02/12 a la tarde en otro contenedor
   —dejando la clave de la maniana vieja—, y de nuevo despues. Cada vez costo
   el mismo rato de averiguar por que el semaforo venia vacio.

   QUE HACE ESTE ARCHIVO

   Genera una clave nueva al azar, la escribe en el archivo de siempre con
   permisos 600, y imprime UNICAMENTE el hash bcrypt. La clave NO pasa por el
   chat ni por el contexto: lo unico que sale por pantalla es el hash, que es
   lo que guarda auth.users.

   EL PASO QUE NO SE PUEDE AUTOMATIZAR, Y SE DECLARA

   Falta un `update auth.users set encrypted_password = '<hash>'`, que va por
   el conector de Supabase con la conexion de dueño. Este archivo imprime esa
   sentencia lista para copiar. No la ejecuta: escribir en `auth` es de las
   cosas que no se hacen sin que alguien lo mire.

   COMO SE USA

     node control/clave-de-control.js            # genera y muestra el SQL
     node control/clave-de-control.js --probar   # solo prueba si la actual entra

   ========================================================================= */
'use strict';
const fs = require('fs'), path = require('path');
const crypto = require('crypto');

/* LA RUTA SALE DE UNA SOLA COPIA, la de control/sesion.js, que es quien la
   lee. La primera version de este archivo usaba os.homedir() y escribio en
   /root/.claudebase.pw mientras sesion.js seguia leyendo el de
   /home/claude/.claudebase.pw, que estaba VIEJO: dos copias de la misma cosa
   se separan con el tiempo (30/10, `listas`). Si sesion.js cambia su lista,
   esto la sigue sola. */
const CANDIDATAS = ['/home/claude/.claudebase.pw',
                    path.join(process.env.HOME || '/root', '.claudebase.pw')];
const RUTA = process.env.CLAUDEBASE_PW || CANDIDATAS[0];
const MAIL = 'claudebase@dissan.com.ar';

/* bcrypt sin dependencias no se puede: se usa el modulo si esta, y si no se
   dice que falta en vez de inventar un hash que la base no va a aceptar. */
function bcryptDisponible(){
  try { require.resolve('bcrypt'); return 'bcrypt'; } catch (e) {}
  try { require.resolve('bcryptjs'); return 'bcryptjs'; } catch (e) {}
  return null;
}

function generar(){
  const alf = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let pw = '';
  const b = crypto.randomBytes(40);
  for (let i = 0; i < 40; i++) pw += alf[b[i] % alf.length];
  return pw;
}

(async () => {
  if (process.argv.includes('--probar')){
    if (!fs.existsSync(RUTA)){
      console.log('NO ESTA ' + RUTA + '. Corré: node control/clave-de-control.js');
      process.exit(1);
    }
    const ses = require('./sesion.js');
    const con = await ses.conQueEntre();
    console.log(con);
    process.exit(/SIN SESION/.test(con) ? 1 : 0);
  }

  const mod = bcryptDisponible();
  if (!mod){
    console.log('FALTA bcrypt. Instalalo primero:');
    console.log('  npm install --no-save bcryptjs');
    console.log('(o pip install --break-system-packages bcrypt y usar la variante de python)');
    process.exit(1);
  }
  const bcrypt = require(mod);

  const pw = generar();
  fs.writeFileSync(RUTA, pw + '\n', { mode: 0o600 });
  fs.chmodSync(RUTA, 0o600);
  const hash = bcrypt.hashSync(pw, 10);

  /* CONTROL DE QUE EL HASH CORRESPONDE A LA CLAVE DEL ARCHIVO. Sin esto se
     podria escribir un hash que no abre nada y enterarse recien cuando el
     push se corte. */
  const delArchivo = fs.readFileSync(RUTA, 'utf8').trim();
  if (!bcrypt.compareSync(delArchivo, hash)){
    console.log('EL HASH NO VERIFICA CONTRA LA CLAVE DEL ARCHIVO. No se escribio nada util.');
    process.exit(1);
  }

  console.log('archivo: ' + RUTA + ' · permisos ' +
              (fs.statSync(RUTA).mode & 0o777).toString(8) + ' · ' + delArchivo.length + ' caracteres');
  console.log('el hash verifica contra la clave del archivo: SI');
  console.log('');
  console.log('AHORA, con el conector de Supabase (proyecto hwgfmpvszdohnzqtwscw):');
  console.log('');
  console.log("update auth.users set encrypted_password = '" + hash +
              "', updated_at = now() where email = '" + MAIL + "';");
  console.log('');
  console.log('Y despues, SIEMPRE: node control/clave-de-control.js --probar');
})();
