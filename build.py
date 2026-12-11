#!/usr/bin/env python3
"""LOKUM LK-8 derleyici: src/ altındaki parçaları tek dosyalık LOKUM.html (ve aynısı index.html) yapar."""
import pathlib
root = pathlib.Path(__file__).parent; src = root / 'src'
NL = chr(10)
order = ['01_engine.js', '02_game.js', '10_platform.js', '11_shooter.js', '12_boss.js', '13_puzzle.js', '20_art.js', '21_carts.js', '22_labels.js', '30_cartpng.js', '40_shell.js', '50_studio.js']
js = NL.join('/* ==== %s ==== */' % f + NL + (src / f).read_text(encoding='utf-8') for f in order if (src / f).exists())
assert '</script' not in js.lower()
html = (src / 'index.tpl.html').read_text(encoding='utf-8').replace('/*CSS*/', (src / 'style.css').read_text(encoding='utf-8')).replace('/*JS*/', js)
for name in ('LOKUM.html', 'index.html'):  # ikisi aynı: LOKUM.html çift tıkla aç, index.html GitHub Pages için
    (root / name).write_text(html, encoding='utf-8', newline=NL)
print('LOKUM.html + index.html', len(html.encode('utf-8')) // 1024, 'KB')
