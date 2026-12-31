// Seberapa jauh Ultimate dan Oyen mengubah permainan? Bot melawan bot, satu sesi per permainan, dengan jam palsu yang memakai lama berpikir dan lama animasi yang sebenarnya.
// Bot tidak mengusili Oyen saat hanya ada bot, jadi beberapa baris diberi pemain iseng: ia mengusili Oyen tiap kali jedanya habis.
// node test/balance-ultimate.js [permainan per baris] [tingkat bot]   `npm run balance:ultimate`
const B = require('../engine.js'), O = require('../bot.js'), U = B.ULTI, { fork } = require('child_process');
function main(o, tingkat) { // satu permainan; hasilnya hitungan kejadian
  const n = o.n; let jam = 1000, s = B.create({ mode: o.mode, sessions: 1, dadu: o.dadu, ulti: o.ulti, chaos: o.chaos, jam, players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, seat: i, bot: tingkat })) });
  const h = { giliran: 0, klaim: 0, amuk: 0, lepas: 0, rebut: 0, juara: 0, usil: 0 }, pakai = {}; let gil = -1, lihat = null;
  for (let k = 0; s.phase !== 'over'; k++) {
    if (k > 9000) throw Error('macet di ' + s.phase);
    if (s.ev !== lihat) { lihat = s.ev; for (const e of s.ev) { if (e.k === 'klaim' || e.k === 'lepas' || e.k === 'amuk' || e.k === 'juara') h[e.k]++; else if (e.k === 'panggung' && e.rebut) h.rebut++; else if (e.k === 'ulti' || e.k === 'putar') (pakai[e.k === 'ulti' ? e.j : 'putar'] ??= []).push(s.players[e.p].id); } }
    if (s.phase === 'draw' && s.turn !== gil) h.giliran++; gil = s.phase === 'draw' ? s.turn : s.phase === 'end' ? -1 : gil;
    if (o.iseng && s.actor >= 0 && !U.PANGGUNG.includes(s.phase)) for (let p = 0; p < o.iseng; p++) { const u = B.apply(s, { t: 'usil', p, kini: jam }); if (u) { h.usil++; s = u; } }
    const a = U.PANGGUNG.includes(s.phase) || s.actor < 0 ? Infinity : s.jam + O.jeda(s), e = O.antre(s)[0]; let t;
    if (e && e.at <= a) { jam = Math.max(jam, e.at); t = O.laksana(s, e, jam); if (!t && a < Infinity) { jam = Math.max(jam, a); t = B.apply(s, { ...O.langkah(B.view(s, s.actor), s.actor, tingkat), p: s.actor, kini: jam }); } }
    else { jam = Math.max(jam, a); t = B.apply(s, { ...O.langkah(B.view(s, s.actor), s.actor, tingkat), p: s.actor, kini: jam }); }
    if (!t) throw Error('ditolak di ' + s.phase); s = t;
  }
  const r = s.results[0], J = (r.j || [r.win]).map(p => s.players[p].id); return { ...h, detik: (jam - 1000) / 1000, pas: r.why === 'target' ? 1 : 0, bareng: J.length > 1 ? 1 : 0, pakai, J };
}
function ukur({ o, N, tingkat }) {
  const T = {}, P = {}; for (let i = 0; i < N; i++) { const x = main(o, tingkat); for (const k in x) if (typeof x[k] === 'number') T[k] = (T[k] || 0) + x[k];
    for (const j in x.pakai) for (const id of x.pakai[j]) { const q = P[j] ??= { n: 0, m: 0 }; q.n++; if (x.J.includes(id)) q.m++; } }
  for (const k in T) T[k] /= N; return { o, T, P: Object.fromEntries(Object.entries(P).map(([j, q]) => [j, { per: q.n / N, menang: q.m / q.n }])) };
}
if (process.send) process.on('message', m => process.send(ukur(m)));
else {
  const N = +process.argv[2] || 600, tingkat = +process.argv[3] || 2, L = [];
  for (const mode of [41, 31]) for (const n of mode === 41 ? [2, 3, 4, 6] : [4]) for (const [ulti, chaos] of [[false, false], [true, false], [false, true], [true, true]]) L.push({ mode, n, ulti, chaos, dadu: 0, iseng: 0 }); for (const [ulti, chaos, dadu, iseng] of [[false, false, 2, 0], [true, true, 2, 0], [false, false, 0, 1], [false, true, 0, 1], [true, true, 0, 1], [true, true, 2, 1], [true, true, 0, 4]]) L.push({ mode: 41, n: 4, ulti, chaos, dadu, iseng });
  const hasil = Array(L.length); let maju = 0, usai = 0; const pc = x => Math.round(x * 100) + '%';
  const tulis = () => { for (const { o, T, P } of hasil) console.log(`${o.mode} ${o.n} orang${o.dadu ? ' dadu' : '     '} ${o.ulti ? 'Ultimate' : '-       '} ${o.chaos ? 'Chaos' : '-    '} ${o.iseng ? o.iseng + ' iseng' : '       '} | ${T.giliran.toFixed(1).padStart(5)} giliran ${(T.detik / 60).toFixed(1).padStart(5)} menit, pas ${pc(T.pas).padStart(4)}, amukan ${T.amuk.toFixed(2)}${o.ulti ? `, klaim ${T.klaim.toFixed(2)}, rush ${T.rebut.toFixed(2)}, lepas ${T.lepas.toFixed(2)} | ` + ['mata', 'takdir', 'minta', 'putar'].filter(j => P[j]).map(j => `${j} ${P[j].per.toFixed(2)}x menang ${pc(P[j].menang)}`).join(', ') : ''}${T.bareng ? `, menang bareng ${(T.bareng * 100).toFixed(1)}%` : ''}`); };
  for (let i = 0; i < 4; i++) { const c = fork(__filename), beri = () => (maju < L.length ? c.send({ o: L[c.ke = maju++], N, tingkat }) : c.kill()); c.on('message', h => { hasil[c.ke] = h; if (++usai === L.length) tulis(); beri(); }); beri(); }
}
