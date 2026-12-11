/* Ortak oyun iskeleti: durumlar (başlık/oyun/bölüm sonu/bitiş), parçacıklar, yazı baloncukları */
LK.Game = class {
  constructor(cart, sys) {
    this.cart = cart; this.sys = sys; this.core = LK.cores[cart.core]; this.R = LK.rulesOf(cart);
    this.state = 'title'; this.t = 0; this.st = 0; this.score = 0; this.lv = 0;
    this.parts = []; this.pops = []; this.shake = 0; this.banner = 0; this.newHi = false;
    this.hi = sys.load('hi') || 0;
  }
  boot() { if (this.sys.startLevel != null) this.newGame(LK.clamp(this.sys.startLevel, 0, this.cart.levels.length - 1)); else this.sys.music(true); }
  setState(s) { this.state = s; this.st = 0; }
  newGame(lv = 0) { this.score = 0; this.lv = lv; this.newHi = false; this.parts.length = 0; this.pops.length = 0; this.onNewGame(); this.loadLevel(lv); this.setState('play'); this.banner = 80; this.sys.music(true); }
  onNewGame() { }
  loadLevel() { }
  tick() { }
  render() { }
  lvName() { const p = this.cart.levels[this.lv].p; return (p && p.name) || ''; }
  burst(x, y, n, cols, sp = 1.5, life = 22, g = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = sp * (0.3 + Math.random() * 0.7); this.parts.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, l: life * (0.5 + Math.random() * 0.5), c: cols[i % cols.length], g }); } if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400); }
  pop(x, y, s, c = 7) { this.pops.push({ x, y, s: String(s), c, l: 44 }); }
  upFx() { const P = this.parts; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.95; p.vy *= 0.95; if (--p.l <= 0) P.splice(i, 1); } const Q = this.pops; for (let i = Q.length - 1; i >= 0; i--) { if (--Q[i].l <= 0) Q.splice(i, 1); } if (this.shake > 0) this.shake--; if (this.banner > 0) this.banner--; }
  drawFx() { const V = LK.V; for (const p of this.parts) { if (p.l > 10) V.rectf(p.x, p.y, 2, 2, p.c); else V.pset(p.x, p.y, p.c); } for (const q of this.pops) { const x = q.x - V.camx - V.tw(q.s) / 2, y = q.y - V.camy - (44 - q.l) * 0.35; V.print(q.s, x + 1, y + 1, 1); V.print(q.s, x, y, q.c); } }
  addScore(n) { this.score += n; }
  finish(win) { this.setState(win ? 'win' : 'over'); if (this.score > this.hi) { this.hi = this.score; this.newHi = true; this.sys.save('hi', this.hi); } this.sys.music(false); this.sys.sfx(win ? 'win' : 'lose'); }
  levelClear() { this.setState('clear'); this.sys.sfx('flag'); }
  nextLevel() { if (this.lv + 1 >= this.cart.levels.length) this.finish(true); else { this.lv++; this.loadLevel(this.lv); this.setState('play'); this.banner = 80; } }
  update() {
    const I = this.sys; this.t++; this.st++;
    switch (this.state) {
      case 'title': if (this.st > 12 && (I.btnp(4) || I.btnp(6))) { I.sfx('ok'); this.newGame(0); } break;
      case 'play': this.upFx(); this.tick(); break;
      case 'clear': this.upFx(); if (this.st > 150 || (this.st > 40 && I.btnp(4))) this.nextLevel(); break;
      case 'over': case 'win': this.upFx(); if (this.st > 50 && (I.btnp(4) || I.btnp(6))) { this.setState('title'); this.sys.music(true); } break;
    }
  }
  titleArt() { }
  titleLines() { const t = this.cart.title || 'ADSIZ'; if (t.length <= 10) return [t]; const w = t.split(' '); if (w.length < 2) return [t.slice(0, 10), t.slice(10, 20)]; let a = '', b = '', best = 99; for (let i = 1; i < w.length; i++) { const x = w.slice(0, i).join(' '), y = w.slice(i).join(' '); const m = Math.max(x.length, y.length); if (m < best) { best = m; a = x; b = y; } } return [a, b]; }
  drawTitle() {
    const V = LK.V; V.camx = V.camy = 0; V.cls(this.titleBg()); this.titleArt();
    const ls = this.titleLines(); const sc = Math.max(...ls.map(s => s.length)) > 9 ? (Math.max(...ls.map(s => s.length)) > 13 ? 1 : 2) : 2; let y = ls.length > 1 ? 20 : 28;
    for (const s of ls) { const big = (sc === 2 && s.length <= 6) ? 3 : sc, o = big > 2 ? 2 : 1; V.printc(s, 80 + o, y + o, 5, big); V.printc(s, 80, y, 4, big); y += big * 8 + 2; }
    if (this.cart.author) V.printc('YAPAN: ' + this.cart.author, 80, y + 2, 3, 1, 1);
    if (this.hi) V.printc('REKOR ' + this.hi, 80, 92, 7, 1, 1);
    if ((this.t >> 4) & 1) V.printc('BAŞLAMAK İÇİN A', 80, 106, 4, 1, 1);
  }
  titleBg() { return 1; }
  drawOverlay() {
    const V = LK.V;
    if (this.banner > 0 && this.state === 'play') { const n = this.lvName(); V.printc('BÖLÜM ' + (this.lv + 1), 80, n ? 44 : 50, 4, 2, 1); if (n) V.printc(n, 80, 62, 7, 1, 1); }
    if (this.state === 'clear') { V.box(24, 40, 112, 34, 1, 4); V.printc('BÖLÜM TAMAM!', 80, 46, 7, 2 > 1 && V.tw('BÖLÜM TAMAM!', 2) < 108 ? 2 : 1, 5); V.printc('PUAN ' + this.score, 80, 63, 4); }
    if (this.state === 'over' || this.state === 'win') {
      V.box(20, 30, 120, 60, 1, this.state === 'win' ? 7 : 5);
      V.printc(this.state === 'win' ? 'TEBRİKLER!' : 'OYUN BİTTİ', 80, 37, this.state === 'win' ? 7 : 5, 2, 0);
      V.printc('PUAN ' + this.score, 80, 55, 4); V.printc(this.newHi ? '★ YENİ REKOR ★' : 'REKOR ' + this.hi, 80, 65, this.newHi ? 7 : 3);
      if (this.st > 50 && (this.t >> 4) & 1) V.printc('A: DEVAM', 80, 79, 4);
    }
  }
  draw() { const V = LK.V; V.shx = this.shake > 0 ? LK.irnd(-2, 2) : 0; V.shy = this.shake > 0 ? LK.irnd(-2, 2) : 0; if (this.state === 'title') { V.shx = V.shy = 0; this.drawTitle(); return; } this.render(); V.camx = V.camy = 0; this.drawOverlay(); }
};
/* harita yardımcıları */
LK.blankTiles = (w, h) => new Uint8Array(w * h);
LK.asciiLevel = (rows, legend) => { const h = rows.length, w = rows[0].length, t = new Uint8Array(w * h); for (let y = 0; y < h; y++) { if (rows[y].length !== w) throw new Error('Satır ' + y + ' uzunluğu ' + rows[y].length + ' ≠ ' + w); for (let x = 0; x < w; x++) { const ch = rows[y][x]; const id = legend[ch]; if (id === undefined && ch !== '.' && ch !== ' ') throw new Error('Bilinmeyen karakter: ' + ch); t[y * w + x] = id || 0; } } return { w, h, t }; };
LK.joinChunks = chunks => { const rows = []; for (let y = 0; y < 15; y++) rows.push(chunks.map((c, i) => { if (c.length !== 15) throw new Error('Parça ' + i + ' 15 satır değil: ' + c.length); if (c[y].length !== 20) throw new Error('Parça ' + i + ' satır ' + y + ' uzunluğu ' + c[y].length); return c[y]; }).join('')); return rows; };
/* piksel çizimi: slot'a 8 satır ('.'=saydam, onaltılık renk) */
LK.putSpr = (sheet, slot, rows) => { const w = rows[0].length; const sx = (slot & 15) * 8, sy = (slot >> 4) * 8; if (rows.length % 8 || w % 8) throw new Error('Sprite ' + slot + ' boyutu hatalı: ' + w + 'x' + rows.length); for (let y = 0; y < rows.length; y++) { if (rows[y].length !== w) throw new Error('Sprite ' + slot + ' satır ' + y + ' uzunluğu ' + rows[y].length); for (let x = 0; x < w; x++) { const ch = rows[y][x]; sheet[(sy + y) * 128 + sx + x] = ch === '.' ? 0 : parseInt(ch, 16); } } };
LK.mkSheet = defs => { const s = new Uint8Array(128 * 64); for (const k in defs) LK.putSpr(s, +k, defs[k].trim().split(/\s+/)); return s; };
