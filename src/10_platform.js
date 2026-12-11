/* ÇEKİRDEK: PLATFORM */
(() => {
  const V = LK.V;
  const DEFS = [
    { id: 1, n: 'Çim', s: 1, g: 'Zemin' }, { id: 2, n: 'Toprak', s: 2, g: 'Zemin' }, { id: 3, n: 'Tuğla', s: 3, g: 'Zemin' }, { id: 4, n: 'Taş', s: 4, g: 'Zemin' },
    { id: 5, n: 'Bulut (alttan geçilir)', s: 5, g: 'Zemin' }, { id: 6, n: 'Diken', s: 6, g: 'Tehlike' }, { id: 7, n: 'Şurup (yakar)', s: 7, g: 'Tehlike' },
    { id: 8, n: 'Yay', s: 8, g: 'Eşya' }, { id: 9, n: 'Fındık', s: 9, g: 'Eşya' }, { id: 10, n: 'Kalp', s: 10, g: 'Eşya' },
    { id: 11, n: 'Yürüyen düşman', s: 11, g: 'Düşman' }, { id: 12, n: 'Uçan düşman', s: 12, g: 'Düşman' },
    { id: 13, n: 'Bayrak (bitiş)', s: 13, g: 'Eşya', uniq: 1 }, { id: 14, n: 'Başlangıç', s: 32, g: 'Eşya', uniq: 1 },
    { id: 15, n: 'Çalı', s: 15, g: 'Süs' }, { id: 16, n: 'Çiçek', s: 16, g: 'Süs' }, { id: 17, n: 'Bulut', s: 17, g: 'Süs' }, { id: 18, n: 'Tabela', s: 18, g: 'Süs' },
    { id: 19, n: 'Kayıt feneri', s: 19, g: 'Eşya' }
  ];
  const SL = []; DEFS.forEach(d => SL[d.id] = d.s); SL[20] = 20;
  const ROLES = [
    { n: 'Kahraman: dur', s: 32 }, { n: 'Kahraman: koş 1', s: 33 }, { n: 'Kahraman: koş 2', s: 34 }, { n: 'Kahraman: zıpla', s: 35 },
    { n: 'Çim', s: 1 }, { n: 'Toprak', s: 2 }, { n: 'Tuğla', s: 3 }, { n: 'Taş', s: 4 }, { n: 'Bulut zemin', s: 5 }, { n: 'Diken', s: 6 }, { n: 'Şurup', s: 7 },
    { n: 'Yay', s: 8 }, { n: 'Yay (basık)', s: 23 }, { n: 'Fındık 1', s: 9 }, { n: 'Fındık 2', s: 21 }, { n: 'Kalp', s: 10 },
    { n: 'Yürüyen 1', s: 11 }, { n: 'Yürüyen 2', s: 24 }, { n: 'Uçan 1', s: 12 }, { n: 'Uçan 2', s: 25 },
    { n: 'Bayrak 1', s: 13 }, { n: 'Bayrak 2', s: 22 }, { n: 'Fener (sönük)', s: 19 }, { n: 'Fener (yanık)', s: 20 },
    { n: 'Çalı', s: 15 }, { n: 'Çiçek', s: 16 }, { n: 'Bulut süs', s: 17 }, { n: 'Tabela', s: 18 }
  ];
  const RULES = [
    { k: 'grav', n: 'Yerçekimi', t: 'num', min: 0.08, max: 0.5, step: 0.01, d: 0.22 },
    { k: 'jump', n: 'Zıplama gücü', t: 'num', min: 1.5, max: 6, step: 0.1, d: 3.4 },
    { k: 'speed', n: 'Koşu hızı', t: 'num', min: 0.6, max: 3, step: 0.1, d: 1.3 },
    { k: 'lives', n: 'Can', t: 'num', min: 1, max: 9, step: 1, d: 3 },
    { k: 'dbl', n: 'Havada ikinci zıplama', t: 'bool', d: false },
    { k: 'espd', n: 'Düşman hızı', t: 'num', min: 0, max: 1.5, step: 0.05, d: 0.35 },
    { k: 'need', n: 'Bayrak için fındık (%)', t: 'num', min: 0, max: 100, step: 10, d: 0 },
    { k: 'bg', n: 'Gökyüzü rengi', t: 'col', min: 0, max: 15, step: 1, d: 3 }
  ];
  const solidId = id => id >= 1 && id <= 4;

  class Plat extends LK.Game {
    onNewGame() { this.lives = this.R.lives; }
    loadLevel(i) {
      const L = this.cart.levels[i]; this.w = L.w; this.h = L.h; this.m = L.t.slice(); this.en = []; this.coins = 0; this.got = 0; this.cp = null; this.sprT = {}; this.msg = 0; this.cam = 0;
      let sx = 16, sy = 80;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const k = y * this.w + x, id = this.m[k];
        if (id === 14) { sx = x * 8; sy = y * 8; this.m[k] = 0; }
        else if (id === 11 || id === 12) { this.en.push({ k: id, x: x * 8, y: y * 8, ox: x * 8, oy: y * 8, vx: -1, t: (x * 37) % 100, dead: 0 }); this.m[k] = 0; }
        else if (id === 9) this.coins++;
      }
      this.need = Math.ceil(this.coins * this.R.need / 100); this.start = { x: sx, y: sy }; this.spawn(); this.cam = LK.clamp(this.p.x - 60, 0, Math.max(0, this.w * 8 - 160));
    }
    spawn() { const s = this.cp || this.start; this.p = { x: s.x + 1, y: s.y + 1, vx: 0, vy: 0, on: false, f: 1, coy: 0, buf: 0, inv: 70, jc: 0, chain: 0, dead: 0, spr: 0, run: 0 }; }
    solid(tx, ty) { if (tx < 0 || tx >= this.w) return true; if (ty < 0 || ty >= this.h) return false; return solidId(this.m[ty * this.w + tx]); }
    oneway(tx, ty) { if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return false; return this.m[ty * this.w + tx] === 5; }
    /* oyuncu fiziği — sol/sağ/zıpla(basılı)/zıpla(yeni basıldı) alır; test botu da bunu kullanır */
    stepPlayer(l, r, ja, jp) {
      const p = this.p, R = this.R; const dir = (r ? 1 : 0) - (l ? 1 : 0); if (dir) p.f = dir;
      p.vx += (dir * R.speed - p.vx) * (p.on ? 0.3 : 0.16); if (Math.abs(p.vx) < 0.02) p.vx = 0;
      if (jp) p.buf = 7; else if (p.buf > 0) p.buf--;
      if (p.on) { p.coy = 7; p.jc = 0; p.chain = 0; } else if (p.coy > 0) p.coy--;
      if (p.buf > 0) { if (p.coy > 0) { p.vy = -R.jump; p.buf = 0; p.coy = 0; p.spr = 0; this.sys.sfx('jump'); } else if (R.dbl && p.jc < 1) { p.jc++; p.vy = -R.jump * 0.9; p.buf = 0; p.spr = 0; this.sys.sfx('djump'); this.burst(p.x + 3, p.y + 7, 6, [4, 3], 1, 14); } }
      if (p.spr > 0) p.spr--;
      p.vy += R.grav; if (p.vy < 0 && !ja && p.spr <= 0) p.vy += R.grav * 1.6; if (p.vy > 3.8) p.vy = 3.8;
      // yatay
      p.x += p.vx; const y0 = Math.floor(p.y / 8), y1 = Math.floor((p.y + 6.99) / 8);
      if (p.vx > 0) { const tx = Math.floor((p.x + 5.99) / 8); for (let ty = y0; ty <= y1; ty++) if (this.solid(tx, ty)) { p.x = tx * 8 - 6; p.vx = 0; break; } }
      else if (p.vx < 0) { const tx = Math.floor(p.x / 8); for (let ty = y0; ty <= y1; ty++) if (this.solid(tx, ty)) { p.x = tx * 8 + 8; p.vx = 0; break; } }
      // dikey
      const oy = p.y; p.y += p.vy; p.on = false; const x0 = Math.floor(p.x / 8), x1 = Math.floor((p.x + 5.99) / 8);
      if (p.vy >= 0) { const ty = Math.floor((p.y + 6.99) / 8); for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty) || (this.oneway(tx, ty) && oy + 7 <= ty * 8 + 0.01)) { p.y = ty * 8 - 7; p.vy = 0; p.on = true; break; } }
      else { const ty = Math.floor(p.y / 8); for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) { p.y = ty * 8 + 8; p.vy = 0; break; } }
    }
    /* karo etkileşimleri; 'dead' | 'clear' | '' döner */
    touch(sim) {
      const p = this.p, w = this.w; const x0 = Math.floor(p.x / 8), x1 = Math.floor((p.x + 5.99) / 8), y0 = Math.floor(p.y / 8), y1 = Math.floor((p.y + 6.99) / 8);
      if (p.y > this.h * 8 + 12) return 'dead';
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (tx < 0 || tx >= w || ty < 0 || ty >= this.h) continue; const k = ty * w + tx, id = this.m[k]; if (!id) continue;
        if (id === 6) { if (p.y + 7 > ty * 8 + 3 && p.x + 5 > tx * 8 + 1 && p.x + 1 < tx * 8 + 7) return 'dead'; }
        else if (id === 7) { if (p.y + 7 > ty * 8 + 2) return 'dead'; }
        else if (id === 8) { if (p.vy > 0) { p.vy = -this.R.jump * 1.55; p.spr = 40; p.on = false; if (!sim) { this.sprT[k] = 10; this.sys.sfx('spring'); } } }
        else if (id === 13) { if (sim || this.got >= this.need) return 'clear'; this.msg = 90; }
        else if (sim) continue;
        else if (id === 9) { this.m[k] = 0; this.got++; this.addScore(10); this.sys.sfx('coin'); this.burst(tx * 8 + 4, ty * 8 + 4, 6, [7, 6, 4], 1.2, 16); }
        else if (id === 10) { this.m[k] = 0; this.lives++; this.sys.sfx('heart'); this.pop(tx * 8 + 4, ty * 8, '+1 CAN', 5); this.burst(tx * 8 + 4, ty * 8 + 4, 10, [5, 14], 1.4, 20); }
        else if (id === 19) { this.m[k] = 20; this.cp = { x: tx * 8, y: ty * 8 }; this.sys.sfx('check'); this.pop(tx * 8 + 4, ty * 8 - 2, 'KAYIT', 7); }
      }
      return '';
    }
    hurt() { const p = this.p; if (p.dead || p.inv > 0) return; this.lives--; p.dead = 55; this.shake = 8; this.sys.sfx('hurt'); this.burst(p.x + 3, p.y + 3, 18, [14, 13, 4], 2, 26, 0.08); }
    tick() {
      const I = this.sys, p = this.p, R = this.R;
      if (p.dead) { if (--p.dead <= 0) { if (this.lives <= 0) this.finish(false); else this.spawn(); } this.moveEnemies(); return; }
      if (p.inv > 0) p.inv--; if (this.msg > 0) this.msg--;
      this.stepPlayer(I.btn(0), I.btn(1), I.btn(4), I.btnp(4));
      if (p.on && Math.abs(p.vx) > 0.2) p.run++; else p.run = 0;
      const r = this.touch(false);
      if (r === 'dead') { p.inv = 0; this.hurt(); }
      else if (r === 'clear') { this.addScore(100 + this.lives * 50); this.burst(p.x + 3, p.y, 24, [7, 5, 8, 10], 2, 30, 0.05); this.levelClear(); return; }
      this.moveEnemies();
      for (const e of this.en) {
        if (e.dead) continue;
        if (p.x + 6 > e.x + 1 && p.x < e.x + 7 && p.y + 7 > e.y + 2 && p.y < e.y + 8) {
          if (p.vy > 0.3 && p.y + 7 - p.vy <= e.y + 5) { e.dead = 1; p.vy = -R.jump * (I.btn(4) ? 0.95 : 0.6); p.spr = 12; p.chain++; const pts = 100 * Math.min(p.chain, 8); this.addScore(pts); this.pop(e.x + 4, e.y - 2, p.chain > 1 ? pts + ' x' + p.chain : pts, p.chain > 1 ? 7 : 4); this.sys.sfx('stomp'); this.burst(e.x + 4, e.y + 4, 10, [4, 2, 7], 1.6, 18, 0.1); this.shake = 3; }
          else this.hurt();
        }
      }
      for (const k in this.sprT) if (--this.sprT[k] <= 0) delete this.sprT[k];
      const tgt = LK.clamp(p.x - 76 + p.f * 14, 0, Math.max(0, this.w * 8 - 160)); this.cam += (tgt - this.cam) * 0.12;
    }
    moveEnemies() {
      const sp = this.R.espd;
      for (const e of this.en) {
        if (e.dead) { if (e.dead < 30) e.dead++; continue; } e.t++;
        if (e.k === 11) {
          const below = this.solid(Math.floor((e.x + 4) / 8), Math.floor((e.y + 8) / 8)) || this.oneway(Math.floor((e.x + 4) / 8), Math.floor((e.y + 8) / 8));
          if (!below) { e.y += 1.5; if (e.y > this.h * 8 + 16) e.dead = 30; continue; }
          e.y = Math.floor(e.y / 8) * 8; const nx = e.x + e.vx * sp, fx = e.vx > 0 ? nx + 7 : nx, tx = Math.floor(fx / 8), ty = Math.floor((e.y + 4) / 8);
          if (this.solid(tx, ty) || !(this.solid(tx, ty + 1) || this.oneway(tx, ty + 1)) || this.haz(tx, ty)) e.vx = -e.vx; else e.x = nx;
        } else { const a = e.t * 0.03 * (sp / 0.35 || 0); e.x = e.ox + Math.sin(a) * 26; e.y = e.oy + Math.sin(e.t * 0.09) * 5; e.vx = Math.cos(a) >= 0 ? 1 : -1; }
      }
    }
    haz(tx, ty) { if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return false; const id = this.m[ty * this.w + tx]; return id === 6 || id === 7; }
    drawBack() {
      const R = this.R, c = this.cam; V.cls(R.bg);
      V.circf(128 - c * 0.02, 22, 9, 7); V.circf(128 - c * 0.02, 22, 7, 4);
      for (let x = 0; x < 160; x += 2) { const a = (x + c * 0.15) * 0.045; const h = 26 + Math.sin(a) * 9 + Math.sin(a * 2.3 + 1) * 5; V.rectf(x, 104 - h, 2, h + 16, 13); }
      for (let x = 0; x < 160; x += 2) { const a = (x + c * 0.35) * 0.07; const h = 14 + Math.sin(a + 2) * 6 + Math.sin(a * 1.7) * 4; V.rectf(x, 112 - h, 2, h + 8, 2); }
    }
    drawTiles() {
      const c = Math.floor(this.cam), w = this.w, m = this.m, t = this.t; V.camx = c; V.camy = 0;
      const x0 = Math.max(0, c >> 3), x1 = Math.min(w - 1, (c + 160) >> 3);
      for (let ty = 0; ty < this.h; ty++) for (let tx = x0; tx <= x1; tx++) {
        const k = ty * w + tx, id = m[k]; if (!id) continue; let s = SL[id];
        if (id === 9) { s = (t >> 4) & 1 ? 21 : 9; V.spr(s, tx * 8, ty * 8 + (Math.sin(t * 0.1 + tx) > 0.5 ? -1 : 0)); continue; }
        if (id === 13) s = (t >> 4) & 1 ? 22 : 13; else if (id === 8 && this.sprT[k]) s = 23; else if (id === 7 && ((t >> 4) + tx) & 1) { V.spr(s, tx * 8, ty * 8, true); continue; }
        V.spr(s, tx * 8, ty * 8);
      }
    }
    render() {
      const p = this.p; V.camx = 0; V.camy = 0; this.drawBack(); this.drawTiles();
      for (const e of this.en) { if (e.dead) { if (e.dead < 12) V.spr(e.k === 11 ? 11 : 12, e.x, e.y + e.dead * 0.5 + 2, false, true); continue; } const f = (e.t >> 3) & 1; V.spr(e.k === 11 ? (f ? 24 : 11) : (f ? 25 : 12), e.x, e.y, e.vx > 0); }
      if (!p.dead && !(p.inv > 0 && (this.t >> 2) & 1)) { let s = 32; if (!p.on) s = 35; else if (p.run) s = (p.run >> 2) & 1 ? 34 : 33; V.spr(s, p.x - 1, p.y - 1, p.f < 0); }
      this.drawFx(); V.camx = 0;
      V.prints('♥' + this.lives, 2, 3, 5); V.spr(9, 26, 0); V.prints(this.got + (this.need ? '/' + this.need : ''), 35, 3, 4);
      const s = String(this.score); V.prints(s, 158 - V.tw(s), 3, 7);
      if (this.msg > 0) V.printc('ÖNCE ' + this.need + ' FINDIK TOPLA!', 80, 24, 4, 1, 1);
    }
    titleBg() { return this.R.bg; }
    titleArt() { this.cam = this.t * 0.4; this.drawBack(); V.camx = 0; for (let x = -8; x < 168; x += 8) { const o = Math.floor(this.cam) % 8; V.spr(1, x - o + 8, 112 - 8); V.spr(2, x - o + 8, 112); } V.spr((this.t >> 3) & 1 ? 34 : 33, 30, 96 - (Math.abs(Math.sin(this.t * 0.07)) > 0.92 ? 2 : 0), false, false, 1, 1, 1); V.spr((this.t >> 3) & 1 ? 24 : 11, 120, 96, false); V.spr((this.t >> 3) & 1 ? 25 : 12, 96, 78 + Math.sin(this.t * 0.1) * 3); }
  }

  const core = LK.cores.platform = {
    id: 'platform', name: 'PLATFORM', desc: 'Koş, zıpla, düşmanın tepesine bas, bayrağa ulaş.', defs: DEFS, roles: ROLES, rules: RULES, lvProps: [{ k: 'name', n: 'Bölüm adı', t: 'str', d: '', max: 16 }], fixedW: false, Game: Plat, defById: {},
    blankLevel() { const w = 40, h = 15, t = new Uint8Array(w * h); for (let x = 0; x < w; x++) { t[13 * w + x] = 1; t[14 * w + x] = 2; } t[12 * w + 2] = 14; t[12 * w + w - 3] = 13; return { w, h, t, p: { name: '' } }; }
  };
  DEFS.forEach(d => core.defById[d.id] = d); core.defById[20] = { id: 20, n: 'Fener (yanık)', s: 20, hidden: 1 };
})();
