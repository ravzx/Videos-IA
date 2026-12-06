# uso: python3 tools/mix.py video_mudo.mp4 saida.mp4
# Sem voz e sem música: só ambientes (camas) e efeitos presos aos momentos da animação. Final em -14 LUFS.
import re, subprocess, sys, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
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
]
_peak = {}
def peak(name):  # normaliza cada efeito pelo pico (-1 dBFS) antes do ganho
    if name not in _peak:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{root}/sfx/{name}.mp3', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        _peak[name] = float(re.search(r'max_volume: ([-0-9.]+)', o).group(1))
    return -1 - _peak[name]
fmt = 'aformat=sample_rates=48000:channel_layouts=stereo'
inp, filt = [], []
for j, (t, name, db, dur, fin) in enumerate(EV):
    inp += ['-i', f'{root}/sfx/{name}.mp3']; ms = round(t * 1000)
    ch = f'[{j+1}:a]{fmt}'
    if dur:  # camas: repete se precisar, corta e faz fade
        ch += f',aloop=loop=-1:size=2e6,atrim=0:{dur},asetpts=PTS-STARTPTS'
        if fin: ch += f',afade=t=in:d={fin}'
        ch += f',afade=t=out:st={max(0, dur - 1.0):.2f}:d=1.0'
    ch += f',volume={db + peak(name):.1f}dB,adelay={ms}|{ms}[e{j}]'
    filt.append(ch)
filt.append(''.join(f'[e{j}]' for j in range(len(EV))) + f'amix=inputs={len(EV)}:normalize=0,atrim=0:120,loudnorm=I=-14:TP=-1.5:LRA=11[a]')
cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', sys.argv[1], *inp, '-filter_complex', ';'.join(filt),
       '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True); print('ok', sys.argv[2], len(EV), 'sons')
