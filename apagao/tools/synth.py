# Trilha original e efeitos que faltam, sintetizados em numpy (sem música existente, sem API).
# uso: python3 tools/synth.py  -> sfx/score.wav (trilha inteira, no tempo do VÍDEO) e efeitos curtos em sfx/*.wav
import numpy as np, json, re, os, wave, bisect
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SR = 48000; rng = np.random.default_rng(7)
VO = json.loads(re.search(r'const VO = (\{.*?\});', open(f'{root}/vo.js').read()).group(1)); TB = VO['table']
def s2v(s):
    i = max(1, min(len(TB) - 1, bisect.bisect_left(TB, s))); a, b = TB[i - 1], TB[i]
    return (i - 1 + (0 if b == a else (s - a) / (b - a))) / VO['fps']
def save(name, x):
    x = np.atleast_2d(x); x = x if x.shape[0] == 2 else np.vstack([x, x])
    x = x / max(1e-9, np.abs(x).max()) * .89
    with wave.open(f'{root}/sfx/{name}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32767).astype('<i2').tobytes())
def T(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi):          # filtro passa-faixa por FFT
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))
def reverb(x, dur=2.5, wet=.35, seed=1):
    r = np.random.default_rng(seed); n = int(dur * SR); ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / dur)
    ir = band(ir, 200, 6000); ir /= np.sqrt((ir ** 2).sum())
    N = len(x) + n; y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]
    return x * (1 - wet) + y * wet * 3
def place(buf, x, t, g=1.0):
    i = int(t * SR); n = min(len(x), len(buf) - i)
    if n > 0 and i >= 0: buf[i:i + n] += x[:n] * g
def env(n, a, r):
    e = np.ones(n); ia, ir = int(a * SR), int(r * SR)
    if ia: e[:ia] = np.linspace(0, 1, ia)
    if ir: e[-ir:] *= np.linspace(1, 0, ir)
    return e
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# ---------- instrumentos ----------
def piano(m, d=4.0, v=1.0):
    t = T(d); f = hz(m); x = np.zeros_like(t)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + .0004 * k * k); x += np.sin(2 * np.pi * fk * t) * np.exp(-t * (1.2 + k * .9)) / k ** 1.2
    x += band(rng.standard_normal(len(t)), 800, 4000) * np.exp(-t * 60) * .08
    return x * env(len(t), .004, .3) * v
def strings(ms, d, att=1.5, rel=1.5, trem=0.0, bright=2500):
    t = T(d); x = np.zeros_like(t)
    for m in ms:
        for vo in (-.07, .0, .08):
            f = hz(m) * 2 ** (vo / 12 * .25); ph = 2 * np.pi * f * (t + .002 * np.sin(2 * np.pi * 5.3 * t + m)) 
            for k in range(1, 12): x += np.sin(k * ph) / k * (.6 if k % 2 == 0 else 1)
    x = band(x, 60, bright)
    if trem: x *= .55 + .45 * np.sin(2 * np.pi * trem * t) ** 2
    return x * env(len(t), att, rel) / len(ms)
def drone(d, f0=41.2):
    t = T(d); x = np.sin(2 * np.pi * f0 * t) + .6 * np.sin(2 * np.pi * f0 * 1.5 * t + .3) + .35 * np.sin(2 * np.pi * (f0 * 2 + .4) * t)
    x *= .75 + .25 * np.sin(2 * np.pi * .13 * t)
    x += band(rng.standard_normal(len(t)), 30, 180) * .5
    return x * env(len(t), 2.0, 2.0)
def thump(f0=55, d=.5, v=1.0):
    t = T(d); f = f0 * (1 + 1.2 * np.exp(-t * 30)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) * v
def heartbeat(): return np.concatenate([thump(52, .22), np.zeros(int(.04 * SR))])[:int(.26 * SR)] , thump(46, .5, .7)
def tom(v=1.0): t = T(1.2); return (thump(70, 1.2) * .8 + band(rng.standard_normal(len(t)), 60, 400) * np.exp(-t * 14) * .4) * v
# ---------- trilha (tempo do vídeo) ----------
L = VO['total'] + 1.0; N = int(L * SR); S = np.zeros(N)
v = s2v
# Cena 1: piano solto
for i, (s, m) in enumerate([(0.3, 69), (1.6, 64), (2.9, 72), (4.6, 67), (6.4, 71), (7.8, 64), (9.6, 69), (11.0, 60)]):
    place(S, piano(m, 4.5, .55), v(s))
place(S, strings([45, 52], v(12.3) - v(0.2), 2.5, 1.2, bright=1200), v(0.2), .25)
# Cena 2: tensão sobe até o estalo; silêncio total; depois drone grave e longo
a, b = v(12.0), v(18.2)
place(S, strings([45, 48, 52], b - a, 3.0, .02, trem=6, bright=3000) * np.linspace(.3, 1, int((b - a) * SR)), a, .5)
d0 = v(19.6); place(S, drone(v(26.4) - d0, 41.2), d0, .9)
# Cena 3: drone + cordas tensas + batida de coração lenta
a = v(25.8); b = v(40.3)
place(S, drone(b - a, 38.9), a, .8); place(S, strings([50, 51, 57], b - a, 2.0, 2.0, trem=7, bright=2600), a, .35)
lub, dub = heartbeat(); k = a + .3
while k < b - .6: place(S, lub, k, .9); place(S, dub, k + .26, .9); k += 1.15
# Cena 4: a trilha some (só piano baixinho no começo); fica o vento
a = v(40.0); place(S, strings([45, 52], v(47) - a, .4, 4.0, bright=900), a, .25)
# Cena 5: depois do rádio, cordas entram subindo devagar
a, b = v(60.6), v(70.3)
place(S, strings([45, 52, 57, 60], b - a, 6.0, 1.0, bright=1800) * np.linspace(.2, 1, int((b - a) * SR)), a, .6)
# Cena 6: épica e contida: drone, acordes de cordas, tambores lentos
a, b = v(69.8), v(84.0)
place(S, drone(b - a, 41.2), a, .7)
chords = [[45, 52, 57, 60], [41, 48, 57, 60], [43, 50, 55, 62], [40, 47, 55, 59]]; cl = (b - a) / 4
for i, c in enumerate(chords): place(S, strings(c, cl + .8, 1.2, 1.0, bright=2200), a + i * cl, .7)
k = a + .5
while k < b - .5: place(S, tom(.8), k, .8); k += 2.3
# Cena 7: corte seco; piano lento nota por nota
for i, s in enumerate([85.6, 88.4, 91.0, 93.6, 96.0, 98.2]): place(S, piano([64, 60, 62, 57, 59, 52][i], 5, .6), v(s))
# Cena 8: batida de coração acelerando
a, b = v(100.0), v(110.2); k = a; per = 1.1
while k < b: place(S, lub, k, 1.0); place(S, dub, k + min(.26, per * .3), 1.0); k += per; per = max(.42, per * .93)
# Cena 9: pulso grave até o impacto; depois silêncio
a, b = v(110.2), v(115.4)
place(S, drone(b - a + .1, 36.7) * env(int((b - a + .1) * SR), .5, .02), a, .8)
k = a
while k < b - .2: place(S, thump(48, .4, .8), k, 1.0); k += .55
S = reverb(S, 3.0, .3)
S[int(v(115.4) * SR):] = 0                                                              # corte seco
# leve estéreo
Sst = np.vstack([S, np.roll(S, 240) * .97])
save('score', Sst)
# ---------- efeitos ----------
def noise(d): return rng.standard_normal(int(d * SR))
t = T(14); w = band(noise(14), 150, 900) * (.6 + .4 * np.sin(2 * np.pi * .21 * t) * np.sin(2 * np.pi * .07 * t + 1)); save('wind', w * env(len(t), 1, 1))
t = T(14); w = band(noise(14), 100, 1400) * (.5 + .5 * np.abs(np.sin(2 * np.pi * .17 * t))) ** 1.5; save('wind_strong', w * env(len(t), 1, 1))
# pássaros
B = np.zeros(int(10 * SR))
for i in range(16):
    d = .08 + rng.random() * .1; tt = T(d); f = 3000 + rng.random() * 1500 + 1500 * np.sin(np.pi * tt / d)
    c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2; place(B, c, rng.random() * 9.6, .3 + rng.random() * .7)
save('birds', reverb(B, 1.2, .3))
# alarme de carro: dois tons alternando, morrendo aos poucos
t = T(10); f = np.where(np.sin(2 * np.pi * 2.2 * t) > 0, 950, 720); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5
x = band(x, 300, 3500) * np.exp(-t * .28) * (1 - np.clip((t - 7.5) / 2.5, 0, 1)) * (1 - .4 * np.clip((t - 5) / 4, 0, 1) * (np.sin(2 * np.pi * 3 * t) > .6))
save('caralarm', reverb(x, 1.5, .4))
# vidro quebrando
t = T(1.6); x = band(noise(1.6), 2000, 9000) * np.exp(-t * 7) * .6
for i in range(40):
    tt = T(.25); f = 2500 + rng.random() * 6000; place(x, np.sin(2 * np.pi * f * tt) * np.exp(-tt * (20 + rng.random() * 30)) * .4, .02 + rng.random() ** 2 * 1.0)
x[:int(.03 * SR)] += band(noise(.03), 200, 3000) * 2
save('glassbreak', reverb(x, 1.0, .25))
# gritos distantes (vogais com glissando, bem abafadas)
G = np.zeros(int(5 * SR))
for i in range(5):
    d = .5 + rng.random() * .6; tt = T(d); f0 = 330 + rng.random() * 200; f = f0 * (1 + .25 * np.sin(np.pi * tt / d)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 10)); x = band(x, 500, 1600) * np.sin(np.pi * tt / d)
    place(G, x, rng.random() * 4.2, .5 + rng.random() * .5)
save('shouts', reverb(band(G, 300, 2000), 2.5, .7))
# zumbido elétrico subindo
t = T(6.2); f = 60 * (1 + 2.2 * (t / 6.2) ** 2); ph = 2 * np.pi * np.cumsum(f) / SR
x = sum(np.sin(k * ph) / k for k in range(1, 14)) * (t / 6.2) ** 1.5; x += band(noise(6.2), 2000, 8000) * (t / 6.2) ** 3 * .3
save('humrise', x * env(len(t), .3, .01))
# estalo seco
t = T(1.0); x = band(noise(1.0), 100, 8000) * np.exp(-t * 25) + np.sin(2 * np.pi * 50 * t) * np.exp(-t * 6) * .8; save('crack', x)
# respiração (inspira / expira)
R_ = np.zeros(int(16 * SR)); k = 0.0
while k < 15:
    for d, g in ((1.1, .6), (1.4, .8)):
        tt = T(d); place(R_, band(noise(d), 300, 2500) * np.sin(np.pi * tt / d) ** 2 * g, k); k += d + .15
    k += .5
save('breath', R_)
# cães muito longe
D = np.zeros(int(8 * SR))
for s in (1.0, 1.35, 4.6, 5.0, 5.3):
    d = .14; tt = T(d); f = 520 * (1 - .3 * tt / d); ph = 2 * np.pi * np.cumsum(f) / SR
    x = band(sum(np.sin(k * ph) / k for k in range(1, 12)) + noise(d) * .3, 300, 1500) * np.sin(np.pi * tt / d) ** .5; place(D, x, s)
save('dogs', reverb(band(D, 250, 1200), 3.0, .8))
# passos em cacos de vidro
P = np.zeros(int(3 * SR))
for s in (.2, 1.0, 1.8, 2.6): place(P, band(noise(.18), 2500, 9000) * np.exp(-T(.18) * 18) * .5 + band(noise(.18), 100, 900) * np.exp(-T(.18) * 30), s)
save('glasssteps', P)
print('ok', round(L, 1), 's')
