"""Verifica que los tokens de Instagram funcionan, sin publicar nada.
Nunca imprime los tokens: solo el usuario de cada cuenta y qué servidor respondió."""
import json, os, urllib.parse, urllib.request

CUENTAS = {"psicologia": "IG_TOKEN_PSICOLOGIA", "axis": "IG_TOKEN_AXIS"}
SERVIDORES = {
    "graph.instagram.com": "https://graph.instagram.com/v21.0/me?fields=user_id,username",
    "graph.facebook.com": "https://graph.facebook.com/v21.0/me?fields=id,name",
}

for cuenta, var in CUENTAS.items():
    token = "".join((os.environ.get(var) or "").split())
    if not token:
        print(f"✖ {cuenta}: falta el secreto {var}")
        continue
    print(f"  {cuenta}: el código tiene {len(token)} caracteres y empieza con '{token[:4]}…'")
    for host, url in SERVIDORES.items():
        try:
            with urllib.request.urlopen(f"{url}&access_token={urllib.parse.quote(token)}", timeout=30) as r:
                datos = json.load(r)
            print(f"✔ {cuenta}: responde {host} → {datos.get('username') or datos.get('name')} (id {datos.get('user_id') or datos.get('id')})")
        except urllib.error.HTTPError as e:
            msg = json.loads(e.read() or b"{}").get("error", {}).get("message", str(e))
            print(f"· {cuenta}: {host} no acepta este token ({msg[:120]})")
