/* LO QUE SE MIDE DE UNA VISTA, EN UNA SOLA COPIA.             10/12/2026
   =========================================================================
   POR QUE EXISTE COMO MODULO Y NO PEGADO EN CADA CONTROL. Esta funcion vivia
   escrita adentro de control/rotulos-todos.js. Hoy la necesita tambien el
   control que entra al panel PUBLICADO con la sesion de verdad, y tener dos
   copias es el defecto del 30/10 (el arreglo de `listas` escrito en el
   servidor y perdido en el despliegue siguiente) y del 13/11 (el escaner de
   claves embebido en el armador Y suelto en mi carpeta: arregle el suelto).
   Dos copias de la misma cosa se separan con el tiempo. Hay una.

   SE EXPORTA LA FUNCION, NO SU TEXTO: Playwright la serializa sola al
   pasarla a page.evaluate, asi que los dos controles corren LITERALMENTE el
   mismo codigo en el navegador.

   LO QUE MIDE, declarado:
     - texto cortado por CSS (el ancho real lo da un Range, no scrollWidth);
     - basura pintada: undefined, NaN, [object, null;
     - si la pagina scrollea de costado;
     - cuantos textos legibles habia (para poder declarar una vista muda).
   LO QUE NO MIDE, declarado: si un rotulo DICE lo correcto. Desde la
   pantalla no hay forma mecanica de distinguir una abreviatura de una
   palabra castellana — el 24/11 mi regla de «parece un codigo» marco 3M,
   PCB, BIO, AYEP, SM, PICC, FAVE y LCA, que son lineas de verdad. Eso se
   declara, no se adivina. */

function mirarVista() {
  const out = { cortados: [], basura: [], n: 0 };
  const vis = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
  };
  document.querySelectorAll('#contenido *').forEach(e => {
    if (e.children.length) return;
    if (!vis(e)) return;
    const t = (e.textContent || '').trim();
    if (!t) return;
    out.n++;
    /* EL ANCHO DE VERDAD DEL TEXTO LO DA UN `Range`, NO `scrollWidth`.
       La primera version comparaba `scrollWidth > clientWidth + 1`, y ese
       `+1` lo tipee yo: en la pantalla PUBLICADA «BUENOS AIRES» daba caja 86
       contra scrollWidth 87 —«no corta»— mientras el ojo leia «BUENOS AIR…».
       Con el rango da 87,4 y corta. Medido en las dos direcciones sobre los
       7 chips vivos: agarra BUENOS AIRES y CAPITAL FEDERAL (86 contra 105,8)
       y NO agarra SAN JUAN (61,3 en una caja de 61), que se lee entero.
       El 0,5 que queda es el redondeo de pintura del navegador. */
    const rg = document.createRange();
    rg.selectNodeContents(e);
    const real = rg.getBoundingClientRect().width;
    if (real > e.clientWidth + 0.5 && getComputedStyle(e).overflow !== 'visible')
      out.cortados.push(t.substring(0, 48) + '  [caja ' + e.clientWidth +
                        ' texto ' + (Math.round(real * 10) / 10) + ']');
    /* SIN la bandera `i` y con limite de palabra, porque asi los escribe
       JavaScript y porque con `i` esto grito 2 veces en su primera corrida
       sobre las 19 pantallas: «ganancia» lleva «nan» adentro, y marcaba
       «ganancia bruta» y «ganancia / facturado». Un control que grita por una
       palabra castellana se apaga solo. */
    if (/\bundefined\b|\bNaN\b|\[object |\bnull\b/.test(t)) out.basura.push(t.substring(0, 60));
  });
  out.anchoP = document.documentElement.scrollWidth;
  out.anchoV = window.innerWidth;
  return out;
}

module.exports = { mirarVista };
