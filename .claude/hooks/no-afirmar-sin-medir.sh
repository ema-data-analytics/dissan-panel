#!/bin/bash
# =====================================================================
# NO SE AFIRMA QUE ALGO ANDA SIN UNA MEDICION DE ESTA MISMA CORRIDA
#                                                        14/12/2026
# =====================================================================
# POR QUE EXISTE. Dicho por el usuario, textual, el 14/12/2026:
#
#   «QUIERO QUE SOLUCIONES LO QUE VIENE DESDE QUE COMENCE A USAR CLAUDE
#    Y EN PARTICULAR ESTE SISTEMA PARA DISSAN. QUIERO QUE SOLUCIONES TUS
#    CAGADAS, NO LO QUE ES EL SISTEMA PORQUE YA ESTA ESTABLE. LO QUE NO SE
#    SOLUCIONA SON LAS CAGADAS QUE TE MANDAS A DIARIO, A CADA HORA, A CADA
#    MINUTO»
#
# Y el 10/12, tambien textual: «EL CONTROL TUYO ES AL MOMENTO DEL CHAT».
#
# LAS 32 PUERTAS CORREN CUANDO YO PUSHEO. La cagada pasa ANTES: cuando leo
# su mensaje y contesto. De las 281 cagadas contadas al 10/12, los dos
# mecanismos mas grandes son «hablo desde la memoria en vez de medir» (60)
# y «mis controles no podian fallar» (50) — el 39% — y los dos se producen
# en el momento de escribir la respuesta, no en el del push.
#
# QUE HACE. Corre al final de CADA respuesta mia (Stop hook). Lee lo ultimo
# que escribi y busca las afirmaciones de estado: «probado», «funcionando»,
# «anda», «quedo listo», «esta implementado», «ya esta publicado», «deberia
# andar». Si hay alguna, exige que en los ultimos 45 minutos haya quedado
# una MEDICION registrada en la base — una corrida de puerta, de identidad
# o un caso de prueba medido. Si no la hay, BLOQUEA la respuesta y me
# manda a medir.
#
# POR QUE ESTO Y NO UNA REGLA MAS. CLAUDE.md tiene la lista de frases
# prohibidas escrita desde el 31/10 y la rompi igual: hay 17 casos
# contados de reglas mias rotas, una de ellas una hora despues de
# escribirla en el mismo documento. Lo unico que nunca rompi son los
# mecanismos que cortan solos — el pre-push que no deja subir, el NOT NULL
# que no deja anotar un valor supuesto, la guarda que aborta si el ancla no
# aparece. Una promesa mia no es un control.
#
# LO QUE NO HACE, declarado: no mide si lo que digo es VERDAD. Mide que
# haya medido algo en esta corrida antes de afirmar. Un «probado» con una
# medicion de otra cosa al lado pasa igual. Es un piso, no un techo.
#
# SI NO PUEDE LEER LA BASE, BLOQUEA IGUAL y lo dice: no medido no es
# limpio. Esa es la unica forma de que no se convierta en un adorno el dia
# que el conector no conteste.
#
# Se prueba a mano, que es lo que pide el procedimiento:
#   echo '{"transcript_path":"/tmp/t.jsonl"}' | ./.claude/hooks/no-afirmar-sin-medir.sh
# =====================================================================
set -u

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || true

ENTRADA="$(cat)"
TRANSCRIPT="$(printf '%s' "$ENTRADA" | sed -n 's/.*"transcript_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"

# Sin transcripcion no hay nada que revisar: salir en silencio es correcto
# aca, porque bloquear sin haber leido una sola palabra seria una puerta que
# grita siempre, y de esas se apagan.
[ -n "$TRANSCRIPT" ] && [ -f "$TRANSCRIPT" ] || exit 0

# Lo ultimo que escribi, en texto plano.
ULTIMO="$(node -e '
const fs=require("fs");
const lineas=fs.readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean);
let txt="";
for (let i=lineas.length-1;i>=0;i--){
  let o; try{ o=JSON.parse(lineas[i]); }catch(e){ continue; }
  if (o.type!=="assistant" || !o.message || !Array.isArray(o.message.content)) continue;
  txt = o.message.content.filter(c=>c.type==="text").map(c=>c.text).join("\n");
  if (txt.trim()) break;
}
process.stdout.write(txt);
' "$TRANSCRIPT" 2>/dev/null || true)"

[ -n "$ULTIMO" ] || exit 0

# Las afirmaciones de estado. La lista sale de CLAUDE.md, donde estan
# escritas como «frases prohibidas, valen como confesion de que no lo
# probaste», mas las que use de verdad en los cierres.
AFIRMA="$(printf '%s' "$ULTIMO" | grep -icE '\b(probado|probada|probadas|funcionando|anda bien|ya anda|quedo listo|quedó listo|esta implementado|está implementado|ya esta publicado|ya está publicado|deberia andar|debería andar|lo subi|lo subí|todo verde|terminado)\b' || true)"

[ "${AFIRMA:-0}" -gt 0 ] || exit 0

# Hay una afirmacion. Ahora: ¿hubo una medicion en esta corrida?
if ! command -v node >/dev/null 2>&1; then
  cat <<'FIN'
{"decision":"block","reason":"Acabas de afirmar que algo esta probado o funcionando y NO hay node en esta sesion para verificar que mediste algo. No medido no es limpio. Corre la medicion que corresponda y volve a contestar con el par de numeros: el que leiste y el que dio la fuente."}
FIN
  exit 0
fi

#  Y DEJA RASTRO. 14/12: lo registre en ema.puerta y el pedido
#  todo_el_sistema_en_verde lo conto en rojo con razon -- «NUNCA CORRIO». Un
#  control que no se anota no se puede verificar: es el 08/12, cuando la unica
#  identidad que miraba el precio estaba creada, activa y nunca habia corrido
#  una sola vez. Se anota cada vez que tiene algo que mirar; si yo no afirmo
#  nada no se anota, y eso tambien es la verdad.
MEDICIONES="$(NODE_USE_ENV_PROXY=1 timeout 25 node -e '
const S=require("./control/sesion");
const BASE="https://hwgfmpvszdohnzqtwscw.supabase.co";
(async()=>{
  const h=await S.cabeceras();
  const r=await fetch(BASE+"/rest/v1/rpc/api_midio_algo_recien_v1",
    {method:"POST",headers:h,body:JSON.stringify({p_minutos:45})});
  if(!r.ok){ process.stdout.write("ERROR "+r.status); return; }
  const j=await r.json();
  const f=Array.isArray(j)?j[0]:j;
  const total = f && f.total!=null ? Number(f.total) : null;
  if (total!==null){
    try {
      await fetch(BASE+"/rest/v1/rpc/api_anotar_hook_v1", {method:"POST",headers:h,
        body:JSON.stringify({p_afirme:true, p_midio:total, p_bloqueo:(total===0),
          p_detalle:String((f&&f.detalle)||"")})});
    } catch(e){ /* el aviso no puede romper el hook */ }
  }
  process.stdout.write(String(total!==null ? total : "ERROR") + "|" + String((f&&f.detalle)||""));
})().catch(e=>process.stdout.write("ERROR "+String(e.message||e).slice(0,80)));
' 2>/dev/null || echo "ERROR sin salida")"

TOTAL="${MEDICIONES%%|*}"
DETALLE="${MEDICIONES#*|}"

case "$TOTAL" in
  ERROR*)
    printf '{"decision":"block","reason":"Afirmaste que algo esta probado o funcionando y NO se pudo verificar que hayas medido: %s. No medido no es limpio -- es exactamente el mecanismo 1 de las 281 cagadas, hablar desde la memoria en vez de medir. Medilo y contesta con el par de numeros."}\n' \
      "$(printf '%s' "$TOTAL" | tr -d '"\\')"
    exit 0 ;;
esac

if [ "${TOTAL:-0}" -eq 0 ] 2>/dev/null; then
  cat <<'FIN'
{"decision":"block","reason":"Afirmaste que algo esta probado o funcionando y en los ultimos 45 minutos NO quedo registrada NI UNA medicion: ninguna puerta corrida, ninguna identidad, ningun caso de prueba medido. Eso es el mecanismo 1 de las 281 cagadas contadas -- hablar desde la memoria en vez de medir, 60 casos -- y es la regla que el usuario pidio grabar a fuego el 31/10: «si te pregunto probaste y la verdad es que no, la primera palabra de tu respuesta es NO». Antes de volver a contestar: corre la medicion que corresponda (node control/listo.js, la identidad, o la pantalla publicada) y escribi el par de numeros, el que leiste y el que dio la fuente."}
FIN
  exit 0
fi

exit 0
