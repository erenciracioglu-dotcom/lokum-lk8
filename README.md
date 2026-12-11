# LOKUM LK-8

**The legendary 90s handheld that never existed** — a fantasy console that runs in your browser.
*Hiç var olmamış efsane 90'lar el konsolu: tarayıcıda çalışan bir fantasy console.*

▶ **Play / Oyna:** https://erenciracioglu-dotcom.github.io/lokum-lk8/

![LOKUM LK-8](assets/ekran.png)

## English

LOKUM LK-8 is an imaginary 1994 handheld: a 160×120 screen, a sweet 16-colour palette, 4-channel 8-bit sound and chunky cartridges. It is a single HTML file with no server and no dependencies. The interface is in Turkish.

- **Four built-in games:** a space shooter with weapon upgrades and combo chains, a platformer, a boss-fight arena with dashing and bullet grazing, and a box-pushing puzzle with ice, pits, keys and doors.
- **Turn the key and the back cover opens:** a game-making studio with a pixel painter, a level editor, an 8-bit music board and rule sliders. Change a built-in game or start one from scratch.
- **Collectible cartridges:** every game is saved as a cartridge picture (PNG) with a cover you draw yourself. The picture *is* the game: send it to a friend, they drop it on the console and it boots. Send it as a file/document; chat apps that recompress photos erase the game.
- Keyboard, touch and gamepad. Works on phones too.

Cartridges carry data only (sprites, levels, music, rules), never code, so opening a friend's cartridge is safe.

## Türkçe

LOKUM LK-8, 1994'ten kalma hayali bir el konsolu: 160×120 ekran, tatlı bir 16 renk paleti, 4 kanallı 8-bit ses ve tombul kartuşlar. Tek bir HTML dosyası; sunucu ya da bağımlılık yok.

- **Dört hazır oyun:** silah yükseltmeli ve kombolu bir uzay nişancı, bir platform oyunu, atılma ve mermi sıyırmalı bir boss arenası, buzlu-çukurlu-anahtarlı bir kutu itme bulmacası.
- **Anahtarı çevir, arka kapak açılsın:** piksel boyama, harita dizme, 8-bit müzik tahtası ve kural ayarlarıyla oyun yapım stüdyosu. Hazır bir oyunu değiştir ya da sıfırdan başla.
- **Koleksiyonluk kartuşlar:** her oyun, kapağını kendin çizdiğin bir kartuş resmi (PNG) olarak kaydedilir. O resim oyunun kendisidir: arkadaşına gönder, konsolun üstüne bıraksın, oyun açılsın. "Belge/dosya" olarak gönder; fotoğrafı sıkıştıran uygulamalar oyunu siler.
- Klavye, dokunmatik ve gamepad. Telefonda da çalışır.

| Tuş | İş |
|---|---|
| Ok tuşları / WASD | Yön |
| Z / Boşluk | A |
| X | B |
| Enter | START |
| Shift | SELECT |
| Tab | Stüdyo |
| M | Ses aç/kapat |

<img src="assets/reklam.jpg" alt="LOKUM LK-8 dergi reklamı" width="320">

## Build / Derleme

Sources are in `src/`; `python build.py` writes `index.html` (and an identical `LOKUM.html` for double-clicking).
`node test/node_tests.js --full` checks that the levels can be finished and the puzzles solved.

## Credits

Built with Claude (Anthropic). The cartridge cover art and the magazine ad were generated locally with Qwen Image 2.1; everything else on screen is drawn in code. The console, its brand and the ad are fictional.
