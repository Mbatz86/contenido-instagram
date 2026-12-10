"""Arma el video de un reel: escenas PNG (de reel.js) + transiciones + música suave.

Uso: python3 reel.py contenido/<reel>.json  → salida/<id>/reel.mp4 y portada.jpg
La música es un fondo instrumental generado aquí (libre de derechos).
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).parent
SR = 48000
FUNDIDO = 0.6  # segundos de transición entre escenas

# Progresiones suaves (frecuencias en Hz) por cuenta
ACORDES = {
    "psicologia": [  # Cmaj7 - Am7 - Fmaj7 - G6
        [130.81, 164.81, 196.00, 246.94],
        [110.00, 130.81, 164.81, 196.00],
        [87.31, 110.00, 130.81, 164.81],
        [98.00, 123.47, 146.83, 164.81],
    ],
    "axis": [  # Am - F - C - G, más grave
        [110.00, 130.81, 164.81],
        [87.31, 110.00, 130.81],
        [65.41, 98.00, 130.81],
        [98.00, 123.47, 146.83],
    ],
}


def musica(cuenta, segundos, destino):
    n = int(SR * segundos)
    t = np.arange(n) / SR
    audio = np.zeros(n)
    por_acorde = 4.0
    rng = np.random.default_rng(7)
    acordes = ACORDES[cuenta]
    i = 0
    while i * por_acorde < segundos:
        ini = int(i * por_acorde * SR)
        fin = min(n, int((i + 1) * por_acorde * SR + SR))  # se encima 1 s
        tt = t[ini:fin] - t[ini]
        largo = tt[-1] if len(tt) else 1
        env = np.minimum(1, tt / 1.2) * np.minimum(1, (largo - tt) / 1.2)
        for f in acordes[i % len(acordes)]:
            for det in (-0.6, 0.6):  # leve desafinado = pad cálido
                audio[ini:fin] += env * np.sin(2 * np.pi * (f + det) * tt + rng.random() * 6) * 0.06
                audio[ini:fin] += env * np.sin(2 * np.pi * 2 * (f + det) * tt) * 0.012
        # nota suave arriba, tipo campanita, al inicio de cada acorde
        top = acordes[i % len(acordes)][-1] * 2
        campana = np.exp(-tt * 1.8) * np.sin(2 * np.pi * top * tt) * 0.05
        audio[ini:fin] += campana
        i += 1
    # fade general de entrada y salida
    audio *= np.minimum(1, t / 1.5) * np.minimum(1, (segundos - t) / 2.0)
    audio = audio / (np.abs(audio).max() + 1e-9) * 0.35
    pcm = (np.stack([audio, audio], axis=1) * 32767).astype(np.int16)
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def main():
    post = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    d = RAIZ / "salida" / post["id"]
    escenas = post["escenas"]
    duraciones = [e.get("segundos", 4) for e in escenas]
    total = sum(duraciones) - FUNDIDO * (len(escenas) - 1)

    wav = d / "musica.wav"
    musica(post["cuenta"], total, wav)

    cmd = ["ffmpeg", "-y", "-loglevel", "error"]
    for k, dur in enumerate(duraciones):
        cmd += ["-loop", "1", "-framerate", "30", "-t", str(dur), "-i", str(d / f"escena-{k + 1}.png")]
    cmd += ["-i", str(wav)]
    filtros = []
    for k in range(len(escenas)):
        # zoom muy lento para que la imagen "respire"
        frames = int(duraciones[k] * 30)
        filtros.append(
            f"[{k}:v]scale=1188:2112,zoompan=z='1+0.04*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
            f":d=1:s=1080x1920:fps=30,format=yuv420p,setsar=1[v{k}]"
        )
    previo, offset = "v0", 0.0
    for k in range(1, len(escenas)):
        offset += duraciones[k - 1] - FUNDIDO
        filtros.append(f"[{previo}][v{k}]xfade=transition=fade:duration={FUNDIDO}:offset={offset:.2f}[x{k}]")
        previo = f"x{k}"
    cmd += [
        "-filter_complex", ";".join(filtros),
        "-map", f"[{previo}]", "-map", f"{len(escenas)}:a",
        "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-ar", "48000",
        "-t", f"{total:.2f}", "-movflags", "+faststart",
        str(d / "reel.mp4"),
    ]
    subprocess.run(cmd, check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(d / "escena-1.png"),
                    "-q:v", "2", str(d / "portada.jpg")], check=True)
    wav.unlink()
    print(f"✔ {post['id']}: reel.mp4 de {total:.1f} s")


if __name__ == "__main__":
    main()
