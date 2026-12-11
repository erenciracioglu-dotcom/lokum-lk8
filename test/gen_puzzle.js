// Sokoban bölüm üretici: çözülmüş durumdan geriye (çekerek) BFS, en uzak başlangıcı seçer
const T = {
  A: ["#######","#..x..#","#..x..#","#.#...#","#.....#","#######"],
  B: ["########","#......#","#.##.x.#","#...xx.#","#.#....#","#......#","########"],
  C: ["#########","#...#...#","#..x.x..#","##.....##","#..x.x..#","#...#...#","#########"],
  D: ["#########","#.......#","#.#.#.#.#","#..xxx..#","#.#.#.#.#","#.......#","#########"],
  E: ["##########","#........#","#..xx..#.#","#..xx....#","#.....#..#","#........#","##########"],
  F: ["#########","#...#...#","#.x...x.#","##.###.##","#.......#","#...x...#","#########"],
  H: ["##########","#..#.....#","#.x...#x.#","#....#...#","#.#....x.#","#........#","##########"],
  G: ["##########","#...##...#","#.x....x.#","#...##...#","#.x....x.#","#...##...#","##########"]
};
function gen(rows, pickFrac) {
  const h = rows.length, w = rows[0].length, free = [], targets = [];
  const idx = (x, y) => y * w + x, isF = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== '#';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] === 'x') targets.push(idx(x, y));
  targets.sort((a, b) => a - b);
  const key = (p, bs) => p + '|' + bs.join(',');
  const seen = new Map(); let fr = [];
  // başlangıç: kutular hedeflerde, oyuncu her boş hücrede
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isF(x, y) && !targets.includes(idx(x, y))) { const k = key(idx(x, y), targets); seen.set(k, 0); fr.push([idx(x, y), targets]); }
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let depth = 0, last = fr;
  while (fr.length) {
    depth++; const nf = [];
    for (const [p, bs] of fr) { const px = p % w, py = Math.floor(p / w);
      for (const [dx, dy] of D) { // ileri hamle d yönündeydi; geri: oyuncu p -> p-d, isteğe bağlı p+d'deki kutuyu p'ye çek
        const qx = px - dx, qy = py - dy; if (!isF(qx, qy)) continue; const q = idx(qx, qy); if (bs.includes(q)) continue;
        { const k = key(q, bs); if (!seen.has(k)) { seen.set(k, depth); nf.push([q, bs]); } }
        const bx = px + dx, by = py + dy; if (isF(bx, by)) { const b = idx(bx, by); const i = bs.indexOf(b); if (i >= 0) { const nb = bs.slice(); nb[i] = p; nb.sort((a, c) => a - c); const k = key(q, nb); if (!seen.has(k)) { seen.set(k, depth); nf.push([q, nb]); } } }
      } }
    if (nf.length) last = nf; fr = nf; if (seen.size > 3e6) break;
  }
  // hiçbir kutusu hedefte olmayan en derin durumlar
  let cands = []; for (const [k, d] of seen) { const [p, b] = k.split('|'); const bs = b.split(',').map(Number); if (bs.some(x => targets.includes(x))) continue; cands.push([d, +p, bs]); }
  cands.sort((a, b) => b[0] - a[0]); const pick = cands[Math.floor((cands.length - 1) * pickFrac * 0.02)] || cands[0]; if (!pick) return { depth: -1, max: -1, states: seen.size, rows: [] };
  const [d, p, bs] = pick; const out = rows.map(r => r.split(''));
  for (const b of bs) out[Math.floor(b / w)][b % w] = '$'; out[Math.floor(p / w)][p % w] = '@';
  return { depth: d, max: (cands[0]||[0])[0], states: seen.size, rows: out.map(r => r.join('')) };
}
for (const [n, f] of [['F', 0], ['H', 0]]) { const r = gen(T[n], f); console.log('// ' + n + ' derinlik ' + r.depth + ' (en çok ' + r.max + ', durum ' + r.states + ')'); console.log(JSON.stringify(r.rows) + ','); }
