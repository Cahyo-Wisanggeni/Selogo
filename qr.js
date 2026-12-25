// Pembuat kode QR kecil (mode byte, koreksi L, versi 1 sampai 5: cukup untuk alamat sampai 106 huruf). Hasilnya SVG.
(function (root) {
  const SPEC = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]]; // [kata data, kata koreksi] per versi
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  function ecc(data, n) { // Reed-Solomon
    let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((v, k) => { h[k] ^= v; h[k + 1] ^= mul(v, EXP[i]); }); g = h; }
    const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((v, k) => { r[i + k] ^= mul(v, f); }); } return r.slice(-n);
  }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + (x / 3 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  function matrix(text) {
    const bytes = [...new TextEncoder().encode(text)], v = SPEC.findIndex(([d]) => bytes.length <= d - 2) + 1; if (!v) return null;
    const [nd, ne] = SPEC[v - 1], size = 17 + 4 * v; let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map(b => b.toString(2).padStart(8, '0')).join('') + '0000'; bits = bits.slice(0, nd * 8); bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
    const data = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let i = 0; data.length < nd; i++) data.push(i % 2 ? 17 : 236);
    const all = [...data, ...ecc(data, ne)].map(b => b.toString(2).padStart(8, '0')).join('');
    const M = Array.from({ length: size }, () => Array(size).fill(null)), put = (x, y, b) => { if (x >= 0 && y >= 0 && x < size && y < size) M[y][x] = b ? 1 : 0; };
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, r !== 2 && r !== 4); }
    for (let i = 8; i < size - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
    if (v > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(size - 7 + x, size - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    const info = (m, mask) => { let d = 1 << 3 | mask, r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 1335; const f = (d << 10 | r) ^ 21522, bit = i => f >> i & 1, set = (x, y, b) => { m[y][x] = b; };
      for (let i = 0; i < 6; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, 1); };
    info(M, 0); // pesan tempat
    const path = []; for (let r = size - 1; r > 0; r -= 2) { if (r === 6) r = 5; for (let k = 0; k < size; k++) { const y = ((r + 1) & 2) === 0 ? size - 1 - k : k; for (const x of [r, r - 1]) if (M[y][x] === null) path.push([x, y]); } }
    const cost = m => { // empat aturan penalti baku
      let p = 0, dark = 0; const line = a => { let run = 1; for (let i = 1; i <= size; i++) { if (a[i] === a[i - 1]) run++; else { if (run > 4) p += run - 2; run = 1; } } const s = a.join(''); for (const t of ['10111010000', '00001011101']) for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + 1)) p += 40; };
      for (let i = 0; i < size; i++) { line(m[i]); line(m.map(r => r[i])); for (let j = 0; j < size; j++) { dark += m[i][j]; if (i && j && m[i][j] === m[i - 1][j] && m[i][j] === m[i][j - 1] && m[i][j] === m[i - 1][j - 1]) p += 3; } }
      return p + Math.floor(Math.abs(dark * 20 / size / size - 10)) * 10;
    };
    let best = null; for (let k = 0; k < 8; k++) { const m = M.map(r => [...r]); path.forEach(([x, y], i) => { m[y][x] = +(all[i] || 0) ^ (MASK[k](x, y) ? 0 : 1); }); info(m, k); const c = cost(m); if (!best || c < best.c) best = { c, m }; }
    return best.m;
  }
  function svg(text) {
    const m = matrix(text); if (!m) return ''; const n = m.length + 6; let d = ''; m.forEach((r, y) => r.forEach((b, x) => { if (b) d += `M${x + 3} ${y + 3}h1v1h-1z`; }));
    return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Kode QR undangan" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#2a1410"/></svg>`;
  }
  const api = { matrix, svg }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.BK = root.BK || {}).qr = api;
})(typeof self !== 'undefined' ? self : globalThis);
