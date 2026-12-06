# Gera a narração cena a cena na ElevenLabs (voz Liam, com timestamps por caractere).
# uso: python3 tools/voice.py   (lê roteiro.json, grava voz/<cena>.mp3 e voz/timing.json; chave via proxy)
import json, os, base64, re, urllib.request
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOICE, SPEED = 'TX3LPaxmHKxFdv7VOQHJ', 1.1
SUBS = [(r'\b2015\b', 'dois mil e quinze'), (r'\b34\b', 'trinta e quatro'), (r'Detran', 'Detrã')]
def spoken(s):
    s = s.replace('*', '').replace(' | ', ' ')
    for a, b in SUBS: s = re.sub(a, b, s)
    return s
meta = []
for sc in json.load(open(f'{root}/roteiro.json')):
    parts, offs, pos = [], [], 0
    for cid, anchor, txt in sc['lines']:
        sp = spoken(txt); offs.append((cid, anchor, txt, pos, pos + len(sp))); parts.append(sp); pos += len(sp) + 1
    body = json.dumps({'text': ' '.join(parts), 'model_id': 'eleven_multilingual_v2',
                       'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.35, 'speed': SPEED}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',
                                 data=body, headers={'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'})
    r = json.load(urllib.request.urlopen(req))
    open(f"{root}/voz/{sc['id']}.mp3", 'wb').write(base64.b64decode(r['audio_base64']))
    al = r['alignment']; st, en = al['character_start_times_seconds'], al['character_end_times_seconds']
    lines = [{'id': cid, 'anchor': anc, 'text': txt, 'start': st[a], 'end': en[b - 1]} for cid, anc, txt, a, b in offs]
    meta.append({'id': sc['id'], 'start': sc['start'], 'end': sc['end'], 'lines': lines})
    print(sc['id'], ' '.join(f"{l['id']}={l['end'] - l['start']:.1f}" for l in lines))
json.dump(meta, open(f'{root}/voz/timing.json', 'w'), ensure_ascii=False, indent=1)
