const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['01_engine.js', '02_game.js', '10_platform.js', '11_shooter.js', '12_boss.js', '13_puzzle.js', '20_art.js', '21_carts.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n;\n');
const ctx = { console, Math, setInterval, clearInterval, module: {} }; vm.createContext(ctx); vm.runInContext(src + '\n;this.LK=LK;', ctx);
const LK = ctx.LK; let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('  HATA: ' + m); } };
const carts = LK.makeBuiltins(); console.log('Kartuşlar:', carts.map(c => c.title + ' (' + c.levels.length + ' bölüm)').join(', '));
// 1) paketle/aç gidiş-dönüş
for (const c of carts) { const p1 = JSON.stringify(LK.packCart(c)); const c2 = LK.unpackCart(JSON.parse(p1)); const p2 = JSON.stringify(LK.packCart(c2)); ok(p1 === p2, c.title + ' gidiş-dönüş farklı'); console.log('  ' + c.title + ': ' + p1.length + ' bayt JSON'); }
// 2) bulmaca çözücü
const pz = carts.find(c => c.core === 'puzzle'), PZ = LK.cores.puzzle.PZ; const pars = [];
pz.levels.forEach((L, i) => { if (i === 7 || i === 9 || i === 10) { pars.push('(üretici:' + L.p.par + ')'); return; } const r = PZ.solve(L, 4e5); pars.push(r.steps); ok(r.ok, 'Bulmaca ' + (i + 1) + ' çözülemiyor'); if (r.ok && r.steps !== L.p.par) { console.log('  Bulmaca ' + (i + 1) + ' ' + L.p.name + ': en az ' + r.steps + ' adım, yazılan hedef ' + L.p.par); fail++; } });
console.log('Bulmaca en az adımlar:', pars.join(','));
// 3) platform bitirilebilirlik (düşmansız BFS)
const sys = lv => ({ btn: () => false, btnp: () => false, btnr: () => false, sfx() { }, music() { }, load: () => 0, save() { }, startLevel: lv });
const pl = carts.find(c => c.core === 'platform');
(process.argv.includes('--full') ? pl.levels : []).forEach((L, i) => {
  const g = new LK.cores.platform.Game(pl, sys(i)); g.boot(); g.en = [];
  const key = s => [Math.round(s.p.x / 2), Math.round(s.p.y / 2), Math.round(s.p.vy), Math.round(s.p.vx), s.p.on ? 1 : 0, s.j].join(',');
  let fr = [{ p: Object.assign({}, g.p), j: 0, d: 0 }]; const seen = new Set([key(fr[0])]); let done = -1, maxx = 0;
  outer: while (fr.length && seen.size < 3e6) { const nf = [];
    for (const s of fr) for (const dir of [1, 0, -1]) for (const j of [0, 1]) {
      const p = Object.assign({}, s.p); g.p = p; let r = '';
      for (let f = 0; f < 5 && !r; f++) { g.stepPlayer(dir < 0, dir > 0, !!j, !!j && !s.j && f === 0); r = g.touch(true); }
      if (r === 'dead') continue; if (r === 'clear') { done = s.d + 1; break outer; }
      const n = { p, j, d: s.d + 1 }; const k = key(n); if (seen.has(k)) continue; seen.add(k); nf.push(n); if (p.x > maxx) maxx = p.x; }
    fr = nf; }
  ok(done > 0, 'Platform bölüm ' + (i + 1) + ' bitirilemiyor (en uzak x=' + Math.round(maxx) + ' / ' + L.w * 8 + ')');
  console.log('  Platform ' + (i + 1) + ' ' + L.p.name + ': ' + (done > 0 ? 'bitiyor, ~' + (done * 5 / 60).toFixed(1) + ' sn' : 'BİTMİYOR') + ' (' + seen.size + ' durum)');
});
// 4) rastgele tuşlarla dayanıklılık
for (const c of carts) { let err = null, states = {};
  for (let lv = 0; lv < c.levels.length && !err; lv++) { const I = LK.I; const s = { btn: I.btn, btnp: I.btnp, btnr: I.btnr, sfx() { }, music() { }, load: () => 0, save() { }, startLevel: lv === 0 ? null : lv };
    try { const g = new LK.cores[c.core].Game(c, s); g.boot(); for (let f = 0; f < (process.argv.includes('--full') ? 9000 : 2500); f++) { const a = []; for (let b = 0; b < 8; b++) a.push(Math.random() < (b === 4 ? 0.6 : b >= 6 ? 0.01 : 0.3)); if (f % 7) { for (let b = 0; b < 4; b++) a[b] = I.btn(b); } I.force(a); g.update(); g.draw(); states[g.state] = (states[g.state] || 0) + 1; } } catch (e) { err = e; } }
  ok(!err, c.title + ' çöktü: ' + (err && err.stack)); console.log('  ' + c.title + ' rastgele oynatma: ' + JSON.stringify(states)); }
console.log(fail ? fail + ' HATA' : 'HEPSİ TAMAM'); process.exit(fail ? 1 : 0);
