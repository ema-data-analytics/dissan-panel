#!/bin/bash
# =====================================================================
# NO SALEN CIFRAS DEL CLIENTE EN LO QUE ESCRIBO        15/12/2026
# =====================================================================
# POR QUE EXISTE. El 15/12/2026 arme ocho guiones de video para publicar
# en redes CON LAS CIFRAS REALES DE DISSAN: la facturacion exacta
# ($17.356.103.748,36), el IVA exacto, los importes sin contabilizar, el
# margen real. Los escribi creyendo que estaban anonimizados porque no
# nombraba a la empresa.
#
# ES FALSO: UN MONTO EXACTO ES UN IDENTIFICADOR. Una facturacion de ese
# monto en una drogueria de insumos medicos la reconoce cualquiera del
# rubro en diez segundos. Lo corto el usuario, no un control.
#
# Y ESE ERA EL AGUJERO: las 33 puertas miran lo que sube al repositorio y
# a la base. NINGUNA mira lo que escribo en un mensaje o en un archivo que
# le mando. Es la misma familia que el 24/11, cuando subi el archivo de
# prueba con los nombres de los clientes de DISSAN al repositorio publico,
# con la regla escrita por mi el 15/11 para el caso identico.
#
# QUE HACE. Corre antes de cada Write y de cada SendUserFile. Saca los
# numeros del archivo y le pregunta a la BASE si alguno es una cifra del
# cliente -la facturacion, el IVA, los importes de los hallazgos-. Si lo
# es, BLOQUEA.
#
# LO QUE IDENTIFICA NO ES LA MAGNITUD, ES LA PRECISION. «42» no identifica
# a nadie; «17356» si. Por eso la coincidencia en millones solo cuenta con
# 4 o mas digitos. Sin eso el control marcaba «42» y una alarma que suena
# con cualquier numero se apaga.
#
# LO QUE NO HACE, declarado: no mira nombres, direcciones ni CUIT -para eso
# esta el escaner de secretos-. Mira CIFRAS, que es lo que yo trato como
# «anonimo» y no lo es. Y no mira lo que escribo en el mensaje del chat,
# solo lo que va a un archivo: un hook no puede leer lo que todavia no
# escribi.
# =====================================================================
set -u

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || true
ENTRADA="$(cat)"

HERRAMIENTA="$(printf '%s' "$ENTRADA" | sed -n 's/.*"tool_name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
case "$HERRAMIENTA" in
  Write|Edit|SendUserFile) ;;
  *) exit 0 ;;
esac

# QUE SE MIRA Y QUE NO, y es por la RUTA, no por la herramienta.
#
# ADENTRO DEL REPOSITORIO NO SE MIRA. Los documentos del proyecto -CLAUDE.md,
# claude/*.md, los controles- llevan las cifras medidas A PROPOSITO: son el
# registro de lo que se controlo. Mirarlos haria sonar la puerta en cada
# anotacion, y una puerta que grita siempre se apaga (10/11).
#
# AFUERA SI. El 15/12 los ocho guiones para redes los escribi en una carpeta
# afuera del repositorio: no son documentacion del proyecto, son contenido que
# iba a salir. Ese es el borde que separa las dos cosas, y no lo elijo yo
# archivo por archivo: lo dice la ruta.
RAIZ="$(cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null && pwd -P)"
AFUERA="$(printf '%s' "$ENTRADA" | RAIZ="$RAIZ" node -e '
let s=""; process.stdin.on("data",d=>s+=d).on("end",()=>{
  let o; try{ o=JSON.parse(s); }catch(e){ process.stdout.write("1"); return; }
  const path=require("path"), raiz=process.env.RAIZ||"";
  const i=(o&&o.tool_input)||{};
  const rutas=[i.file_path, ...(i.files||[])].filter(Boolean);
  if(!rutas.length){ process.stdout.write("1"); return; }   // sin ruta: se mira
  const fuera = rutas.some(r=>{
    const abs = path.resolve(process.cwd(), r);
    return !raiz || !(abs === raiz || abs.startsWith(raiz + path.sep));
  });
  process.stdout.write(fuera ? "1" : "0");
});' 2>/dev/null || echo 1)"
[ "$AFUERA" = "1" ] || exit 0

# El texto a revisar: lo que se va a escribir, o el archivo que se va a mandar.
TEXTO="$(printf '%s' "$ENTRADA" | node -e '
let s=""; process.stdin.on("data",d=>s+=d).on("end",()=>{
  let o; try{ o=JSON.parse(s); }catch(e){ process.exit(0); }
  const i = (o && o.tool_input) || {};
  let t = "";
  if (i.content) t += i.content;
  if (i.new_string) t += "\n" + i.new_string;
  const fs = require("fs");
  for (const f of (i.files||[])){
    try { t += "\n" + fs.readFileSync(f,"utf8"); } catch(e){}
  }
  process.stdout.write(t);
});' 2>/dev/null || true)"

[ -n "$TEXTO" ] || exit 0

# Los numeros del texto. Se normalizan los dos formatos: 17.356.103.748,36
# (castellano) y 17356103748.36. Solo los de 4 digitos para arriba: por debajo
# de eso un numero no identifica nada y el control gritaria siempre.
NUMEROS="$(printf '%s' "$TEXTO" | node -e '
let s=""; process.stdin.on("data",d=>s+=d).on("end",()=>{
  const vistos = new Set();
  const re = /\d[\d.,]{3,}/g; let m;
  while ((m = re.exec(s)) !== null){
    let t = m[0].replace(/[.,]+$/,"");
    let n;
    if (/,\d{1,2}$/.test(t))      n = Number(t.replace(/\./g,"").replace(",","."));
    else if (/\.\d{1,2}$/.test(t) && !/\.\d{3}(\D|$)/.test(t)) n = Number(t.replace(/,/g,""));
    else                           n = Number(t.replace(/[.,]/g,""));
    if (isFinite(n) && Math.abs(n) >= 1000) vistos.add(n);
  }
  process.stdout.write(JSON.stringify([...vistos].slice(0,300)));
});' 2>/dev/null || echo '[]')"

[ "$NUMEROS" != "[]" ] && [ -n "$NUMEROS" ] || exit 0

HALLAZGO="$(NODE_USE_ENV_PROXY=1 timeout 25 node -e '
const S=require("./control/sesion");
const BASE="https://hwgfmpvszdohnzqtwscw.supabase.co";
const nums = JSON.parse(process.argv[1]);
(async()=>{
  const h=await S.cabeceras();
  const r=await fetch(BASE+"/rest/v1/rpc/api_es_cifra_del_cliente_v2",
    {method:"POST",headers:h,body:JSON.stringify({p_numeros:nums})});
  if(!r.ok){ process.stdout.write("ERROR "+r.status); return; }
  const j=await r.json();
  if(!Array.isArray(j) || !j.length){ process.stdout.write("LIMPIO"); return; }
  process.stdout.write(j.slice(0,6).map(x=>x.numero+" ("+x.como_coincide+", "+x.aparece_en+")").join(" · "));
})().catch(e=>process.stdout.write("ERROR "+String(e.message||e).slice(0,60)));
' "$NUMEROS" 2>/dev/null || echo "ERROR sin salida")"

# Deja rastro, o figura "NUNCA SE MIDIO" en el semaforo para siempre -- que es
# lo que le paso al hook del 14/12 el primer dia. Solo anota cuando de verdad
# le pregunto a la base, asi no inunda ema.control_corrida.
anotar(){
  NODE_USE_ENV_PROXY=1 timeout 15 node -e '
  const S=require("./control/sesion");
  const BASE="https://hwgfmpvszdohnzqtwscw.supabase.co";
  (async()=>{
    const h=await S.cabeceras();
    await fetch(BASE+"/rest/v1/rpc/api_anotar_hook_v2",{method:"POST",headers:h,
      body:JSON.stringify({p_control:"no-sacar-cifras-del-cliente",p_ok:process.argv[1]==="1",
        p_que_midio:process.argv[2],p_detalle:process.argv[3]})});
  })().catch(()=>{});' "$1" "$2" "$3" >/dev/null 2>&1 || true
}

case "$HALLAZGO" in
  LIMPIO)
    anotar 1 "mire un archivo que sale del proyecto: ninguno de sus numeros es una cifra publicada del cliente" "$HERRAMIENTA"
    exit 0 ;;
  ERROR*)
    # NO MEDIDO NO ES LIMPIO. Pero donde corta depende de si algo YA SALE:
    #   - SendUserFile: el archivo se va. Sin medicion, CORTA. Es el unico
    #     momento en que la cifra deja el proyecto, y es barato frenarlo.
    #   - Write/Edit: todavia es un borrador, no salio nada, y el SendUserFile
    #     lo va a medir igual. Avisa y deja seguir, o el dia que el conector se
    #     caiga -paso el 13/11, media hora- no se puede escribir un archivo.
    if [ "$HERRAMIENTA" = "SendUserFile" ]; then
      anotar 0 "CORTE un envio: no se pudo medir si llevaba cifras del cliente" "$HALLAZGO"
      node -e '
      const m = "CORTA: no se pudo medir si esto lleva cifras del cliente (" + process.argv[1] + "). Un archivo sale del proyecto una sola vez: sin la medicion no sale. Volve a medir, o decile al usuario que la base no contesta.";
      process.stdout.write(JSON.stringify({
        hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:m},
        decision:"block", reason:m }));' "$HALLAZGO"
      exit 0
    fi
    echo "no-sacar-cifras-del-cliente: NO SE PUDO VERIFICAR ($HALLAZGO). Es un borrador, sigue; cuando lo mandes se mide ahi." >&2
    exit 0 ;;
esac

# ok=true: CORTAR ES QUE EL CONTROL ANDUVO. Un corte no es una falla del
# control -la cagada se cuenta en ema.cagada, no en el semaforo-. Si se anotara
# ok=false, el pedido todo_el_sistema_en_verde contaria esta puerta como roja
# 24 horas, que es el bucle del 13/12 en otra forma.
anotar 1 "CORTE una salida que llevaba cifras publicadas del cliente" "$HERRAMIENTA · $HALLAZGO"

MOTIVO="CORTA: en esto hay CIFRAS DEL CLIENTE. Coinciden con lo que publica el sistema: $HALLAZGO. Un monto exacto ES un identificador, aunque no se nombre a la empresa: el 15/12/2026 arme ocho guiones para redes con la facturacion y el IVA exactos creyendo que estaban anonimizados, y los corto el usuario. Si esto va a salir del proyecto -un posteo, un guion, una propuesta, un ejemplo- se cuenta el METODO y no la cifra: que clase de defecto se encuentra y como se detecta, sin un solo numero del cliente. Si el archivo es de uso interno del proyecto y tiene que llevar esas cifras, el usuario lo dice y seguimos."

node -e '
const m = process.argv[1];
process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: m },
  decision: "block",
  reason: m
}));' "$MOTIVO"
exit 0
