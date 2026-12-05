# uso: python3 tools/mix.py video_mudo.mp4 saida.mp4
# Narração (voz/) + efeitos (sfx/eventos.json, tempos do roteiro original remapeados pelo vo.js).
# Os efeitos abaixam sozinhos quando a voz fala (sidechain).
import json, re, subprocess, sys, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VO = json.loads(re.search(r'const VO = (\{.*?\});', open(f'{root}/vo.js').read()).group(1))
knots = VO['knots']
def old2new(t):  # eventos.json já vem no tempo do vídeo final (tools/events.js)
    return t
ev = json.load(open(f'{root}/sfx/eventos.json'))
_peak = {}
def peak(name):  # normaliza cada efeito pelo pico (-1 dBFS) antes do ganho do evento
    if name not in _peak:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{root}/sfx/{name}.mp3', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        _peak[name] = float(re.search(r'max_volume: ([-0-9.]+)', o).group(1))
    return -1 - _peak[name]
SUST = {'applause': 2.0, 'airport': 2.4, 'steps': 1.9, 'counter': 1.4, 'typing': 1.4, 'rise': 1.4, 'plane': 1.4}  # sons contínuos (fade in/out)
inp, filt = [], []
fmt = 'aformat=sample_rates=48000:channel_layouts=stereo'
for i, sg in enumerate(VO['segs']):  # cada frase recortada e encaixada no seu tempo
    inp += ['-i', f"{root}/voz/{sg['file']}.mp3"]; ms = round(sg['at'] * 1000)
    filt.append(f"[{i+1}:a]atrim=start={sg['from']}:end={sg['to']},asetpts=PTS-STARTPTS,{fmt},afade=t=out:st={max(0, sg['to'] - sg['from'] - 0.05):.3f}:d=0.05,adelay={ms}|{ms}[v{i}]")
nv = len(VO['segs'])
for j, (t, name, db) in enumerate(ev):
    k = 1 + nv + j; inp += ['-i', f'{root}/sfx/{name}.mp3']; ms = round(old2new(t) * 1000)
    filt.append(f'[{k}:a]{fmt},afade=t=out:st=2.6:d=0.6,volume={db + peak(name):.1f}dB,adelay={ms}|{ms}[e{j}]' if name not in SUST
                else f'[{k}:a]{fmt},afade=t=in:d=0.3,afade=t=out:st={SUST[name]}:d=0.6,volume={db + peak(name):.1f}dB,adelay={ms}|{ms}[e{j}]')
filt.append(''.join(f'[v{i}]' for i in range(nv)) + f'amix=inputs={nv}:normalize=0,asplit=2[vo][vsc]')
filt.append(''.join(f'[e{j}]' for j in range(len(ev))) + f'amix=inputs={len(ev)}:normalize=0[fx]')
filt.append('[fx][vsc]sidechaincompress=threshold=0.04:ratio=3:attack=15:release=350[fxd]')
filt.append('[vo][fxd]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]')
cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', sys.argv[1], *inp, '-filter_complex', ';'.join(filt),
       '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True); print('ok', sys.argv[2], len(ev), 'efeitos')
