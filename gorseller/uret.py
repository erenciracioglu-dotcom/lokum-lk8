# -*- coding: utf-8 -*-
"""LOKUM LK-8 gorselleri: ayni istemleri Qwen Image 2.1 Turbo ve FLUX 3 Klein ile ayri ayri uretir.
Kullanim:  python uret.py kuyruk [qwen|flux|hepsi]   -> isleri ComfyUI kuyruguna atar
           python uret.py durum                      -> bitenleri bu klasore kopyalar, durumu yazar
ComfyUI 8189 portunda acik olmali. Is bitince ComfyUI kapatilir (Eren'in kurali)."""
import json, sys, os, shutil, urllib.request

URL = 'http://127.0.0.1:8189'
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = r'D:\ComfyUI\ComfyUI\output'
STATE = os.path.join(HERE, 'isler.json')

STYLE = ('1990s video game box cover art, hand-painted airbrush illustration with bold saturated colors, '
         'dramatic lighting, dynamic composition, highly detailed, slight print grain. ')
NOTEXT = ' No text, no letters, no logo, no watermark.'
JOBS = {
    'nisanci': (1152, 864, STYLE + 'A small cream-white retro rocket ship with a teal fin and a round pink cockpit window flies to the right through deep purple outer space, firing bright yellow laser bolts. A flock of angry white seagulls wearing tiny glass space helmets dives toward it, and one enormous seagull wearing a golden crown looms in the background. A ringed orchid-purple planet and scattered stars fill the sky. Small explosions and sparks.' + NOTEXT),
    'platform': (1152, 864, STYLE + 'A cheerful chubby pink cube-shaped creature made of Turkish delight, dusted with powdered sugar, with two small dark oval eyes, a tiny smile and stubby little feet, leaps joyfully across grassy floating platforms. Lavender sky, rolling pastel purple hills, fluffy cream clouds, a big warm yellow sun. Golden hazelnuts float in an arc for it to collect. A grumpy dark-purple beetle walks on the grass and a striped bee buzzes nearby. A red goal flag waves on a distant hill.' + NOTEXT),
    'boss': (1152, 864, STYLE + 'Three comical giant villains tower menacingly over a tiny brave pink cube-shaped hero seen from behind in the foreground: an angry turquoise teapot puffing steam with a furious face, a grumpy green cactus in a clay pot with a pink flower on its head and clenched arms, and a dark indigo cube monster with red horns, glowing eyes and jagged white teeth. Glowing yellow energy orbs fly through the air. Dark purple brick arena, dramatic underlighting, epic showdown mood.' + NOTEXT),
    'bulmaca': (1152, 864, STYLE + 'Inside a cozy candy warehouse, a small pink cube-shaped creature with two dark oval eyes and stubby feet pushes a large pink cube of Turkish delight dusted with powdered sugar across a checkered tile floor toward a glowing golden target plate. Wooden shelves are stacked with colorful candy cubes in pink, mint green and lemon yellow. Purple brick walls, a patch of slippery blue ice on the floor, a small golden key lying nearby, warm lantern light, slightly top-down three-quarter view.' + NOTEXT),
    'reklam': (1056, 1408, 'A full-page advertisement from a 1994 video game magazine for a fictional handheld game console. In the center, a glossy product photograph of a chunky pastel-pink landscape-oriented handheld console with a cream-colored bezel around a small screen showing a colorful pixel-art game, a dark purple cross-shaped directional pad on the left, one red and one yellow round button on the right, and a small golden key sticking out of a round lock on its top right corner. Four chunky game cartridges in blue, pink, yellow and mint green are scattered around it. The background is a loud 1990s Memphis-style pattern with squiggles, triangles and confetti in teal, yellow, hot pink and purple. Large bold headline text at the top reads "LOKUM LK-8". Smaller text at the bottom reads "16 RENK - 4 SES - SONSUZ OYUN". Halftone print texture, slightly faded glossy magazine paper, retro 1990s graphic design.'),
}
SEED = 19940611


def qwen(name, w, h, text):
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'qwen-image-2.1-turbo-NVFP4.safetensors', 'weight_dtype': 'default'}},
        '2': {'class_type': 'QwenImage21Cache', 'inputs': {'model': ['1', 0], 'device': 'auto', 'dtype': 'default'}},
        '3': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'qwen3vl_8b_int8_convrot.safetensors', 'type': 'qwen_image', 'device': 'default'}},
        '4': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'qwen_image_2.1_vae_bf16.safetensors'}},
        '5': {'class_type': 'TextEncodeQwenImage21', 'inputs': {'clip': ['3', 0], 'prompt': text, 'negative_prompt': '', 'resolution': 1024, 'images': {}}},
        '6': {'class_type': 'EmptyLatentImage', 'inputs': {'width': w, 'height': h, 'batch_size': 1}},
        '7': {'class_type': 'KSamplerSelect', 'inputs': {'sampler_name': 'euler'}},
        '8': {'class_type': 'ManualSigmas', 'inputs': {'sigmas': '1.0, 0.978453, 0.95418, 0.926626, 0.89508, 0.845148, 0.704534, 0.414568, 0.0'}},
        '9': {'class_type': 'SamplerCustom', 'inputs': {'model': ['2', 0], 'add_noise': True, 'noise_seed': SEED, 'cfg': 1.0, 'positive': ['5', 0], 'negative': ['5', 1], 'sampler': ['7', 0], 'sigmas': ['8', 0], 'latent_image': ['6', 0]}},
        '10': {'class_type': 'VAEDecode', 'inputs': {'samples': ['9', 0], 'vae': ['4', 0]}},
        '11': {'class_type': 'SaveImage', 'inputs': {'images': ['10', 0], 'filename_prefix': 'lokum/qwen_' + name}},
    }


def flux(name, w, h, text):
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'flux3_image_klein_sd_int8_convrot.safetensors', 'weight_dtype': 'default'}},
        '2': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'qwen3vl_4b_fp8_scaled_comfyorg.safetensors', 'type': 'flux3', 'device': 'default'}},
        '3': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'flux2-vae.safetensors'}},
        '4': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['2', 0], 'text': text}},
        '5': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['2', 0], 'text': ''}},
        '6': {'class_type': 'EmptyFlux2LatentImage', 'inputs': {'width': w, 'height': h, 'batch_size': 1}},
        '7': {'class_type': 'KSampler', 'inputs': {'model': ['1', 0], 'seed': SEED, 'steps': 16, 'cfg': 1.0, 'sampler_name': 'er_sde', 'scheduler': 'simple', 'positive': ['4', 0], 'negative': ['5', 0], 'latent_image': ['6', 0], 'denoise': 1.0}},
        '8': {'class_type': 'VAEDecode', 'inputs': {'samples': ['7', 0], 'vae': ['3', 0]}},
        '9': {'class_type': 'SaveImage', 'inputs': {'images': ['8', 0], 'filename_prefix': 'lokum/flux_' + name}},
    }


def post(path, data):
    req = urllib.request.Request(URL + path, data=json.dumps(data).encode('utf-8'), headers={'Content-Type': 'application/json'})
    try:
        return json.load(urllib.request.urlopen(req, timeout=30))
    except urllib.error.HTTPError as e:
        return {'http_error': e.code, 'body': e.read().decode('utf-8', 'replace')[:1500]}


def kuyruk(which, only=None):
    st = json.load(open(STATE, encoding='utf-8')) if os.path.exists(STATE) else {}
    for model, fn in (('qwen', qwen), ('flux', flux)):
        if which not in (model, 'hepsi'):
            continue
        for name, (w, h, text) in JOBS.items():
            if only and name != only:
                continue
            r = post('/prompt', {'prompt': fn(name, w, h, text), 'client_id': 'lokum'})
            key = model + '_' + name
            if r.get('prompt_id'):
                st[key] = {'id': r['prompt_id'], 'done': False}
                print('kuyruga atildi:', key)
            else:
                print('REDDEDILDI:', key, json.dumps(r, ensure_ascii=False)[:1200])
    json.dump(st, open(STATE, 'w', encoding='utf-8'), indent=1)


def durum():
    st = json.load(open(STATE, encoding='utf-8')) if os.path.exists(STATE) else {}
    q = json.load(urllib.request.urlopen(URL + '/queue', timeout=10))
    print('calisan:', len(q.get('queue_running', [])), 'bekleyen:', len(q.get('queue_pending', [])))
    for key, v in st.items():
        if v.get('done'):
            print(' bitti  ', key, v.get('file')); continue
        h = json.load(urllib.request.urlopen(URL + '/history/' + v['id'], timeout=10)).get(v['id'])
        if not h:
            print(' bekliyor', key); continue
        s = h.get('status', {})
        if s.get('status_str') == 'error':
            msgs = [m for m in s.get('messages', []) if m and m[0] == 'execution_error']
            print(' HATA   ', key, json.dumps(msgs, ensure_ascii=False)[:900]); v['error'] = True; continue
        for out in h.get('outputs', {}).values():
            for im in out.get('images', []):
                src = os.path.join(OUT, im.get('subfolder', ''), im['filename']); dst = os.path.join(HERE, key + '.png')
                shutil.copyfile(src, dst); v['done'] = True; v['file'] = key + '.png'; print(' bitti  ', key, '->', dst)
    json.dump(st, open(STATE, 'w', encoding='utf-8'), indent=1)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'durum'
    if cmd == 'kuyruk':
        kuyruk(sys.argv[2] if len(sys.argv) > 2 else 'hepsi', sys.argv[3] if len(sys.argv) > 3 else None)
    else:
        durum()
