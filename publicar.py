"""Publica en Instagram los posts APROBADOS cuya fecha y hora ya llegaron (hora de Guatemala).

Usa la API de Instagram con inicio de sesión unificado (tokens de usuario del sistema, graph.facebook.com).
Variables de entorno necesarias (nunca se escriben en el código):
  IG_TOKEN_PSICOLOGIA, IG_TOKEN_AXIS   tokens de acceso de larga duración de cada cuenta
  URL_BASE_IMAGENES                    URL pública donde están las carpetas de salida/
                                       (Instagram descarga las imágenes desde ahí)
Uso:  python3 publicar.py            publica lo que toca
      python3 publicar.py --prueba   solo muestra qué publicaría
Tipos: "carrusel" (láminas JPG) y "reel" (salida/<id>/reel.mp4 + portada.jpg)
"""
import json, os, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

RAIZ = Path(__file__).parent
API = "https://graph.facebook.com/v21.0"
GUATEMALA = timezone(timedelta(hours=-6))
TOKENS = {"psicologia": "IG_TOKEN_PSICOLOGIA", "axis": "IG_TOKEN_AXIS"}
# ID de cada cuenta de Instagram (no son secretos)
IG_IDS = {"psicologia": "17841460256518432", "axis": "17841479661089478"}
AVISO = "Esto no es asesoría financiera. El trading conlleva alto riesgo y puedes perder todo tu capital."


def llamar(metodo, ruta, token, **datos):
    datos["access_token"] = token
    cuerpo = urllib.parse.urlencode(datos).encode()
    url = f"{API}/{ruta}"
    if metodo == "GET":
        req = urllib.request.Request(f"{url}?{cuerpo.decode()}")
    else:
        req = urllib.request.Request(url, data=cuerpo, method="POST")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def esperar_contenedor(cid, token, intentos=30):
    for _ in range(intentos):
        r = llamar("GET", cid, token, fields="status_code,status")
        estado = r["status_code"]
        if estado == "FINISHED":
            return
        if estado == "ERROR":
            raise RuntimeError(f"Instagram rechazó el contenedor {cid}: {r.get('status')}")
        time.sleep(5)
    raise TimeoutError(f"El contenedor {cid} no terminó de procesarse")


def publicar_carrusel(post, token, base, solo_preparar=False):
    ig = IG_IDS[post["cuenta"]]
    n = len(post["laminas"])
    hijos = []
    for i in range(1, n + 1):
        url = f"{base}/{post['id']}/lamina-{i}.jpg"
        hijos.append(llamar("POST", f"{ig}/media", token, image_url=url, is_carousel_item="true")["id"])
    for h in hijos:
        esperar_contenedor(h, token)
    carrusel = llamar("POST", f"{ig}/media", token, media_type="CAROUSEL",
                      children=",".join(hijos), caption=post["caption"])["id"]
    esperar_contenedor(carrusel, token)
    if solo_preparar:
        return None
    return llamar("POST", f"{ig}/media_publish", token, creation_id=carrusel)["id"]


def publicar_reel(post, token, base, solo_preparar=False):
    ig = IG_IDS[post["cuenta"]]
    cid = llamar("POST", f"{ig}/media", token, media_type="REELS",
                 video_url=f"{base}/{post['id']}/reel.mp4",
                 cover_url=f"{base}/{post['id']}/portada.jpg",
                 caption=post["caption"], share_to_feed="true")["id"]
    esperar_contenedor(cid, token, intentos=60)  # el video tarda más en procesarse
    if solo_preparar:
        return None
    return llamar("POST", f"{ig}/media_publish", token, creation_id=cid)["id"]


def publicar_post(post, token, base, solo_preparar=False):
    if post.get("tipo") == "reel":
        return publicar_reel(post, token, base, solo_preparar)
    return publicar_carrusel(post, token, base, solo_preparar)


def main():
    prueba = "--prueba" in sys.argv
    preparar = "--preparar" in sys.argv  # crea los posts en Instagram sin publicarlos (prueba real)
    base = os.environ.get("URL_BASE_IMAGENES", "").rstrip("/")
    ahora = datetime.now(GUATEMALA)
    for archivo in sorted((RAIZ / "contenido").glob("*.json")):
        post = json.loads(archivo.read_text(encoding="utf-8"))
        # --preparar también prueba los pendientes de hoy en adelante (nunca los publica)
        prueba_pendiente = preparar and post.get("estado") == "pendiente" and post["fecha"] >= ahora.date().isoformat()
        if post.get("estado") != "aprobado" and not prueba_pendiente:
            continue
        cuando = datetime.fromisoformat(f"{post['fecha']}T{post['hora']}").replace(tzinfo=GUATEMALA)
        if cuando > ahora and not preparar:
            continue
        if post["cuenta"] == "axis" and AVISO not in post["caption"]:
            print(f"✖ {post['id']}: falta el aviso de riesgo; no se publica.")
            continue
        if prueba:
            print(f"→ publicaría {post['id']} en {post['cuenta']}")
            continue
        token = "".join((os.environ.get(TOKENS[post["cuenta"]]) or "").split())
        if not token or not base:
            sys.exit("Faltan el token de la cuenta o URL_BASE_IMAGENES.")
        if preparar:
            publicar_post(post, token, base, solo_preparar=True)
            pieza = "el video" if post.get("tipo") == "reel" else f"las {len(post['laminas'])} láminas"
            print(f"✔ {post['id']}: Instagram aceptó {pieza} y el texto (no se publicó)")
            continue
        media_id = publicar_post(post, token, base)
        post["estado"] = "publicado"
        post["media_id"] = media_id
        post["publicado_en"] = datetime.now(GUATEMALA).isoformat(timespec="minutes")
        archivo.write_text(json.dumps(post, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"✔ {post['id']} publicado (id {media_id})")


if __name__ == "__main__":
    main()
