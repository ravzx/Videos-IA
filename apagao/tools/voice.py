# Gera a narração cena a cena na ElevenLabs (voz Brian, com timestamps por caractere).
# uso: python3 tools/voice.py  (só gera as cenas que ainda não têm mp3)
#   (lê roteiro.json, grava voz/<cena>.mp3 e voz/timing.json; chave via proxy)
import json, os, base64, re, urllib.request
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOICE, SPEED = 'nPczCjzI2devNBz1zQrb', 1.0  # Brian: grave e calmo (narrador de trailer)
SUBS = [(r'\b27\b', 'vinte e sete'), (r'\b14\b', 'catorze'), (r'\b30\b', 'trinta'), (r'\b200\b', 'duzentos'), (r'\b5\b', 'cinco'), (r'\b8\b', 'oito'), (r'1 ou 2', 'um ou dois'), (r'Opção 1', 'Opção um'), (r'Opção 2', 'Opção dois'), (r'parte 2', 'parte dois')]
def spoken(s):
    s = s.replace('*', '').replace(' | ', ' ')
    for a, b in SUBS: s = re.sub(a, b, s)
    return s
old = {m['id']: m for m in json.load(open(f'{root}/voz/timing.json'))} if os.path.exists(f'{root}/voz/timing.json') else {}
meta = []
for sc in json.load(open(f'{root}/roteiro.json')):
    if os.path.exists(f"{root}/voz/{sc['id']}.mp3") and sc['id'] in old and not any(l.get('est') for l in old[sc['id']]['lines']):
        meta.append(old[sc['id']]); continue                      # cena já gerada: não gasta crédito de novo
    parts, offs, pos = [], [], 0
    for cid, anchor, txt in sc['lines']:
        sp = spoken(txt); offs.append((cid, anchor, txt, pos, pos + len(sp))); parts.append(sp); pos += len(sp) + 1
    body = json.dumps({'text': ' '.join(parts), 'model_id': 'eleven_multilingual_v2',
                       'voice_settings': {'stability': 0.55, 'similarity_boost': 0.8, 'style': 0.25, 'speed': SPEED}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',
                                 data=body, headers={'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'})
    r = json.load(urllib.request.urlopen(req))
    open(f"{root}/voz/{sc['id']}.mp3", 'wb').write(base64.b64decode(r['audio_base64']))
    al = r['alignment']; st, en = al['character_start_times_seconds'], al['character_end_times_seconds']
    lines = [{'id': cid, 'anchor': anc, 'text': txt, 'start': st[a], 'end': en[b - 1]} for cid, anc, txt, a, b in offs]
    meta.append({'id': sc['id'], 'start': sc['start'], 'end': sc['end'], 'lines': lines})
    print(sc['id'], ' '.join(f"{l['id']}={l['end'] - l['start']:.1f}" for l in lines))
json.dump(meta, open(f'{root}/voz/timing.json', 'w'), ensure_ascii=False, indent=1)
