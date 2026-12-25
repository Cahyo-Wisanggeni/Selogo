// Keadilan kocokan: posisi tiap kartu dan siapa yang diundi jalan duluan harus merata (chi-square).
const B = require('../engine.js'); const A = require('assert');
const N = 13000, at = new Map(), first = [0, 0, 0, 0];
const ps = [0, 1, 2, 3].map(i => ({ id: i, name: 'P' + i, seat: i }));
for (let k = 0; k < N; k++) {
  const s = B.create({ mode: 41, sessions: 1, players: ps });
  first[s.log[0].p]++;
  const top = s.stock.at(-1); at.set(top, (at.get(top) || 0) + 1); // kartu teratas tumpukan tertutup
}
const chi = (xs, e) => xs.reduce((t, x) => t + (x - e) ** 2 / e, 0);
const c1 = chi(B.SUITS.flatMap(x => B.RANKS.map(r => at.get(r + x) || 0)), N / 52), c2 = chi(first, N / 4);
A.ok(c1 < 111, 'kocokan berat sebelah: ' + c1); A.ok(c2 < 28.5, 'undian berat sebelah: ' + c2); // gagal karena sial: sekitar 1 dari 300 ribu
console.log(`Kocokan OK (chi2 ${c1.toFixed(1)} dari 51 derajat bebas), undian OK (chi2 ${c2.toFixed(1)} dari 3)`);
