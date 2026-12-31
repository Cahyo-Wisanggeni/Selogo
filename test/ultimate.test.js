// Ultimate: energi, undian bola, klaim, perebutan, keempat kemampuan, Putar Balik Waktu, dan dua kartu dadu pencuri energi.
const A = require('assert'), B = require('../engine.js'), U = B.ULTI, D = B.DADU, W = B.TEMPO, BOT = require('../bot.js'), DEK = B.SUITS.flatMap(s => B.RANKS.map(r => r + s)), salin = s => JSON.parse(JSON.stringify(s));
const T4 = [['KS', '9H', '5C', '7D'], ['QH', '8S', '6C', '5D'], ['JC', '10H', '6S', '8D'], ['QD', '9S', '7H', '10C'], ['9C', '10D', '5S', '6H'], ['JS', '7C', '7S', '5H']]; // tidak ada As, 2, 3, atau 4
// Meja buatan: tangan ditentukan, giliran pemain 0, belum mengambil. atas[0] = kartu tertutup teratas.
function meja(x = {}) {
  const { n = 3, tangan = T4.slice(0, n), open = ['8H'], atas = ['9D', '6D', '8C', 'JH'], energi = {}, punya = {}, bola, stock, ...lain } = x, s = B.create({ mode: 41, sessions: 2, ulti: true, players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, seat: i })), jam: 1000, ...lain }), pakai = new Set([...tangan.flat(), ...open, ...atas]);
  Object.assign(s, { hands: salin(tangan), open: [...open], stock: stock || [...DEK.filter(c => !pakai.has(c)), ...[...atas].reverse()], fresh: tangan.map(() => []), turn: 0, actor: 0, starter: 0, drawn: false, phase: 'draw', ctx: null, ev: [], log: [], last: false, results: [], session: 1 }); delete s.usai; delete s.sela; s.oyen = B.OYEN.baru();
  if (stock) { const ada = new Set([...stock, ...tangan.flat(), ...open]); s.open = [...DEK.filter(c => !ada.has(c)), ...open]; }
  s.ult = { energi: Object.fromEntries(s.players.map((p, i) => [p.id, energi[i] || 0])), punya: {}, bola: bola || [{ id: '1.1', j: 'mata' }, { id: '1.2', j: 'takdir' }, { id: '1.3', j: 'minta' }], penuh: [], minta: [], dapat: {}, ke: 0 };
  for (const [i, j] of Object.entries(punya)) { s.ult.punya['p' + i] = { id: '9.' + i, j }; s.ult.energi['p' + i] = 150; } U.foto(s); utuh(s); return s;
}
function utuh(s) { const all = [...s.stock, ...s.open, ...s.hands.flat()]; A.equal(all.length, 52); A.equal(new Set(all).size, 52); A.ok(B.valid(s), 'state tidak sah'); return s; }
const jalan = (s, ...as) => { for (const a of as) { const x = B.apply(s, { p: s.actor, ...a }); A.ok(x, `ditolak: ${JSON.stringify(a)} di ${s.phase} ${JSON.stringify(s.ctx)}`); utuh(x); s = x; } return s; }, tolak = (s, a) => A.equal(B.apply(s, { p: s.actor, ...a }), null, 'seharusnya ditolak: ' + JSON.stringify(a));
const stock = { t: 'stock' }, buang = c => ({ t: 'discard', c }), ulti = { t: 'ulti' }, pilih = c => ({ t: 'pilih', c }), E = (s, i) => U.energi(s, i), ada = (s, k) => s.ev.find(e => e.k === k), giliran = s => { const x = jalan(s, stock, buang(s.stock.at(-1))); return ['two', 'target'].includes(x.phase) ? jalan(x, { t: 'skip' }) : x; }, layar = (s, me) => JSON.stringify(B.view(s, me));

/* ---------- energi (22.1) ---------- */
{ // tanpa Ultimate tidak ada jejaknya sama sekali
  const s = B.create({ mode: 41, sessions: 1, players: [0, 1].map(i => ({ id: i, name: 'x', seat: i })) }); A.ok(!('ult' in s) && !s.ulti && !s.ev.some(e => e.k === 'bola')); A.equal(B.apply(s, { t: 'klaim', p: 0 }), null); if (s.phase === 'draw') tolak(s, ulti);
}
{ // giliran selesai +25, sekali saja, dan batas 150
  let s = giliran(meja()); A.equal(E(s, 0), 25); A.equal(E(s, 1), 0); A.equal(s.actor, 1); s = giliran(s); A.equal(E(s, 1), 25); A.equal(E(s, 0), 25);
  A.equal(E(giliran(meja({ energi: { 0: 140 } })), 0), 150, 'tidak lewat 150'); for (const me of [0, 1, -1]) A.deepEqual(B.view(s, me).ult.energi, s.ult.energi, 'energi semua orang terlihat');
}
{ // kartu 2: hanya kalau benar-benar mengambil
  const m = () => jalan(meja({ tangan: [['KS', '9H', '5C', '2D'], T4[1], T4[2]], open: ['8H', 'KD'] }), stock, buang('2D')); A.equal(m().phase, 'two'); let s = jalan(m(), { t: 'take', c: 'KD' }); A.equal(E(s, 0), 10); s = jalan(s, buang('KD')); A.equal(E(s, 0), 35); A.equal(E(jalan(m(), { t: 'skip' }), 0), 25, 'dilewati: tidak ada bonus');
}
{ // kartu 3: pencuri dan korban
  const m = () => jalan(meja({ tangan: [['KS', '9H', '5C', '3D'], T4[1], T4[2]] }), stock, buang('3D'), { t: 'target', to: 1 }, { t: 'pick', i: 0 }); let s = jalan(m(), { t: 'accept' }); A.equal(E(s, 0), 15); A.equal(E(s, 1), 15); A.equal(E(s, 2), 0); s = jalan(m(), { t: 'ignore' }); A.equal(E(s, 0), 0, 'diabaikan: belum ada bonus'); A.equal(E(s, 1), 0);
}
{ // dua As, dan perisai kartu 4 (dapat energi di luar giliran)
  const m = tangan => jalan(meja({ tangan: [['AS', '9H', '5C', 'AD'], tangan, T4[2]] }), stock); let s = m(T4[1]); A.equal(s.phase, 'ace'); s = jalan(s, { t: 'drop', c: 'AD' }, { t: 'target', to: 1 }, { t: 'pick', i: 1 }, { t: 'accept' }); A.equal(E(s, 0), 15); A.equal(E(s, 1), 15);
  s = jalan(m(T4[1]), { t: 'drop', c: 'AD' }, { t: 'target', to: 1 }, { t: 'ignore' }); A.equal(E(s, 0) + E(s, 1), 0); s = jalan(m(['QH', '8S', '6C', '4D']), { t: 'drop', c: 'AD' }, { t: 'target', to: 1 }); A.ok(ada(s, 'perisai')); A.equal(E(s, 1), 20, 'menangkis'); A.equal(E(s, 0), 0);
}

/* ---------- undian (22.2) ---------- */
{
  const jumlah = { mata: 0, takdir: 0, minta: 0, putar: 0 }; let bola = 0;
  for (let i = 0; i < 3000; i++) {
    const n = 2 + i % 5; let s = B.create({ mode: 41, sessions: 3, ulti: true, players: Array.from({ length: n }, (_, k) => ({ id: k, name: 'x', seat: k })) }); const L = s.ult.bola.map(b => b.j); A.equal(L.length, n, 'sebanyak pemain'); A.equal(new Set(s.ult.bola.map(b => b.id)).size, n, 'nomornya tidak kembar'); for (const j of U.JENIS) A.ok(L.filter(x => x === j).length <= U.BANK[j].maks);
    if (n === 6) A.deepEqual([...L].sort(), ['mata', 'mata', 'minta', 'putar', 'takdir', 'takdir']); if (n < 5) for (const j of L) { jumlah[j]++; bola++; } const e = s.ev.find(e => e.k === 'bola'); A.deepEqual(e.b, s.ult.bola); A.deepEqual(B.view(s, -1).ult.bola, s.ult.bola);
  }
  const langka = (jumlah.minta + jumlah.putar) / bola; A.ok(langka > .22 && langka < .36, 'peluang legendaris: ' + langka); console.log('  undian bola 2-4 pemain:', Object.entries(jumlah).map(([k, v]) => `${k} ${(v / bola * 100).toFixed(1)}%`).join(', '));
}
{ // ronde baru: energi nol, simpanan hangus, bola baru
  let s = meja({ punya: { 1: 'mata' }, energi: { 2: 90 }, stock: ['9D'] }); s = jalan(s, stock, buang('9D')); A.equal(s.phase, 'end'); const lama = s.ult.bola.map(b => b.id); s = B.apply(s, { t: 'next' }); A.ok(Object.values(s.ult.energi).every(e => e === 0)); A.deepEqual(s.ult.punya, {}); A.equal(s.ult.bola.length, 3); A.ok(!s.ult.bola.some(b => lama.includes(b.id))); A.equal(s.oyen.rage, 0);
}

/* ---------- klaim dan memilih (9.1) ---------- */
{
  let s = meja({ energi: { 0: 149, 1: 150 } }); A.equal(B.apply(s, { t: 'klaim', p: 0 }), null, 'belum penuh'); A.equal(B.apply(s, { t: 'klaim', p: 9 }), null); const v = s.v; s = B.apply(s, { t: 'klaim', p: 1, kini: 5000 }); A.equal(s.phase, 'rebut', 'di luar giliran pun boleh'); A.equal(s.actor, 1); A.equal(s.ctx.rebut, false); A.equal(s.ctx.buka, 5000 + U.MASUK); A.equal(s.ctx.habis - s.ctx.buka, 15000); A.ok(s.v > v);
  tolak(s, stock); A.equal(B.apply(s, { p: 0, ...stock }), null, 'permainan berhenti'); const ambil = (p, x) => B.apply(s, { t: 'ambil', p, ke: s.ctx.ke, id: '1.2', kini: s.ctx.buka + 10, ...x });
  A.equal(ambil(1, { kini: s.ctx.buka - 1 }), null, 'belum dibuka'); A.equal(ambil(0), null, 'bukan pemilihnya'); A.equal(ambil(1, { id: '7.7' }), null); A.equal(ambil(1, { ke: 99 }), null, 'perebutan yang lain'); A.equal(ambil(1, { kini: s.ctx.habis + U.LEBIH + 1 }), null, 'terlambat');
  s = ambil(1); utuh(s); A.equal(s.phase, 'draw', 'lanjut dari tempat yang sama'); A.equal(s.actor, 0); A.equal(U.simpan(s, 1).j, 'takdir'); A.equal(E(s, 1), 150, 'energinya tetap'); A.ok(!s.ult.bola.some(b => b.id === '1.2')); A.ok(!s.sela); A.equal(B.apply(s, { t: 'klaim', p: 1 }), null, 'hanya satu simpanan'); A.deepEqual(B.view(s, 2).ult.punya, s.ult.punya, 'semua orang tahu'); A.equal(s.ctx, null);
  s = giliran(s); A.equal(s.actor, 1); A.equal(s.phase, 'draw');
}
{ // waktunya habis: dipilihkan. Satu bola untuk satu orang: langsung diberikan. Tidak ada bola: ditolak
  let s = B.apply(meja({ energi: { 1: 150 } }), { t: 'klaim', p: 1 }); A.equal(B.apply(s, { t: 'habis', kini: s.ctx.habis - 1 }), null); s = B.apply(s, { t: 'habis', kini: s.ctx.habis }); utuh(s); A.ok(U.simpan(s, 1)); A.equal(s.phase, 'draw'); A.equal(s.ult.bola.length, 2);
  s = B.apply(meja({ energi: { 1: 150 }, bola: [{ id: '1.1', j: 'mata' }] }), { t: 'klaim', p: 1 }); A.equal(s.phase, 'draw'); A.equal(U.simpan(s, 1).j, 'mata'); A.equal(B.apply(meja({ energi: { 1: 150 }, bola: [] }), { t: 'klaim', p: 1 }), null);
}
{ // mengklaim di tengah aksi: aksinya selesai dulu
  let s = jalan(meja({ tangan: [['KS', '9H', '5C', '3D'], T4[1], T4[2]], energi: { 2: 150 } }), stock, buang('3D')); A.equal(s.phase, 'target'); const vg = s.vg; s = B.apply(s, { t: 'klaim', p: 2 }); A.equal(s.phase, 'target', 'belum dibuka'); A.equal(s.vg, vg, 'tidak mengganggu langkah yang sedang di perjalanan'); A.equal(B.apply(s, { t: 'klaim', p: 2 }), null, 'sudah antre'); s = jalan(s, { t: 'target', to: 1 }, { t: 'pick', i: 0 }); A.equal(s.phase, 'peek'); s = jalan(s, { t: 'accept' }); A.equal(s.phase, 'rebut', 'dibuka begitu aman'); A.equal(s.actor, 2);
  s = B.apply(s, { t: 'habis', kini: s.ctx.habis }); A.equal(s.phase, 'discard'); A.equal(s.actor, 0); A.equal(s.hands[0].length, 5);
}

/* ---------- Ultimate Rush (9.2) ---------- */
{
  let s = giliran(meja({ energi: { 1: 150, 2: 150 } })); A.equal(s.phase, 'rebut', 'dua orang penuh: berebut di akhir giliran'); A.deepEqual(s.ctx.ikut, ['p1', 'p2']); A.ok(s.ctx.rebut); A.equal(s.ctx.buka, s.jam + W.tampil(s) + U.MASUK + U.MUNDUR); const x = { ke: s.ctx.ke, kini: s.ctx.buka };
  A.equal(B.apply(s, { t: 'ambil', p: 1, id: '1.1', ...x, kini: x.kini - 1 }), null, 'hitung mundur belum selesai'); A.equal(B.apply(s, { t: 'ambil', p: 0, id: '1.1', ...x }), null, 'penonton'); s = B.apply(s, { t: 'ambil', p: 2, id: '1.1', ...x }); A.equal(s.phase, 'rebut'); A.equal(B.apply(s, { t: 'ambil', p: 1, id: '1.1', ...x }), null, 'bolanya sudah diambil'); A.equal(B.apply(s, { t: 'ambil', p: 2, id: '1.2', ...x }), null, 'tidak boleh dua');
  s = B.apply(s, { t: 'ambil', p: 1, id: '1.3', ...x }); utuh(s); A.equal(s.phase, 'draw'); A.equal(s.actor, 1, 'giliran berikutnya tidak terlompat'); A.equal(E(s, 0), 25); A.equal(U.simpan(s, 2).j, 'mata'); A.equal(U.simpan(s, 1).j, 'minta');
  s = giliran(meja({ n: 4, energi: { 1: 150, 2: 150, 3: 150 }, bola: [{ id: '1.1', j: 'mata' }, { id: '1.2', j: 'mata' }] })); s = B.apply(s, { t: 'habis', kini: s.ctx.habis }); A.equal(Object.keys(s.ult.punya).length, 2); A.equal(s.ult.bola.length, 0); A.ok([1, 2, 3].every(i => E(s, i) === 150), 'yang tidak kebagian tetap memegang energinya'); A.equal(s.phase, 'draw'); A.equal(giliran(s).phase, 'draw', 'persediaan habis: tidak ada perebutan kosong');
}
{ // satu layar: bergantian, yang lebih dulu penuh memilih lebih dulu, waktunya baru jalan setelah Siap
  let s = meja({ energi: { 1: 125, 2: 140 }, gantian: true }); s.ult.energi.p2 = 150; s = giliran(s); A.equal(s.phase, 'draw'); A.deepEqual(s.ult.penuh, ['p2']); s = giliran(s); A.equal(s.phase, 'rebut'); A.equal(s.actor, 2, 'P2 penuh lebih dulu'); A.equal(s.ctx.siap, false); A.equal(s.ctx.buka, null); A.equal(B.apply(s, { t: 'habis', kini: 1e9 }), null, 'belum menekan Siap: jamnya diam'); A.equal(B.apply(s, { t: 'siap', p: 1 }), null);
  s = B.apply(s, { t: 'siap', p: 2, kini: 90000 }); A.equal(s.ctx.buka, 90000 + U.MASUK); s = B.apply(s, { t: 'ambil', p: 2, id: '1.1', ke: s.ctx.ke, kini: s.ctx.buka + 5 }); A.equal(s.actor, 1); A.equal(s.ctx.siap, false); A.equal(s.ctx.buka, null); s = B.apply(s, { t: 'siap', p: 1, kini: 99000 }); s = B.apply(s, { t: 'habis', kini: s.ctx.habis }); utuh(s); A.ok(U.simpan(s, 1)); A.equal(s.phase, 'draw'); A.equal(s.actor, 2);
}

/* ---------- keempat Ultimate ---------- */
{ // hanya di giliran sendiri dan sebelum mengambil
  let s = meja({ punya: { 1: 'mata' } }); A.equal(B.apply(s, { p: 1, ...ulti }), null); s = jalan(meja({ punya: { 0: 'mata' } }), stock); tolak(s, ulti); tolak(meja({ punya: { 0: 'putar' } }), ulti);
}
{ // Mata Sang Pencuri: melihat semua, menembus kartu 4, korban mendapat pengganti
  let s = jalan(meja({ punya: { 0: 'mata' }, tangan: [T4[0], ['QH', '8S', '6C', '4D'], T4[2]] }), ulti); A.equal(s.phase, 'umata'); A.equal(E(s, 0), 0); A.equal(U.simpan(s, 0), undefined); A.equal(s.ult.bola.length, 3, 'tidak kembali ke meja'); A.equal(s.oyen.rage, 10); A.deepEqual(B.view(s, 0).hands, s.hands); for (const me of [1, 2, -1]) { const v = B.view(s, me); v.hands.forEach((h, i) => A.ok(i === me || h.every(c => c === ''))); }
  tolak(s, pilih('KS')); tolak(s, pilih('9D')); tolak(s, stock); const t = s.stock.at(-1); s = jalan(s, pilih('QH')); A.equal(s.phase, 'discard'); A.ok(s.hands[0].includes('QH')); A.deepEqual(s.hands[1], ['8S', '6C', '4D', t]); A.equal(E(s, 1), 15, 'korban pencurian'); A.ok(!ada(s, 'perisai')); A.ok(!layar(s, 2).includes('"QH"'), 'yang dicuri tidak bocor'); s = jalan(s, buang('5C')); A.equal(E(s, 0), 25); A.equal(s.actor, 1);
}
{ // Takdir Baru: seluruh tumpukan, sisanya dikocok, orang lain tidak melihat
  let s = jalan(meja({ punya: { 0: 'takdir' } }), ulti); const lama = s.stock, v = B.view(s, 0); A.deepEqual([...v.stock].sort(), [...lama].sort()); A.notDeepEqual(v.stock, lama, 'urutannya tidak ikut terkirim'); for (const me of [1, 2, -1]) A.ok(B.view(s, me).stock.every(c => c === '')); tolak(s, pilih('KS')); tolak(s, pilih('8H')); s = jalan(s, pilih('JH')); A.equal(s.stock.length, lama.length - 1); A.notDeepEqual(s.stock, lama.filter(c => c !== 'JH'), 'dikocok'); A.ok(!layar(s, 1).includes('"JH"')); A.equal(s.phase, 'discard');
}
{ // Permintaan Terakhir: dari tumpukan, dari buangan (yang dilarang pun boleh), dan dari tangan lawan
  const m = () => jalan(meja({ punya: { 0: 'minta' }, tangan: [T4[0], ['QH', '8S', '6C', '4D'], T4[2]], open: ['4C', '2H', '8H'] }), ulti); let s = m(); tolak(s, pilih('KS')); tolak(s, pilih('ZZ')); s = jalan(m(), pilih('AS')); A.ok(s.hands[0].includes('AS')); s = jalan(m(), pilih('4C')); A.ok(!s.open.includes('4C')); A.deepEqual(s.open, ['2H', '8H']); s = jalan(m(), pilih('QH')); A.equal(s.hands[1].length, 4); A.equal(E(s, 1), 15); for (const me of [2, -1]) A.ok(!layar(s, me).includes('"QH"')); A.ok(ada(s, 'kabul'));
}
{ // tumpukan hampir habis, dan waktunya habis saat memilih
  let s = jalan(meja({ punya: { 0: 'takdir' }, stock: ['9D'] }), ulti, pilih('9D')); A.equal(s.stock.length, 0); s = jalan(s, buang('9D')); A.equal(s.phase, 'end', 'tumpukan habis: ronde selesai seperti biasa'); s = jalan(meja({ punya: { 0: 'mata' }, stock: ['9D'] }), ulti, pilih('QH')); A.equal(s.hands[1].length, 4); s = jalan(s, buang('QH')); A.equal(s.phase, 'end');
  for (const j of ['mata', 'takdir', 'minta']) { s = B.pass(jalan(meja({ punya: { 0: j } }), ulti), true); utuh(s); A.equal(s.actor, 1, j); A.equal(s.hands[0].length, 4); }
}
{ // As kedua dari Ultimate tetap menjalankan pasif dua As
  const s = jalan(meja({ punya: { 0: 'minta' }, tangan: [['AS', '9H', '5C', '7D'], T4[1], T4[2]] }), ulti, pilih('AH')); A.equal(s.phase, 'ace'); A.equal(s.actor, 0);
}

/* ---------- Putar Balik Waktu (22.3) ---------- */
const JADI = ['AS', 'KS', 'QS', '5C'], calon = x => meja({ tangan: [JADI, T4[1].map(c => (c === 'QH' ? 'QC' : c)), T4[2]], atas: ['JS', '6D', '8C'], ...x });
{
  let s = calon({ punya: { 2: 'putar' }, energi: { 0: 50, 1: 40 } }); const awal = salin(s); s = jalan(s, stock, buang('5C')); A.equal(s.phase, 'menang'); A.equal(s.results.length, 0, 'belum dicatat'); A.equal(s.actor, 2); A.equal(s.ctx.habis - s.ctx.buka, 3000); A.ok(ada(s, 'juara')); A.ok(!ada(s, 'win')); for (const me of [1, 2, -1]) { const v = B.view(s, me); A.ok(v.hands[0].every(c => c === ''), 'kartu calon pemenang belum dibuka'); A.ok(!v.ult.foto, 'keadaan lama tidak bocor'); A.ok(!v.ult.dapat); }
  A.equal(B.apply(s, { t: 'putar', p: 1 }), null); A.equal(B.apply(s, { t: 'putar', p: 0 }), null); A.equal(B.apply(s, { t: 'putar', p: 2, kini: s.ctx.habis + U.LEBIH + 1 }), null, 'lewat tiga detik'); tolak(s, stock); A.equal(B.apply(s, { t: 'usil', p: 1 }), null);
  const x = B.apply(s, { t: 'putar', p: 2, kini: s.ctx.buka + 1200 }); utuh(x); A.deepEqual(x.hands.map(h => [...h].sort()), awal.hands.map(h => [...h].sort())); A.deepEqual(x.open, awal.open); A.deepEqual([...x.stock].sort(), [...awal.stock].sort()); A.notDeepEqual(x.stock, awal.stock, 'dikocok ulang'); A.equal(x.actor, 1, 'giliran pemenangnya dilewati'); A.equal(x.phase, 'draw'); A.equal(E(x, 2), 0); A.equal(U.simpan(x, 2), undefined); A.ok(!x.ult.bola.some(b => b.j === 'putar')); A.equal(E(x, 0), 50, 'gilirannya batal, jadi tidak ada bonus giliran'); A.equal(x.results.length, 0); A.ok(ada(x, 'putar') && ada(x, 'lewat')); A.equal(x.oyen.rage, 10);
  const y = B.apply(s, { t: 'habis', kini: s.ctx.habis }); A.equal(y.phase, 'end'); A.equal(y.results.length, 1); A.equal(y.results[0].win, 0); A.ok(ada(y, 'win').lanjut); A.equal(B.apply(y, { t: 'putar', p: 2 }), null); A.ok(!y.ult.foto);
}
{ // yang memegangnya menang sendiri, tidak ada yang memegang, atau tumpukan habis: langsung sah
  let s = jalan(calon({ punya: { 0: 'putar' } }), stock, buang('5C')); A.equal(s.phase, 'end'); s = jalan(calon({ punya: { 1: 'mata' } }), stock, buang('5C')); A.equal(s.phase, 'end'); s = jalan(meja({ punya: { 1: 'putar' }, stock: ['9D'] }), stock, buang('9D')); A.equal(s.phase, 'end'); A.equal(s.results[0].why, 'stock');
}
{ // menang karena Permintaan Terakhir, lalu dibatalkan (17.3): keduanya hangus dan energinya tidak kembali
  let s = calon({ punya: { 0: 'minta', 1: 'putar' } }); const awal = salin(s); s = jalan(s, ulti, pilih('JS'), buang('5C')); A.equal(s.phase, 'menang'); s = B.apply(s, { t: 'putar', p: 1 }); utuh(s); A.deepEqual([...s.hands[0]].sort(), [...awal.hands[0]].sort()); A.equal(E(s, 0), 0); A.equal(E(s, 1), 0); A.deepEqual(s.ult.punya, {}); A.equal(s.ult.bola.length, 3); A.equal(s.actor, 1);
}
{ // korban pencurian yang menang di giliran orang lain: giliran itu diulang, dan giliran si pemenang yang dilewati
  let s = meja({ tangan: [T4[0], ['AH', 'KH', 'QH', '6C'], T4[2]], punya: { 0: 'mata', 2: 'putar' }, atas: ['JH', '9D', '6D', '8C'], open: ['8H'] }); s = jalan(s, ulti, pilih('6C')); A.equal(s.phase, 'menang'); A.deepEqual(s.ctx.juara, ['p1']); s = B.apply(s, { t: 'putar', p: 2 }); utuh(s); A.equal(s.actor, 0, 'P0 mengulang gilirannya'); A.equal(E(s, 1), 0, 'bonus korban ikut batal'); s = giliran(s); A.ok(s.ev.some(e => e.k === 'lewat' && e.p === 1)); A.equal(s.actor, 2); A.ok(!s.lewat); s = giliran(giliran(s)); A.equal(s.actor, 1, 'hanya sekali dilewati');
}
{ // energi yang sudah dipakai mengklaim di giliran itu tidak berkurang, jadi tidak ada bola yang tergantung
  let s = calon({ punya: { 1: 'putar' }, energi: { 2: 150 } }); s = jalan(s, stock); s = B.apply(s, { t: 'klaim', p: 2 }); s = B.apply(s, { t: 'ambil', p: 2, id: '1.1', ke: s.ctx.ke, kini: s.ctx.buka }); s = jalan(s, buang('5C')); s = B.apply(s, { t: 'putar', p: 1 }); utuh(s); A.equal(U.simpan(s, 2).j, 'mata'); A.equal(E(s, 2), 150);
}

/* ---------- dua kartu dadu pencuri energi (22.4) ---------- */
{
  const beku = (k, x) => { const s = meja({ dadu: 2, ...x }); s.dadu = { ...s.dadu, efek: x.efek || [], tahu: [], arah: 1, sudah: true, ulang: false, lagi: false }; s.dadu.aktif = s.dadu.aktif.map(a => ({ ...a, j: 99 })); s.phase = 'dadu'; s.ctx = { k: 'D', id: k }; return utuh(s); }, pakai = { t: 'pakai' };
  let s = jalan(beku('sedotenergi', { n: 6, energi: { 1: 60, 2: 15, 3: 8, 4: 100, 5: 40 } }), pakai); A.deepEqual([0, 1, 2, 3, 4, 5].map(i => E(s, i)), [68, 45, 0, 0, 85, 25]); A.equal(s.oyen.rage, 5); s = jalan(beku('sedotenergi', { n: 6, energi: { 0: 120, 1: 60, 2: 60, 3: 60, 4: 60, 5: 60 } }), pakai); A.equal(E(s, 0), 150, 'kelebihannya hangus'); A.equal(E(s, 5), 45);
  s = jalan(beku('sedotenergi', { punya: { 1: 'takdir', 2: 'putar' } }), pakai); A.equal(E(s, 1), 135); A.equal(E(s, 2), 135); A.equal(E(s, 0), 30); A.deepEqual(s.ult.punya, {}); A.deepEqual(s.ult.bola.slice(-2), [{ id: '9.1', j: 'takdir' }, { id: '9.2', j: 'putar' }], 'bola yang sama kembali ke meja'); A.equal(s.ev.filter(e => e.k === 'lepas').length, 2);
  s = jalan(beku('vampirenergi', { energi: { 1: 70 }, punya: { 2: 'minta' } }), pakai); A.equal(E(s, 0), 150); A.equal(E(s, 1), 0); A.equal(E(s, 2), 0); A.ok(s.ult.bola.some(b => b.id === '9.2')); A.equal(s.phase, 'draw'); s = B.apply(s, { t: 'klaim', p: 0 }); A.equal(s.phase, 'rebut'); s = B.apply(s, { t: 'ambil', p: 0, id: '9.2', ke: s.ctx.ke, kini: s.ctx.buka }); A.equal(U.simpan(s, 0).j, 'minta', 'bola yang terlepas boleh diperebutkan lagi');
  tolak(beku('sedotenergi', {}), pakai); s = jalan(beku('vampirenergi', { energi: { 1: 70, 2: 70 }, efek: [{ k: 'tangkis', p: 1 }] }), pakai); A.equal(E(s, 1), 70); A.equal(E(s, 0), 70);
  const lihat = {}; for (let i = 0; i < 4000; i++) { const u = i % 2 > 0, s = B.create({ mode: 41, sessions: 1, dadu: 2 + (i >> 1) % 2, ulti: u, players: [0, 1, 2].map(k => ({ id: k, name: 'x', seat: k })) }), K = s.dadu.aktif.map(a => a.k); A.equal(K.length, 4); A.equal(K.filter(k => D.KARTU[k].kuat).length, 2); for (const k of K) { if (!u) A.ok(!D.ENERGI[k], 'tidak boleh ada tanpa Ultimate'); else lihat[k] = 1; } } A.equal(Object.keys(lihat).length, 32);
}

/* ---------- ada yang keluar ---------- */
{
  let s = B.quit(meja({ n: 4, punya: { 2: 'putar' } }), 2); utuh(s); A.ok(s.ult.bola.some(b => b.id === '9.2'), 'bolanya kembali'); A.ok(!('p2' in s.ult.energi)); s = giliran(meja({ n: 4, energi: { 1: 150, 2: 150, 3: 150 } })); let q = B.quit(s, 2); utuh(q); A.equal(q.phase, 'rebut'); A.deepEqual(q.ctx.ikut, ['p1', 'p3']); q = B.apply(q, { t: 'habis', kini: q.ctx.habis }); A.equal(q.phase, 'draw'); A.equal(q.players[q.actor].id, 'p1'); q = B.quit(s, 0); utuh(q); q = B.apply(q, { t: 'habis', kini: q.ctx.habis }); A.equal(q.players[q.actor].id, 'p1', 'yang pergi baru saja selesai: giliran berikutnya tidak terlompat');
  s = B.apply(jalan(meja({ n: 4, energi: { 3: 150 } }), stock), { t: 'klaim', p: 3 }); A.equal(s.phase, 'rebut'); q = B.quit(s, 3); utuh(q); A.equal(q.phase, 'discard', 'pemilihnya pergi: permainan lanjut'); A.equal(q.actor, 0); q = B.quit(s, 0); utuh(q); A.equal(q.phase, 'rebut'); q = B.apply(q, { t: 'habis', kini: q.ctx.habis }); utuh(q); A.equal(q.players[q.actor].id, 'p1'); A.equal(q.phase, 'draw');
  const m = n => jalan(meja({ n, tangan: [JADI, ['QC', '8S', '6C', '5D'], T4[2], ['QD', '9S', '7H', '10C']].slice(0, n), atas: ['JS', '6D', '8C'], punya: { 1: 'putar' } }), stock, buang('5C')); s = m(4); A.equal(s.phase, 'menang'); q = B.quit(s, 3); utuh(q); A.equal(q.phase, 'menang', 'penonton jendela boleh pergi'); q = B.apply(q, { t: 'putar', p: 1 }); utuh(q); A.equal(q.players[q.actor].id, 'p1'); A.equal(q.hands.length, 3);
  q = B.quit(s, 1); utuh(q); A.equal(q.phase, 'end', 'pemegangnya pergi: menangnya sah'); A.equal(q.results.length, 1); A.equal(q.v, s.v + 1); q = B.quit(s, 0); utuh(q); A.equal(q.phase, 'end'); q = B.pass(s, true); A.equal(q.phase, 'end', 'pemegangnya terputus: jendelanya habis sendiri');
}

/* ---------- waktu giliran berhenti selama panggung ---------- */
{
  let s = meja({ timer: 20, energi: { 2: 150 } }); let batas = BOT.batas(null, s, 0, 1000); A.equal(batas, 21000); let x = B.apply(s, { t: 'klaim', p: 2, kini: 6000 }); batas = BOT.batas(s, x, batas, 6000); A.equal(batas, 21000, 'tidak berubah'); const y = B.apply(x, { t: 'ambil', p: 2, id: '1.1', ke: x.ctx.ke, kini: 15000 }); A.equal(BOT.batas(x, y, batas, 15000), 15000 + W.tampil(y) + 15000, 'sisanya tetap 15 detik');
  A.equal(B.waktu({ ...s, phase: 'umata', timer: 10 }), 15); A.equal(B.waktu({ ...s, phase: 'umata', timer: 0 }), 0);
}
{ // simpanan sebelum ada Ultimate dan Oyen tetap bisa dibuka dan dimainkan
  const s = B.create({ mode: 41, sessions: 1, players: [0, 1].map(i => ({ id: i, name: 'x', seat: i })) }); for (const k of ['oyen', 'jam', 'vg']) delete s[k]; A.ok(B.valid(s)); if (s.phase === 'draw') { const x = B.apply(s, { ...stock, p: s.actor }); A.ok(B.valid(x)); A.equal(x.oyen.rage, 0); }
}
console.log('Ultimate OK');
