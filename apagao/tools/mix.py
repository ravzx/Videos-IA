# uso: python3 tools/mix.py video_mudo.mp4 saida.mp4
# Narração (voz/, encaixada pelo vo.js) + trilha sintetizada (sfx/score.wav, já no tempo do vídeo) + efeitos presos à animação.
# Tempos dos efeitos em tempo do ROTEIRO (passam pelo warp). Efeitos e trilha abaixam quando a voz fala. Final em -14 LUFS.
import re, subprocess, sys, os, json, bisect, glob
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VO = json.loads(re.search(r'const VO = (\{.*?\});', open(f'{root}/vo.js').read()).group(1)); TB = VO['table']
def s2v(s):
    i = max(1, min(len(TB) - 1, bisect.bisect_left(TB, s))); a, b = TB[i - 1], TB[i]
    return (i - 1 + (0 if b == a else (s - a) / (b - a))) / VO['fps']
def f(name): return glob.glob(f'{root}/sfx/{name}.*')[0]
# (início, efeito, ganho dB, duração ou None, fade-in, fade-out)
EV = [
  (0.0, 'traffic', -15, 18.2, .3, .02), (0.2, 'birds', -16, 11.8, .5, 1.5),              # cena 1: cidade normal
  (12.6, 'humrise', -4, None, 0, 0),                                  # cena 2: zumbido subindo
  (18.2, 'crack', 0, None, 0, 0), (18.2, 'spark', -5, None, 0, 0),                          # estalo seco, depois silêncio
  (26.0, 'wind', -22, 14.0, 1.0, 1.0), (26.6, 'glassbreak', -4, None, 0, 0), (30.8, 'glassbreak', -9, None, 0, 0),   # cena 3
  (26.8, 'shouts', -13, 13.0, .5, 1.5), (27.0, 'caralarm', -10, None, 0, 0),
  (40.0, 'wind', -15, 14.4, 1.0, 1.2), (41.4, 'pen', -5, 1.9, 0, .2), (49.6, 'clunk', -9, None, 0, 0), (52.7, 'clunk', -6, None, 0, 0),   # cena 4
  (54.0, 'wind', -24, 16.0, 1.0, 1.0), (59.6, 'zap', -4, None, 0, 0), (59.65, 'spark', -6, None, 0, 0), (60.4, 'static', -15, 9.8, .3, 1.0),   # cena 5
  (70.0, 'wind_strong', -13, 14.2, 1.0, 1.0), (70.2, 'steps', -11, 13.8, .5, 1.0), (74.5, 'glasssteps', -9, None, 0, 0), (76.0, 'dogs', -14, None, 0, 0),   # cena 6
  (84.0, 'breath', -12, 15.8, .4, 1.0), (84.1, 'steps', -15, 4.6, .3, .6), (84.0, 'wind', -26, 16.0, 1, 1),   # cena 7
  (115.4, 'impact', 0, None, 0, 0),                                                         # impacto e corte seco
  (116.1, 'pop', -6, None, 0, 0), (116.95, 'tap', -4, None, 0, 0), (116.97, 'success', -6, None, 0, 0),   # CTA padrão
]
_peak = {}
def peak(name):
    if name not in _peak:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f(name), '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        _peak[name] = float(re.search(r'max_volume: ([-0-9.]+)', o).group(1))
    return -1 - _peak[name]
fmt = 'aformat=sample_rates=48000:channel_layouts=stereo'
FX_DB, SCORE_DB = -9, -15            # efeitos e trilha bem abaixo da voz (a narração fica na frente)
inp, filt = [], []
segs = [s for s in VO['segs'] if os.path.exists(f"{root}/voz/{s['file']}.mp3")]  # cena sem voz gerada ainda fica de fora
for i, sg in enumerate(segs):
    inp += ['-i', f"{root}/voz/{sg['file']}.mp3"]; ms = round(sg['at'] * 1000)
    filt.append(f"[{i+1}:a]atrim=start={sg['from']}:end={sg['to']},asetpts=PTS-STARTPTS,{fmt},afade=t=out:st={max(0, sg['to'] - sg['from'] - 0.05):.3f}:d=0.05,adelay={ms}|{ms}[v{i}]")
nv = len(segs); n = nv + 1
# voz do rádio: cópia da fala do abrigo (e4), filtrada e chiada, por baixo da narração
r = next(s for s in segs if s['file'] == 's5' and abs(s['at'] - s2v(63.6)) < 1.5) if any(s['file'] == 's5' for s in segs) else None
radio = []
if r:
    inp += ['-i', f"{root}/voz/s5.mp3"]; ms = round(r['at'] * 1000 + 90)
    filt.append(f"[{n}:a]atrim=start={r['from']}:end={r['to']},asetpts=PTS-STARTPTS,{fmt},highpass=f=700,lowpass=f=2600,acrusher=bits=6:mix=.4,volume=-9dB,adelay={ms}|{ms}[rad]")
    radio = ['[rad]']; n += 1
for j, (t, name, db, dur, fin, fo) in enumerate(EV):
    k = n + j; inp += ['-i', f(name)]; v0 = s2v(t); ms = round(v0 * 1000)
    ch = f'[{k}:a]{fmt}'
    if dur:
        dv = s2v(t + dur) - v0
        ch += f',aloop=loop=-1:size=2e6,atrim=0:{dv:.3f},asetpts=PTS-STARTPTS'
        if fin: ch += f',afade=t=in:d={fin}'
        if fo: ch += f',afade=t=out:st={max(0, dv - fo):.2f}:d={fo}'
    ch += f',volume={db + FX_DB + peak(name):.1f}dB,adelay={ms}|{ms}[e{j}]'
    filt.append(ch)
ks = n + len(EV); inp += ['-i', f('score')]
filt.append(f'[{ks}:a]{fmt},volume={SCORE_DB + peak("score"):.1f}dB[sc]')
filt.append(''.join(f'[v{i}]' for i in range(nv)) + f'amix=inputs={nv}:normalize=0,apad,atrim=0:{VO['total']},asplit=3[vo][vsc][vsc2]')
filt.append(''.join(f'[e{j}]' for j in range(len(EV))) + ''.join(radio) + f'amix=inputs={len(EV) + len(radio)}:normalize=0[fx]')
filt.append('[fx][vsc]sidechaincompress=threshold=0.02:ratio=6:attack=10:release=500[fxd]')
filt.append('[sc][vsc2]sidechaincompress=threshold=0.02:ratio=4:attack=20:release=700[scd]')
filt.append(f"[vo][fxd][scd]amix=inputs=3:normalize=0,atrim=0:{VO['total']},loudnorm=I=-14:TP=-1.5:LRA=11[a]")
cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', sys.argv[1], *inp, '-filter_complex', ';'.join(filt),
       '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True); print('ok', sys.argv[2], len(EV), 'sons')
