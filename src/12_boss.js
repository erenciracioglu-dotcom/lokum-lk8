/* ÇEKİRDEK: BOSS SAVAŞI (kuşbakışı arena, atılma, sıyırma, süper atış) */
(() => {
  const V = LK.V;
  const DEFS = [
    { id: 1, n: 'Duvar', s: 1, g: 'Engel' }, { id: 2, n: 'Sütun', s: 2, g: 'Engel' }, { id: 3, n: 'Sandık (kırılır)', s: 3, g: 'Engel' }, { id: 4, n: 'Diken', s: 4, g: 'Tehlike' },
    { id: 5, n: 'Kalp', s: 5, g: 'Eşya' }, { id: 6, n: 'Başlangıç', s: 32, g: 'Eşya', uniq: 1 }, { id: 7, n: 'Boss yeri', s: 7, g: 'Eşya', uniq: 1 },
    { id: 8, n: 'Zemin deseni 1', s: 8, g: 'Süs' }, { id: 9, n: 'Zemin deseni 2', s: 9, g: 'Süs' }, { id: 10, n: 'Halı', s: 10, g: 'Süs' }, { id: 11, n: 'Çatlak', s: 11, g: 'Süs' }
  ];
  const ROLES = [
    { n: 'Kahraman: aşağı 1', s: 32 }, { n: 'Kahraman: aşağı 2', s: 33 }, { n: 'Kahraman: yukarı 1', s: 34 }, { n: 'Kahraman: yukarı 2', s: 35 }, { n: 'Kahraman: yan 1', s: 36 }, { n: 'Kahraman: yan 2', s: 37 },
    { n: 'BOSS 1 kare 1 (16x16)', s: 48, w: 2, h: 2 }, { n: 'BOSS 1 kare 2', s: 50, w: 2, h: 2 }, { n: 'BOSS 2 kare 1', s: 52, w: 2, h: 2 }, { n: 'BOSS 2 kare 2', s: 54, w: 2, h: 2 }, { n: 'BOSS 3 kare 1', s: 56, w: 2, h: 2 }, { n: 'BOSS 3 kare 2', s: 58, w: 2, h: 2 },
    { n: 'Mermin', s: 12 }, { n: 'Süper atış', s: 19 }, { n: 'Boss mermisi', s: 13 }, { n: 'Boss mermisi (iri)', s: 14 }, { n: 'Minyon 1', s: 15 }, { n: 'Minyon 2', s: 16 }, { n: 'Uyarı', s: 18 },
    { n: 'Duvar', s: 1 }, { n: 'Sütun', s: 2 }, { n: 'Sandık', s: 3 }, { n: 'Diken', s: 4 }, { n: 'Kalp', s: 5 }, { n: 'Boss yeri simgesi', s: 7 },
    { n: 'Zemin deseni 1', s: 8 }, { n: 'Zemin deseni 2', s: 9 }, { n: 'Halı', s: 10 }, { n: 'Çatlak', s: 11 }
  ];
  const RULES = [
    { k: 'hp', n: 'Can', t: 'num', min: 1, max: 9, step: 1, d: 5 },
    { k: 'speed', n: 'Yürüme hızı', t: 'num', min: 0.6, max: 2.5, step: 0.1, d: 1.2 },
    { k: 'dcd', n: 'Atılma bekleme süresi', t: 'num', min: 10, max: 120, step: 5, d: 40 },
    { k: 'bspd', n: 'Boss mermi hızı', t: 'num', min: 0.4, max: 2.5, step: 0.1, d: 1 },
    { k: 'bhp', n: 'Boss dayanıklılığı', t: 'num', min: 0.25, max: 4, step: 0.25, d: 1 },
    { k: 'sup', n: 'Süper atış (sıyırarak dolar)', t: 'bool', d: true },
    { k: 'bg', n: 'Zemin rengi', t: 'col', min: 0, max: 15, step: 1, d: 1 }
  ];
  const PAT_NAMES = ['', 'Halka', 'Yelpaze', 'Sarmal', 'Yağmur', 'Hücum', 'Duvar', 'Minyon', 'Dinlen'];
  const PAT_HELP = ['', 'Her yöne mermi halkaları', 'Sana nişanlı yelpaze', 'Dönen mermi sarmalı', 'Yukarıdan mermi yağmuru', 'Üstüne koşar, atılarak kaç', 'Boşluklu mermi duvarı', 'Küçük yardımcılar çağırır', 'Yorulur: vur, iki kat hasar'];
  const TAU = 6.2832;

  class Boss extends LK.Game {
    onNewGame() { this.hp = this.R.hp; this.time = 0; }
    loadLevel(i) {
      const L = this.cart.levels[i], P = L.p; this.m = L.t.slice(); this.bul = []; this.pb = []; this.min = []; this.sup = 0; this.chp = {}; this.msg = 0; this.msgS = '';
      let px = 76, py = 96, bx = 80, by = 36;
      for (let k = 0; k < 300; k++) { const id = this.m[k]; if (id === 6) { px = (k % 20) * 8 + 1; py = Math.floor(k / 20) * 8 + 1; this.m[k] = 0; } else if (id === 7) { bx = (k % 20) * 8 + 4; by = Math.floor(k / 20) * 8 + 4; this.m[k] = 0; } }
      const mhp = Math.max(5, Math.round(P.hp * this.R.bhp));
      this.b = { x: bx, y: by, tx: bx, ty: by, hp: mhp, mhp, step: 0, st: -70, ang: 0, hurt: 0, rage: false, tired: false, warn: 0, chg: false, cvx: 0, cvy: 0, dying: 0, slot: 48 + LK.clamp(P.bs, 0, 2) * 4 };
      this.seq = P.steps && P.steps.length ? P.steps : [1, 8];
      this.p = { x: px, y: py, f: 'd', fx: 1, dash: 0, dcd: 0, ddx: 0, ddy: 1, inv: 60, cd: 0, dead: 0, wk: 0 };
      if (i > 0) this.hp = Math.min(this.R.hp, this.hp + 2);
    }
    solid(tx, ty) { if (tx < 0 || tx >= 20 || ty < 1 || ty >= 15) return true; const id = this.m[ty * 20 + tx]; return id >= 1 && id <= 3; }
    solidPx(x, y) { return this.solid(Math.floor(x / 8), Math.floor(y / 8)); }
    shot(x, y, a, sp, big) { this.bul.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, big: !!big, gz: 0 }); }
    bsp() { return 1.05 * this.R.bspd * (this.b.rage ? 1.15 : 1); }
    hurt() { const p = this.p; if (p.inv > 0 || p.dead) return; this.hp--; p.inv = 75; this.shake = 9; this.sys.sfx('hurt'); this.burst(p.x + 3, p.y + 3, 14, [14, 5, 4], 2, 22); if (this.hp <= 0) { p.dead = 70; this.sys.sfx('die'); this.burst(p.x + 3, p.y + 3, 30, [14, 13, 4, 5], 2.6, 34); } }
    pattern(id, b, t) {
      const q = b.rage ? 1 : 0, sp = this.bsp(), p = this.p, S = this.sys;
      switch (id) {
        case 1: if (t === 20 || t === 50 || t === 80) { const n = 12 + q * 4; b.ang += 0.26; for (let i = 0; i < n; i++) this.shot(b.x, b.y, b.ang + i * TAU / n, sp); S.sfx('eshoot'); } return t >= 105;
        case 2: if (t === 15 || t === 40 || t === 65) { const n = 5 + q * 2, a0 = Math.atan2(p.y + 3 - b.y, p.x + 3 - b.x); for (let i = 0; i < n; i++) this.shot(b.x, b.y, a0 + (i - (n - 1) / 2) * 0.2, sp * 1.25); S.sfx('eshoot'); } return t >= 90;
        case 3: if (t >= 10 && t < 150 && t % (4 - q) === 0) { b.ang += 0.33; this.shot(b.x, b.y, b.ang, sp); this.shot(b.x, b.y, b.ang + 3.1416, sp); if (t % 12 === 0) S.sfx('eshoot'); } return t >= 165;
        case 4: b.tx = 80 + Math.sin(t * 0.05) * 50; b.ty = 30; if (t >= 10 && t < 160 && t % (7 - q * 2) === 0) { this.bul.push({ x: LK.irnd(12, 148), y: 17, vx: 0, vy: sp * 1.1, big: false, gz: 0 }); if (t % 14 === 0) S.sfx('eshoot'); } return t >= 175;
        case 5: {
          const tt = t % 85; if (tt === 1) { b.warn = 1; S.sfx('warn'); }
          if (tt === 30) { const a = Math.atan2(p.y + 3 - b.y, p.x + 3 - b.x); b.cvx = Math.cos(a) * 3.2; b.cvy = Math.sin(a) * 3.2; b.chg = true; b.warn = 0; S.sfx('dash'); }
          if (b.chg) { b.x = LK.clamp(b.x + b.cvx, 18, 142); b.y = LK.clamp(b.y + b.cvy, 26, 102); b.tx = b.x; b.ty = b.y; if (this.t % 2 === 0) this.burst(b.x, b.y, 2, [3, 4], 0.6, 10); }
          if (tt === 62 && b.chg) { b.chg = false; this.shake = 8; S.sfx('boom'); for (let i = 0; i < 8 + q * 4; i++) this.shot(b.x, b.y, i * TAU / (8 + q * 4), sp * 0.9); }
          if (t >= 85 * (2 + q) - 1) { b.chg = false; b.warn = 0; return true; } return false;
        }
        case 6: {
          const wall = (vert) => { const gap = vert ? LK.irnd(3, 16) : LK.irnd(3, 11); if (vert) { for (let c = 1; c <= 18; c++) if (Math.abs(c - gap) > 1) this.bul.push({ x: c * 8 + 4, y: 17, vx: 0, vy: 0.85 * sp, big: false, gz: 0 }); } else for (let r = 2; r <= 13; r++) if (Math.abs(r - gap) > 1) this.bul.push({ x: 9, y: r * 8 + 4, vx: 0.95 * sp, vy: 0, big: false, gz: 0 }); S.sfx('eshoot'); };
          if (t === 20) wall(true); if (t === 75) wall(false); if (q && t === 120) wall(true); return t >= 165;
        }
        case 7: if (t === 20) { const n = 3 + q; for (let i = 0; i < n; i++) { const a = i * TAU / n; this.min.push({ x: b.x + Math.cos(a) * 18, y: b.y + Math.sin(a) * 18, t: 0 }); } S.sfx('power'); this.burst(b.x, b.y, 16, [5, 7], 2, 18); } return t >= 70;
        case 8: b.tired = t < 100 - q * 30; if (t === 1) S.sfx('back'); return t >= 100 - q * 30;
      }
      return true;
    }
    tick() {
      const I = this.sys, R = this.R, p = this.p, b = this.b; this.time++; if (this.msg > 0) this.msg--;
      // --- oyuncu
      if (p.dead) { if (--p.dead <= 0) { this.finish(false); return; } }
      else {
        let dx = (I.btn(1) ? 1 : 0) - (I.btn(0) ? 1 : 0), dy = (I.btn(3) ? 1 : 0) - (I.btn(2) ? 1 : 0);
        if (dx || dy) { const n = (dx && dy) ? 0.7071 : 1; dx *= n; dy *= n; p.wk++; if (dy > 0) p.f = 'd'; else if (dy < 0) p.f = 'u'; if (dx) { p.f = dy ? p.f : 's'; p.fx = dx > 0 ? 1 : -1; } if (p.dash <= 0) { p.ddx = dx; p.ddy = dy; } } else p.wk = 0;
        if (p.dcd > 0) p.dcd--; if (p.inv > 0) p.inv--; if (p.cd > 0) p.cd--;
        if (I.btnp(5) && p.dcd <= 0 && p.dash <= 0) { p.dash = 9; p.dcd = R.dcd; const n = Math.hypot(p.ddx, p.ddy) || 1; p.ddx /= n; p.ddy /= n; I.sfx('dash'); }
        let vx = dx * R.speed, vy = dy * R.speed;
        if (p.dash > 0) { p.dash--; vx = p.ddx * 3.4; vy = p.ddy * 3.4; if (p.inv < 3) p.inv = 3; this.parts.push({ x: p.x + 3, y: p.y + 3, vx: 0, vy: 0, l: 9, c: 14, g: 0 }); }
        p.x += vx; if (this.solidPx(p.x, p.y) || this.solidPx(p.x + 5.9, p.y) || this.solidPx(p.x, p.y + 5.9) || this.solidPx(p.x + 5.9, p.y + 5.9)) p.x -= vx;
        p.y += vy; if (this.solidPx(p.x, p.y) || this.solidPx(p.x + 5.9, p.y) || this.solidPx(p.x, p.y + 5.9) || this.solidPx(p.x + 5.9, p.y + 5.9)) p.y -= vy;
        const k = Math.floor((p.y + 3) / 8) * 20 + Math.floor((p.x + 3) / 8), id = this.m[k];
        if (id === 4 && p.dash <= 0) this.hurt(); else if (id === 5) { this.m[k] = 0; this.hp = Math.min(R.hp, this.hp + 1); I.sfx('heart'); this.pop(p.x + 3, p.y - 4, '+1', 5); }
        if (I.btn(4) && p.cd <= 0 && !b.dying) {
          let tx = b.x, ty = b.y, bd = Math.hypot(b.x - p.x - 3, b.y - p.y - 3); for (const m of this.min) { const d = Math.hypot(m.x - p.x - 3, m.y - p.y - 3); if (d < bd) { bd = d; tx = m.x; ty = m.y; } }
          const a = Math.atan2(ty - p.y - 3, tx - p.x - 3);
          if (R.sup && this.sup >= 100) { this.sup = 0; this.pb.push({ x: p.x + 3, y: p.y + 3, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, sup: 1, close: 0 }); I.sfx('super'); this.shake = 6; p.cd = 14; }
          else { this.pb.push({ x: p.x + 3, y: p.y + 3, vx: Math.cos(a) * 3.6, vy: Math.sin(a) * 3.6, sup: 0, close: bd < 38 ? 1 : 0 }); I.sfx('shoot'); p.cd = 7; }
        }
      }
      // --- boss
      if (b.hurt > 0) b.hurt--;
      if (b.dying) { b.dying--; if (b.dying % 5 === 0) { this.burst(b.x + LK.irnd(-14, 14), b.y + LK.irnd(-14, 14), 14, [7, 6, 5, 4], 2.4, 26); I.sfx('boom'); this.shake = 6; } if (b.dying <= 0) { const bonus = 1000 + Math.max(0, 2000 - Math.floor(this.time / 60) * 25) + this.hp * 100; this.addScore(bonus); this.time = 0; I.sfx('bigboom'); this.burst(b.x, b.y, 60, [7, 6, 5, 4, 14], 3.5, 44); this.levelClear(); return; } }
      else {
        b.st++;
        if (b.st >= 0) { const id = this.seq[b.step % this.seq.length]; if (b.st === 1 && id !== 5 && id !== 8 && id !== 4) { b.tx = LK.irnd(36, 124); b.ty = LK.irnd(28, 58); } if (this.pattern(id, b, b.st)) { b.step++; b.st = 0; b.tired = false; } }
        if (!b.chg) { b.x += (b.tx - b.x) * 0.035; b.y += (b.ty - b.y) * 0.035; }
        if (!b.rage && b.hp <= b.mhp / 2) { b.rage = true; this.bul.length = 0; this.msg = 70; this.msgS = 'ÖFKELENDİ!'; I.sfx('warn'); this.shake = 12; }
        if (!p.dead && Math.hypot(b.x - p.x - 3, b.y - p.y - 3) < 13) this.hurt();
      }
      // --- oyuncu mermileri
      for (let i = this.pb.length - 1; i >= 0; i--) {
        const s = this.pb[i]; s.x += s.vx; s.y += s.vy; let gone = s.x < 0 || s.x > 160 || s.y < 8 || s.y > 120;
        if (!gone && this.solidPx(s.x, s.y)) { if (!s.sup) gone = true; this.crate(s.x, s.y, s.sup ? 9 : 1); }
        if (!gone && s.sup) for (let j = this.bul.length - 1; j >= 0; j--) { const u = this.bul[j]; if (Math.abs(u.x - s.x) < 9 && Math.abs(u.y - s.y) < 9) this.bul.splice(j, 1); }
        if (!gone) for (let j = this.min.length - 1; j >= 0; j--) { const m = this.min[j]; if (Math.abs(m.x - s.x) < 6 && Math.abs(m.y - s.y) < 6) { this.min.splice(j, 1); this.burst(m.x, m.y, 10, [5, 7, 4], 1.6, 16); I.sfx('boom'); this.addScore(50); this.sup = Math.min(100, this.sup + 8); if (!s.sup) { gone = true; break; } } }
        if (!gone && !b.dying && Math.hypot(b.x - s.x, b.y - s.y) < 14) {
          let d = s.sup ? Math.max(12, Math.round(b.mhp * 0.09)) : (s.close ? 2 : 1); if (b.tired) d *= 2; b.hp -= d; b.hurt = 3; this.addScore(d * 5); gone = true; I.sfx('hit'); this.burst(s.x, s.y, s.sup ? 20 : 3, [4, 7, 14], s.sup ? 2.5 : 1, 12);
          if (b.hp <= 0) { b.hp = 0; b.dying = 90; b.tired = false; b.chg = false; b.warn = 0; this.bul.length = 0; this.min.length = 0; }
        }
        if (gone) this.pb.splice(i, 1);
      }
      // --- boss mermileri
      const pcx = p.x + 3, pcy = p.y + 3;
      for (let i = this.bul.length - 1; i >= 0; i--) {
        const u = this.bul[i]; u.x += u.vx; u.y += u.vy;
        if (u.x < -4 || u.x > 164 || u.y < 6 || u.y > 124) { this.bul.splice(i, 1); continue; }
        if (this.solidPx(u.x, u.y)) { this.crate(u.x, u.y, 1); this.bul.splice(i, 1); continue; }
        if (p.dead) continue; const d = Math.hypot(u.x - pcx, u.y - pcy);
        if (d < (u.big ? 4.5 : 3.2) && p.inv <= 0) { this.bul.splice(i, 1); this.hurt(); }
        else if (d < 9 && !u.gz) { u.gz = 1; if (R.sup) { this.sup = Math.min(100, this.sup + (p.dash > 0 ? 14 : 5)); I.sfx('graze'); this.parts.push({ x: u.x, y: u.y, vx: 0, vy: -0.4, l: 10, c: 4, g: 0 }); } }
      }
      // --- minyonlar
      for (let i = this.min.length - 1; i >= 0; i--) { const m = this.min[i]; m.t++; const a = Math.atan2(pcy - m.y, pcx - m.x); m.x += Math.cos(a) * 0.55; m.y += Math.sin(a) * 0.55; if (!p.dead && Math.hypot(m.x - pcx, m.y - pcy) < 5 && p.inv <= 0) { this.min.splice(i, 1); this.hurt(); } }
    }
    crate(x, y, dmg) { const tx = Math.floor(x / 8), ty = Math.floor(y / 8); if (tx < 0 || tx >= 20 || ty < 1 || ty >= 15) return; const k = ty * 20 + tx; if (this.m[k] !== 3) return; const h = (this.chp[k] || 5) - dmg; this.chp[k] = h; if (h <= 0) { this.m[k] = 0; this.burst(tx * 8 + 4, ty * 8 + 4, 12, [6, 15, 7], 1.8, 18); this.sys.sfx('boom'); } }
    drawArena() { V.cls(this.R.bg); for (let k = 20; k < 300; k++) { const id = this.m[k]; if (id) V.spr(core.defById[id].s, (k % 20) * 8, Math.floor(k / 20) * 8); } }
    drawBoss(b, t) {
      const jx = (b.warn || b.dying) ? LK.irnd(-1, 1) : 0, bob = b.tired ? 2 : Math.sin(t * 0.08) * 2;
      V.rectf(b.x - 11, b.y + 14, 22, 2, 0); V.rectf(b.x - 8, b.y + 16, 16, 1, 0);
      V.spr(b.slot + ((t >> 4) & 1 ? 2 : 0), b.x - 16 + jx, b.y - 16 + bob, this.p.x + 3 > b.x, false, 2, 2, 2, b.hurt > 0 ? 4 : -1);
      if (b.tired) for (let i = 0; i < 3; i++) { const a = t * 0.12 + i * 2.094; V.print('★', b.x - 1 + Math.cos(a) * 12, b.y - 20 + Math.sin(a) * 3, 7); }
      if (b.warn) { V.spr(18, b.x - 4, b.y - 30); const p = this.p, a = Math.atan2(p.y + 3 - b.y, p.x + 3 - b.x); for (let d = 18; d < 150; d += 6) if (((d / 6) + (t >> 1)) & 1) V.pset(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 5); }
    }
    render() {
      const p = this.p, b = this.b, t = this.t; V.camx = V.camy = 0; this.drawArena();
      for (const m of this.min) V.spr((m.t >> 3) & 1 ? 16 : 15, m.x - 4, m.y - 4);
      if (!(b.dying && (t & 1))) this.drawBoss(b, t);
      for (const s of this.pb) V.spr(s.sup ? 19 : 12, s.x - 4, s.y - 4, false, false, 1, 1, 1, (!s.sup && s.close) ? 7 : -1);
      for (const u of this.bul) V.spr(u.big ? 14 : 13, u.x - 4, u.y - 4, (t >> 2) & 1);
      if (!p.dead && !(p.inv > 0 && p.dash <= 0 && (t >> 2) & 1)) { const w = (p.wk >> 3) & 1; const s = p.f === 'd' ? 32 + w : p.f === 'u' ? 34 + w : 36 + w; V.spr(s, p.x - 1, p.y - 1, p.f === 's' && p.fx < 0, false, 1, 1, 1, p.dash > 0 ? 4 : -1); }
      this.drawFx();
      V.rectf(0, 0, 160, 8, 0); V.print('♥'.repeat(Math.max(0, this.hp)), 2, 2, 5);
      const hx = 4 + this.R.hp * 4; V.rectf(hx, 3, 3, 3, p.dcd <= 0 ? 10 : 2);
      if (this.R.sup) { V.rectf(hx + 6, 2, 22, 5, 2); V.rectf(hx + 7, 3, Math.floor(this.sup / 5), 3, this.sup >= 100 ? ((t >> 2) & 1 ? 7 : 4) : 13); }
      V.rectf(76, 2, 82, 5, 2); V.rectf(77, 3, Math.ceil(b.hp / b.mhp * 80), 3, b.tired ? 7 : (b.rage ? 5 : 14));
      if (this.msg > 0 && (t >> 2) & 1) V.printc(this.msgS, 80, 54, 5, 2, 1);
      if (this.R.sup && this.sup >= 100 && (t >> 4) & 1 && !p.dead) V.printc('SÜPER HAZIR!', 80, 110, 7, 1, 1);
    }
    titleBg() { return this.R.bg; }
    titleArt() { const t = this.t; V.spr(48 + ((t >> 4) & 1 ? 2 : 0), 20 + Math.sin(t * 0.04) * 4, 66, false, false, 2, 2, 1); V.spr(52 + ((t >> 4) & 1 ? 2 : 0), 72, 70 + Math.sin(t * 0.05 + 1) * 3, false, false, 2, 2, 1); V.spr(56 + ((t >> 4) & 1 ? 2 : 0), 124 + Math.sin(t * 0.04 + 2) * 4, 66, true, false, 2, 2, 1); }
  }
  const core = LK.cores.boss = {
    id: 'boss', name: 'BOSS SAVAŞI', desc: 'Tek arena, tek dev rakip. Mermileri sıyır, atıl, süperi patlat.', defs: DEFS, roles: ROLES, rules: RULES, fixedW: true, Game: Boss, defById: {}, patNames: PAT_NAMES, patHelp: PAT_HELP,
    lvProps: [{ k: 'name', n: 'Boss adı', t: 'str', d: 'BOSS', max: 16 }, { k: 'hp', n: 'Boss canı', t: 'num', min: 10, max: 3000, step: 10, d: 400 }, { k: 'bs', n: 'Boss görünümü (0-2)', t: 'num', min: 0, max: 2, step: 1, d: 0 }, { k: 'steps', n: 'Saldırı sırası', t: 'steps', d: [1, 2, 8], max: 8 }],
    blankLevel() { const t = new Uint8Array(300); t[12 * 20 + 9] = 6; t[4 * 20 + 9] = 7; return { w: 20, h: 15, t, p: { name: 'YENİ BOSS', hp: 300, bs: 0, steps: [1, 2, 8] } }; }
  };
  DEFS.forEach(d => core.defById[d.id] = d);
})();
