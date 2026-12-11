/* ARKA KAPAK STÜDYOSU: boya, harita, müzik, kurallar, kartuş */
LK.studio = (() => {
  const V = LK.V, A = LK.A, el = LK.el, $ = s => document.querySelector(s), cl = LK.clamp;
  const U = { tab: 'boya', col: 5, tool: 'pen', sel: { s: 32, w: 1, h: 1 }, lv: 0, def: 1, mtool: 'pen', mx: 0, pat: 0, undo: [], clip: null, patClip: null, sv: 0, scv: null, scvKey: '', muStep: -1, muDraw: null, solve: '' };
  const TABS = [['boya', 'BOYA'], ['harita', 'HARİTA'], ['muzik', 'MÜZİK'], ['kural', 'KURALLAR'], ['kartus', 'KARTUŞ']];
  const NOTES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  const SH = () => LK.shell, cart = () => LK.shell.S.cart;
  const dirty = () => { SH().markDirty(); const s = $('#ststat'); if (s) s.textContent = statTxt(); };
  const statTxt = () => { const S = SH().S; return (S.cart ? S.cart.title : '') + (S.dirty ? '  • kaydedilmedi' : (S.origin && S.origin.builtin ? '  • fabrika kartuşu' : '  ✓ rafta')); };
  const sheetCv = () => { const c = cart(), key = U.sv + c.pal.join(''); if (!U.scv || U.scvKey !== key) { U.scv = LK.bufCanvas(c.sheet, 128, 64, c.pal, true, U.scv || undefined); U.scvKey = key; } return U.scv; };
  const icon = (s, w = 1, h = 1, px = 20) => { const cv = el('canvas', { width: w * 8, height: h * 8, style: 'width:' + px + 'px;height:' + px + 'px' }); cv.getContext('2d').drawImage(sheetCv(), (s & 15) * 8, (s >> 4) * 8, w * 8, h * 8, 0, 0, w * 8, h * 8); return cv; };
  const btn = (txt, fn, cls, title) => el('button', { class: 'btn' + (cls ? ' ' + cls : ''), onclick: fn, title: title || null }, txt);

  /* ---- geri al ---- */
  function pushUndo(kind) { const c = cart(); let u; if (kind === 'sheet') u = { k: kind, d: c.sheet.slice() }; else if (kind === 'cover') u = { k: kind, d: c.cover.slice() }; else { const L = c.levels[U.lv]; u = { k: 'level', i: U.lv, w: L.w, d: L.t.slice() }; } U.undo.push(u); if (U.undo.length > 60) U.undo.shift(); }
  function undo() { const u = U.undo.pop(); if (!u) { SH().toast('Geri alınacak bir şey yok'); return; } const c = cart(); if (u.k === 'sheet') { c.sheet.set(u.d); U.sv++; } else if (u.k === 'cover') c.cover.set(u.d); else if (c.levels[u.i]) { c.levels[u.i].w = u.w; c.levels[u.i].t = u.d; } dirty(); render(); }

  /* ---- ortak piksel boyama yüzeyi ---- */
  function flood(b, bw, g, x, y, c) { const t = b[y * bw + x]; if (t === c) return; const st = [[x, y]]; while (st.length) { const q = st.pop(), px = q[0], py = q[1]; if (px < g.x || py < g.y || px >= g.x + g.w || py >= g.y + g.h) continue; const i = py * bw + px; if (b[i] !== t) continue; b[i] = c; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); } }
  function pad(cv, o) {
    let down = false, bt = 0, last = null;
    const pos = e => { const r = cv.getBoundingClientRect(), g = o.reg(); const x = Math.floor((e.clientX - r.left) / r.width * g.w), y = Math.floor((e.clientY - r.top) / r.height * g.h); return (x < 0 || y < 0 || x >= g.w || y >= g.h) ? null : { x: g.x + x, y: g.y + y }; };
    const apply = (e, first) => {
      const p = pos(e); if (!p) { last = null; return; } const b = o.buf(), g = o.reg(); let tool = bt === 2 ? 'erase' : U.tool;
      if (tool === 'pick') { U.col = b[p.y * o.bw + p.x]; U.tool = 'pen'; render(); return; }
      if (tool === 'fill') { if (!first) return; flood(b, o.bw, g, p.x, p.y, U.col); }
      else { const c = tool === 'erase' ? 0 : U.col; let x0 = last ? last.x : p.x, y0 = last ? last.y : p.y; const dx = Math.abs(p.x - x0), dy = -Math.abs(p.y - y0), sx = x0 < p.x ? 1 : -1, sy = y0 < p.y ? 1 : -1; let er = dx + dy; for (let n = 0; n < 200; n++) { b[y0 * o.bw + x0] = c; if (x0 === p.x && y0 === p.y) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } } last = p; }
      o.redraw(); dirty();
    };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } down = true; bt = e.button; last = null; if (U.tool !== 'pick' || bt === 2) pushUndo(o.undo); apply(e, true); });
    cv.addEventListener('pointermove', e => { if (down) apply(e, false); });
    const up = () => { down = false; last = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  function palEl(w8) { const c = cart(); return el('div', { class: 'pal' + (w8 ? ' w8' : '') }, c.pal.map((h, i) => el('div', { class: 'sw' + (i === 0 ? ' chk' : '') + (U.col === i ? ' on' : ''), style: i ? 'background:' + h : '', title: i ? 'Renk ' + i : 'Saydam / zemin rengi', onclick: () => { U.col = i; if (U.tool === 'erase' || U.tool === 'pick') U.tool = 'pen'; render(); } }, i === 0 ? '∅' : ''))); }
  function toolRow() { const T = [['pen', 'Kalem'], ['fill', 'Doldur'], ['pick', 'Damlalık'], ['erase', 'Silgi']]; return el('div', { class: 'row' }, T.map(t => btn(t[1], () => { U.tool = t[0]; render(); }, U.tool === t[0] ? 'on' : '')), btn('Geri al', undo, '', 'Ctrl+Z')); }

  /* ================= BOYA ================= */
  function tabBoya() {
    const c = cart(), core = LK.cores[c.core], g = U.sel; g.s = cl(g.s, 0, 127); if ((g.s & 15) + g.w > 16) g.s -= (g.s & 15) + g.w - 16; if ((g.s >> 4) + g.h > 8) g.s -= ((g.s >> 4) + g.h - 8) * 16;
    const reg = () => ({ x: (g.s & 15) * 8, y: (g.s >> 4) * 8, w: g.w * 8, h: g.h * 8 });
    const shC = el('canvas', { class: 'cv chk', width: 512, height: 256, style: 'width:512px;height:256px' }), edC = el('canvas', { class: 'cv chk', width: 320, height: 320, style: 'width:320px;height:320px' });
    const drawSheet = () => { const x = shC.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 512, 256); x.drawImage(sheetCv(), 0, 0, 512, 256); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 1; i < 16; i++) x.fillRect(i * 32, 0, 1, 256); for (let i = 1; i < 8; i++) x.fillRect(0, i * 32, 512, 1); const r = reg(); x.strokeStyle = '#ffd76e'; x.lineWidth = 2; x.strokeRect(r.x * 4 + 1, r.y * 4 + 1, r.w * 4 - 2, r.h * 4 - 2); };
    const drawEd = () => { const x = edC.getContext('2d'), r = reg(), z = 320 / r.w; x.imageSmoothingEnabled = false; x.clearRect(0, 0, 320, 320); x.drawImage(sheetCv(), r.x, r.y, r.w, r.h, 0, 0, 320, 320); x.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 1; i < r.w; i++) { x.fillRect(i * z, 0, 1, 320); x.fillRect(0, i * z, 320, 1); } if (r.w > 8) { x.fillStyle = 'rgba(255,215,110,.35)'; x.fillRect(160, 0, 1, 320); x.fillRect(0, 160, 320, 1); } };
    const redraw = () => { U.sv++; drawSheet(); drawEd(); };
    pad(edC, { buf: () => c.sheet, bw: 128, reg, undo: 'sheet', redraw });
    shC.addEventListener('pointerdown', e => { const r = shC.getBoundingClientRect(), sx = Math.floor((e.clientX - r.left) / r.width * 16), sy = Math.floor((e.clientY - r.top) / r.height * 8); g.s = cl(sy, 0, 8 - g.h) * 16 + cl(sx, 0, 16 - g.w); render(); });
    const blk = () => { const r = reg(), a = new Uint8Array(r.w * r.h); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) a[y * r.w + x] = c.sheet[(r.y + y) * 128 + r.x + x]; return a; };
    const wr = (a, f) => { const r = reg(); pushUndo('sheet'); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const q = f(x, y, r.w, r.h); c.sheet[(r.y + y) * 128 + r.x + x] = a[q[1] * r.w + q[0]]; } redraw(); dirty(); };
    const op = f => () => wr(blk(), f);
    const role = core.roles.find(r => r.s === g.s && (r.w || 1) === g.w && (r.h || 1) === g.h);
    const groupRoles = el('div', { class: 'chips', style: 'max-height:206px;overflow:auto;padding-right:4px' }, core.roles.map(r => el('button', { class: 'chip' + (r === role ? ' on' : ''), onclick: () => { U.sel = { s: r.s, w: r.w || 1, h: r.h || 1 }; render(); } }, icon(r.s, r.w || 1, r.h || 1), r.n)));
    const colIn = el('input', { type: 'color', value: c.pal[U.col], style: 'width:74px;height:30px;padding:0;border:0;background:none', oninput: e => { c.pal[U.col] = e.target.value; U.scvKey = ''; drawSheet(); drawEd(); dirty(); }, onchange: () => render() });
    setTimeout(() => { drawSheet(); drawEd(); }, 0);
    return el('div', { class: 'paint' },
      el('div', { class: 'col' }, el('div', { class: 'cap', text: 'Çizim sayfası — bir hücreye tıkla ya da aşağıdan parça seç' }), shC, groupRoles),
      el('div', { class: 'col' }, el('div', { class: 'row' }, el('div', { class: 'cap', style: 'flex:1', text: role ? role.n : 'Hücre ' + g.s }), btn('8×8', () => { U.sel.w = U.sel.h = 1; render(); }, g.w === 1 ? 'on' : ''), btn('16×16', () => { U.sel.w = U.sel.h = 2; render(); }, g.w === 2 ? 'on' : '')), edC, toolRow(),
        el('div', { class: 'row' }, btn('↔ Çevir', op((x, y, w) => [w - 1 - x, y])), btn('↕ Çevir', op((x, y, w, h) => [x, h - 1 - y])), btn('←', op((x, y, w) => [(x + 1) % w, y])), btn('→', op((x, y, w) => [(x + w - 1) % w, y])), btn('↑', op((x, y, w, h) => [x, (y + 1) % h])), btn('↓', op((x, y, w, h) => [x, (y + h - 1) % h]))),
        el('div', { class: 'row' }, btn('Kopyala', () => { U.clip = { w: g.w, h: g.h, d: blk() }; SH().toast('Kopyalandı'); }), btn('Yapıştır', () => { if (!U.clip || U.clip.w !== g.w) { SH().toast('Önce aynı boyda bir hücre kopyala'); return; } wr(U.clip.d, (x, y) => [x, y]); }), btn('Temizle', () => wr(new Uint8Array(g.w * g.h * 64), (x, y) => [x, y])))),
      el('div', { class: 'col' }, el('div', { class: 'cap', text: 'Renkler' }), palEl(false), el('div', { class: 'cap', text: 'Seçili rengi değiştir' }), U.col ? colIn : el('div', { class: 'hint', text: '∅ saydamdır, rengi yok.' }), el('div', { class: 'hint', text: 'Sağ tık = silgi. Değişiklikler oyuna anında işler.' })));
  }

  /* ================= HARİTA ================= */
  function tabHarita() {
    const c = cart(), core = LK.cores[c.core]; U.lv = cl(U.lv, 0, c.levels.length - 1); const L = c.levels[U.lv], R = LK.rulesOf(c);
    const tp = core.fixedW ? 30 : 24, vis = core.fixedW ? 20 : 34, cw = vis * tp, ch = 15 * tp; U.mx = cl(U.mx, 0, Math.max(0, L.w - vis)); if (!core.defById[U.def] || core.defById[U.def].hidden) U.def = core.defs[0].id;
    const cv = el('canvas', { class: 'cv', width: cw, height: ch, style: 'width:' + cw + 'px;height:' + ch + 'px' });
    const bgc = c.pal[R.bg != null ? R.bg : (c.core === 'shooter' ? 0 : 1)];
    const draw = () => {
      const x = cv.getContext('2d'), sc = sheetCv(); x.imageSmoothingEnabled = false; x.fillStyle = bgc; x.fillRect(0, 0, cw, ch);
      for (let ty = 0; ty < 15; ty++) for (let tx = 0; tx < vis; tx++) { const mx = tx + U.mx; if (mx >= L.w) { x.fillStyle = '#0b1218'; x.fillRect(tx * tp, ty * tp, tp, tp); continue; } const id = L.t[ty * L.w + mx]; if (!id) continue; const d = core.defById[id]; if (!d) continue; if (c.core === 'puzzle') { x.fillStyle = c.pal[0]; x.fillRect(tx * tp, ty * tp, tp, tp); if (id === 3 || id === 6 || id === 9) x.drawImage(sc, 8, 0, 8, 8, tx * tp, ty * tp, tp, tp); if (id === 5) x.drawImage(sc, 32, 0, 8, 8, tx * tp, ty * tp, tp, tp); } x.drawImage(sc, (d.s & 15) * 8, (d.s >> 4) * 8, 8, 8, tx * tp, ty * tp, tp, tp); }
      x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 1; i < vis; i++) x.fillRect(i * tp, 0, 1, ch); for (let i = 1; i < 15; i++) x.fillRect(0, i * tp, cw, 1);
      x.fillStyle = 'rgba(255,215,110,.5)'; for (let tx = 0; tx < vis; tx++) if ((tx + U.mx) % 20 === 0 && tx + U.mx > 0) x.fillRect(tx * tp - 1, 0, 2, ch);
      if (c.core !== 'puzzle') { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, cw, tp); x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '700 10px Verdana, sans-serif'; x.fillText('ÜST BİLGİ SATIRI (can, puan burada görünür)', 6, tp - 8); }
    };
    let down = false, bt = 0;
    const at = e => { const r = cv.getBoundingClientRect(), tx = Math.floor((e.clientX - r.left) / r.width * vis) + U.mx, ty = Math.floor((e.clientY - r.top) / r.height * 15); return (tx < 0 || tx >= L.w || ty < 0 || ty >= 15) ? null : { tx, ty }; };
    const put = (e, first) => {
      const p = at(e); if (!p) return; const k = p.ty * L.w + p.tx, tool = bt === 2 ? 'erase' : U.mtool;
      if (tool === 'pick') { const id = L.t[k]; if (id && core.defById[id] && !core.defById[id].hidden) { U.def = id; U.mtool = 'pen'; render(); } return; }
      const id = tool === 'erase' ? 0 : U.def;
      if (tool === 'fill') { if (!first) return; const t = L.t[k]; if (t === id) return; const st = [[p.tx, p.ty]]; while (st.length) { const q = st.pop(); if (q[0] < 0 || q[1] < 0 || q[0] >= L.w || q[1] >= 15) continue; const i = q[1] * L.w + q[0]; if (L.t[i] !== t) continue; L.t[i] = id; st.push([q[0] + 1, q[1]], [q[0] - 1, q[1]], [q[0], q[1] + 1], [q[0], q[1] - 1]); } }
      else { if (L.t[k] === id) return; const d = core.defById[id]; if (d && d.uniq) for (let i = 0; i < L.t.length; i++) if (L.t[i] === id) L.t[i] = 0; L.t[k] = id; }
      draw(); dirty();
    };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } down = true; bt = e.button; if (U.mtool !== 'pick' || bt === 2) pushUndo('level'); put(e, true); });
    cv.addEventListener('pointermove', e => { if (down) put(e, false); }); const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const sl = el('input', { type: 'range', min: 0, max: Math.max(0, L.w - vis), value: U.mx, style: 'width:' + cw + 'px', oninput: e => { U.mx = +e.target.value; draw(); } });
    cv.addEventListener('wheel', e => { if (L.w <= vis) return; e.preventDefault(); U.mx = cl(U.mx + (e.deltaY > 0 || e.deltaX > 0 ? 3 : -3), 0, L.w - vis); sl.value = U.mx; draw(); }, { passive: false });
    const resize = nw => { nw = cl(nw, 20, 240); if (nw === L.w) return; pushUndo('level'); const t = new Uint8Array(nw * 15); for (let y = 0; y < 15; y++) for (let x = 0; x < nw; x++) { if (x < L.w) t[y * nw + x] = L.t[y * L.w + x]; else if (c.core === 'platform') { const v = L.t[y * L.w + L.w - 1]; t[y * nw + x] = v >= 1 && v <= 4 ? v : 0; } } L.w = nw; L.t = t; dirty(); render(); };
    const groups = []; for (const d of core.defs) { let gp = groups.find(q => q.n === d.g); if (!gp) groups.push(gp = { n: d.g, d: [] }); gp.d.push(d); }
    const defsEl = el('div', { class: 'col', style: 'gap:6px' }, groups.map(gp => el('div', null, el('div', { class: 'cap', style: 'margin-bottom:4px', text: gp.n }), el('div', { class: 'chips' }, gp.d.map(d => el('button', { class: 'chip' + (U.def === d.id && U.mtool !== 'erase' ? ' on' : ''), onclick: () => { U.def = d.id; if (U.mtool === 'erase' || U.mtool === 'pick') U.mtool = 'pen'; render(); } }, icon(d.s), d.n))))));
    const props = el('div', { class: 'rulebox col', style: 'gap:6px' }, el('div', { class: 'cap', text: 'Bu bölümün ayarları' }));
    for (const f of core.lvProps) {
      if (f.t === 'str') props.append(el('label', { class: 'fld' }, f.n, el('input', { type: 'text', maxlength: f.max, value: L.p[f.k] || '', style: 'width:140px', oninput: e => { L.p[f.k] = e.target.value.slice(0, f.max); dirty(); } })));
      else if (f.t === 'num') props.append(el('label', { class: 'fld' }, f.n, el('input', { type: 'number', min: f.min, max: f.max, step: f.step, value: L.p[f.k], style: 'width:80px', onchange: e => { L.p[f.k] = cl(Math.round(+e.target.value || 0), f.min, f.max); e.target.value = L.p[f.k]; dirty(); } })));
      else if (f.t === 'steps') { const st = L.p[f.k]; props.append(el('div', { class: 'cap', style: 'margin-top:4px', text: f.n + ' (sırayla, döner)' }), el('div', { class: 'steps' }, st.map((v, i) => el('div', { class: 'row' }, el('span', { style: 'width:16px;color:#7fb0b5;font-weight:700', text: i + 1 }), el('select', { style: 'flex:1', onchange: e => { st[i] = +e.target.value; dirty(); render(); } }, core.patNames.map((n, j) => j ? el('option', { value: j, selected: j === v }, n + ' — ' + core.patHelp[j]) : null)), btn('✕', () => { if (st.length > 1) { st.splice(i, 1); dirty(); render(); } }))), st.length < 12 ? btn('＋ saldırı ekle', () => { st.push(1); dirty(); render(); }) : null)); }
    }
    if (c.core === 'puzzle') props.append(btn('ÇÖZÜCÜYÜ ÇALIŞTIR', () => { const r = core.PZ.solve(L, 250000); if (r.ok) { L.p.par = r.steps; U.solve = '✓ Çözülüyor: en az ' + r.steps + ' adım (hedef olarak yazıldı)'; dirty(); } else U.solve = r.limit ? '? Çok karmaşık, emin olamadım (' + r.states + ' durum denendi)' : '✕ Bu haliyle çözülemiyor' + (r.reason ? ': ' + r.reason : ''); render(); }, 'save'), el('div', { class: 'hint', text: U.solve || 'Bölümün çözülebilir olup olmadığını ve en az adım sayısını bulur.' }));
    setTimeout(draw, 0);
    const lvBtns = c.levels.map((_, i) => btn(String(i + 1), () => { U.lv = i; U.mx = 0; U.solve = ''; render(); }, i === U.lv ? 'on' : ''));
    const MT = [['pen', 'Kalem'], ['fill', 'Doldur'], ['pick', 'Damlalık'], ['erase', 'Silgi']];
    return el('div', { class: 'mapg', style: 'grid-template-columns:' + cw + 'px 1fr' },
      el('div', { class: 'col' },
        el('div', { class: 'row' }, el('span', { class: 'cap', text: 'Bölüm' }), lvBtns, c.levels.length < 24 ? btn('＋', () => { c.levels.push(core.blankLevel()); U.lv = c.levels.length - 1; U.mx = 0; dirty(); render(); }, '', 'Yeni bölüm') : null, btn('Kopya', () => { if (c.levels.length >= 24) return; c.levels.splice(U.lv + 1, 0, { w: L.w, h: 15, t: L.t.slice(), p: JSON.parse(JSON.stringify(L.p)) }); U.lv++; dirty(); render(); }), btn('Sil', () => { if (c.levels.length < 2) { SH().toast('En az bir bölüm kalmalı'); return; } SH().ask('Bölüm silinsin mi?', 'Bölüm ' + (U.lv + 1) + ' kalıcı olarak silinecek.', 'Sil', () => { c.levels.splice(U.lv, 1); U.undo.length = 0; dirty(); render(); }, true); }),
          core.fixedW ? null : [el('span', { class: 'cap', style: 'margin-left:10px', text: 'Uzunluk' }), btn('−', () => resize(L.w - 20)), el('b', { text: (L.w / 20) + ' ekran' }), btn('＋', () => resize(L.w + 20))]),
        cv, L.w > vis ? sl : null,
        el('div', { class: 'row' }, MT.map(t => btn(t[1], () => { U.mtool = t[0]; render(); }, U.mtool === t[0] ? 'on' : '')), btn('Geri al', undo), el('span', { style: 'flex:1' }), btn('▶ BU BÖLÜMÜ DENE', () => SH().toggleStudio(U.lv), 'go'))),
      el('div', { class: 'col', style: 'max-height:466px;overflow:auto;padding-right:4px' }, el('div', { class: 'hint', text: 'Bir parça seç, haritaya diz. Sağ tık siler, tekerlek kaydırır.' }), defsEl, props));
  }

  /* ================= MÜZİK ================= */
  function tabMuzik() {
    const c = cart(), s = c.music; U.pat = cl(U.pat, 0, 3); const P = s.pats[U.pat];
    const LX = 64, CW = 26, LH = 15, BY = 190, DY = 290, DH = 18, W = LX + 32 * CW, H = DY + 3 * DH;
    const cv = el('canvas', { class: 'cv', width: W, height: H, style: 'width:' + W + 'px;height:' + H + 'px;cursor:pointer' });
    const nm = (row, base) => { const sc = A.SCALES[s.scale], n = sc.length, semi = (base + s.root + sc[row % n] + 12 * Math.floor(row / n)); return NOTES[((semi % 12) + 12) % 12] + (Math.floor(semi / 12) - 1); };
    const draw = () => {
      const x = cv.getContext('2d'); x.fillStyle = '#0b1218'; x.fillRect(0, 0, W, H); const ph = (A.mstep && A.mstep.pat === U.pat && A.musicOn()) ? A.mstep.step : -1;
      for (let i = 0; i < 32; i++) { const cx = LX + i * CW; x.fillStyle = i === ph ? 'rgba(255,215,110,.28)' : (i % 8 < 4 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.02)'); x.fillRect(cx, 0, CW - 1, H); if (i % 16 === 0 && i) { x.fillStyle = 'rgba(255,215,110,.5)'; x.fillRect(cx - 1, 0, 1, H); } }
      x.font = '700 10px Verdana, sans-serif'; x.textBaseline = 'middle';
      for (let r = 0; r < 12; r++) { const y = r * LH; x.fillStyle = 'rgba(255,158,209,.07)'; if ((11 - r) % A.SCALES[s.scale].length === 0) x.fillRect(LX, y, W - LX, LH - 1); x.fillStyle = '#ff9ed1'; x.fillText(nm(11 - r, 60), 6, y + LH / 2); for (let i = 0; i < 32; i++) if (P.l[i] === 11 - r) { x.fillStyle = '#ff9ed1'; x.fillRect(LX + i * CW + 1, y + 1, CW - 3, LH - 3); x.fillStyle = '#fff4e6'; x.fillRect(LX + i * CW + 2, y + 2, 5, 2); } }
      for (let r = 0; r < 6; r++) { const y = BY + r * LH; x.fillStyle = '#54d1c9'; x.fillText(nm(5 - r, 48), 6, y + LH / 2); x.fillStyle = 'rgba(84,209,201,.06)'; x.fillRect(LX, y, W - LX, LH - 1); for (let i = 0; i < 32; i++) if (P.b[i] === 5 - r) { x.fillStyle = '#54d1c9'; x.fillRect(LX + i * CW + 1, y + 1, CW - 3, LH - 3); } }
      ['BAS DAVUL', 'TRAMPET', 'ZİL'].forEach((n, r) => { const y = DY + r * DH; x.fillStyle = '#ffd76e'; x.fillText(n, 2, y + DH / 2); x.fillStyle = 'rgba(255,215,110,.06)'; x.fillRect(LX, y, W - LX, DH - 1); for (let i = 0; i < 32; i++) if (P.d[i] & (1 << r)) { x.fillStyle = ['#ffd76e', '#ff9e7a', '#fff4e6'][r]; x.fillRect(LX + i * CW + 5, y + 3, CW - 11, DH - 7); } });
      x.fillStyle = '#2c4150'; x.fillRect(0, BY - 6, W, 2); x.fillRect(0, DY - 6, W, 2);
    };
    U.muDraw = draw; let down = false, bt = 0, lastK = '';
    const hit = (e, first) => {
      const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H, i = Math.floor((px - LX) / CW); if (i < 0 || i > 31) return; let area, row;
      if (py < 12 * LH) { area = 'l'; row = 11 - Math.floor(py / LH); } else if (py >= BY && py < BY + 6 * LH) { area = 'b'; row = 5 - Math.floor((py - BY) / LH); } else if (py >= DY && py < H) { area = 'd'; row = Math.floor((py - DY) / DH); } else return;
      const k = area + i + ',' + row; if (k === lastK && !first) return; lastK = k; const er = bt === 2;
      if (area === 'd') { const bit = 1 << row; if (er) P.d[i] &= ~bit; else if (first) P.d[i] ^= bit; else P.d[i] |= bit; if (P.d[i] & bit) A.playDrum(bit); }
      else { const arr = P[area]; if (er || (first && arr[i] === row)) arr[i] = -1; else { arr[i] = row; if (A.ok()) (area === 'l' ? A.playLead : A.playBass)(s, row, A.ac.currentTime, 0.22); } }
      draw(); dirty();
    };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { e.preventDefault(); A.init(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } down = true; bt = e.button; hit(e, true); });
    cv.addEventListener('pointermove', e => { if (down) hit(e, false); }); const up = () => { down = false; lastK = ''; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const sel = (opts, val, fn, w) => el('select', { style: w ? 'width:' + w + 'px' : null, onchange: e => { fn(e.target.value); dirty(); render(); } }, opts.map(o => el('option', { value: o[0], selected: String(o[0]) === String(val) }, o[1])));
    const rnd = () => { const n = A.SCALES[s.scale].length; let r = LK.irnd(2, 6); for (let i = 0; i < 32; i++) { if (i % 2 === 0 && Math.random() < 0.8 || Math.random() < 0.15) { r = cl(r + LK.pick([-2, -1, -1, 0, 1, 1, 2]), 0, 11); P.l[i] = r; } else P.l[i] = -1; P.b[i] = i % 4 === 0 ? [0, 0, 3 % n, 2][Math.floor(i / 8)] % 6 : (i % 4 === 2 && Math.random() < 0.5 ? 0 : -1); P.d[i] = (i % 8 === 0 ? 1 : 0) | (i % 8 === 4 ? 2 : 0) | (i % 2 === 0 ? 4 : 0); } dirty(); render(); if (A.musicOn()) A.musicPlay(s, U.pat); };
    setTimeout(draw, 0);
    return el('div', { class: 'col' },
      el('div', { class: 'row' }, btn('▶ KALIBI ÇAL', () => { A.init(); A.musicPlay(s, U.pat); }, 'go'), btn('▶ ŞARKIYI ÇAL', () => { A.init(); A.musicPlay(s); }, 'go'), btn('■ DUR', () => { A.musicStop(); draw(); }),
        el('span', { class: 'cap', style: 'margin-left:8px', text: 'Tempo' }), el('input', { type: 'range', min: 60, max: 220, step: 2, value: s.bpm, style: 'width:110px', oninput: e => { s.bpm = +e.target.value; e.target.nextSibling.textContent = s.bpm; dirty(); } }), el('b', { style: 'width:28px', text: s.bpm }),
        el('span', { class: 'cap', text: 'Gam' }), sel(Object.keys(A.SCALES).map(k => [k, A.SCALE_NAMES[k]]), s.scale, v => s.scale = v, 190), el('span', { class: 'cap', text: 'Ton' }), sel(NOTES.map((n, i) => [i, n]), s.root, v => s.root = +v),
        el('span', { class: 'cap', text: 'Ses' }), sel([['square', 'Kare (klasik)'], ['triangle', 'Üçgen (yumuşak)'], ['sawtooth', 'Testere (sert)']], s.wave, v => s.wave = v), el('span', { class: 'cap', text: 'Nota' }), sel([[1, 'Kısa'], [2, 'Orta'], [3, 'Uzun'], [4, 'Çok uzun']], s.len, v => s.len = +v)),
      el('div', { class: 'row' }, el('span', { class: 'cap', text: 'Kalıp' }), 'ABCD'.split('').map((n, i) => btn(n, () => { U.pat = i; render(); if (A.musicOn()) A.musicPlay(s, i); }, i === U.pat ? 'on' : '')), btn('Kopyala', () => { U.patClip = A.patStr(P); SH().toast('Kalıp ' + 'ABCD'[U.pat] + ' kopyalandı'); }), btn('Yapıştır', () => { if (!U.patClip) return; s.pats[U.pat] = A.patFrom(U.patClip[0], U.patClip[1], U.patClip[2]); dirty(); render(); }), btn('Rastgele', rnd, 'save'), btn('Temizle', () => { s.pats[U.pat] = A.blankPat(); dirty(); render(); }),
        el('span', { class: 'cap', style: 'margin-left:12px', text: 'Şarkı sırası' }), s.chain.map((v, i) => btn('ABCD'[v], () => { s.chain[i] = (v + 1) % 4; dirty(); render(); }, '', 'Tıkla: sıradaki kalıp')), s.chain.length < 8 ? btn('＋', () => { s.chain.push(s.chain[s.chain.length - 1]); dirty(); render(); }) : null, s.chain.length > 1 ? btn('−', () => { s.chain.pop(); dirty(); render(); }) : null),
      cv, el('div', { class: 'hint', text: 'Kutulara tıkla ya da sürükleyerek melodi çiz; sağ tık siler. Pembe = melodi, yeşil = bas, sarı = davul. Gamı değiştirince aynı melodi başka havaya bürünür. Boşluk tuşu çalar/durdurur.' }));
  }

  /* ================= KURALLAR ================= */
  function metaBox(c, stack) {
    const i1 = el('input', { type: 'text', maxlength: 20, value: c.title, style: stack ? 'width:100%' : 'width:190px', oninput: e => { c.title = e.target.value.replace(/[<>]/g, '').slice(0, 20) || 'ADSIZ'; dirty(); if (U.prev) U.prev(); } });
    const i2 = el('input', { type: 'text', maxlength: 14, value: c.author, style: stack ? 'width:100%' : 'width:190px', oninput: e => { c.author = e.target.value.replace(/[<>]/g, '').slice(0, 14); dirty(); if (U.prev) U.prev(); } });
    return stack ? [el('label', { class: 'col', style: 'gap:3px' }, el('span', { class: 'cap', text: 'Oyunun adı' }), i1), el('label', { class: 'col', style: 'gap:3px' }, el('span', { class: 'cap', text: 'Yapan' }), i2)] : [el('label', { class: 'fld' }, 'Oyunun adı', i1), el('label', { class: 'fld' }, 'Yapan', i2)];
  }
  function tabKural() {
    const c = cart(), core = LK.cores[c.core], R = c.rules; U.prev = null;
    const box = el('div', { class: 'rulebox col' }, el('div', { class: 'cap', text: core.name + ' kuralları — kaydır, oyunun huyu değişsin' }));
    for (const r of core.rules) {
      if (r.t === 'bool') box.append(el('label', { class: 'fld' }, r.n, el('input', { type: 'checkbox', checked: !!R[r.k], onchange: e => { R[r.k] = e.target.checked; dirty(); } })));
      else if (r.t === 'col') box.append(el('div', { class: 'fld' }, r.n, el('div', { class: 'row', style: 'gap:2px' }, c.pal.map((h, i) => el('div', { style: 'width:18px;height:18px;border-radius:4px;cursor:pointer;background:' + h + ';box-shadow:' + (R[r.k] === i ? '0 0 0 2px #fff' : 'none'), onclick: () => { R[r.k] = i; dirty(); render(); } })))));
      else { const out = el('output', { text: R[r.k] }); box.append(el('label', { class: 'fld' }, el('span', null, r.n), el('span', { class: 'row' }, el('input', { type: 'range', min: r.min, max: r.max, step: r.step, value: R[r.k], oninput: e => { R[r.k] = +e.target.value; out.textContent = R[r.k]; dirty(); } }), out))); }
    }
    box.append(el('div', { class: 'row' }, btn('Kuralları sıfırla', () => { c.rules = {}; c.rules = LK.rulesOf(c); dirty(); render(); }), btn('▶ DENE', () => SH().toggleStudio(), 'go')));
    const pals = el('div', { class: 'row' }, Object.keys(LK.PALS).map(k => btn(LK.PALS[k].n, () => { c.pal = LK.PALS[k].c.slice(); U.scvKey = ''; dirty(); render(); })));
    const cols = el('div', { style: 'display:grid;grid-template-columns:repeat(8,34px);gap:4px' }, c.pal.map((h, i) => el('input', { type: 'color', value: h, title: 'Renk ' + i, style: 'width:34px;height:28px;padding:0;border:0;background:none', oninput: e => { c.pal[i] = e.target.value; U.scvKey = ''; dirty(); } })));
    return el('div', { class: 'rules' },
      el('div', { class: 'col' }, el('div', { class: 'rulebox col' }, el('div', { class: 'cap', text: 'Kimlik' }), metaBox(c), el('div', { class: 'hint', text: 'Tür: ' + core.name + '. ' + core.desc })),
        el('div', { class: 'rulebox col' }, el('div', { class: 'cap', text: 'Renk paleti (16 renk)' }), pals, cols, el('div', { class: 'hint', text: 'Hazır bir palet seç ya da renkleri tek tek değiştir. Bütün çizimler yeni renklere bürünür.' }))),
      box);
  }

  /* ================= KARTUŞ ================= */
  function tabKartus() {
    const c = cart(); const cv = el('canvas', { class: 'cv', width: 384, height: 288, style: 'width:384px;height:288px' }), pv = el('canvas', { style: 'width:252px;height:288px;image-rendering:auto' });
    const prev = () => LK.cartCanvas(c, 1.2, pv); U.prev = prev;
    const draw = () => { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(LK.bufCanvas(c.cover, 64, 48, c.pal, false), 0, 0, 384, 288); x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 1; i < 64; i++) x.fillRect(i * 6, 0, 1, 288); for (let i = 1; i < 48; i++) x.fillRect(0, i * 6, 384, 1); };
    const redraw = () => { draw(); prev(); };
    pad(cv, { buf: () => c.cover, bw: 64, reg: () => ({ x: 0, y: 0, w: 64, h: 48 }), undo: 'cover', redraw });
    setTimeout(redraw, 0);
    const grab = () => { pushUndo('cover'); const f = V.fb0; for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) c.cover[y * 64 + x] = f[Math.floor(y * 2.5) * 160 + Math.floor(x * 2.5)]; dirty(); redraw(); };
    return el('div', { class: 'cartab' },
      el('div', { class: 'col' }, el('div', { class: 'cap', text: 'Kapak resmini kendin çiz (64×48)' }), cv, toolRow(), palEl(true)),
      el('div', { class: 'col' }, el('div', { class: 'cap', text: 'Hazır başlangıç' }), btn('Oyun ekranından al', grab, '', 'Son oyun görüntüsünü kapağa kopyalar'), btn('Otomatik kapak', () => { pushUndo('cover'); c.cover.set(LK.autoCover(c)); dirty(); redraw(); }), btn('Temizle', () => { pushUndo('cover'); c.cover.fill(U.col); dirty(); redraw(); }, '', 'Seçili renkle doldurur'),
        el('div', { class: 'cap', style: 'margin-top:8px', text: 'Kartuş plastiği' }), el('div', { style: 'display:grid;grid-template-columns:repeat(4,30px);gap:5px' }, LK.SHELLS.map((h, i) => el('div', { class: 'sw' + (c.shell === i ? ' on' : ''), style: 'width:30px;height:26px;background:' + h, title: LK.SHELL_NAMES[i], onclick: () => { c.shell = i; dirty(); render(); } })))),
      el('div', { class: 'row', style: 'align-items:flex-start;flex-wrap:nowrap;gap:14px' }, pv,
        el('div', { class: 'col', style: 'flex:1;min-width:0' }, metaBox(c, true), el('div', { style: 'height:4px' }), btn('RAFA KAYDET', () => { SH().saveToShelf(); render(); }, 'save big'), btn('PNG OLARAK İNDİR', () => { SH().saveToShelf(); SH().exportPng(cart()); render(); }, 'go big'),
          el('div', { class: 'hint', text: 'İndirdiğin resim oyunun ta kendisi. Arkadaşına “belge/dosya” olarak gönder; resmi konsolun üstüne bırakınca oyunun açılır.' }))));
  }

  /* ================= iskelet ================= */
  const BUILD = { boya: tabBoya, harita: tabHarita, muzik: tabMuzik, kural: tabKural, kartus: tabKartus };
  function head() {
    const hd = $('#sthead'); if (!hd) return;
    hd.replaceChildren(LK.pxLabel(document.createElement('canvas'), 'STÜDYO', 3, '#54d1c9', '#0a1218'), el('span', { style: 'width:8px' }),
      ...TABS.map(t => { const b = el('button', { class: 'tab' + (U.tab === t[0] ? ' on' : ''), onclick: () => { if (U.tab === 'muzik') A.musicStop(); U.tab = t[0]; render(); } }); b.append(LK.pxLabel(document.createElement('canvas'), t[1], 2, U.tab === t[0] ? '#1b1528' : '#9fc3c6')); return b; }),
      el('div', { class: 'sp' }), el('span', { id: 'ststat', class: 'hint', style: 'max-width:230px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis', text: statTxt() }), btn('RAFA KAYDET', () => { SH().saveToShelf(); render(); }, 'save'), btn('▶ OYNA', () => SH().toggleStudio(), 'go big', 'Anahtarı geri çevir (Tab)'));
  }
  function render() { const c = cart(), bd = $('#stbody'); if (!c || !bd) return; U.muDraw = null; U.prev = null; head(); const st = bd.scrollTop; bd.replaceChildren(BUILD[U.tab]()); bd.scrollTop = st; }
  function open() { const c = cart(); if (!c) return; const core = LK.cores[c.core]; if (U.cid !== c.id + c.core) { U.cid = c.id + c.core; U.undo.length = 0; U.lv = 0; U.mx = 0; U.pat = 0; U.sel = { s: core.roles[0].s, w: core.roles[0].w || 1, h: core.roles[0].h || 1 }; U.def = core.defs[0].id; U.solve = ''; } U.scvKey = ''; render(); }
  function close() { A.musicStop(); U.muDraw = null; SH().drawPeek(); SH().renderShelf(); }
  function frame() { if (U.tab === 'muzik' && U.muDraw) { const st = A.mstep ? A.mstep.step : -1; if (st !== U.muStep) { U.muStep = st; U.muDraw(); } } }
  function key(e) { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); } else if (e.code === 'Space' && U.tab === 'muzik') { e.preventDefault(); if (A.musicOn()) { A.musicStop(); if (U.muDraw) U.muDraw(); } else A.musicPlay(cart().music, U.pat); } }
  return { open, close, frame, key, render, U };
})();
