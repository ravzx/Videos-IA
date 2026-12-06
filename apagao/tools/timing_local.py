# Recria voz/timing.json sem gastar créditos: acha onde cada frase começa e termina pelos silêncios do mp3
# (casando com a duração conhecida de cada frase). Cenas sem mp3 ganham uma estimativa (~14 letras/s), marcada "est".
import json, os, re, subprocess
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DUR = {'a1': 1.3, 'a2': 3.1, 'a3': 3.3, 'b1': 4.2, 'b2': 5.3, 'b3': 1.9, 'b4': 2.2, 'c1': 2.6, 'c2': 3.0, 'c3': 2.6, 'd1': 3.5, 'd2': 2.8, 'd3': 1.8,
       'e1': 2.2, 'e2': 4.9, 'e3': 1.2, 'e4': 4.1, 'e5': 2.5, 'f1': 2.8, 'f2': 4.2, 'g1': 4.9, 'g2': 5.0, 'g3': 3.3, 'g4': 2.8, 'g5': 2.1}
def sil(f):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=n=-38dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', o)]; e = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', o)]
    return list(zip(s, e))
meta = []
for sc in json.load(open(f'{root}/roteiro.json')):
    f = f"{root}/voz/{sc['id']}.mp3"; lines = []
    if os.path.exists(f):
        S = sil(f); pos = 0.03
        for cid, anc, txt in sc['lines']:
            d = DUR[cid]; cand = [x for x in S if x[0] > pos + .4]
            best = min(cand, key=lambda x: abs(x[0] - pos - d)); lines.append({'id': cid, 'anchor': anc, 'text': txt, 'start': round(pos, 3), 'end': round(best[0], 3)})
            pos = best[1] - .03
    else:
        pos = 0
        for cid, anc, txt in sc['lines']:
            d = len(txt.replace('*', '').replace(' | ', ' ')) / 14.0; lines.append({'id': cid, 'anchor': anc, 'text': txt, 'start': round(pos, 3), 'end': round(pos + d, 3), 'est': True}); pos += d + .4
    meta.append({'id': sc['id'], 'start': sc['start'], 'end': sc['end'], 'lines': lines})
    print(sc['id'], ' '.join(f"{l['id']}={l['end'] - l['start']:.1f}" for l in lines))
json.dump(meta, open(f'{root}/voz/timing.json', 'w'), ensure_ascii=False, indent=1)
