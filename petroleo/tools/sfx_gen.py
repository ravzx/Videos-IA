# Gera os efeitos de sfx/biblioteca.json na ElevenLabs (pula os que já existem)
import json, os, urllib.request
d = os.path.join(os.path.dirname(__file__), '..', 'sfx')
lib = json.load(open(f'{d}/biblioteca.json'))
for name, (prompt, dur) in lib.items():
    out = f'{d}/{name}.mp3'
    if os.path.exists(out): continue
    body = json.dumps({'text': prompt, 'duration_seconds': max(0.5, dur), 'prompt_influence': 0.55}).encode()
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', data=body,
                                 headers={'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'})
    open(out, 'wb').write(urllib.request.urlopen(req).read()); print('ok', name)
