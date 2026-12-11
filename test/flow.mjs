// Uçtan uca: stüdyoda boya + harita + müzik düzenle, rafa kaydet, PNG'ye çevir, sayfayı yenile, PNG'yi sürükle-bırak ile geri yükle
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 800 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n'))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
const log = (...a) => console.log(...a);
await p.goto('file:///home/claude/lokum/LOKUM.html'); await p.waitForTimeout(400);
// 1) klavye ile açılışı geç, oyunu başlat, duraklat
await p.keyboard.press('KeyZ'); await p.waitForTimeout(700); await p.keyboard.press('KeyZ'); await p.waitForTimeout(300);
log('mod/durum:', await p.evaluate(() => LK.shell.S.mode + '/' + (LK.shell.S.game && LK.shell.S.game.state)));
await p.keyboard.press('KeyZ'); await p.waitForTimeout(400); log('oyun durumu:', await p.evaluate(() => LK.shell.S.game.state));
await p.keyboard.press('Enter'); await p.waitForTimeout(200); log('duraklatıldı:', await p.evaluate(() => LK.shell.S.paused)); await p.locator('#screen').screenshot({ path: '/tmp/pause.png' });
await p.keyboard.press('Enter'); await p.waitForTimeout(150);
// 2) yeni oyun: platform
await p.click('#btnnew'); await p.waitForTimeout(200); await p.locator('.corec').nth(1).click(); await p.waitForTimeout(2600);
log('stüdyo açık:', await p.evaluate(() => LK.shell.S.studio + ' çekirdek=' + LK.shell.S.cart.core + ' kirli=' + LK.shell.S.dirty));
// boya: düzenleme tuvaline çiz
const ed = p.locator('.paint canvas.cv').nth(1); const bb = await ed.boundingBox();
await p.mouse.move(bb.x + 30, bb.y + 30); await p.mouse.down(); await p.mouse.move(bb.x + 200, bb.y + 200, { steps: 6 }); await p.mouse.up();
await p.waitForTimeout(100); log('boya sonrası hücre 32 dolu piksel (çizimden önce 2):', await p.evaluate(() => { const s = LK.shell.S.cart.sheet; let n = 0; for (let y = 16; y < 24; y++) for (let x = 0; x < 8; x++) if (s[y * 128 + x] === LK.studio.U.col) n++; return n; }));
await p.keyboard.press('Control+z'); await p.waitForTimeout(100); log('geri al sonrası:', await p.evaluate(() => { const s = LK.shell.S.cart.sheet; let n = 0; for (let y = 16; y < 24; y++) for (let x = 0; x < 8; x++) if (s[y * 128 + x] === 5) n++; return n; }));
// harita: düşman koy
await p.evaluate(() => { LK.studio.U.tab = 'harita'; LK.studio.U.def = 11; LK.studio.render(); }); await p.waitForTimeout(200);
const mc = p.locator('.mapg canvas').first(); const mb = await mc.boundingBox(); await p.mouse.click(mb.x + 24 * 10 + 5, mb.y + 24 * 12 + 5); await p.mouse.click(mb.x + 24 * 14 + 5, mb.y + 24 * 10 + 5);
log('haritada yürüyen düşman sayısı:', await p.evaluate(() => LK.shell.S.cart.levels[0].t.filter(v => v === 11).length));
// müzik: nota ekle
await p.evaluate(() => { LK.studio.U.tab = 'muzik'; LK.studio.render(); }); await p.waitForTimeout(200);
const mu = p.locator('#stbody canvas').first(); const ub = await mu.boundingBox(); await p.mouse.click(ub.x + 64 + 26 * 5 + 8, ub.y + 15 * 3 + 5);
log('müzik nota [5]:', await p.evaluate(() => LK.shell.S.cart.music.pats[0].l[5]));
// kurallar + ad
await p.evaluate(() => { LK.studio.U.tab = 'kural'; LK.studio.render(); }); await p.waitForTimeout(150);
await p.locator('#stbody input[type=text]').first().fill('ŞEKER KOŞUSU'); await p.locator('#stbody input[type=text]').nth(1).fill('EREN');
// kartuş sekmesi: kaydet + PNG
await p.evaluate(() => { LK.studio.U.tab = 'kartus'; LK.studio.render(); }); await p.waitForTimeout(250); await p.locator('#rig').screenshot({ path: '/tmp/tab_kartus2.png' });
const dl = p.waitForEvent('download', { timeout: 8000 }).catch(() => null);
await p.getByText('PNG OLARAK İNDİR').click(); const d = await dl; await p.waitForTimeout(500);
let pngPath = '/tmp/cart_test.png';
if (d) { await d.saveAs(pngPath); log('indirilen dosya:', d.suggestedFilename(), fs.statSync(pngPath).size, 'bayt'); } else log('İNDİRME OLAYI YOK');
await p.screenshot({ path: '/tmp/export_modal.png' });
log('raf:', await p.evaluate(() => LK.shell.userCarts().map(c => c.title + '/' + c.author).join(', ')));
const orig = await p.evaluate(() => JSON.stringify(LK.packCart(LK.shell.S.cart)));
// 3) depoyu temizle, yenile, PNG'yi bırak
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
log('yenileme sonrası raf boş mu:', await p.evaluate(() => LK.shell.userCarts().length === 0));
const buf = fs.readFileSync(pngPath).toString('base64');
await p.evaluate(async b64 => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const f = new File([u], 'kartus.png', { type: 'image/png' }); const dt = new DataTransfer(); dt.items.add(f); window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true, cancelable: true })); window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); }, buf);
await p.waitForTimeout(900);
const back = await p.evaluate(() => JSON.stringify(LK.packCart(LK.shell.S.cart)));
log('bırakılan kartuş takıldı:', await p.evaluate(() => LK.shell.S.cart.title + ' / mod=' + LK.shell.S.mode), '| veri birebir aynı:', back === orig);
await p.waitForTimeout(3600); await p.keyboard.press('KeyZ'); await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/after_drop.png' });
// 4) bozuk dosya
await p.evaluate(async () => { const f = new File([new Uint8Array([1, 2, 3])], 'x.png', { type: 'image/png' }); const dt = new DataTransfer(); dt.items.add(f); window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); }); await p.waitForTimeout(300);
log('bozuk dosya uyarısı:', await p.evaluate(() => document.querySelector('#modal').classList.contains('on') ? document.querySelector('#mbox').textContent.slice(0, 80) : 'YOK'));
console.log(errs.length ? errs.join('\n') : 'hata yok'); await b.close();
