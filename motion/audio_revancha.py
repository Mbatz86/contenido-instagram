"""Audio original para el reel 'revancha': latido que se acelera, golpe en la caída y calma al final."""
import sys, wave
import numpy as np
SR = 48000; T = 23.0
t = np.arange(int(SR * T)) / SR
a = np.zeros_like(t)
def bpm(x):
    if x < 5: return 72
    if x < 11: return 72 + 66 * (1 - (1 - min(1, (x - 5) / 3)) ** 3)
    if x < 13.5: return 138
    return max(66, 138 - 60 * min(1, (x - 13.5) / 4))
# latidos (lub-dub)
x = 0.4
while x < 21.5:
    for off, f, amp in ((0, 55, 1.0), (0.16, 48, 0.7)):
        i0 = int((x + off) * SR); n = int(0.18 * SR); tt = np.arange(n) / SR
        g = 1.0 if 5 <= x < 13.5 else 0.55
        a[i0:i0 + n] += g * amp * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 22)
    x += 60 / bpm(x)
# drone oscuro que sube en tensión
dr = 0.10 * np.sin(2 * np.pi * 55 * t) + 0.06 * np.sin(2 * np.pi * 82.4 * t + np.sin(2 * np.pi * 0.2 * t))
tension = np.clip((t - 4.5) / 2, 0, 1) * np.clip((13.5 - t) / 1.5, 0, 1)
a += dr * (0.35 + 0.65 * tension)
# golpe en la caída (5 s)
i0 = int(5.0 * SR); n = int(1.6 * SR); tt = np.arange(n) / SR
a[i0:i0 + n] += 1.3 * np.sin(2 * np.pi * (60 * np.exp(-tt * 3) + 30) * tt) * np.exp(-tt * 2.5)
rng = np.random.default_rng(3)
a[i0:i0 + n] += 0.25 * rng.standard_normal(n) * np.exp(-tt * 9)
# calma: acorde cálido desde 13.5 s
calma = np.clip((t - 13.3) / 1.5, 0, 1)
for f in (220.0, 277.18, 329.63, 440.0):
    a += calma * 0.05 * np.sin(2 * np.pi * f * t)
for t0 in (0.3, 5.6, 7.1, 8.9, 11.0, 13.6, 14.3, 15.4, 16.5, 18.6):
    i0 = int(t0 * SR); n = int(0.08 * SR); tt = np.arange(n) / SR
    a[i0:i0 + n] += 0.45 * np.sin(2 * np.pi * 620 * tt) * np.exp(-tt * 45)
a *= np.minimum(1, t / 0.4) * np.clip((T - t) / 1.8, 0, 1)
a = a / np.abs(a).max() * 0.6
pcm = (np.stack([a, a], 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
