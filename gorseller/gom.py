# -*- coding: utf-8 -*-
"""Secilen gorselleri kucultup src/22_labels.js icine gomer (fabrika kartusu kapaklari + dergi reklami).
SECIM'i degistirip yeniden calistir, sonra build.py. Gereken: Pillow."""
import base64, io, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = sys.argv[1] if len(sys.argv) > 1 else HERE
SECIM = {'nisanci': 'qwen', 'platform': 'qwen', 'boss': 'qwen', 'bulmaca': 'qwen', 'reklam': 'qwen'}  # qwen | flux
KART = {'nisanci': 'lk-shoot', 'platform': 'lk-plat', 'boss': 'lk-boss', 'bulmaca': 'lk-puz'}

def uri(path, size, q):
    im = Image.open(path).convert('RGB').resize(size, Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode('ascii'), len(b.getvalue())

out = ['/* Fabrika kartuslarinin tam renkli kapaklari ve 1994 dergi reklami.', '   Yerelde uretildi (gorseller/uret.py), gorseller/gom.py ile gomuldu. Elle duzenleme. */', 'LK.LABEL_DATA = {']
for name, cid in KART.items():
    u, n = uri(os.path.join(SRC, '%s_%s.png' % (SECIM[name], name)), (640, 480), 80); out.append("  '%s': '%s'," % (cid, u)); print(name, SECIM[name], n // 1024, 'KB')
out.append('};')
u, n = uri(os.path.join(SRC, '%s_reklam.png' % SECIM['reklam']), (810, 1080), 80); out.append("LK.AD_DATA = '%s';" % u); print('reklam', SECIM['reklam'], n // 1024, 'KB')
open(os.path.join(ROOT, 'src', '22_labels.js'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
