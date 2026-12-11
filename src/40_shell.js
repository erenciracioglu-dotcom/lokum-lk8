/* Konsol kabuğu: döngü, açılış, duraklatma, raf, kartuş takma/çıkarma, sürükle-bırak */
LK.shell = (() => {
  const V = LK.V, A = LK.A, I = LK.I, $ = s => document.querySelector(s);
  const S = { mode: 'off', cart: null, origin: null, game: null, dirty: false, paused: false, pm: 0, bt: 0, t: 0, studio: false, builtins: [] };
  const el = (tag, props, ...kids) => { const e = document.createElement(tag); if (props) for (const k in props) { const v = props[k]; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); } for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); } return e; };
  LK.el = el;
  let toastT = 0;
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };
  const modal = (...kids) => { const b = $('#mbox'); b.replaceChildren(...kids.flat().filter(Boolean)); $('#modal').classList.add('on'); };
  const closeModal = () => $('#modal').classList.remove('on');
  const ask = (title, text, yes, cb, warn) => modal(el('h3', { text: title }), el('p', { text }), el('div', { class: 'row' }, el('button', { class: 'btn', onclick: closeModal }, 'Vazgeç'), el('button', { class: 'btn ' + (warn ? 'warn' : 'go'), onclick: () => { closeModal(); cb(); } }, yes)));

  /* ---- kullanıcı kartuşları ---- */
  const userCarts = () => { const a = LK.store.get('lokum.carts', []); return Array.isArray(a) ? a : []; };
  const setUserCarts = a => { if (!LK.store.set('lokum.carts', a)) toast('Tarayıcı deposu dolu: kartuşu PNG olarak indir'); };
  let saveT = 0;
  const saveWork = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (S.cart) LK.store.set('lokum.work', { cart: LK.packCart(S.cart), origin: S.origin, dirty: S.dirty }); else LK.store.del('lokum.work'); }, 500); };
  const markDirty = () => { S.dirty = true; saveWork(); };
  function saveToShelf() {
    if (!S.cart) return; const list = userCarts(); if (S.origin.builtin || !list.some(c => c.id === S.cart.id)) { if (S.origin.builtin || S.builtins.some(b => b.id === S.cart.id)) S.cart.id = LK.uid(); }
    const packed = LK.packCart(S.cart), i = list.findIndex(c => c.id === packed.id); if (i >= 0) list[i] = packed; else list.push(packed);
    setUserCarts(list); S.origin = { id: packed.id, builtin: false }; S.dirty = false; saveWork(); renderShelf(); drawPeek(); toast('“' + S.cart.title + '” rafa kondu');
  }
  /* Claude artifact çerçevesinde indirme ancak "downloads" yeteneğiyle olur; düz dosyada <a download> yeter */
  let DL = null; const framed = typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function';
  if (framed) { try { window.claude.use('downloads').then(d => { DL = d; }).catch(() => { }); } catch (e) { } }
  function exportPng(cart) {
    LK.cartToPng(cart).then(blob => {
      const url = URL.createObjectURL(blob), name = LK.fileName(cart); let act;
      if (framed) act = el('button', { class: 'btn go', onclick: () => { if (!DL) { toast('Burada indirme kapalı: resme uzun basıp kaydet ya da bilgisayardaki sürümü kullan'); return; } DL.save({ filename: name, data: blob }).then(() => toast('Kartuş kaydedildi')).catch(e => toast(e && e.code === 'declined' ? 'Vazgeçildi' : 'Burada kaydedilemedi; bilgisayardaki sürümde indirilebilir')); } }, 'İNDİR: ' + name);
      else act = el('a', { class: 'btn go', href: url, download: name, style: 'text-decoration:none;display:inline-block' }, 'İNDİR: ' + name);
      modal(el('h3', { text: 'Kartuşun hazır' }), el('div', { style: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' }, el('img', { src: url, alt: 'Kartuş', style: 'width:210px;height:240px;flex:none' }),
        el('div', { style: 'flex:1;min-width:200px' }, el('p', { text: 'Bu resim oyunun kendisi: içinde çizimlerin, bölümlerin, müziğin ve kuralların saklı.' }), el('p', { text: 'Arkadaşın resmi konsolun üstüne sürükleyip bırakınca oyun açılır.' }), el('p', { style: 'font-weight:700', text: 'Dikkat: WhatsApp ve benzerleri “fotoğraf” olarak gönderince resmi sıkıştırır ve oyun silinir. “Belge/dosya” olarak gönder.' }))),
        el('div', { class: 'row' }, el('button', { class: 'btn', onclick: closeModal }, 'Kapat'), act));
      if (!framed) { try { act.click(); } catch (e) { } }
    }).catch(e => toast('Kartuş kaydedilemedi: ' + e.message));
  }
  function loadFile(file) {
    if (!file) return; file.arrayBuffer().then(buf => { const c = LK.pngToCart(buf); if (S.builtins.some(b => b.id === c.id)) c.id = LK.uid(); const list = userCarts(), packed = LK.packCart(c), i = list.findIndex(x => x.id === c.id); if (i >= 0) list[i] = packed; else list.push(packed); setUserCarts(list); requestInsert(c, false, true); })
      .catch(e => modal(el('h3', { text: 'Bu kartuş okunamadı' }), el('p', { text: e.message || String(e) }), el('div', { class: 'row' }, el('button', { class: 'btn', onclick: closeModal }, 'Tamam'))));
  }

  /* ---- raf ---- */
  function card(c, builtin) {
    const d = el('div', { class: 'cartc' + (S.origin && S.origin.id === c.id ? ' cur' : ''), title: c.title + ' — tak', onclick: () => requestInsert(c, builtin) }, LK.cartCanvas(c, 0.5));
    if (!builtin) d.append(el('button', { class: 'x', title: 'Sil', onclick: e => { e.stopPropagation(); ask('Kartuş silinsin mi?', '“' + c.title + '” raftan kalıcı olarak silinecek. PNG olarak indirdiysen o dosya durur.', 'Sil', () => { setUserCarts(userCarts().filter(x => x.id !== c.id)); LK.store.del('lokum.save.' + c.id); renderShelf(); }, true); } }, '✕'), el('button', { class: 'dl', title: 'PNG kartuş olarak indir', onclick: e => { e.stopPropagation(); exportPng(c); } }, '↓'));
    return d;
  }
  function renderShelf() {
    const box = $('#shelfscroll'), g1 = el('div', { class: 'carts' }), g2 = el('div', { class: 'carts' }); let n = 0;
    for (const c of S.builtins) g1.append(card(c, true));
    for (const p of userCarts()) { try { g2.append(card(LK.unpackCart(p), false)); n++; } catch (e) { } }
    box.replaceChildren(el('div', { class: 'shh', text: 'FABRİKA KARTUŞLARI' }), g1, el('div', { class: 'shh', text: 'SENİN KARTUŞLARIN' }), n ? g2 : el('div', { class: 'empty', text: 'Henüz boş. Anahtarı çevir, bir oyunu değiştir ya da sıfırdan yap; kaydedince kartuşun buraya dizilir.' }));
  }
  function drawPeek() { if (S.cart) LK.cartCanvas(S.cart, 528 / 420, $('#cartpeek canvas')); }
  function requestInsert(c, builtin, quiet) { if (S.dirty && S.cart && !quiet) ask('Kartuş değiştirilsin mi?', '“' + S.cart.title + '” üzerinde rafa kaydetmediğin değişiklikler var. Değiştirirsen kaybolur.', 'Değiştir', () => insert(c, builtin), true); else insert(c, builtin); }
  function insert(c, builtin, keepDirty) {
    A.init(); S.cart = LK.cloneCart(c); S.cart.id = c.id; S.origin = { id: c.id, builtin: !!builtin }; S.dirty = !!keepDirty; S.game = null; S.paused = false; A.musicStop();
    const pk = $('#cartpeek'); pk.classList.remove('in'); drawPeek(); void pk.offsetWidth; pk.classList.add('in'); setTimeout(() => A.sfx('insert'), 330); $('#led').classList.add('on');
    V.setPal(LK.PALS.lokum.c); V.fade = 0; S.mode = 'boot'; S.bt = 0; I.clear(); saveWork(); renderShelf(); if (S.studio) LK.studio.open();
  }
  function eject() { if (!S.cart) return; const go = () => { A.sfx('eject'); S.cart = null; S.game = null; S.origin = null; S.dirty = false; S.mode = 'off'; A.musicStop(); $('#cartpeek').classList.remove('in'); $('#led').classList.remove('on'); V.setPal(LK.PALS.lokum.c); saveWork(); renderShelf(); if (S.studio) toggleStudio(); }; if (S.dirty) ask('Kartuş çıkarılsın mı?', 'Rafa kaydetmediğin değişiklikler kaybolur.', 'Çıkar', go, true); else go(); }
  function startGame(lv) {
    if (!S.cart) return; V.setPal(S.cart.pal); V.sheet = S.cart.sheet; V.fade = 0; V.shx = V.shy = 0; const id = S.cart.id; let sv = LK.store.get('lokum.save.' + id, {}); if (!sv || typeof sv !== 'object') sv = {};
    const sys = { btn: I.btn, btnp: I.btnp, btnr: I.btnr, sfx: A.sfx, music: on => { if (on) { if (!A.musicOn()) A.musicPlay(S.cart.music); } else A.musicStop(); }, load: k => sv[k], save: (k, v) => { sv[k] = v; LK.store.set('lokum.save.' + id, sv); }, startLevel: lv == null ? null : lv };
    A.musicStop(); S.game = new LK.cores[S.cart.core].Game(S.cart, sys); S.game.boot(); S.mode = 'game'; S.paused = false; I.clear();
  }
  function toggleStudio(lv) {
    if (!S.cart) { toast('Önce bir kartuş tak'); return; } A.init(); S.studio = !S.studio; const rig = $('#rig'); rig.classList.toggle('flip', S.studio); $('#keysw').classList.toggle('on', S.studio); A.sfx('flip');
    if (S.studio) { S.paused = false; A.musicStop(); I.clear(); LK.studio.open(); setTimeout(() => rig.classList.add('open'), 40); }
    else { rig.classList.remove('open'); LK.studio.close(); if (lv == null && S.mode === 'boot') { S.bt = 0; } else startGame(lv); }
  }

  /* ---- ekran: açılış, bekleme, duraklatma ---- */
  function cube(x, y, ch) { V.rectf(x, y, 18, 18, 13); V.rectf(x, y, 17, 17, 14); V.rectf(x + 2, y + 1, 6, 2, 4); V.print(ch, x + 7, y + 6, 13, 2); V.print(ch, x + 6, y + 5, 4, 2); }
  function drawBoot() {
    const t = S.bt; V.camx = V.camy = 0; V.shx = V.shy = 0; V.cls(1);
    for (let i = 0; i < 30; i++) V.pset((i * 53 + t * (0.2 + (i % 3) * 0.2)) % 160, (i * 37) % 120, i % 3 ? 2 : 3);
    for (let i = 0; i < 5; i++) { const dt = t - 8 - i * 9; if (dt < 0) continue; let y = -22 + 0.25 * dt * dt; const land = 44; if (y >= land) { const tb = dt - Math.sqrt((land + 22) / 0.25); y = land - Math.abs(Math.sin(tb * 0.28)) * 9 * Math.exp(-tb * 0.11); } cube(27 + i * 22, y, 'LOKUM'[i]); }
    if (t > 78) V.printc('LK-8', 80, 74, 7, 2, 5); if (t > 96) V.printc('HİÇ VAR OLMAMIŞ EFSANE', 80, 96, 3); if (t > 110) V.printc('© 1994', 80, 108, 2);
  }
  function drawOff() {
    const t = S.t; V.camx = V.camy = 0; V.shx = V.shy = 0; V.cls(0);
    for (let i = 0; i < 7; i++) { const x = 12 + i * 22 + Math.sin(t * 0.02 + i) * 6, y = ((t * (0.3 + i * 0.05) + i * 40) % 150) - 20; V.rectf(x, y, 9, 9, 13); V.rectf(x, y, 8, 8, i % 2 ? 14 : 10); V.rectf(x + 1, y + 1, 3, 1, 4); }
    V.box(22, 34, 116, 54, 1, 4); if ((t >> 4) & 1) V.printc('KARTUŞ TAK', 80, 42, 7, 2, 5); V.printc('RAFTAN BİR KARTUŞ SEÇ', 80, 62, 4); V.printc('YA DA PNG KARTUŞU', 80, 71, 3); V.printc('BURAYA SÜRÜKLE', 80, 79, 3);
    V.printc('↑', 80, 20 - ((t >> 3) & 3), 7, 2);
  }
  const PM = ['DEVAM', 'BAŞA DÖN', 'SES'];
  function drawPause() { V.shx = V.shy = 0; V.box(38, 30, 84, 60, 1, 4); V.printc('DURAKLADI', 80, 36, 7, 2 > 1 && V.tw('DURAKLADI', 2) < 80 ? 2 : 1, 5); PM.forEach((s, i) => { const tx = i === 2 ? 'SES: ' + (A.mute ? 'KAPALI' : 'AÇIK') : s; V.print(tx, 58, 55 + i * 10, i === S.pm ? 4 : 3); if (i === S.pm) V.print('▶', 50, 55 + i * 10, 7); }); }
  function pauseTick() {
    if (I.btnp(2)) { S.pm = (S.pm + 2) % 3; A.sfx('select'); } if (I.btnp(3)) { S.pm = (S.pm + 1) % 3; A.sfx('select'); }
    if (I.btnp(6) || (I.btnp(4) && S.pm === 0) || I.btnp(5)) { S.paused = false; A.sfx('ok'); if (S.game.state === 'play' || S.game.state === 'title') A.musicPlay(S.cart.music); return; }
    if (I.btnp(4)) { if (S.pm === 1) { A.sfx('back'); startGame(); S.game.sys.music(true); } else if (S.pm === 2) { A.mute = !A.mute; A.setVol(); LK.store.set('lokum.set', { mute: A.mute }); A.sfx('select'); } }
  }
  function tick() {
    S.t++; I.frame(); if (S.studio) return;
    if (S.mode === 'boot') { S.bt++; if (S.bt > 12 && S.bt < 64 && (S.bt - 8 - 17) % 9 === 0) A.sfx('cube'); if (S.bt === 78) A.sfx('boot'); if (S.bt > 190 || (S.bt > 30 && (I.btnp(4) || I.btnp(6)))) startGame(); }
    else if (S.mode === 'game') { if (S.paused) pauseTick(); else if (I.btnp(6) && S.game.state === 'play') { S.paused = true; S.pm = 0; A.musicStop(); A.sfx('select'); } else S.game.update(); }
  }
  function render() { if (S.studio) { LK.studio.frame(); return; } if (S.mode === 'off') drawOff(); else if (S.mode === 'boot') drawBoot(); else if (S.game) { S.game.draw(); if (S.paused) { V.camx = V.camy = 0; drawPause(); } } V.present(); }
  let last = 0, acc = 0; const STEP = 1000 / 60, vis = new Uint8Array(8);
  function frame(ts) {
    requestAnimationFrame(frame); acc += Math.min(100, ts - last); last = ts; let n = 0; while (acc >= STEP && n < 4) { tick(); acc -= STEP; n++; } if (acc > STEP * 4) acc = 0; if (n) render();
    for (let b = 0; b < 8; b++) { const on = I.btn(b) ? 1 : 0; if (on !== vis[b]) { vis[b] = on; const e = document.querySelector('[data-b="' + b + '"]'); if (e) e.classList.toggle('on', !!on); } }
  }

  /* ---- olaylar ---- */
  const KM = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1, ArrowUp: 2, KeyW: 2, ArrowDown: 3, KeyS: 3, KeyZ: 4, KeyJ: 4, Space: 4, KeyX: 5, KeyK: 5, Enter: 6, ShiftLeft: 7, ShiftRight: 7, Backspace: 7 };
  const inField = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  function fit() {
    const vw = innerWidth, vh = innerHeight, narrow = vw < 760 && vh > vw; document.body.classList.toggle('narrow', narrow); const w = $('#rigwrap'), sh = $('#shelf');
    if (narrow) { w.style.zoom = ''; sh.style.zoom = ''; return; } const s = Math.max(0.3, Math.min(1, (vw - 16 - 254) / 1110, (vh - 16 - 28) / 664)); w.style.zoom = s; sh.style.zoom = s;
  }
  function init() {
    V.initScreen($('#screen')); LK.pxLabel($('#logo'), 'LOKUM', 4, '#ff6b8b', '#f3c9a8'); LK.pxLabel($('#lidlogo'), 'LOKUM LK-8', 5, '#b84f8e', '#ffc4e3'); LK.pxLabel($('#shelftitle'), 'KARTUŞ RAFI', 3, '#ffd76e', '#1b1528'); LK.pxLabel($('#veiltxt'), 'KARTUŞU BIRAK!', 8, '#ffd76e', '#ff6b8b');
    S.builtins = LK.makeBuiltins(); const st = LK.store.get('lokum.set', {}); A.mute = !!(st && st.mute);
    for (const b of S.builtins) LK.LABEL_COVER[b.id] = b.cover.slice();
    if (LK.LABEL_DATA) for (const id in LK.LABEL_DATA) { const im = new Image(); im.onload = () => { renderShelf(); drawPeek(); }; im.src = LK.LABEL_DATA[id]; LK.LABELS[id] = im; }
    if (LK.AD_DATA) { const r = $('#adrow'); $('#adthumb').src = LK.AD_DATA; r.hidden = false; r.addEventListener('click', () => modal(el('img', { src: LK.AD_DATA, alt: 'LOKUM LK-8 dergi reklamı, 1994', style: 'display:block;margin:0 auto;max-width:100%;max-height:76vh;border-radius:6px' }), el('p', { style: 'text-align:center;font-size:12px;color:#5b4f78;margin:8px 0 0', text: '1994 tarihli, hiç basılmamış bir dergi reklamı.' }), el('div', { class: 'row' }, el('button', { class: 'btn', onclick: closeModal }, 'Kapat')))); }
    addEventListener('keydown', e => {
      A.init(); if ($('#modal').classList.contains('on')) { if (e.code === 'Escape') closeModal(); return; }
      if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) toggleStudio(); return; } if (inField(e)) return;
      if (S.studio) { LK.studio.key(e); return; }
      if (e.code === 'KeyM' && !e.repeat) { A.mute = !A.mute; A.setVol(); LK.store.set('lokum.set', { mute: A.mute }); toast(A.mute ? 'Ses kapalı' : 'Ses açık'); return; }
      const b = KM[e.code]; if (b != null) { e.preventDefault(); if (!e.repeat) I.press('k', b); }
    });
    addEventListener('keyup', e => { const b = KM[e.code]; if (b != null) I.release('k', b); });
    addEventListener('blur', () => { I.src.k.fill(0); I.src.t.fill(0); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'game' && !S.paused && !S.studio && S.game && S.game.state === 'play') { S.paused = true; S.pm = 0; A.musicStop(); } });
    addEventListener('pointerdown', () => A.init(), true);
    // A/B/START/SELECT
    document.querySelectorAll('.ab button,.pill').forEach(b => { const n = +b.dataset.b, up = () => I.release('t', n); b.style.touchAction = 'none'; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); I.press('t', n); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); });
    // yön tuşu: parmak kaydırınca yön değişir
    const dp = $('.dpad'); dp.style.touchAction = 'none'; let dpid = null;
    const dset = e => { const r = dp.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, T = I.src.t; const o = [x < -0.14, x > 0.14, y < -0.14, y > 0.14]; for (let i = 0; i < 4; i++) { if (o[i] && !T[i]) I.press('t', i); else if (!o[i]) T[i] = 0; } };
    const dclr = () => { dpid = null; for (let i = 0; i < 4; i++) I.src.t[i] = 0; };
    dp.addEventListener('pointerdown', e => { e.preventDefault(); dpid = e.pointerId; dp.setPointerCapture(dpid); dset(e); }); dp.addEventListener('pointermove', e => { if (e.pointerId === dpid) dset(e); }); dp.addEventListener('pointerup', dclr); dp.addEventListener('pointercancel', dclr); dp.addEventListener('lostpointercapture', dclr);
    $('#keysw').addEventListener('click', () => toggleStudio()); $('#cartpeek').addEventListener('click', eject);
    $('#btnopen').addEventListener('click', () => $('#file').click()); $('#file').addEventListener('change', e => { loadFile(e.target.files[0]); e.target.value = ''; });
    $('#btnnew').addEventListener('click', newGameDialog); $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });
    let dragN = 0; const hasFile = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    addEventListener('dragenter', e => { if (!hasFile(e)) return; e.preventDefault(); dragN++; $('#veil').classList.add('on'); });
    addEventListener('dragover', e => { if (hasFile(e)) e.preventDefault(); });
    addEventListener('dragleave', e => { if (!hasFile(e)) return; dragN = Math.max(0, dragN - 1); if (!dragN) $('#veil').classList.remove('on'); });
    addEventListener('drop', e => { e.preventDefault(); dragN = 0; $('#veil').classList.remove('on'); A.init(); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) loadFile(f); });
    addEventListener('resize', fit); fit();
    const w = LK.store.get('lokum.work'); let ok = false;
    if (w && w.cart) { try { const c = LK.unpackCart(w.cart); insert(c, !!(w.origin && w.origin.builtin), !!w.dirty); if (w.origin && w.origin.id) S.origin.id = w.origin.id; ok = true; } catch (e) { } }
    if (!ok) insert(S.builtins[0], true); renderShelf(); requestAnimationFrame(frame);
  }
  function newGameDialog() {
    const pick = id => { closeModal(); const go = () => { const c = LK.newCart(id); insert(c, false, true); if (!S.studio) toggleStudio(); toast('Yeni ' + LK.cores[id].name + ' oyunu: çiz, diz, bestele!'); }; if (S.dirty && S.cart) ask('Yeni oyuna geçilsin mi?', 'Rafa kaydetmediğin değişiklikler kaybolur.', 'Geç', go, true); else go(); };
    modal(el('h3', { text: 'Sıfırdan yeni oyun — ne tür olsun?' }), el('div', { class: 'cores' }, ['shooter', 'platform', 'boss', 'puzzle'].map(id => el('button', { class: 'corec', onclick: () => pick(id) }, el('b', { text: LK.cores[id].name }), el('span', { text: LK.cores[id].desc })))), el('p', { style: 'font-size:12px;color:#5b4f78', text: 'Hazır çizimlerle başlarsın; hepsini boyayıp değiştirebilir, bölümleri baştan dizebilirsin.' }), el('div', { class: 'row' }, el('button', { class: 'btn', onclick: closeModal }, 'Vazgeç')));
  }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0); }
  return { S, el, toast, modal, closeModal, ask, markDirty, saveWork, saveToShelf, exportPng, toggleStudio, startGame, drawPeek, renderShelf, requestInsert, userCarts };
})();
