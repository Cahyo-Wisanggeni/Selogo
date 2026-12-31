// Seberapa besar pengaruh tiap kartu dadu ke peluang menang pemakainya?
// Dari keadaan acak yang sama, permainan diteruskan dua kali: ditawari kartunya (bot memutuskan), dan tidak ditawari sama sekali.
// node test/balance-dadu.js [ulangan per kartu] [kunci,kunci]   `npm run balance:dadu` menjalankan semuanya bersamaan.
const B = require('../engine.js'), O = require('../bot.js'), D = B.DADU, { fork } = require('child_process');
const salin = s => JSON.parse(JSON.stringify(s)), acak = n => Math.floor(Math.random() * n);
const langkah = (s, t) => { if (s.ult) { const e = O.antre(s)[0]; if (e && (e.t === 'klaim' || B.ULTI.PANGGUNG.includes(s.phase))) return O.laksana(s, e, Math.max(s.jam, e.at)); } const a = O.langkah(B.view(s, s.actor), s.actor, t); return B.apply(s, { ...a, p: s.actor }); };
function mulai(k, mode) { // giliran acak di tengah permainan, saat kartu k memang bisa dipakai
  for (;;) {
    const n = 2 + acak(5); if (n < 3 && D.BERTIGA.includes(k)) continue;
    let s = B.create({ mode, sessions: 1, dadu: 2, ulti: !!D.ENERGI[k], players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, seat: i, bot: 2 })) }); const target = acak(Math.floor(28 / 1)); if (k === 'kocoktangan' || k === 'tiru') { /* keadaannya sama saja */ }
    for (let i = 0, g = 0; s.phase !== 'over' && g < 900; g++) { if (s.phase === 'draw' && !s.drawn && s.dadu.sudah && i++ >= target && D.bisa(s, s.actor, k)) return s; s = langkah(s, 2); }
  }
}
function habis(s, me) { s.rng = Array.from({ length: 4 }, () => acak(4294967296)); for (let g = 0; s.phase !== 'over'; g++) { if (g > 4000) throw Error('macet'); s = langkah(s, 2); } return s.results[0].win === me ? 1 : 0; }
function ukur(k, N, mode) {
  let a = 0, b = 0, a2 = 0, pakai = 0; for (let i = 0; i < N; i++) {
    const s = mulai(k, mode), me = s.actor; let t = salin(s); t.phase = 'dadu'; t.ctx = { k: 'D', id: k }; t.rng = Array.from({ length: 4 }, () => acak(4294967296)); const u = O.langkah(B.view(t, me), me, 2); if (u.t === 'pakai') pakai++;
    t = B.apply(t, { ...u, p: me }); const x = habis(t, me), y = habis(salin(s), me); a += x; b += y; a2 += (x - y) ** 2;
  }
  return { k, pakai: pakai / N, beda: (a - b) / N, galat: Math.sqrt(a2 / N) / Math.sqrt(N), dasar: b / N };
}
if (process.send) process.on('message', ({ k, N, mode }) => process.send(ukur(k, N, mode)));
else {
  const N = +process.argv[2] || 3000, kunci = process.argv[3] ? process.argv[3].split(',') : D.KUNCI, mode = +process.argv[4] || 41, antre = kunci.slice(), hasil = [];
  for (let i = 0; i < 4; i++) { const c = fork(__filename), beri = () => (antre.length ? c.send({ k: antre.shift(), N, mode }) : c.kill()); c.on('message', h => { hasil.push(h); if (hasil.length === kunci.length) tulis(); beri(); }); beri(); }
  function tulis() { hasil.sort((a, b) => b.beda - a.beda); for (const h of hasil) console.log(`${D.KARTU[h.k].kuat ? 'kuat  ' : 'ringan'} ${D.KARTU[h.k].nama.padEnd(16)} ${(h.beda * 100).toFixed(1).padStart(5)} poin ±${(h.galat * 100).toFixed(1)}  dipakai ${(h.pakai * 100).toFixed(0)}%`); }
}
