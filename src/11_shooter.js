/* ÇEKİRDEK: UZAY NİŞANCI (yatay kayan) */
(() => {
  const V = LK.V;
  const DEFS = [
    { id: 1, n: 'Kaya', s: 1, g: 'Engel' }, { id: 2, n: 'Kaya 2', s: 2, g: 'Engel' }, { id: 3, n: 'Metal duvar', s: 3, g: 'Engel' }, { id: 4, n: 'Kırılır kutu', s: 4, g: 'Engel' },
    { id: 5, n: 'Düz uçan', s: 5, g: 'Düşman' }, { id: 6, n: 'Dalgalı uçan', s: 6, g: 'Düşman' }, { id: 7, n: 'Nişancı', s: 7, g: 'Düşman' }, { id: 8, n: 'Dalıcı', s: 8, g: 'Düşman' },
    { id: 9, n: 'Taret (yere sabit)', s: 9, g: 'Düşman' }, { id: 14, n: 'Mayın', s: 14, g: 'Düşman' }, { id: 10, n: 'Koca düşman', s: 10, g: 'Düşman' },
    { id: 11, n: 'Güç (silah yükselt)', s: 11, g: 'Eşya' }, { id: 12, n: 'Kalp', s: 12, g: 'Eşya' }, { id: 13, n: 'Yıldız (puan)', s: 13, g: 'Eşya' },
    { id: 15, n: 'Uzak yıldız', s: 15, g: 'Süs' }, { id: 16, n: 'Gezegen', s: 16, g: 'Süs' }, { id: 17, n: 'Bulutsu', s: 17, g: 'Süs' }
  ];
  const ROLES = [
    { n: 'Gemi 1', s: 32 }, { n: 'Gemi 2 (alev)', s: 33 }, { n: 'Mermin', s: 23 }, { n: 'Düşman mermisi 1', s: 24 }, { n: 'Düşman mermisi 2', s: 25 }, { n: 'Bomba simgesi', s: 26 },
    { n: 'Düz uçan 1', s: 5 }, { n: 'Düz uçan 2', s: 18 }, { n: 'Dalgalı 1', s: 6 }, { n: 'Dalgalı 2', s: 19 }, { n: 'Nişancı 1', s: 7 }, { n: 'Nişancı 2', s: 20 },
    { n: 'Dalıcı 1', s: 8 }, { n: 'Dalıcı 2', s: 21 }, { n: 'Taret 1', s: 9 }, { n: 'Taret 2', s: 22 }, { n: 'Mayın', s: 14 },
    { n: 'Koca düşman simgesi', s: 10 }, { n: 'KOCA DÜŞMAN 1 (16x16)', s: 48, w: 2, h: 2 }, { n: 'KOCA DÜŞMAN 2 (16x16)', s: 50, w: 2, h: 2 },
    { n: 'Güç', s: 11 }, { n: 'Kalp', s: 12 }, { n: 'Yıldız', s: 13 },
    { n: 'Kaya', s: 1 }, { n: 'Kaya 2', s: 2 }, { n: 'Metal', s: 3 }, { n: 'Kırılır kutu', s: 4 }, { n: 'Uzak yıldız', s: 15 }, { n: 'Gezegen', s: 16 }, { n: 'Bulutsu', s: 17 }
  ];
  const RULES = [
    { k: 'scroll', n: 'Kayma hızı', t: 'num', min: 0.2, max: 2, step: 0.05, d: 0.5 },
    { k: 'speed', n: 'Gemi hızı', t: 'num', min: 0.6, max: 3, step: 0.1, d: 1.5 },
    { k: 'rate', n: 'Atış aralığı (küçük = hızlı)', t: 'num', min: 3, max: 30, step: 1, d: 9 },
    { k: 'lives', n: 'Can', t: 'num', min: 1, max: 9, step: 1, d: 3 },
    { k: 'bombs', n: 'Bomba', t: 'num', min: 0, max: 9, step: 1, d: 2 },
    { k: 'bspd', n: 'Düşman mermi hızı', t: 'num', min: 0.4, max: 3, step: 0.1, d: 1.1 },
    { k: 'ehp', n: 'Düşman dayanıklılığı', t: 'num', min: 0.5, max: 4, step: 0.5, d: 1 },
    { k: 'auto', n: 'Otomatik ateş', t: 'bool', d: false },
    { k: 'wmax', n: 'En yüksek silah seviyesi', t: 'num', min: 1, max: 5, step: 1, d: 5 }
  ];
  const HP = { 5: 1, 6: 1, 7: 3, 8: 2, 9: 4, 10: 14, 14: 2 }, PTS = { 5: 50, 6: 80, 7: 150, 8: 120, 9: 200, 10: 800, 14: 100 };
  const F2 = { 5: 18, 6: 19, 7: 20, 8: 21, 9: 22, 14: 14 };

  class Shoot extends LK.Game {
    onNewGame() { this.lives = this.R.lives; this.wl = 1; this.bombs = this.R.bombs; }
    loadLevel(i) {
      const L = this.cart.levels[i]; this.w = L.w; this.m = L.t.slice(); this.cam = 0; this.next = 0;
      this.en = []; this.pb = []; this.eb = []; this.pk = []; this.thp = {}; this.combo = 0; this.ct = 0; this.endT = 0; this.flashT = 0;
      this.p = { x: 20, y: 60, inv: 90, cd: 0, dead: 0, vy: 0 }; this.spawnCols();
    }
    spawnCols() { const lim = Math.min(this.w, Math.floor((this.cam + 168) / 8)); for (; this.next < lim; this.next++) { const c = this.next; for (let y = 0; y < 15; y++) { const k = y * this.w + c, id = this.m[k]; if ((id >= 5 && id <= 14)) { this.m[k] = 0; this.addEnt(id, c * 8 - this.cam, y * 8); } } } }
    addEnt(id, x, y) {
      if (id >= 11 && id <= 13) { this.pk.push({ k: id, x, y, t: 0 }); return; }
      const e = { k: id, x, y, oy: y, t: 0, hp: Math.max(1, Math.round(HP[id] * this.R.ehp)), fl: 0, big: id === 10, st: 0 };
      if (e.big) { e.x = Math.max(x, 160); e.y = LK.clamp(y - 4, 10, 96); e.oy = e.y; }
      this.en.push(e);
    }
    fire(x, y, vx, vy) { this.eb.push({ x, y, vx, vy }); }
    aim(x, y, sp, da = 0) { const p = this.p; const a = Math.atan2(p.y + 4 - y, p.x + 4 - x) + da; this.fire(x, y, Math.cos(a) * sp, Math.sin(a) * sp); }
    solidAt(sx, sy) { const tx = Math.floor((sx + this.cam) / 8), ty = Math.floor(sy / 8); if (tx < 0 || tx >= this.w || ty < 0 || ty >= 15) return 0; const id = this.m[ty * this.w + tx]; return (id >= 1 && id <= 4) ? ty * this.w + tx + 1 : 0; }
    kill(e) {
      this.combo++; this.ct = 130; const mult = Math.min(8, 1 + Math.floor(this.combo / 3)); const pts = PTS[e.k] * mult; this.addScore(pts);
      const cx = e.x + (e.big ? 8 : 4), cy = e.y + (e.big ? 8 : 4); this.pop(cx, cy - 4, mult > 1 ? pts + ' x' + mult : pts, mult > 2 ? 7 : 4);
      this.burst(cx, cy, e.big ? 40 : 12, [7, 6, 5, 4], e.big ? 3 : 1.8, e.big ? 34 : 20); this.shake = e.big ? 14 : 3; this.sys.sfx(e.big ? 'bigboom' : 'boom');
      if (e.big) this.pk.push({ k: 11, x: cx - 4, y: cy - 4, t: 0 });
      if (e.k === 14) for (let i = 0; i < 8; i++) { const a = i * 0.7854; this.fire(cx, cy, Math.cos(a) * this.R.bspd, Math.sin(a) * this.R.bspd); }
    }
    hurt() { const p = this.p; if (p.inv > 0 || p.dead) return; this.lives--; this.wl = Math.max(1, this.wl - 1); this.shake = 10; this.sys.sfx('hurt'); this.burst(p.x + 4, p.y + 4, 16, [5, 7, 4], 2, 24); this.combo = 0; if (this.lives <= 0) { p.dead = 70; this.sys.sfx('bigboom'); this.burst(p.x + 4, p.y + 4, 40, [7, 6, 5, 4, 10], 3, 36); } else p.inv = 100; }
    tick() {
      const I = this.sys, R = this.R, p = this.p, sc = R.scroll, end = Math.max(0, this.w * 8 - 160);
      if (this.cam < end) { this.cam = Math.min(end, this.cam + sc); } else this.endT++;
      this.spawnCols(); const mv = sc;
      if (this.ct > 0 && --this.ct === 0) this.combo = 0; if (this.flashT > 0) this.flashT--;
      if (p.dead) { if (--p.dead <= 0) { this.finish(false); return; } }
      else {
        let dx = (I.btn(1) ? 1 : 0) - (I.btn(0) ? 1 : 0), dy = (I.btn(3) ? 1 : 0) - (I.btn(2) ? 1 : 0); if (dx && dy) { dx *= 0.707; dy *= 0.707; }
        p.x = LK.clamp(p.x + dx * R.speed, 0, 152); p.y = LK.clamp(p.y + dy * R.speed, 8, 112); p.vy = dy; if (p.inv > 0) p.inv--; if (p.cd > 0) p.cd--;
        if ((I.btn(4) || R.auto) && p.cd <= 0) {
          const wl = this.wl, x = p.x + 7, y = p.y + 3; p.cd = Math.max(2, R.rate - (wl >= 4 ? 2 : 0)); this.sys.sfx('shoot');
          if (wl === 1) this.pb.push({ x, y, vx: 4, vy: 0 });
          if (wl >= 2) { this.pb.push({ x, y: y - 2, vx: 4, vy: 0 }); this.pb.push({ x, y: y + 2, vx: 4, vy: 0 }); }
          if (wl >= 3) { this.pb.push({ x: x - 2, y: y - 3, vx: 3.8, vy: -0.7 }); this.pb.push({ x: x - 2, y: y + 3, vx: 3.8, vy: 0.7 }); }
          if (wl >= 5) { this.pb.push({ x: x - 4, y: y - 4, vx: 3.2, vy: -1.8 }); this.pb.push({ x: x - 4, y: y + 4, vx: 3.2, vy: 1.8 }); }
        }
        if (I.btnp(5) && this.bombs > 0) { this.bombs--; this.eb.length = 0; this.flashT = 10; this.shake = 16; this.sys.sfx('bomb'); for (const e of this.en) { e.hp -= 6; e.fl = 6; } this.burst(p.x + 4, p.y + 4, 50, [4, 7, 10, 14], 4, 40); }
        if (this.solidAt(p.x + 4, p.y + 4)) this.hurt();
      }
      // oyuncu mermileri
      for (let i = this.pb.length - 1; i >= 0; i--) {
        const b = this.pb[i]; b.x += b.vx; b.y += b.vy; let gone = b.x > 164 || b.y < 6 || b.y > 122;
        if (!gone) { const k = this.solidAt(b.x, b.y); if (k) { gone = true; const id = this.m[k - 1]; if (id === 4) { const h = (this.thp[k] || 3) - 1; this.thp[k] = h; if (h <= 0) { this.m[k - 1] = 0; this.addScore(20); this.sys.sfx('boom'); this.burst(b.x, b.y, 10, [6, 15, 7], 1.6, 18); if (Math.random() < 0.35) this.pk.push({ k: 13, x: b.x - 4, y: b.y - 4, t: 0 }); } else this.sys.sfx('hit'); } else this.burst(b.x, b.y, 2, [4, 3], 0.8, 8); } }
        if (!gone) for (const e of this.en) { const s = e.big ? 16 : 8; if (e.hp > 0 && b.x > e.x - 1 && b.x < e.x + s && b.y > e.y - 1 && b.y < e.y + s) { e.hp--; e.fl = 4; gone = true; if (e.hp > 0) this.sys.sfx('hit'); break; } }
        if (gone) this.pb.splice(i, 1);
      }
      // düşmanlar
      for (let i = this.en.length - 1; i >= 0; i--) {
        const e = this.en[i]; if (e.hp <= 0) { if (e.hp > -99) this.kill(e); this.en.splice(i, 1); continue; } e.t++; if (e.fl > 0) e.fl--; const on = e.x < 158;
        switch (e.k) {
          case 5: e.x -= 0.7 + mv; break;
          case 6: e.x -= 0.5 + mv; e.y = e.oy + Math.sin(e.t * 0.07) * 18; break;
          case 7: e.x -= e.x > 124 ? 0.4 + mv : 0.08; e.y = e.oy + Math.sin(e.t * 0.03) * 6; if (on && e.t % 95 === 50) { this.aim(e.x, e.y + 4, R.bspd); this.sys.sfx('eshoot'); } break;
          case 8: if (!e.st) { e.x -= 0.3 + mv; const d = p.y - e.y; e.y += LK.clamp(d, -0.6, 0.6); if (e.t > 40 && (Math.abs(d) < 3 || e.x < 100)) { e.st = 1; this.sys.sfx('dash'); } } else e.x -= 2.6; break;
          case 9: e.x -= mv; if (on && e.x > 8 && e.t % 110 === 60) { this.aim(e.x, e.y + 3, R.bspd); this.sys.sfx('eshoot'); } break;
          case 14: e.x -= mv; if (!p.dead && Math.abs(e.x - p.x) < 13 && Math.abs(e.y - p.y) < 13) { e.hp = 0; continue; } break;
          case 10: if (e.x > 126) e.x -= 0.6; e.y = e.oy + Math.sin(e.t * 0.04) * 22; e.y = LK.clamp(e.y, 9, 100); if (e.t % 80 === 40) { for (const d of [-0.3, 0, 0.3]) this.aim(e.x, e.y + 8, R.bspd, d); this.sys.sfx('eshoot'); } break;
        }
        const s = e.big ? 16 : 8;
        if (!p.dead && p.x + 6 > e.x + 1 && p.x + 2 < e.x + s - 1 && p.y + 6 > e.y + 1 && p.y + 2 < e.y + s - 1) { if (p.inv <= 0) { this.hurt(); if (!e.big) { e.hp = -100; this.burst(e.x + 4, e.y + 4, 10, [7, 5], 1.6, 16); } } }
        if (e.x < -20) this.en.splice(i, 1);
      }
      // düşman mermileri
      for (let i = this.eb.length - 1; i >= 0; i--) { const b = this.eb[i]; b.x += b.vx; b.y += b.vy; if (b.x < -4 || b.x > 164 || b.y < 4 || b.y > 124 || this.solidAt(b.x, b.y)) { this.eb.splice(i, 1); continue; } if (!p.dead && p.inv <= 0 && Math.abs(b.x - (p.x + 4)) < 3 && Math.abs(b.y - (p.y + 4)) < 3) { this.eb.splice(i, 1); this.hurt(); } }
      // eşyalar
      for (let i = this.pk.length - 1; i >= 0; i--) {
        const k = this.pk[i]; k.t++; k.x -= 0.35 + mv; if (k.x < -10) { this.pk.splice(i, 1); continue; }
        if (!p.dead && Math.abs(k.x - p.x) < 9 && Math.abs(k.y - p.y) < 9) {
          if (k.k === 11) { if (this.wl < R.wmax) { this.wl++; this.pop(p.x + 4, p.y - 6, 'SİLAH ' + this.wl, 7); } else { this.addScore(500); this.pop(p.x + 4, p.y - 6, '500', 7); } this.sys.sfx('power'); this.burst(p.x + 4, p.y + 4, 14, [7, 4], 2, 20); }
          else if (k.k === 12) { this.lives++; this.sys.sfx('heart'); this.pop(p.x + 4, p.y - 6, '+1 CAN', 5); }
          else { this.addScore(250); this.sys.sfx('star'); this.pop(p.x + 4, p.y - 6, '250', 7); }
          this.pk.splice(i, 1);
        }
      }
      if (this.endT > 90 && !p.dead && (this.en.length === 0 || this.endT > 900)) { this.addScore(500 + this.lives * 100); this.levelClear(); }
    }
    stars() { const c = this.cam + this.t * 0.2; for (let i = 0; i < 46; i++) { const l = i % 3, x = ((i * 53 + 17) % 173) - ((c * (0.15 + l * 0.2)) % 173); V.pset((x + 346) % 173 - 6, 9 + (i * 37) % 110, l === 2 ? 3 : l === 1 ? 2 : 1); } }
    drawTiles() {
      const c = Math.floor(this.cam), w = this.w, m = this.m; V.camx = c; V.camy = 0; const x0 = Math.max(0, c >> 3), x1 = Math.min(w - 1, (c + 160) >> 3);
      for (let ty = 0; ty < 15; ty++) for (let tx = x0; tx <= x1; tx++) { const id = m[ty * w + tx]; if (!id) continue; if (id >= 5 && id <= 14) continue; V.spr(core.defById[id].s, tx * 8, ty * 8); } V.camx = 0;
    }
    render() {
      const p = this.p, t = this.t; V.camx = V.camy = 0; V.cls(this.flashT > 0 ? 4 : 0); this.stars(); this.drawTiles();
      for (const k of this.pk) V.spr(k.k, k.x, k.y + Math.sin(k.t * 0.12) * 2);
      for (const e of this.en) { const f = (e.t >> 3) & 1; if (e.big) V.spr(f ? 50 : 48, e.x, e.y, false, false, 2, 2, 1, e.fl > 0 ? 4 : -1); else V.spr(f ? F2[e.k] : e.k, e.x, e.y, false, false, 1, 1, 1, e.fl > 0 ? 4 : -1); }
      for (const b of this.pb) V.spr(23, b.x - 4, b.y - 4);
      for (const b of this.eb) V.spr((t >> 2) & 1 ? 25 : 24, b.x - 4, b.y - 4);
      if (!p.dead && !(p.inv > 0 && (t >> 2) & 1)) V.spr((t >> 2) & 1 ? 33 : 32, p.x, p.y + (p.vy < 0 ? -1 : p.vy > 0 ? 1 : 0) * 0);
      this.drawFx();
      V.rectf(0, 0, 160, 8, 1); V.print('♥' + this.lives, 2, 2, 5); V.spr(26, 20, 0); V.print(String(this.bombs), 29, 2, 4);
      for (let i = 0; i < this.R.wmax; i++) V.rectf(40 + i * 4, 3, 3, 3, i < this.wl ? 7 : 2);
      if (this.combo >= 3) { const m = Math.min(8, 1 + Math.floor(this.combo / 3)); V.print('x' + m, 66, 2, 7); V.rectf(78, 4, Math.floor(this.ct / 130 * 20), 2, 6); }
      const s = String(this.score); V.print(s, 158 - V.tw(s), 2, 4);
      const pr = Math.floor(this.cam / Math.max(1, this.w * 8 - 160) * 160); V.rectf(0, 8, pr, 1, 13);
    }
    titleBg() { return 0; }
    titleArt() { this.cam = this.t * 0.5; this.stars(); const y = 84 + Math.sin(this.t * 0.05) * 6; V.spr((this.t >> 2) & 1 ? 33 : 32, 30, y, false, false, 1, 1, 2); for (let i = 0; i < 3; i++) V.spr((this.t >> 3) & 1 ? 18 : 5, 100 + i * 16 + Math.sin(this.t * 0.03 + i) * 4, 80 + i * 6 + Math.sin(this.t * 0.08 + i * 2) * 3); if (this.t % 20 < 10) V.rectf(50 + (this.t % 20) * 4, y + 7, 6, 2, 7); }
  }
  const core = LK.cores.shooter = {
    id: 'shooter', name: 'UZAY NİŞANCI', desc: 'Ekran kayar, düşman yağar. Vur, kaç, silahını yükselt.', defs: DEFS, roles: ROLES, rules: RULES, lvProps: [{ k: 'name', n: 'Bölüm adı', t: 'str', d: '', max: 16 }], fixedW: false, Game: Shoot, defById: {},
    blankLevel() { const w = 80, h = 15, t = new Uint8Array(w * h); t[5 * w + 30] = 5; t[8 * w + 34] = 5; t[6 * w + 50] = 6; return { w, h, t, p: { name: '' } }; }
  };
  DEFS.forEach(d => core.defById[d.id] = d);
})();
