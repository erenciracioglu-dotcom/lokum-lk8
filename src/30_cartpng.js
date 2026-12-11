/* Kartuş görseli + oyunun PNG içine gömülmesi (özel 'loKm' parçası; kod değil, yalnızca veri) */
(() => {
  const V = LK.V;
  LK.SHELLS = ['#ff9ed1', '#7fe0c4', '#ffd76e', '#b9a9d6', '#6aa9f0', '#f3ead8', '#5b4f78', '#ff6b8b'];
  LK.SHELL_NAMES = ['Lokum pembesi', 'Nane', 'Limon', 'Lavanta', 'Gök mavisi', 'Krem', 'Gece moru', 'Gül'];
  LK.LABELS = {}; LK.LABEL_COVER = {}; // id -> Image / özgün piksel kapak (fabrika kartuşlarının tam renkli kapağı)
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)); return 'rgb(' + c.join(',') + ')'; };
  /* piksel yazı tipini herhangi bir 2B tuvale çizer */
  LK.pxText = (ctx, s, x, y, sc, color) => {
    s = LK.up(s); ctx.fillStyle = color; const G = V.GLYPHS, T = V.TR;
    for (const ch of s) { let g = G[ch], acc = null, ced = 0; if (!g) { const t = T[ch]; if (t) { g = G[t[0]]; acc = t[1]; ced = t[2]; } } if (g) { for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g.charCodeAt(r * 3 + q) === 49) ctx.fillRect(x + q * sc, y + r * sc, sc, sc); if (acc) for (let q = 0; q < 3; q++) if (acc.charCodeAt(q) === 49) ctx.fillRect(x + q * sc, y - 2 * sc, sc, sc); if (ced) ctx.fillRect(x + sc, y + 5 * sc, sc, sc); } x += 4 * sc; }
  };
  LK.pxTextC = (ctx, s, cx, y, sc, color) => LK.pxText(ctx, s, Math.round(cx - V.tw(s, sc) / 2), y, sc, color);
  /* yazıyı kendi tuvaline basar (arayüz başlıkları için) */
  LK.pxLabel = (cv, s, sc, color, shadow) => { const w = V.tw(s, sc) + (shadow ? sc : 0), h = 8 * sc + (shadow ? sc : 0); cv.width = w; cv.height = h; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.clearRect(0, 0, w, h); if (shadow) LK.pxText(c, s, sc, 3 * sc, sc, shadow); LK.pxText(c, s, 0, 2 * sc, sc, color); return cv; };
  /* indeksli tampon → 1x tuval (renk 0 istenirse saydam) */
  LK.bufCanvas = (buf, w, h, pal, clear0, cv) => { cv = cv || document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), im = c.createImageData(w, h), u = new Uint32Array(im.data.buffer); const lut = pal.map(hx => { const n = parseInt(hx.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255); }); for (let i = 0; i < w * h; i++) { const v = buf[i]; u[i] = (clear0 && !v) ? 0 : lut[v]; } c.putImageData(im, 0, 0); return cv; };

  /* 420x480 taban ölçüsünde kartuş çizer */
  LK.drawCart = (ctx, cart, k = 1) => {
    const col = LK.SHELLS[cart.shell | 0] || LK.SHELLS[0], dk = shade(col, -0.22), dk2 = shade(col, -0.4), lt = shade(col, 0.35), core = LK.cores[cart.core];
    ctx.save(); ctx.scale(k, k); ctx.imageSmoothingEnabled = false;
    const body = () => { ctx.beginPath(); ctx.moveTo(44, 8); ctx.lineTo(392, 8); ctx.quadraticCurveTo(410, 8, 410, 26); ctx.lineTo(410, 452); ctx.quadraticCurveTo(410, 468, 394, 468); ctx.lineTo(26, 468); ctx.quadraticCurveTo(10, 468, 10, 452); ctx.lineTo(10, 42); ctx.closePath(); };
    ctx.fillStyle = dk2; ctx.save(); ctx.translate(0, 6); body(); ctx.fill(); ctx.restore();
    body(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = dk; ctx.stroke();
    ctx.save(); body(); ctx.clip(); ctx.fillStyle = lt; ctx.fillRect(10, 8, 400, 5); ctx.fillRect(10, 8, 5, 460); ctx.fillStyle = dk; ctx.fillRect(405, 8, 5, 460); ctx.fillRect(10, 462, 400, 6); ctx.restore();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = dk; ctx.fillRect(70, 20 + i * 10, 280, 4); ctx.fillStyle = lt; ctx.fillRect(70, 24 + i * 10, 280, 2); }
    ctx.fillStyle = dk; rr(ctx, 36, 64, 348, 334, 12); ctx.fill();
    ctx.fillStyle = '#fbf3e2'; rr(ctx, 42, 70, 336, 322, 7); ctx.fill();
    const lab = LK.LABELS[cart.id], oc = LK.LABEL_COVER[cart.id]; let useLab = !!(lab && lab.complete && lab.naturalWidth);
    if (useLab && oc) for (let i = 0; i < oc.length; i++) if (oc[i] !== cart.cover[i]) { useLab = false; break; } // kapağı elle değiştirdiysen seninki görünür
    if (useLab) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(lab, 50, 78, 320, 240); ctx.imageSmoothingEnabled = false; }
    else ctx.drawImage(LK.bufCanvas(cart.cover, LK.COVW, LK.COVH, cart.pal, false), 50, 78, 320, 240);
    ['#ff6b8b', '#ffd76e', '#54d1c9', '#4b8fe2'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(50 + i * 80, 320, 80, 5); });
    const t = cart.title || 'ADSIZ', ts = t.length > 16 ? 3 : 4; LK.pxTextC(ctx, t, 210, 338 + (ts === 3 ? 2 : 0), ts, '#2a1f3d');
    const sub = core.name + (cart.author ? ' • ' + cart.author : ''); LK.pxTextC(ctx, sub, 210, 371, 2, '#8a5a44');
    LK.pxTextC(ctx, 'LOKUM', 210, 411, 5, dk); LK.pxTextC(ctx, 'LOKUM', 210 - 2, 411 - 2, 5, lt);
    LK.pxTextC(ctx, 'LK-8 OYUN KARTUŞU', 210, 446, 2, dk);
    ctx.fillStyle = '#2a1f3d'; ctx.fillRect(80, 468, 260, 10); ctx.fillStyle = '#e2b644'; for (let x = 88; x < 334; x += 14) ctx.fillRect(x, 469, 8, 9);
    ctx.restore();
  };
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
  LK.cartCanvas = (cart, k, cv) => { cv = cv || document.createElement('canvas'); cv.width = Math.round(420 * k); cv.height = Math.round(480 * k); const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); LK.drawCart(c, cart, k); return cv; };

  /* ---- PNG parçaları ---- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b, s, e) => { let c = 0xffffffff; for (let i = s; i < e; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const SIG = [137, 80, 78, 71, 13, 10, 26, 10], TYPE = 'loKm', MAGIC = 'LOKUM1';
  const isPng = b => b.length > 20 && SIG.every((v, i) => b[i] === v);
  LK.pngInject = (png, data) => {
    if (!isPng(png)) throw new Error('PNG değil'); let p = 8, iend = -1; const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
    while (p + 8 <= png.length) { const len = dv.getUint32(p), ty = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]); if (ty === 'IEND') { iend = p; break; } p += 12 + len; }
    if (iend < 0) throw new Error('PNG sonu bulunamadı');
    const ch = new Uint8Array(12 + data.length), cd = new DataView(ch.buffer); cd.setUint32(0, data.length); for (let i = 0; i < 4; i++) ch[4 + i] = TYPE.charCodeAt(i); ch.set(data, 8); cd.setUint32(8 + data.length, crc32(ch, 4, 8 + data.length));
    const out = new Uint8Array(png.length + ch.length); out.set(png.subarray(0, iend), 0); out.set(ch, iend); out.set(png.subarray(iend), iend + ch.length); return out;
  };
  LK.pngExtract = png => {
    if (!isPng(png)) return null; let p = 8; const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
    while (p + 12 <= png.length) { const len = dv.getUint32(p), ty = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]); if (p + 12 + len > png.length) break; if (ty === TYPE) { if (crc32(png, p + 4, p + 8 + len) !== dv.getUint32(p + 8 + len)) throw new Error('Kartuş verisi bozulmuş'); return png.subarray(p + 8, p + 8 + len); } if (ty === 'IEND') break; p += 12 + len; }
    return null;
  };
  LK.cartToPng = cart => new Promise((res, rej) => {
    try { const cv = LK.cartCanvas(cart, 2); cv.toBlob(async blob => { try { if (!blob) throw new Error('Görsel üretilemedi'); const png = new Uint8Array(await blob.arrayBuffer()); const json = new TextEncoder().encode(MAGIC + JSON.stringify(LK.packCart(cart))); res(new Blob([LK.pngInject(png, json)], { type: 'image/png' })); } catch (e) { rej(e); } }, 'image/png'); } catch (e) { rej(e); }
  });
  LK.pngToCart = buf => {
    const b = new Uint8Array(buf); if (!isPng(b)) throw new Error('Bu dosya PNG değil. Kartuş görselini "dosya/belge" olarak gönderdiğinden emin ol.');
    const d = LK.pngExtract(b); if (!d) throw new Error('Bu PNG içinde oyun yok. Mesajlaşma uygulaması resmi sıkıştırmış olabilir; "belge" olarak gönderilmesini iste.');
    const s = new TextDecoder().decode(d); if (s.slice(0, MAGIC.length) !== MAGIC) throw new Error('Tanınmayan kartuş sürümü'); if (s.length > 600000) throw new Error('Kartuş çok büyük');
    return LK.unpackCart(JSON.parse(s.slice(MAGIC.length)));
  };
  LK.fileName = cart => 'LOKUM-' + (LK.up(cart.title || 'ADSIZ').replace(/Ç/g, 'C').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ö/g, 'O').replace(/Ü/g, 'U').replace(/İ/g, 'I').replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'KARTUS') + '.png';
})();
