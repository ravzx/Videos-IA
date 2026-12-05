# Gera a narração cena a cena na ElevenLabs (com timestamps por caractere).
# uso: python3 tools/voice.py scenes.json voz/   (chave via proxy: header xi-api-key)
import json, sys, os, base64, re, urllib.request
VOICE = 'TX3LPaxmHKxFdv7VOQHJ'  # Liam
SPEED = 1.0
SUBS = [  # como deve ser FALADO
    (r'\b50 reais\b', 'cinquenta reais'), (r'\b50\b', 'cinquenta'), (r'\bDICT\b', 'Dícti'), (r'\bSPI\b', 'ésse pê í'),
    (r'6 de novembro de 2026', 'seis de novembro de dois mil e vinte e seis'),
    (r'319,7 milhões', 'trezentos e dezenove vírgula sete milhões'), (r'180 bilhões', 'cento e oitenta bilhões'),
    (r'\b40 segundos\b', 'quarenta segundos'),
    (r'\banos 80\b', 'anos oitenta'), (r'\b12 tipos\b', 'doze tipos'), (r'\b8 tipos\b', 'oito tipos'),
    (r'\b2010\b', 'dois mil e dez'), (r'\b2011\b', 'dois mil e onze'), (r'\b3 pinos\b', 'três pinos'),
]
def spoken(s):
    s = s.replace('*', '')
    for a, b in SUBS: s = re.sub(a, b, s)
    return s
scenes = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
meta = []
for sc in scenes:
    parts, offs, pos = [], [], 0
    for cid, txt in sc['lines']:
        # ' | ' = quebra de legenda (não muda a fala)
        for k, piece in enumerate(txt.split(' | ')):
            sp = spoken(piece); offs.append((cid, k, piece, pos, pos + len(sp))); parts.append(sp); pos += len(sp) + 1
    text = ' '.join(parts)
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2',
                       'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.3, 'speed': SPEED}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',
                                 data=body, headers={'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'})
    r = json.load(urllib.request.urlopen(req))
    open(f"{out}/{sc['id']}.mp3", 'wb').write(base64.b64decode(r['audio_base64']))
    al = r['alignment']; st, en = al['character_start_times_seconds'], al['character_end_times_seconds']
    cues = []
    for cid, k, piece, a, b in offs:
        cues.append({'id': cid, 'part': k, 'text': piece, 'start': st[a], 'end': en[b - 1]})
    meta.append({'id': sc['id'], 'text': text, 'speech_end': en[-1], 'cues': cues})
    print(sc['id'], round(en[-1], 2), 'de', sc['end'] - sc['start'])
json.dump(meta, open(f'{out}/timing.json', 'w'), ensure_ascii=False, indent=1)
