# uso: python3 tools/mix.py video_mudo.mp4 saida.mp4
# Narração (voz/, encaixada pelo vo.js) + ambientes e efeitos presos aos momentos da animação.
# Os tempos abaixo são do ROTEIRO (0–120 s) e passam pelo time warp da narração. Efeitos abaixam quando a voz fala. Final em -14 LUFS.
import re, subprocess, sys, os, json, bisect
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VO = json.loads(re.search(r'const VO = (\{.*?\});', open(f'{root}/vo.js').read()).group(1))
TB = VO['table']
def s2v(s):  # tempo do roteiro -> tempo do vídeo (inverso da tabela do warp)
    i = max(1, min(len(TB) - 1, bisect.bisect_left(TB, s)))
    a, b = TB[i - 1], TB[i]
    return (i - 1 + (0 if b == a else (s - a) / (b - a))) / VO['fps']
# (início s, efeito, ganho dB, duração s ou None = som inteiro, fade-in s)
EV = [
  (0.20, 'keys', -4, None, 0), (1.25, 'keys', -9, None, 0), (1.95, 'notes', -6, None, 0), (3.90, 'notes', -9, None, 0),
  (5.70, 'whoosh', -11, None, 0),
  (5.80, 'street', -13, 13.0, .8), (16.8, 'whoosh', -11, None, 0), (18.0, 'warehouse', -12, 8.4, .8), (24.0, 'gavel', -1, None, 0),
  (25.9, 'drive', -11, 5.2, .5), (30.4, 'garage', -15, 16.0, 1.0), (31.6, 'whoosh', -13, None, 0),
  (32.75, 'trunk', -5, None, 0), (35.1, 'whoosh', -13, None, 0), (35.5, 'carpet', -5, None, 0),
  (38.25, 'drill', -4, None, 0), (39.05, 'drill', -4, None, 0), (39.85, 'drill', -4, None, 0), (40.65, 'drill', -4, None, 0),
  (41.4, 'plate', -4, None, 0), (41.85, 'plastic', -6, None, 0), (43.2, 'plastic', -9, None, 0),
  (46.4, 'whoosh', -8, None, 0), (47.4, 'whoosh', -10, None, 0), (46.5, 'room', -15, 19.6, 1.0),
  (49.8, 'count', -8, 6.9, .3), (58.0, 'phoneon', -6, None, 0), (63.65, 'vibrate', -3, None, 0), (64.75, 'vibrate', -3, None, 0),
  (65.4, 'static', -14, 11.75, .8), (77.05, 'hangup', -6, None, 0),
  (77.8, 'room', -15, 9.4, 1.0), (80.2, 'countfast', -7, 6.9, .3), (87.0, 'room', -24, 8.4, 1.5),
  (95.3, 'vibrate', -3, None, 0), (96.4, 'vibrate', -3, None, 0), (97.6, 'whoosh', -13, None, 0), (99.5, 'whoosh', -9, None, 0),
  (99.7, 'idle', -9, 7.0, 1.0), (105.8, 'drone', -11, 14.2, 1.5), (106.2, 'whoosh', -10, None, 0), (116.0, 'impact', -1, None, 0),
  (118.1, 'pop', -6, None, 0), (118.93, 'tap', -4, None, 0), (118.95, 'success', -6, None, 0),
]
_peak = {}
def peak(name):  # normaliza cada efeito pelo pico (-1 dBFS) antes do ganho
    if name not in _peak:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{root}/sfx/{name}.mp3', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        _peak[name] = float(re.search(r'max_volume: ([-0-9.]+)', o).group(1))
    return -1 - _peak[name]
fmt = 'aformat=sample_rates=48000:channel_layouts=stereo'
inp, filt = [], []
segs = VO['segs']
for i, sg in enumerate(segs):
    inp += ['-i', f"{root}/voz/{sg['file']}.mp3"]; ms = round(sg['at'] * 1000)
    filt.append(f"[{i+1}:a]atrim=start={sg['from']}:end={sg['to']},asetpts=PTS-STARTPTS,{fmt},afade=t=out:st={max(0, sg['to'] - sg['from'] - 0.05):.3f}:d=0.05,adelay={ms}|{ms}[v{i}]")
nv = len(segs)
for j, (t, name, db, dur, fin) in enumerate(EV):
    k = 1 + nv + j; inp += ['-i', f'{root}/sfx/{name}.mp3']; v0 = s2v(t); ms = round(v0 * 1000)
    ch = f'[{k}:a]{fmt}'
    if dur:  # camas: duração convertida para o tempo do vídeo; repete se precisar, corta e faz fade
        dv = s2v(t + dur) - v0
        ch += f',aloop=loop=-1:size=2e6,atrim=0:{dv:.3f},asetpts=PTS-STARTPTS'
        if fin: ch += f',afade=t=in:d={fin}'
        ch += f',afade=t=out:st={max(0, dv - 1.0):.2f}:d=1.0'
    ch += f',volume={db + peak(name):.1f}dB,adelay={ms}|{ms}[e{j}]'
    filt.append(ch)
filt.append(''.join(f'[v{i}]' for i in range(nv)) + f'amix=inputs={nv}:normalize=0,asplit=2[vo][vsc]')
filt.append(''.join(f'[e{j}]' for j in range(len(EV))) + f'amix=inputs={len(EV)}:normalize=0[fx]')
filt.append('[fx][vsc]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=400[fxd]')
filt.append(f"[vo][fxd]amix=inputs=2:normalize=0,atrim=0:{VO['total']},loudnorm=I=-14:TP=-1.5:LRA=11[a]")
cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', sys.argv[1], *inp, '-filter_complex', ';'.join(filt),
       '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True); print('ok', sys.argv[2], len(EV), 'sons')
