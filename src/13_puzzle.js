/* ÇEKİRDEK: BULMACA (kutu itme + buz, çukur, anahtar/kapı) */
(() => {
  const V = LK.V;
  const DEFS = [
    { id: 1, n: 'Zemin', s: 1, g: 'Zemin' }, { id: 12, n: 'Zemin 2', s: 12, g: 'Zemin' }, { id: 2, n: 'Duvar', s: 2, g: 'Zemin' }, { id: 13, n: 'Duvar 2', s: 13, g: 'Zemin' },
    { id: 3, n: 'Kutu', s: 3, g: 'Bulmaca' }, { id: 4, n: 'Hedef', s: 4, g: 'Bulmaca' }, { id: 5, n: 'Hedefte kutu', s: 5, g: 'Bulmaca' }, { id: 6, n: 'Başlangıç', s: 32, g: 'Bulmaca', uniq: 1 },
    { id: 7, n: 'Buz (kaydırır)', s: 7, g: 'Özel' }, { id: 8, n: 'Çukur (kutuyla dolar)', s: 8, g: 'Özel' }, { id: 9, n: 'Anahtar', s: 9, g: 'Özel' }, { id: 10, n: 'Kapı', s: 10, g: 'Özel' }, { id: 11, n: 'Çıkış', s: 11, g: 'Özel' }
  ];
  const ROLES = [
    { n: 'Kahraman: aşağı 1', s: 32 }, { n: 'Kahraman: aşağı 2', s: 33 }, { n: 'Kahraman: yukarı 1', s: 34 }, { n: 'Kahraman: yukarı 2', s: 35 }, { n: 'Kahraman: yan 1', s: 36 }, { n: 'Kahraman: yan 2', s: 37 },
    { n: 'Kutu', s: 3 }, { n: 'Hedef', s: 4 }, { n: 'Hedefte kutu', s: 5 }, { n: 'Zemin', s: 1 }, { n: 'Zemin 2', s: 12 }, { n: 'Duvar', s: 2 }, { n: 'Duvar 2', s: 13 },
    { n: 'Buz', s: 7 }, { n: 'Çukur', s: 8 }, { n: 'Dolmuş çukur', s: 14 }, { n: 'Anahtar', s: 9 }, { n: 'Kapı', s: 10 }, { n: 'Çıkış (kapalı)', s: 11 }, { n: 'Çıkış (açık)', s: 15 }
  ];
  const RULES = [
    { k: 'lock', n: 'Bölümler sırayla açılsın', t: 'bool', d: false },
    { k: 'undo', n: 'Geri alma (B) serbest', t: 'bool', d: true },
    { k: 'bg', n: 'Boşluk rengi', t: 'col', min: 0, max: 15, step: 1, d: 0 }
  ];
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  /* ---- saf bulmaca mantığı: oyun da çözücü de bunu kullanır ---- */
  const PZ = {};
  PZ.parse = L => {
    const g = new Uint8Array(300), o = new Uint8Array(300); let px = -1, py = -1;
    for (let k = 0; k < 300; k++) { const id = L.t[k]; switch (id) { case 3: g[k] = 1; o[k] = 3; break; case 5: g[k] = 4; o[k] = 3; break; case 6: g[k] = 1; px = k % 20; py = Math.floor(k / 20); break; case 9: g[k] = 1; o[k] = 9; break; default: g[k] = id; } }
    if (px < 0) { for (let k = 0; k < 300; k++) if (g[k] === 1 && !o[k]) { px = k % 20; py = Math.floor(k / 20); break; } if (px < 0) { px = 1; py = 1; } }
    return { g, o, px, py, keys: 0, steps: 0 };
  };
  PZ.clone = s => ({ g: s.g.slice(), o: s.o.slice(), px: s.px, py: s.py, keys: s.keys, steps: s.steps });
  const wall = g => g === 0 || g === 2 || g === 13;
  PZ.boxOk = (s, k) => { const g = s.g[k]; return !(wall(g) || g === 10 || g === 11) && s.o[k] === 0; };
  PZ.move = (s, dx, dy) => {
    const k0 = s.py * 20 + s.px, nx = s.px + dx, ny = s.py + dy; if (nx < 0 || nx >= 20 || ny < 0 || ny >= 15) return null;
    const k = ny * 20 + nx, g = s.g[k], ev = { from: k0 }; if (wall(g) || g === 8) return null;
    if (g === 10) { if (s.keys > 0) { s.keys--; s.g[k] = 1; ev.door = 1; } else return null; }
    if (s.o[k] === 3) {
      let bx = nx + dx, by = ny + dy; if (bx < 0 || bx >= 20 || by < 0 || by >= 15) return null; let bk = by * 20 + bx; if (!PZ.boxOk(s, bk)) return null;
      while (s.g[bk] === 7) { const cx = bx + dx, cy = by + dy; if (cx < 0 || cx >= 20 || cy < 0 || cy >= 15) break; const ck = cy * 20 + cx; if (!PZ.boxOk(s, ck)) break; bx = cx; by = cy; bk = ck; }
      s.o[k] = 0; ev.box = { from: k, to: bk }; if (s.g[bk] === 8) { s.g[bk] = 14; ev.box.pit = 1; } else { s.o[bk] = 3; if (s.g[bk] === 4) ev.box.goal = 1; }
    }
    s.px = nx; s.py = ny; if (s.o[k] === 9) { s.o[k] = 0; s.keys++; ev.key = 1; }
    while (s.g[s.py * 20 + s.px] === 7) { const cx = s.px + dx, cy = s.py + dy; if (cx < 0 || cx >= 20 || cy < 0 || cy >= 15) break; const ck = cy * 20 + cx, cg = s.g[ck]; if (wall(cg) || cg === 8 || cg === 10 || s.o[ck] === 3) break; s.px = cx; s.py = cy; ev.slid = 1; if (s.o[ck] === 9) { s.o[ck] = 0; s.keys++; ev.key = 1; } }
    s.steps++; ev.to = s.py * 20 + s.px; return ev;
  };
  PZ.info = s => { let targets = 0, done = 0, exit = false; for (let k = 0; k < 300; k++) { const g = s.g[k]; if (g === 4) { targets++; if (s.o[k] === 3) done++; } else if (g === 11) exit = true; } return { targets, done, exit, all: targets === 0 || done === targets }; };
  PZ.won = s => { const i = PZ.info(s); if (i.exit) return i.all && s.g[s.py * 20 + s.px] === 11; return i.targets > 0 && i.all; };
  PZ.key = s => { let a = s.px + ',' + s.py + ',' + s.keys + '|'; for (let k = 0; k < 300; k++) { const o = s.o[k], g = s.g[k]; if (o) a += k + (o === 3 ? 'b' : 'k'); else if (g === 8 || g === 10) a += k + 'x'; } return a; };
  PZ.solve = (L, max = 300000) => {
    const s0 = PZ.parse(L); if (PZ.won(s0)) return { ok: true, steps: 0, states: 1 }; const i0 = PZ.info(s0); if (!i0.exit && !i0.targets) return { ok: false, reason: 'Hedef ya da çıkış yok' };
    const seen = new Set([PZ.key(s0)]); let fr = [s0], depth = 0;
    while (fr.length) { depth++; const nf = []; for (const s of fr) for (const d of DIRS) { const c = PZ.clone(s); if (!PZ.move(c, d[0], d[1])) continue; const key = PZ.key(c); if (seen.has(key)) continue; seen.add(key); if (PZ.won(c)) return { ok: true, steps: depth, states: seen.size }; nf.push(c); if (seen.size > max) return { ok: false, limit: true, states: seen.size }; } fr = nf; }
    return { ok: false, states: seen.size };
  };
  const GS = { 1: 1, 12: 12, 2: 2, 13: 13, 4: 4, 7: 7, 8: 8, 14: 14, 10: 10, 11: 11 };

  class Puz extends LK.Game {
    boot() { const n = this.cart.levels.length; this.best = []; for (let i = 0; i < n; i++) this.best[i] = this.sys.load('b' + i) || 0; this.cur = 0; for (let i = 0; i < n; i++) if (!this.best[i]) { this.cur = i; break; } super.boot(); }
    stars(i, steps) { const par = this.cart.levels[i].p.par | 0; if (!steps) return 0; if (!par) return 1; return steps <= par ? 3 : steps <= Math.ceil(par * 1.5) ? 2 : 1; }
    open(i) { return !this.R.lock || i === 0 || !!this.best[i - 1]; }
    loadLevel(i) {
      this.s = PZ.parse(this.cart.levels[i]); this.hist = []; this.an = null; this.f = 'd'; this.inf = PZ.info(this.s); this.lt = 0; this.won = 0;
      let x0 = 20, y0 = 15, x1 = -1, y1 = -1; for (let k = 0; k < 300; k++) if (this.s.g[k]) { const x = k % 20, y = Math.floor(k / 20); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (x1 >= 0 && bw <= 10 && bh <= 7) { this.zm = 2; this.ox = Math.floor((160 - bw * 16) / 2) - x0 * 16; this.oy = 8 + Math.floor((112 - bh * 16) / 2) - y0 * 16; } else { this.zm = 1; this.ox = 0; this.oy = 0; }
    }
    px(k) { return this.ox + (k % 20) * 8 * this.zm; }
    py(k) { return this.oy + Math.floor(k / 20) * 8 * this.zm; }
    update() {
      const I = this.sys; this.t++; this.st++; const n = this.cart.levels.length;
      if (this.state === 'title') {
        let c = this.cur; if (I.btnr(0)) c--; if (I.btnr(1)) c++; if (I.btnr(2)) c -= 5; if (I.btnr(3)) c += 5; c = LK.clamp(c, 0, n - 1); if (c !== this.cur) { this.cur = c; I.sfx('select'); }
        if (this.st > 12 && (I.btnp(4) || I.btnp(6))) { if (this.open(this.cur)) { I.sfx('ok'); this.newGame(this.cur); } else I.sfx('bump'); }
      } else if (this.state === 'play') { this.upFx(); this.tick(); }
      else if (this.state === 'clear') { this.upFx(); if (this.st > 30 && (I.btnp(4) || I.btnp(6))) { let nx = -1; for (let i = 1; i <= n; i++) { const j = (this.lv + i) % n; if (!this.best[j] && this.open(j)) { nx = j; break; } } if (nx < 0 || this.sys.startLevel != null) { if (this.sys.startLevel == null && this.best.every(b => b)) { this.score = this.best.reduce((a, b, i) => a + this.stars(i, b), 0); this.cur = 0; this.setState('title'); } else { this.cur = this.lv; this.setState('title'); } } else { this.lv = nx; this.cur = nx; this.loadLevel(nx); this.setState('play'); this.banner = 60; } } if (this.st > 30 && I.btnp(5)) { this.loadLevel(this.lv); this.setState('play'); } }
    }
    tick() {
      const I = this.sys, s = this.s; this.lt++;
      if (this.an) { if (++this.an.t >= this.an.n) { const a = this.an; this.an = null; if (a.box && a.box.pit) { I.sfx('plop'); this.burst(this.px(a.box.to) + 4 * this.zm, this.py(a.box.to) + 4 * this.zm, 10, [14, 13, 4], 1.4, 16); } else if (a.box && a.box.goal) { I.sfx('goal'); this.burst(this.px(a.box.to) + 4 * this.zm, this.py(a.box.to) + 4 * this.zm, 12, [8, 7, 4], 1.6, 18); } this.inf = PZ.info(s); if (PZ.won(s)) this.win(); } return; }
      if (I.btnp(7)) { this.loadLevel(this.lv); I.sfx('back'); return; }
      if (I.btnr(5) && this.R.undo && this.hist.length) { const h = this.hist.pop(); this.s = h; this.inf = PZ.info(h); I.sfx('undo'); return; }
      let d = -1; for (let i = 0; i < 4; i++) if (I.btnr(i)) { d = i; break; } if (d < 0) return;
      this.f = 'lrud'[d]; const snap = PZ.clone(s), ev = PZ.move(s, DIRS[d][0], DIRS[d][1]);
      if (!ev) { if (I.btnp(d)) I.sfx('bump'); return; }
      this.hist.push(snap); if (this.hist.length > 400) this.hist.shift();
      const dist = Math.abs((ev.to % 20) - (ev.from % 20)) + Math.abs(Math.floor(ev.to / 20) - Math.floor(ev.from / 20)); let bd = 0; if (ev.box) bd = Math.abs((ev.box.to % 20) - (ev.box.from % 20)) + Math.abs(Math.floor(ev.box.to / 20) - Math.floor(ev.box.from / 20));
      this.an = { t: 0, n: Math.min(14, 4 + Math.max(dist, bd) * 2), from: ev.from, to: ev.to, box: ev.box };
      if (ev.door) I.sfx('door'); if (ev.key) I.sfx('key'); if (ev.box) I.sfx('push'); else if (ev.slid) I.sfx('slide'); else I.sfx('step');
    }
    win() { const st = this.s.steps, i = this.lv; if (!this.best[i] || st < this.best[i]) { this.best[i] = st; this.sys.save('b' + i, st); } this.won = this.stars(i, st); this.setState('clear'); this.sys.sfx('win'); const pk = this.s.py * 20 + this.s.px; this.burst(this.px(pk) + 4 * this.zm, this.py(pk) + 4 * this.zm, 30, [7, 8, 14, 4], 2.4, 34, 0.03); }
    drawBoard() {
      const s = this.s, a = this.an, t = this.t, z = this.zm, T = 8 * z; V.cls(this.R.bg);
      for (let k = 0; k < 300; k++) { const g = s.g[k]; if (!g) continue; const x = this.px(k), y = this.py(k); V.rectf(x, y, T, T, 0); let sl = GS[g] || 1; if (g === 11 && this.inf.all) sl = 15; V.spr(sl, x, y, false, false, 1, 1, z); }
      for (let k = 0; k < 300; k++) { const o = s.o[k]; if (!o) continue; if (a && a.box && a.box.to === k) continue; const x = this.px(k), y = this.py(k); if (o === 3) V.spr(s.g[k] === 4 ? 5 : 3, x, y, false, false, 1, 1, z); else V.spr(9, x, y + (Math.sin(t * 0.1) > 0.3 ? -z : 0), false, false, 1, 1, z); }
      const pk = s.py * 20 + s.px; let px = this.px(pk), py = this.py(pk);
      if (a) { const u = a.t / a.n; if (a.box) { const fx = this.px(a.box.from), fy = this.py(a.box.from), tx = this.px(a.box.to), ty = this.py(a.box.to); V.spr(3, fx + (tx - fx) * u, fy + (ty - fy) * u, false, false, 1, 1, z); } const fx = this.px(a.from), fy = this.py(a.from); px = fx + (px - fx) * u; py = fy + (py - fy) * u; }
      const w = (s.steps & 1); const sp = this.f === 'd' ? 32 + w : this.f === 'u' ? 34 + w : 36 + w; V.spr(sp, px, py, this.f === 'l', false, 1, 1, z);
    }
    render() {
      const s = this.s; V.camx = V.camy = 0; this.drawBoard(); this.drawFx();
      const par = this.cart.levels[this.lv].p.par | 0; V.prints('B' + (this.lv + 1), 2, 2, 7); V.prints('ADIM ' + s.steps, 20, 2, 4); if (par) V.prints('HEDEF ' + par, 62, 2, 3);
      if (this.inf.targets) { const tx = this.inf.done + '/' + this.inf.targets; V.prints(tx, 158 - V.tw(tx), 2, this.inf.all ? 8 : 4); }
      if (s.keys) { V.spr(9, 112, -1); V.prints('x' + s.keys, 121, 2, 7); }
      if (this.lt < 260 && this.state === 'play') V.printc((this.R.undo ? 'B: GERİ AL   ' : '') + 'SELECT: BAŞTAN', 80, 113, 3, 1, 1);
    }
    drawOverlay() {
      if (this.banner > 0 && this.state === 'play') { const n = this.lvName(); if (n) LK.V.printc(n, 80, 56, 7, 1, 1); }
      if (this.state === 'clear') { V.box(28, 34, 104, 52, 1, 7); V.printc('ÇÖZDÜN!', 80, 40, 7, 2, 5); V.printc(this.s.steps + ' ADIM', 80, 56, 4); const st = this.won; V.printc('★'.repeat(st) + '•'.repeat(3 - st), 80, 65, 7, 2); if (this.st > 30 && (this.t >> 4) & 1) V.printc('A: DEVAM  B: TEKRAR', 80, 78, 3); }
    }
    drawTitle() {
      V.camx = V.camy = 0; V.cls(1); const n = this.cart.levels.length, t = this.t; const tl = this.cart.title; const sc = tl.length > 12 ? 1 : 2;
      V.printc(tl, 80, 8, 4, sc, 5); if (this.cart.author) V.printc('YAPAN: ' + this.cart.author, 80, 8 + sc * 8 + 2, 3);
      const rows = Math.ceil(n / 5), y0 = rows > 3 ? 34 : 40, ch = rows > 3 ? 17 : 21; const top = Math.max(0, Math.min(Math.floor(this.cur / 5) - 3, rows - 4));
      for (let i = top * 5; i < Math.min(n, top * 5 + 20); i++) {
        const cx = 16 + (i % 5) * 27, cy = y0 + (Math.floor(i / 5) - top) * ch, op = this.open(i), b = this.best[i];
        V.box(cx, cy, 24, ch - 2, b ? 2 : 0, i === this.cur ? ((t >> 3) & 1 ? 7 : 4) : (op ? 3 : 2));
        V.printc(op ? String(i + 1) : '?', cx + 12, cy + 2, op ? 4 : 2); if (b) { const st = this.stars(i, b); V.printc('★'.repeat(st), cx + 12, cy + 9, 7); }
      }
      const got = this.best.reduce((a, b, i) => a + this.stars(i, b), 0); V.printc('★ ' + got + '/' + n * 3 + '    A: OYNA', 80, 110, 7, 1, 0);
    }
  }
  const core = LK.cores.puzzle = {
    id: 'puzzle', name: 'BULMACA', desc: 'Kutuları hedeflere it. Buz kaydırır, çukur yutar, anahtar kapı açar.', defs: DEFS, roles: ROLES, rules: RULES, fixedW: true, Game: Puz, defById: {}, PZ,
    lvProps: [{ k: 'name', n: 'Bölüm adı', t: 'str', d: '', max: 16 }, { k: 'par', n: 'Hedef adım (★★★)', t: 'num', min: 0, max: 999, step: 1, d: 0 }],
    blankLevel() { const t = new Uint8Array(300); for (let y = 3; y <= 11; y++) for (let x = 5; x <= 14; x++) t[y * 20 + x] = (y === 3 || y === 11 || x === 5 || x === 14) ? 2 : 1; t[7 * 20 + 7] = 6; t[7 * 20 + 9] = 3; t[7 * 20 + 12] = 4; return { w: 20, h: 15, t, p: { name: '', par: 0 } }; }
  };
  DEFS.forEach(d => core.defById[d.id] = d); core.defById[14] = { id: 14, n: 'Dolmuş çukur', s: 14, hidden: 1 };
})();
