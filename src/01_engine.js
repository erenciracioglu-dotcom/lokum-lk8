'use strict';
/* LOKUM LK-8 — sanal konsol çekirdeği: ekran, palet, yazı tipi, ses, giriş */
const LK = { W: 160, H: 120, VER: 1 };
LK.ALPH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-';
LK.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
LK.rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
LK.irnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
LK.pick = a => a[Math.floor(Math.random() * a.length)];
LK.uid = () => 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);
LK.up = s => String(s).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
LK.cores = {};

LK.PALS = {
  lokum: { n: 'Lokum', c: ['#1b1528', '#3a2f52', '#6d5a8c', '#b9a9d6', '#fff4e6', '#ff6b8b', '#ff9e7a', '#ffd76e', '#9be37a', '#3fae7c', '#54d1c9', '#4b8fe2', '#2f4fa8', '#c77ddb', '#ff9ed1', '#8a5a44'] },
  gece: { n: 'Gece Pazarı', c: ['#0d0b1a', '#251b46', '#4a3f7a', '#8f86c9', '#f2f0ff', '#ff3d7f', '#ff8a3d', '#ffe14d', '#7dff6b', '#1fb86b', '#2ff3e0', '#3d7bff', '#2a2fb5', '#b14dff', '#ff6bd6', '#7a4a2e'] },
  sepya: { n: 'Eski Fotoğraf', c: ['#1c1410', '#3b2a20', '#6e5440', '#b39a7a', '#f6ead2', '#b5533c', '#cf8a55', '#e6c277', '#a9b56b', '#6b7f4a', '#8fb3a0', '#6f8fa6', '#45566e', '#9a6f8f', '#d9a0a0', '#7a5236'] },
  bahce: { n: 'Çay Bahçesi', c: ['#10201a', '#1f3a33', '#4f7366', '#a8cbb8', '#fbf7e4', '#e2574c', '#f0975a', '#f6d365', '#b5e36b', '#4ea562', '#63c7b2', '#4d9bd6', '#2c5d9e', '#a77bd1', '#f29bb8', '#8f6240'] }
};

/* ---- kalıcı depolama (bozulursa sessizce bellekte kalır) ---- */
LK.store = (() => {
  const mem = {};
  return {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { } }
  };
})();

/* ======================= EKRAN ======================= */
LK.V = (() => {
  const fb0 = new Uint8Array(160 * 120);
  let fb = fb0, W = 160, H = 120;
  const V = { fb0, camx: 0, camy: 0, sheet: null, shx: 0, shy: 0, fade: 0, pal: null, lut: new Uint32Array(16) };

  const G = {
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110', 'E': '111100110100111', 'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101', 'I': '111010010010111', 'J': '001001001101010', 'K': '101110100110101', 'L': '100100100100111', 'M': '101111111101101', 'N': '110101101101101', 'O': '010101101101010', 'P': '110101110100100', 'Q': '010101101110011', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101', 'Y': '101101010010010', 'Z': '111001010100111',
    '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
    '.': '000000000000010', ',': '000000000010100', '!': '010010010000010', '?': '110001010000010', ':': '000010000010000', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100', '(': '001010010010001', ')': '100010010010100', "'": '010010000000000', '"': '101101000000000', '=': '000111000111000', '%': '101001010100101', '*': '000101010101000', '<': '001010100010001', '>': '100010001010100', '_': '000000000000111', '#': '101111101111101',
    '♥': '101111111010000', '→': '010001111001010', '←': '010100111100010', '↑': '010111010010010', '↓': '010010010111010', '★': '010111111101000', '•': '000000010000000', '▶': '100110111110100', '■': '000111111111000'
  };
  const T = { 'Ç': ['C', null, 1], 'Ş': ['S', null, 1], 'Ğ': ['G', '111', 0], 'Ö': ['O', '101', 0], 'Ü': ['U', '101', 0], 'İ': ['I', '010', 0], 'Â': ['A', '010', 0] };
  V.GLYPHS = G; V.TR = T;

  V.target = (buf, w, h) => { if (buf) { fb = buf; W = w; H = h; } else { fb = fb0; W = 160; H = 120; } V.camx = 0; V.camy = 0; };
  V.cls = c => fb.fill(c);
  V.pget = (x, y) => (x >= 0 && x < W && y >= 0 && y < H) ? fb[y * W + x] : 0;
  V.pset = (x, y, c) => { x = Math.floor(x - V.camx); y = Math.floor(y - V.camy); if (x >= 0 && x < W && y >= 0 && y < H) fb[y * W + x] = c; };
  function rf(x, y, w, h, c) { // ekran koordinatı
    let x1 = x + w, y1 = y + h; if (x < 0) x = 0; if (y < 0) y = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H;
    if (x1 <= x) return; for (let j = y; j < y1; j++) fb.fill(c, j * W + x, j * W + x1);
  }
  V.rectf = (x, y, w, h, c) => rf(Math.floor(x - V.camx), Math.floor(y - V.camy), Math.floor(w), Math.floor(h), c);
  V.rect = (x, y, w, h, c) => { x = Math.floor(x - V.camx); y = Math.floor(y - V.camy); w = Math.floor(w); h = Math.floor(h); rf(x, y, w, 1, c); rf(x, y + h - 1, w, 1, c); rf(x, y, 1, h, c); rf(x + w - 1, y, 1, h, c); };
  V.line = (x0, y0, x1, y1, c) => {
    x0 = Math.floor(x0 - V.camx); y0 = Math.floor(y0 - V.camy); x1 = Math.floor(x1 - V.camx); y1 = Math.floor(y1 - V.camy);
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy, n = 0;
    for (; n < 400; n++) { if (x0 >= 0 && x0 < W && y0 >= 0 && y0 < H) fb[y0 * W + x0] = c; if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  V.circf = (cx, cy, r, c) => { cx = Math.floor(cx - V.camx); cy = Math.floor(cy - V.camy); r = Math.floor(r); for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8)); rf(cx - w, cy + y, w * 2 + 1, 1, c); } };
  V.circ = (cx, cy, r, c) => { const n = Math.max(8, Math.floor(r * 6)); const ox = V.camx, oy = V.camy; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; V.pset(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); } V.camx = ox; V.camy = oy; };
  /* sprite: n = hücre (16 sütunlu sayfada), w/h hücre sayısı, sc ölçek, col>=0 ise tek renk boya */
  V.spr = (n, x, y, fx, fy, w = 1, h = 1, sc = 1, col = -1) => {
    const sh = V.sheet; if (!sh) return;
    const sx = (n & 15) * 8, sy = (n >> 4) * 8, pw = w * 8, ph = h * 8;
    x = Math.floor(x - V.camx); y = Math.floor(y - V.camy);
    if (x >= W || y >= H || x + pw * sc <= 0 || y + ph * sc <= 0) return;
    for (let j = 0; j < ph; j++) {
      const srow = (sy + (fy ? ph - 1 - j : j)) * 128 + sx;
      for (let i = 0; i < pw; i++) {
        let c = sh[srow + (fx ? pw - 1 - i : i)]; if (!c) continue; if (col >= 0) c = col;
        if (sc === 1) { const px = x + i, py = y + j; if (px >= 0 && px < W && py >= 0 && py < H) fb[py * W + px] = c; }
        else rf(x + i * sc, y + j * sc, sc, sc, c);
      }
    }
  };
  V.tw = (s, sc = 1) => { const n = [...String(s)].length; return n ? n * 4 * sc - sc : 0; };
  V.print = (s, x, y, c, sc = 1) => {
    s = LK.up(s); x = Math.floor(x); y = Math.floor(y);
    for (const ch of s) {
      let g = G[ch], acc = null, ced = 0;
      if (!g) { const t = T[ch]; if (t) { g = G[t[0]]; acc = t[1]; ced = t[2]; } }
      if (g) {
        for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g.charCodeAt(r * 3 + q) === 49) rf(x + q * sc, y + r * sc, sc, sc, c);
        if (acc) for (let q = 0; q < 3; q++) if (acc.charCodeAt(q) === 49) rf(x + q * sc, y - 2 * sc, sc, sc, c);
        if (ced) rf(x + sc, y + 5 * sc, sc, sc, c);
      }
      x += 4 * sc;
    }
  };
  V.prints = (s, x, y, c, sc = 1, sh = 1) => { V.print(s, x + sc, y + sc, sh, sc); V.print(s, x, y, c, sc); };
  V.printc = (s, cx, y, c, sc = 1, sh = -1) => { const x = Math.floor(cx - V.tw(s, sc) / 2); if (sh >= 0) V.print(s, x + sc, y + sc, sh, sc); V.print(s, x, y, c, sc); };
  V.box = (x, y, w, h, bg, br) => { rf(x, y, w, h, bg); rf(x, y, w, 1, br); rf(x, y + h - 1, w, 1, br); rf(x, y, 1, h, br); rf(x + w - 1, y, 1, h, br); };

  V.setPal = hexes => { V.pal = hexes.map(h => { const n = parseInt(String(h).slice(1), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }); V.mkLut(); };
  V.mkLut = () => { const f = LK.clamp(V.fade, 0, 1), z = V.pal[0]; for (let i = 0; i < 16; i++) { const p = V.pal[i]; const r = p[0] + (z[0] - p[0]) * f, g = p[1] + (z[1] - p[1]) * f, b = p[2] + (z[2] - p[2]) * f; V.lut[i] = (255 << 24) | (b << 16) | (g << 8) | r; } V._f = f; };
  V.initScreen = canvas => { V.ctx = canvas.getContext('2d'); V.img = V.ctx.createImageData(160, 120); V.u32 = new Uint32Array(V.img.data.buffer); };
  V.present = () => {
    if (!V.ctx) return; if (V._f !== LK.clamp(V.fade, 0, 1)) V.mkLut();
    const lut = V.lut, u = V.u32, sx = V.shx | 0, sy = V.shy | 0;
    if (!sx && !sy) { for (let i = 0; i < 19200; i++) u[i] = lut[fb0[i]]; }
    else for (let y = 0; y < 120; y++) { const yy = y + sy; for (let x = 0; x < 160; x++) { const xx = x + sx; u[y * 160 + x] = (xx < 0 || xx >= 160 || yy < 0 || yy >= 120) ? lut[0] : lut[fb0[yy * 160 + xx]]; } }
    V.ctx.putImageData(V.img, 0, 0);
  };
  V.setPal(LK.PALS.lokum.c);
  return V;
})();

/* ======================= SES ======================= */
LK.A = (() => {
  const A = { vol: 0.7, mute: false, ac: null, mstep: null };
  let ac = null, out = null, nb = null, last = {};
  A.init = () => {
    try {
      if (!ac) {
        const C = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext); if (!C) return;
        ac = new C(); A.ac = ac; out = ac.createGain(); out.gain.value = A.mute ? 0 : A.vol;
        const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6800;
        out.connect(hp); hp.connect(lp); lp.connect(ac.destination);
        nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { }
  };
  A.setVol = () => { if (out) out.gain.value = A.mute ? 0 : A.vol; };
  A.ok = () => !!ac && ac.state === 'running';
  A.tone = (w, f, d, v, o) => {
    if (!A.ok()) return; o = o || {}; const t = (o.t || ac.currentTime) + (o.dl || 0);
    const os = ac.createOscillator(), g = ac.createGain(); os.type = w; os.frequency.setValueAtTime(f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d);
    if (o.arp) o.arp.forEach((m, i) => os.frequency.setValueAtTime(f * Math.pow(2, m / 12), t + i * (o.as || 0.05)));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006);
    if (o.hold) { g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d); }
    else g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    os.connect(g); g.connect(out); os.start(t); os.stop(t + d + 0.03);
  };
  A.noise = (d, v, o) => {
    if (!A.ok()) return; o = o || {}; const t = (o.t || ac.currentTime) + (o.dl || 0);
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = nb; s.loop = true; s.playbackRate.setValueAtTime(o.r || 1, t);
    if (o.r2) s.playbackRate.exponentialRampToValueAtTime(o.r2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
  };
  const sq = 'square', tr = 'triangle', sw = 'sawtooth';
  const S = {
    shoot: () => A.tone(sq, 880, 0.07, 0.05, { f2: 260 }),
    eshoot: () => A.tone(sw, 300, 0.1, 0.05, { f2: 140 }),
    hit: () => A.noise(0.06, 0.1, { r: 1.6, r2: 0.6 }),
    boom: () => { A.noise(0.32, 0.26, { r: 0.9, r2: 0.12 }); A.tone(tr, 130, 0.28, 0.3, { f2: 36 }); },
    bigboom: () => { A.noise(0.7, 0.32, { r: 0.7, r2: 0.06 }); A.tone(tr, 110, 0.6, 0.35, { f2: 28 }); A.tone(sq, 60, 0.4, 0.06, { f2: 30, dl: 0.05 }); },
    jump: () => A.tone(sq, 250, 0.13, 0.06, { f2: 640 }),
    djump: () => A.tone(sq, 420, 0.12, 0.06, { f2: 980 }),
    coin: () => { A.tone(sq, 988, 0.06, 0.06); A.tone(sq, 1319, 0.16, 0.06, { dl: 0.06 }); },
    power: () => A.tone(sq, 523, 0.34, 0.07, { arp: [0, 4, 7, 12, 16], as: 0.055, hold: true }),
    heart: () => A.tone(tr, 660, 0.3, 0.22, { arp: [0, 5, 9], as: 0.08, hold: true }),
    hurt: () => { A.tone(sw, 320, 0.26, 0.09, { f2: 70 }); A.noise(0.12, 0.12, { r: 0.8 }); },
    die: () => A.tone(sq, 440, 0.6, 0.07, { arp: [0, -2, -4, -7, -9, -12, -16], as: 0.07, hold: true }),
    select: () => A.tone(sq, 660, 0.04, 0.05),
    ok: () => { A.tone(sq, 784, 0.06, 0.06); A.tone(sq, 1175, 0.12, 0.06, { dl: 0.06 }); },
    back: () => A.tone(sq, 440, 0.1, 0.05, { f2: 300 }),
    step: () => A.tone(tr, 180, 0.04, 0.16, { f2: 120 }),
    bump: () => A.tone(tr, 90, 0.07, 0.25, { f2: 60 }),
    push: () => { A.tone(tr, 120, 0.09, 0.25, { f2: 80 }); A.noise(0.05, 0.04, { r: 0.4 }); },
    slide: () => A.noise(0.18, 0.06, { r: 2.2, r2: 1.2 }),
    goal: () => { A.tone(sq, 784, 0.07, 0.06); A.tone(sq, 1047, 0.07, 0.06, { dl: 0.07 }); A.tone(sq, 1568, 0.16, 0.06, { dl: 0.14 }); },
    plop: () => A.tone(tr, 300, 0.18, 0.25, { f2: 70 }),
    key: () => A.tone(sq, 1319, 0.2, 0.05, { arp: [0, 7], as: 0.07, hold: true }),
    door: () => { A.noise(0.12, 0.08, { r: 0.5 }); A.tone(sq, 196, 0.14, 0.05, { f2: 392 }); },
    undo: () => A.tone(tr, 500, 0.07, 0.18, { f2: 330 }),
    win: () => A.tone(sq, 523, 0.9, 0.07, { arp: [0, 4, 7, 12, 7, 12, 16, 19, 24], as: 0.09, hold: true }),
    lose: () => A.tone(tr, 392, 0.9, 0.28, { arp: [0, -1, -3, -5, -8, -12], as: 0.14, hold: true }),
    warn: () => A.tone(sq, 880, 0.5, 0.06, { arp: [0, -6, 0, -6, 0, -6], as: 0.08, hold: true }),
    dash: () => { A.noise(0.12, 0.1, { r: 2.5, r2: 0.8 }); A.tone(sq, 300, 0.1, 0.03, { f2: 900 }); },
    graze: () => A.tone(sq, 1760, 0.04, 0.035),
    super: () => { A.tone(sw, 220, 0.4, 0.08, { f2: 1760 }); A.noise(0.3, 0.12, { r: 2, r2: 0.5 }); },
    spring: () => A.tone(sq, 200, 0.2, 0.06, { f2: 1000 }),
    stomp: () => { A.tone(sq, 500, 0.08, 0.06, { f2: 200 }); A.noise(0.05, 0.08, { r: 1.2 }); },
    flag: () => A.tone(sq, 659, 0.7, 0.07, { arp: [0, 3, 7, 12, 7, 12, 15], as: 0.09, hold: true }),
    check: () => { A.tone(tr, 523, 0.1, 0.2); A.tone(tr, 784, 0.2, 0.2, { dl: 0.1 }); },
    bomb: () => { A.noise(0.9, 0.34, { r: 1.4, r2: 0.05 }); A.tone(sw, 500, 0.7, 0.07, { f2: 40 }); },
    star: () => A.tone(sq, 1047, 0.14, 0.05, { arp: [0, 12], as: 0.05 }),
    insert: () => { A.noise(0.05, 0.25, { r: 0.6 }); A.tone(tr, 80, 0.12, 0.4, { f2: 50, dl: 0.03 }); },
    eject: () => { A.noise(0.04, 0.2, { r: 1.2 }); A.tone(tr, 140, 0.08, 0.25, { f2: 220 }); },
    flip: () => A.noise(0.35, 0.08, { r: 0.4, r2: 2.2 }),
    click: () => A.tone(sq, 1200, 0.02, 0.03),
    paint: () => A.tone(tr, 900, 0.02, 0.06),
    boot: () => { [0, 7, 12, 16, 19, 24].forEach((m, i) => A.tone(sq, 392 * Math.pow(2, m / 12), i === 5 ? 0.5 : 0.11, 0.06, { dl: i * 0.1, hold: i === 5 })); A.tone(tr, 196, 0.9, 0.2, { dl: 0.5, hold: true }); },
    cube: () => A.tone(tr, 220 + Math.random() * 60, 0.05, 0.2, { f2: 110 })
  };
  A.SFX = S;
  A.sfx = n => { if (!A.ok()) return; const now = ac.currentTime; if (last[n] && now - last[n] < 0.03) return; last[n] = now; const f = S[n]; if (f) f(); };

  A.SCALES = { pmaj: [0, 2, 4, 7, 9], pmin: [0, 3, 5, 7, 10], maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], hicaz: [0, 1, 4, 5, 7, 8, 10] };
  A.SCALE_NAMES = { pmaj: 'Neşeli (pentatonik majör)', pmin: 'Gizemli (pentatonik minör)', maj: 'Majör', min: 'Minör', hicaz: 'Hicaz' };
  A.noteFreq = (song, row, base) => { const sc = A.SCALES[song.scale] || A.SCALES.pmaj, n = sc.length; const semi = sc[row % n] + 12 * Math.floor(row / n); return 440 * Math.pow(2, (base + (song.root || 0) + semi - 69) / 12); };
  A.playLead = (song, row, t, dur) => A.tone(song.wave || sq, A.noteFreq(song, row, 60), dur, song.wave === tr ? 0.2 : (song.wave === sw ? 0.05 : 0.055), { t, hold: true });
  A.playBass = (song, row, t, dur) => A.tone(tr, A.noteFreq(song, row, 48), dur, 0.24, { t, hold: true });
  A.playDrum = (bit, t) => { if (bit & 1) A.tone('sine', 150, 0.13, 0.5, { t, f2: 45 }); if (bit & 2) { A.noise(0.11, 0.13, { t, r: 1.3, r2: 0.6 }); A.tone(tr, 190, 0.07, 0.12, { t, f2: 120 }); } if (bit & 4) A.noise(0.03, 0.05, { t, r: 2.6 }); };
  let song = null, timer = null, step = 0, nextT = 0, ci = 0, lockPat = -1;
  function sched() {
    if (!song || !A.ok()) return;
    if (nextT < ac.currentTime - 0.25) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.14) {
      const sd = 60 / LK.clamp(song.bpm || 120, 40, 260) / 4; const chain = (song.chain && song.chain.length) ? song.chain : [0];
      const pi = lockPat >= 0 ? lockPat : chain[ci % chain.length]; const pat = song.pats[pi] || song.pats[0];
      if (pat) { const l = pat.l[step], b = pat.b[step], d = pat.d[step]; if (l >= 0) A.playLead(song, l, nextT, sd * (song.len || 1) * 0.95); if (b >= 0) A.playBass(song, b, nextT, sd * 1.9); if (d) A.playDrum(d, nextT); }
      A.mstep = { pat: pi, step, t: nextT }; nextT += sd; step++; if (step >= 32) { step = 0; ci++; }
    }
  }
  A.musicPlay = (s, lp = -1) => { A.musicStop(); if (!s || !s.pats || !s.pats.length) return; song = s; lockPat = lp; step = 0; ci = 0; nextT = (ac ? ac.currentTime : 0) + 0.06; timer = setInterval(sched, 25); sched(); };
  A.musicStop = () => { if (timer) clearInterval(timer); timer = null; song = null; A.mstep = null; };
  A.musicOn = () => !!song;
  A.blankPat = () => ({ l: new Int8Array(32).fill(-1), b: new Int8Array(32).fill(-1), d: new Uint8Array(32) });
  A.blankSong = () => ({ bpm: 120, root: 0, scale: 'pmaj', wave: 'square', len: 1, pats: [A.blankPat(), A.blankPat(), A.blankPat(), A.blankPat()], chain: [0] });
  /* '5-7-…' gibi metinden kalıp: lead/bas onaltılık satır, '-' sus; davul 0-7 bit maskesi */
  A.patFrom = (l, b, d) => { const p = A.blankPat(); for (let i = 0; i < 32; i++) { const a = l && l[i], c = b && b[i], e = d && d[i]; p.l[i] = (a && a !== '-') ? LK.clamp(parseInt(a, 16) || 0, 0, 11) : -1; p.b[i] = (c && c !== '-') ? LK.clamp(parseInt(c, 16) || 0, 0, 5) : -1; p.d[i] = e ? (parseInt(e, 10) & 7) : 0; } return p; };
  A.patStr = p => { let l = '', b = '', d = ''; for (let i = 0; i < 32; i++) { l += p.l[i] >= 0 ? p.l[i].toString(16) : '-'; b += p.b[i] >= 0 ? p.b[i].toString(16) : '-'; d += (p.d[i] & 7); } return [l, b, d]; };
  return A;
})();

/* ======================= GİRİŞ ======================= */
/* 0 sol, 1 sağ, 2 yukarı, 3 aşağı, 4 A, 5 B, 6 START, 7 SELECT */
LK.I = (() => {
  const src = { k: new Uint8Array(8), t: new Uint8Array(8), g: new Uint8Array(8) };
  const latch = new Uint8Array(8), cur = new Uint8Array(8), prev = new Uint8Array(8), hold = new Uint16Array(8);
  const I = { src };
  I.press = (s, i) => { src[s][i] = 1; latch[i] = 1; };
  I.release = (s, i) => { src[s][i] = 0; };
  function pad() {
    const g = src.g; g.fill(0);
    try { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of ps) { if (!p) continue; const b = p.buttons, ax = p.axes; const d = i => b[i] && b[i].pressed; if (d(14) || ax[0] < -0.5) g[0] = 1; if (d(15) || ax[0] > 0.5) g[1] = 1; if (d(12) || ax[1] < -0.5) g[2] = 1; if (d(13) || ax[1] > 0.5) g[3] = 1; if (d(0) || d(3)) g[4] = 1; if (d(1) || d(2)) g[5] = 1; if (d(9)) g[6] = 1; if (d(8)) g[7] = 1; } } catch (e) { }
  }
  I.frame = () => { if (typeof navigator !== 'undefined') pad(); for (let i = 0; i < 8; i++) { prev[i] = cur[i]; cur[i] = (src.k[i] | src.t[i] | src.g[i] | latch[i]) ? 1 : 0; latch[i] = 0; hold[i] = cur[i] ? hold[i] + 1 : 0; } };
  I.btn = i => cur[i] === 1;
  I.btnp = i => cur[i] === 1 && prev[i] === 0;
  I.btnr = i => cur[i] === 1 && (prev[i] === 0 || (hold[i] > 14 && hold[i] % 6 === 0));
  I.clear = () => { src.k.fill(0); src.t.fill(0); latch.fill(0); cur.fill(1); prev.fill(1); hold.fill(1); };
  I.force = arr => { for (let i = 0; i < 8; i++) { prev[i] = cur[i]; cur[i] = arr[i] ? 1 : 0; hold[i] = cur[i] ? hold[i] + 1 : 0; } };
  return I;
})();

/* ======================= KARTUŞ VERİSİ ======================= */
LK.buf2hex = b => { let s = ''; for (let i = 0; i < b.length; i++) s += (b[i] & 15).toString(16); return s; };
LK.hex2buf = (s, n) => { const b = new Uint8Array(n); s = String(s || ''); const m = Math.min(n, s.length); for (let i = 0; i < m; i++) { const v = parseInt(s[i], 16); b[i] = v >= 0 ? v : 0; } return b; };
LK.encTiles = t => { let s = ''; for (let i = 0; i < t.length; i++) s += LK.ALPH[t[i] & 63]; return s; };
LK.decTiles = (s, n) => { const t = new Uint8Array(n); s = String(s || ''); const m = Math.min(n, s.length); for (let i = 0; i < m; i++) { const v = LK.ALPH.indexOf(s[i]); t[i] = v >= 0 ? v : 0; } return t; };
LK.COVW = 64; LK.COVH = 48;

LK.rulesOf = cart => { const core = LK.cores[cart.core], R = {}; for (const r of core.rules) { let v = cart.rules ? cart.rules[r.k] : undefined; if (r.t === 'bool') v = v === undefined ? r.d : !!v; else { v = Number(v); if (!isFinite(v)) v = r.d; v = LK.clamp(v, r.min, r.max); } R[r.k] = v; } return R; };
LK.cleanLevelProps = (core, p) => { const o = {}; p = p || {}; for (const f of (core.lvProps || [])) { let v = p[f.k]; if (f.t === 'str') v = String(v == null ? f.d : v).slice(0, f.max || 16); else if (f.t === 'steps') { v = Array.isArray(v) ? v.slice(0, 12).map(n => LK.clamp(Math.floor(Number(n)) || 1, 1, f.max)) : f.d.slice(); if (!v.length) v = f.d.slice(); } else { v = Number(v); if (!isFinite(v)) v = f.d; v = LK.clamp(Math.round(v), f.min, f.max); } o[f.k] = v; } return o; };

/* çalışma zamanı kartuşu → saf JSON */
LK.packCart = c => ({
  lokum: 1, v: 1, id: c.id, core: c.core, title: c.title, author: c.author, shell: c.shell | 0, pal: c.pal.slice(0, 16),
  sheet: LK.buf2hex(c.sheet), cover: LK.buf2hex(c.cover), rules: Object.assign({}, c.rules),
  levels: c.levels.map(l => ({ w: l.w, h: l.h, t: LK.encTiles(l.t), p: Object.assign({}, l.p) })),
  music: { bpm: c.music.bpm, root: c.music.root, scale: c.music.scale, wave: c.music.wave, len: c.music.len, chain: c.music.chain.slice(), pats: c.music.pats.map(p => LK.A.patStr(p)) }
});
/* güvenilmeyen JSON → doğrulanmış çalışma zamanı kartuşu (kod çalıştırmaz, her alanı sınırlar) */
LK.unpackCart = o => {
  if (!o || typeof o !== 'object' || !LK.cores[o.core]) throw new Error('Bu bir LOKUM kartuşu değil');
  const core = LK.cores[o.core], str = (v, n, d) => (typeof v === 'string' ? v : d).replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
  const c = { v: 1, core: o.core, id: /^[a-z0-9_-]{3,40}$/i.test(o.id || '') ? o.id : LK.uid(), title: str(o.title, 20, 'ADSIZ') || 'ADSIZ', author: str(o.author, 14, ''), shell: LK.clamp(o.shell | 0, 0, 7) };
  c.pal = []; for (let i = 0; i < 16; i++) { const h = o.pal && o.pal[i]; c.pal.push(/^#[0-9a-f]{6}$/i.test(h || '') ? h.toLowerCase() : LK.PALS.lokum.c[i]); }
  c.sheet = LK.hex2buf(o.sheet, 128 * 64); c.cover = LK.hex2buf(o.cover, LK.COVW * LK.COVH);
  c.rules = {}; const rr = (o.rules && typeof o.rules === 'object') ? o.rules : {};
  for (const r of core.rules) if (r.k in rr) c.rules[r.k] = r.t === 'bool' ? !!rr[r.k] : Number(rr[r.k]);
  c.rules = LK.rulesOf(c);
  c.levels = []; const ls = Array.isArray(o.levels) ? o.levels.slice(0, 24) : [];
  for (const l of ls) { if (!l) continue; const h = 15, w = core.fixedW ? 20 : LK.clamp((Math.round((l.w | 0) / 20) * 20) || 20, 20, 240); const src = LK.decTiles(l.t, (l.w | 0) * 15); const t = new Uint8Array(w * h); const lw = l.w | 0; for (let y = 0; y < h; y++) for (let x = 0; x < Math.min(w, lw); x++) { const id = src[y * lw + x]; t[y * w + x] = core.defById[id] ? id : 0; } c.levels.push({ w, h, t, p: LK.cleanLevelProps(core, l.p) }); }
  if (!c.levels.length) c.levels.push(core.blankLevel());
  const m = (o.music && typeof o.music === 'object') ? o.music : {}; const A = LK.A;
  c.music = { bpm: LK.clamp(Number(m.bpm) || 120, 60, 220), root: LK.clamp(m.root | 0, 0, 11), scale: A.SCALES[m.scale] ? m.scale : 'pmaj', wave: ['square', 'triangle', 'sawtooth'].includes(m.wave) ? m.wave : 'square', len: LK.clamp(m.len | 0 || 1, 1, 4), chain: (Array.isArray(m.chain) ? m.chain : [0]).slice(0, 8).map(n => LK.clamp(n | 0, 0, 3)), pats: [] };
  for (let i = 0; i < 4; i++) { const p = Array.isArray(m.pats) && Array.isArray(m.pats[i]) ? m.pats[i] : []; c.music.pats.push(A.patFrom(String(p[0] || ''), String(p[1] || ''), String(p[2] || ''))); }
  if (!c.music.chain.length) c.music.chain = [0];
  return c;
};
LK.cloneCart = c => LK.unpackCart(JSON.parse(JSON.stringify(LK.packCart(c))));
if (typeof module !== 'undefined') module.exports = LK;
