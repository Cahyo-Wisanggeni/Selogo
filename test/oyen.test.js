// Oyen Mengamuk: meteran marah, jeda, istirahat, kesebelas kejadian, peluangnya, dan urutannya dengan kemenangan dan Ultimate.
const A = require('assert'), B = require('../engine.js'), U = B.ULTI, O = B.OYEN, D = B.DADU, W = B.TEMPO, BOT = require('../bot.js'), DEK = B.SUITS.flatMap(s => B.RANKS.map(r => r + s)), salin = s => JSON.parse(JSON.stringify(s));
const T4 = [['KS', '9H', '5C', '7D'], ['QH', '8S', '6C', '5D'], ['JC', '10H', '6S', '8D'], ['QD', '9S', '7H', '10C'], ['9C', '10D', '5S', '6H'], ['JS', '7C', '7S', '5H']];
function meja(x = {}) {
  const { n = 3, tangan = T4.slice(0, n), open = ['8H', 'KH', '3H', '4H'], atas = ['9D', '6D', '8C', 'JH'], rage = 0, punya = {}, energi = {}, dd, ...lain } = x, s = B.create({ mode: 41, sessions: 2, players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, seat: i })), jam: 1000, ...lain }), pakai = new Set([...tangan.flat(), ...open, ...atas]);
  Object.assign(s, { hands: salin(tangan), open: [...open], stock: [...DEK.filter(c => !pakai.has(c)), ...[...atas].reverse()], fresh: tangan.map(() => []), turn: 0, actor: 0, starter: 0, drawn: false, phase: 'draw', ctx: null, ev: [], log: [], last: false, results: [], session: 1 }); delete s.usai; s.oyen = { ...O.baru(), rage };
  if (s.dadu) { s.dadu = { ...s.dadu, efek: [], tahu: [], arah: 1, sudah: true, ulang: false, lagi: false, ...dd }; s.dadu.aktif = s.dadu.aktif.map(a => ({ ...a, j: 99 })); }
  if (s.ult) { s.ult = { energi: Object.fromEntries(s.players.map((p, i) => [p.id, energi[i] || 0])), punya: {}, bola: [{ id: '1.1', j: 'mata' }, { id: '1.2', j: 'takdir' }], penuh: [], minta: [], dapat: {}, ke: 0 }; for (const [i, j] of Object.entries(punya)) { s.ult.punya['p' + i] = { id: '9.' + i, j }; s.ult.energi['p' + i] = 150; } U.foto(s); } utuh(s); return s;
}
function utuh(s) { const all = [...s.stock, ...s.open, ...s.hands.flat()]; A.equal(all.length, 52); A.equal(new Set(all).size, 52); A.ok(B.valid(s), 'state tidak sah'); return s; }
const jalan = (s, ...as) => { for (const a of as) { const x = B.apply(s, { p: s.actor, ...a }); A.ok(x, `ditolak: ${JSON.stringify(a)} di ${s.phase} ${JSON.stringify(s.ctx)}`); utuh(x); s = x; } return s; }, stock = { t: 'stock' }, buang = c => ({ t: 'discard', c }), ada = (s, k) => s.ev.find(e => e.k === k), amuk = s => ada(s, 'amuk')?.e;
// Selesaikan giliran pemain 0 berulang kali, tiap kali dengan pengacak baru, sampai Oyen memilih kejadian yang diminta.
function sampai(k, x = {}, cek = () => true) { for (let i = 0; i < 6000; i++) { const s = meja({ rage: 100, ...x }); const t = jalan(s, stock, buang('9D')); if (amuk(t) === k && cek(t, s)) return { awal: s, s: t }; } A.fail('kejadian tidak pernah keluar: ' + k); }

/* ---------- meteran (12.1-12.3) ---------- */
{
  let s = meja(); A.equal(s.oyen.rage, 0); const usil = (s, p, kini, t = 'usil') => B.apply(s, { t, p, kini }); s = usil(s, 1, 2000); A.equal(s.oyen.rage, 20); A.equal(s.actor, 0, 'di luar giliran, permainan tidak terganggu'); A.equal(s.phase, 'draw'); A.equal(usil(s, 1, 21999), null, 'jeda 20 detik'); A.equal(usil(s, 1, 21999, 'elus'), null, 'jedanya bersama'); A.ok(usil(s, 2, 2100)); s = usil(s, 1, 22000, 'elus'); A.equal(s.oyen.rage, 10); s = usil(s, 0, 22001, 'elus'); A.equal(s.oyen.rage, 0); s = usil(s, 2, 22002, 'elus'); A.equal(s.oyen.rage, 0, 'tidak di bawah 0'); A.equal(usil(s, -1, 9e9), null, 'penonton'); A.equal(usil(s, 7, 9e9), null);
  s = usil(meja({ rage: 95 }), 1, 2000); A.equal(s.oyen.rage, 100); A.equal(usil(s, 2, 2000, 'elus'), null, 'sudah pasti mengamuk'); A.equal(s.phase, 'draw', 'ditunggu sampai gilirannya selesai');
  for (const [i, n] of [[7, 15], [0, 10], [1, 8], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5]]) A.equal(B.apply(meja(), { t: 'jahil', p: 1, i }).oyen.rage, n, 'barang ' + i);
}
{ // skill kartu +3, sekali per pemakaian
  let s = jalan(meja({ tangan: [['KS', '9H', '5C', '3D'], T4[1], T4[2]] }), stock, buang('3D')); A.equal(s.oyen.rage, 0); s = jalan(s, { t: 'target', to: 1 }, { t: 'pick', i: 0 }, { t: 'accept' }); A.equal(s.oyen.rage, 3); s = jalan(meja({ tangan: [['KS', '9H', '5C', '2D'], T4[1], T4[2]] }), stock, buang('2D')); A.equal(jalan(s, { t: 'take', c: 'KH' }).oyen.rage, 3); A.equal(jalan(s, { t: 'skip' }).oyen.rage, 0);
  s = jalan(meja({ tangan: [['AS', '9H', '5C', 'AD'], ['QH', '8S', '6C', '4D'], T4[2]] }), stock, { t: 'drop', c: 'AD' }, { t: 'target', to: 1 }); A.ok(ada(s, 'perisai')); A.equal(s.oyen.rage, 3, 'serangan dan tangkisannya satu aktivitas');
}

/* ---------- mengamuk (12.4) ---------- */
{
  const { s } = sampai('prank'); A.equal(s.oyen.rage, 0); A.equal(s.oyen.tidur, s.jam + W.tampil(s) + 15000); A.equal(s.actor, 1); A.equal(s.phase, 'draw'); A.equal(B.apply(s, { t: 'usil', p: 1, kini: s.oyen.tidur - 1 }), null, 'sedang tidur'); A.equal(B.apply(s, { t: 'jahil', p: 1, i: 7, kini: s.oyen.tidur - 1 }), null); A.equal(B.apply(s, { t: 'usil', p: 1, kini: s.oyen.tidur }).oyen.rage, 20);
  const tenang = jalan(meja({ rage: 99 }), stock, buang('9D')); A.equal(amuk(tenang), undefined);
}

/* ---------- tujuh kejadian biasa (13) ---------- */
{
  let { s, awal } = sampai('cakar'); A.deepEqual([...s.open].sort(), [...awal.open, '9D'].sort()); A.notDeepEqual(s.open, [...awal.open, '9D']); A.deepEqual(s.hands.map(h => [...h].sort()), awal.hands.map(h => [...h].sort()));
  s = sampai('ekor').s; A.equal(s.oyen.arah, -1); A.equal(s.actor, 2, 'arah berbalik tanpa Mode Dadu'); s = jalan(s, stock, buang(s.stock.at(-1))); if (['two', 'target'].includes(s.phase)) s = jalan(s, { t: 'skip' }); A.equal(s.actor, 1); s = sampai('ekor', { dadu: 2 }).s; A.equal(s.dadu.arah, -1); A.equal(s.actor, 2);
  for (let i = 0; i < 300; i++) { const x = meja({ n: 2, rage: 100 }); A.notEqual(amuk(jalan(x, stock, buang('9D'))), 'ekor', 'berdua tidak ada gunanya'); }
}
const putar = s => { // satu giliran lewat, tanpa skill
  let x = s; const p = s.turn; for (let i = 0; i < 12 && x.turn === p && x.actor === p; i++) { const a = { draw: stock, rezeki: { t: 'rezeki', c: x.ctx?.dua?.[1] }, discard: buang(x.hands[p].find(c => !['2', '3', 'A'].includes(B.rank(c)))), two: { t: 'skip' }, target: { t: 'skip' }, ace: { t: 'drop', c: x.hands[p].find(B.isAce) } }[x.phase]; if (x.phase === 'target' && x.ctx.k === 'A') { x = B.pass(x); break; } x = jalan(x, a); } return x;
};
{ // Kartu Kebongkar: terlihat semua orang selama satu putaran, termasuk kartu teratas yang baru
  let { s } = sampai('bongkar'); for (let i = 0; i < 3; i++) { for (const me of [0, 1, 2, -1]) { const v = B.view(s, me); A.equal(v.stock.at(-1), s.stock.at(-1)); A.ok(v.stock.slice(0, -1).every(c => c === '')); } s = putar(s); } A.ok(!O.efek(s, 'bongkar') || s.phase !== 'draw'); if (s.phase === 'draw') A.equal(B.view(s, 0).stock.at(-1), '');
}
{ // Zoomies: 5 detik, lalu kembali ke pengaturan semula, termasuk Mati
  for (const timer of [0, 20]) { let { s } = sampai('zoom', { timer }); A.equal(s.timer, timer); for (let i = 0; i < 3; i++) { A.equal(B.waktu(s), 5); if (!i) A.equal(BOT.batas(null, s, 0, 1000), 6000 + W.tampil(s)); s = putar(s); } if (s.phase === 'draw' && !amuk(s)) A.equal(B.waktu(s), timer); }
}
{ // Rezeki Oyen
  let { s } = sampai('rezeki'); const dua = s.stock.slice(-2).reverse(), n = s.stock.length; s = jalan(s, stock); A.equal(s.phase, 'rezeki'); A.deepEqual(s.ctx.dua, dua); A.deepEqual(B.view(s, 1).ctx.dua, dua); for (const me of [0, 2, -1]) A.equal(B.view(s, me).ctx.dua, undefined, 'hanya yang mengambil yang melihat'); A.equal(B.apply(s, { p: 1, t: 'rezeki', c: 'KS' }), null); const t = jalan(s, { t: 'rezeki', c: dua[1] }); A.ok(t.hands[1].includes(dua[1])); A.equal(t.stock.at(-1), dua[0], 'yang tidak dipilih tetap di atas'); A.equal(t.stock.length, n - 1); A.ok(B.pass(s, true).open.length);
  const sisa = salin(s); sisa.phase = 'draw'; sisa.ctx = null; sisa.open.unshift(...sisa.stock.splice(0, sisa.stock.length - 1)); A.notEqual(jalan(sisa, stock).phase, 'rezeki', 'tinggal satu: langsung diambil');
}
{ // Prank: tidak mengubah apa pun
  const { s, awal } = sampai('prank', { ulti: true, energi: { 1: 30 } }); A.deepEqual(s.hands.map(h => [...h].sort()), awal.hands.map(h => [...h].sort())); A.deepEqual(s.open, [...awal.open, '9D']); A.equal(U.energi(s, 1), 30); A.deepEqual(s.oyen.efek, {}); A.equal(s.oyen.arah, 1);
}
{ // Bisikan: hanya untuk satu orang, tanpa logo dan jumlah
  const tangan = [T4[0], ['AH', '8S', '6C', '5D'], ['JC', 'AS', '6S', '8D'], T4[3]]; let banyak = 0;
  for (const orang of [0, 1, 2, 3]) { const { s } = sampai('bisik', { n: 4, tangan }, t => ada(t, 'bisik').p === orang), e = ada(s, 'bisik'); A.deepEqual(e.as, [1, 2].filter(i => i !== orang)); A.ok(!JSON.stringify(e).match(/A[SHCD]/)); for (const me of [0, 1, 2, 3, -1]) { const v = B.view(s, me); A.equal(v.ev.some(x => x.k === 'bisik'), me === orang); A.equal(v.log.some(x => x.k === 'bisik'), me === orang); A.equal(!!v.oyen.pesan, me === orang); A.equal(v.ev.find(x => x.k === 'amuk').p, orang, 'semua orang melihat siapa yang dibisiki'); A.ok(!('as' in v.ev.find(x => x.k === 'amuk'))); } banyak++; } A.equal(banyak, 4);
  const { s } = sampai('bisik'); A.deepEqual(ada(s, 'bisik').as, []);
}

/* ---------- empat kejadian Full Chaos (14) ---------- */
{
  for (let i = 0; i < 1500; i++) { const s = jalan(meja({ rage: 100, ulti: i % 2 > 0 }), stock, buang('9D')); A.ok(O.BIASA.includes(amuk(s)), 'Full Chaos mati: hanya tujuh kejadian'); }
  let { s, awal } = sampai('klepto', { chaos: true }); const e = ada(s, 'amuk'); A.notEqual(e.p, e.q); s.hands.forEach((h, i) => { A.equal(h.length, 4); A.equal(h.filter(c => !awal.hands[i].includes(c)).length, i === e.p || i === e.q ? 1 : 0); }); A.ok(s.hands[e.p].some(c => awal.hands[e.q].includes(c)));
  for (const dd of [{ arah: 1 }, { arah: -1 }]) { const x = sampai('tornado', { chaos: true, n: 5, dadu: 2, dd }); x.s.hands.forEach((h, i) => { const dari = (i - dd.arah + 5) % 5; A.equal(h.length, 4); A.equal(h.filter(c => x.awal.hands[dari].includes(c)).length, 1); A.equal(h.filter(c => x.awal.hands[i].includes(c)).length, 3); }); A.equal(ada(x.s, 'amuk').arah, dd.arah); }
  ({ s, awal } = sampai('kasih', { chaos: true, ulti: true, energi: { 0: 100, 1: 100, 2: 100 } })); const p = ada(s, 'amuk').p; A.equal(U.energi(s, p), 150); ({ s } = sampai('kasih', { chaos: true, ulti: true, energi: { 1: 150, 2: 90 } }, t => ada(t, 'amuk').p === 2)); A.equal(s.phase, 'rebut', 'langsung masuk antrean perebutan'); A.deepEqual(s.ctx.ikut, ['p1', 'p2']); A.equal(s.ctx.buka, s.jam + W.tampil(s) + U.MASUK + U.MUNDUR);
  ({ s, awal } = sampai('reset', { chaos: true, ulti: true, punya: { 1: 'mata' }, energi: { 2: 40 } }, t => t.phase === 'draw')); A.deepEqual(s.hands.map(h => h.length), [4, 4, 4]); A.deepEqual(s.hands.flat().sort(), awal.hands.flat().sort(), 'tidak tercampur tumpukan'); A.notDeepEqual(s.hands, awal.hands); A.equal(U.simpan(s, 1).j, 'mata'); A.equal(U.energi(s, 2), 40);
  ({ s } = sampai('reset', { chaos: true, dadu: 2, dd: { efek: [{ k: 'kuncidiri', p: 1, c: 'QH', s: 1 }], tahu: [{ oleh: 0, p: 1, c: 'QH' }] } })); A.deepEqual(s.dadu.tahu, []); A.ok(!s.dadu.efek.some(e => e.c)); for (let i = 0; i < 12; i++) { const x = sampai('klepto', { chaos: true, dadu: 2, dd: { efek: [{ k: 'kuncidiri', p: 1, c: 'QH', s: 1 }] } }, t => [ada(t, 'amuk').p, ada(t, 'amuk').q].includes(1) || i > 0).s; A.ok(x.hands[1].includes('QH'), 'kartu yang dikunci aman dari Oyen'); }
  ({ s } = sampai('klepto', { chaos: true, tangan: [['AS', '9H', '5C', '7D'], ['AH', '8S', '6C', '5D'], T4[2]] }, t => t.phase === 'ace')); A.equal(s.hands[s.actor].filter(B.isAce).length, 2, 'dua As dari Oyen tetap menjalankan pasifnya'); const q = s.actor; s = jalan(s, { t: 'drop', c: s.hands[q].find(B.isAce) }, { t: 'target', to: (q + 1) % 3 }, { t: 'ignore' }); A.ok(s.phase === 'draw' ? s.actor === 1 : ['ace', 'end'].includes(s.phase), 'lalu giliran berikutnya');
}

/* ---------- peluang (15) ---------- */
{
  const N = 24000, hitung = (x, k) => { const s = meja({ rage: 100, ...x }), o = {}; s.turn = 0; for (let i = 0; i < N; i++) { const e = O.undi(s); o[e] = (o[e] || 0) + 100 / N; } return o; }, dekat = (a, b, e = 1.1) => A.ok(Math.abs((a || 0) - b) < e, `${a} seharusnya ${b}`), tulis = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}%`).join(', ');
  let o = hitung({}); O.BIASA.forEach(k => dekat(o[k], 100 / 7)); A.equal(Object.keys(o).length, 7); console.log('  Full Chaos mati:', tulis(o)); o = hitung({ chaos: true, ulti: true }); O.BIASA.forEach(k => dekat(o[k], 60 / 7)); dekat(o.klepto, 15); dekat(o.tornado, 12); dekat(o.kasih, 10); dekat(o.reset, 3); console.log('  Full Chaos + Ultimate:', tulis(o)); o = hitung({ chaos: true }); dekat(o.klepto, 20); dekat(o.tornado, 17); dekat(o.reset, 3); A.equal(o.kasih, undefined); console.log('  Full Chaos tanpa Ultimate:', tulis(o)); o = hitung({ chaos: true, ulti: true, energi: { 0: 150, 1: 150, 2: 150 } }); A.equal(o.kasih, undefined, 'semua sudah penuh'); o = hitung({ n: 2 }); A.equal(o.ekor, undefined); O.BIASA.filter(k => k !== 'ekor').forEach(k => dekat(o[k], 100 / 6));
}

/* ---------- menang karena Oyen (17.1, 17.2) dan urutannya (16) ---------- */
{
  let s = jalan(meja({ rage: 100, tangan: [['AS', 'KS', 'QS', '5C'], ['QH', '8S', '6C', '5D'], T4[2]], atas: ['JS', '6D'] }), stock, buang('5C')); A.equal(s.phase, 'end'); A.equal(amuk(s), undefined, 'menang lebih dulu, amukannya batal');
  const dekat = [['AS', 'KS', 'QS', 'JH'], ['AH', 'KH', 'QH', 'JS'], ['9C', '8D', '6S', '5C']], x = { chaos: true, tangan: dekat, open: ['8H'], atas: ['9D', '6D'] }, dua = t => t.ev.some(e => (e.k === 'win' || e.k === 'juara') && e.j); ({ s } = sampai('klepto', x, dua)); A.equal(s.phase, 'end'); let r = s.results[0]; A.deepEqual(r.ranks.slice(0, 2), [1, 1]); A.deepEqual(r.totals.slice(0, 2), [41, 41]); A.equal(r.win, 0, 'yang lebih dulu dalam urutan giliran membuka ronde berikutnya'); A.equal(s.starter, 0); A.deepEqual(ada(s, 'win').j, [0, 1]); const b = B.board(s); A.equal(b.filter(y => y.wins === 1).length, 2); A.deepEqual(b.slice(0, 2).map(y => y.place), [1, 1]);
  ({ s } = sampai('klepto', { ...x, ulti: true, punya: { 2: 'putar' } }, dua)); A.equal(s.phase, 'menang'); A.deepEqual(s.ctx.juara, ['p0', 'p1']); s = B.apply(s, { t: 'putar', p: 2 }); utuh(s); A.deepEqual(s.hands.map(h => [...h].sort()), dekat.map(h => [...h].sort()), 'kembali ke sebelum Oyen mengamuk'); A.equal(s.open.at(-1), '9D', 'giliran sebelumnya tidak diulang'); A.equal(amuk(s), undefined, 'tidak langsung terulang'); A.equal(s.oyen.rage, 0, 'Oyen sedang tidur, jadi Ultimate pun tidak menambah marahnya'); A.equal(U.energi(s, 0), 25); A.equal(s.actor, 2, 'giliran P1 dilewati, giliran P0 nanti'); A.deepEqual(s.lewat, ['p0']);
}
console.log('Oyen OK');
