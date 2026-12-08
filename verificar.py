"""Verifica que cada token puede ver su cuenta de Instagram, sin publicar nada.
Nunca imprime los tokens."""
import json, os, urllib.parse, urllib.request
CUENTAS = {"psicologia": ("IG_TOKEN_PSICOLOGIA", "17841460256518432"),
           "axis": ("IG_TOKEN_AXIS", "17841479661089478")}
ok = True
for cuenta, (var, ig) in CUENTAS.items():
    token = "".join((os.environ.get(var) or "").split())
    url = f"https://graph.facebook.com/v21.0/{ig}?fields=username,media_count&access_token={urllib.parse.quote(token)}"
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            d = json.load(r)
        print(f"✔ {cuenta}: conectada como @{d.get('username')} ({d.get('media_count')} publicaciones)")
    except urllib.error.HTTPError as e:
        ok = False
        msg = json.loads(e.read() or b"{}").get("error", {}).get("message", str(e))
        print(f"✖ {cuenta}: {msg[:160]}")
raise SystemExit(0 if ok else 1)
