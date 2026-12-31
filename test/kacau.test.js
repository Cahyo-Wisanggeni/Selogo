// Simulasi semua gabungan pengaturan lewat ruang online: Mode Dadu, Ultimate, Full Chaos, 41 atau 31, dengan atau tanpa timer, 2 sampai 6 pemain, bot, orang asal pencet, yang terputus, yang keluar, dan penonton.
// node test/kacau.test.js <bagian> <jumlah permainan>. Jamnya palsu, jadi semua tenggat terlewati seketika.
const A = require('assert'), R = require('../ruang.js'), B = require('../engine.js'), BOT = require('../bot.js'), D = B.DADU, U = B.ULTI, O = B.OYEN, asli = Date.now; let kini = 1e12; Date.now = () => kini; const T = i => ('token' + i).padEnd(20, 'x'), bagian = +process.argv[2] || 0, JUMLAH = +process.argv[3] || 200, semua = () => true;
const acak = n => Math.floor(Math.random() * n), pilih = a => a[acak(a.length)], hit = {}, catat = k => { hit[k] = (hit[k] || 0) + 1; };
function rahasia(g, v, me) { // yang diterima satu orang tidak boleh memuat apa pun yang belum boleh ia lihat
  A.ok(!v.rng && !v.dadu?.tahu && !v.ult?.foto && !v.ult?.dapat && !v.sela?.ctx, 'isi dalam mesin bocor'); for (const e of [...v.ev, ...v.log]) A.ok(e.r === undefined || e.r === me, 'kabar rahasia bocor'); if (v.oyen.pesan) A.equal(v.oyen.pesan.id, g.players[me]?.id, 'bisikan bocor'); if (g.actor < 0) return A.ok(v.stock.every(c => c === ''));
  const aku = g.actor === me && me >= 0, boleh = new Set([...(me >= 0 ? g.hands[me] : []), ...(g.dadu ? [...g.dadu.tahu.filter(t => t.oleh === me).map(t => t.c), ...g.dadu.efek.filter(e => e.k === 'bongkar').map(e => e.c)] : [])]);
  v.hands.forEach((h, p) => { A.equal(h.length, g.hands[p].length); if (aku && (g.phase === 'umata' || (g.phase === 'pick' && g.ctx.k === 'A' && g.ctx.to === p))) return; for (const c of h) A.ok(c === '' || boleh.has(c), 'kartu bocor saat ' + g.phase); });
  v.stock.forEach((c, i) => A.ok(c === '' || (aku && g.phase === 'utakdir') || (i === g.stock.length - 1 && O.efek(g, 'bongkar')), 'tumpukan bocor')); if (!aku && v.ctx) for (const k of ['c', 'kartu', 't', 'lihat', 'dua']) A.ok(!(k in v.ctx), k + ' bocor'); if (!(aku && ['two', 'dpilih'].includes(g.phase))) A.ok(v.open.slice(0, -1).every(c => c === ''), 'isi buangan bocor');
}
function asal(g, me) { // langkah sah yang acak
  const x = g.ctx, H = g.hands[me]; switch (g.phase) {
    case 'dadu': return { t: acak(5) ? 'pakai' : 'abaikan' }; case 'dlihat': return { t: 'lanjut' };
    case 'dpilih': return x.butuh === 'L' ? { t: 'lawan', to: pilih(D.sasaran(g, me).filter(q => !x.lawan.includes(q))) } : x.butuh === 'B' ? { t: 'buta', i: pilih(g.hands[x.lawan[0]].map((_, i) => i).filter(i => !D.terkunci(g, x.lawan[0], g.hands[x.lawan[0]][i]))) } : x.butuh === 'T' ? { t: 'terbuka', c: pilih(g.open.slice(-5).filter(B.takeable)) } : { t: 'kartu', c: pilih(D.pilihan(g, me)) };
    case 'draw': return U.bisaAktif(g, me) && !acak(2) ? { t: 'ulti' } : { t: B.ambilan(g.open.at(-1)) && !D.tertutup(g, me) && !acak(3) ? 'open' : 'stock' }; case 'discard': return { t: 'discard', c: pilih(H.filter(c => !D.tergembok(g, me, c))) }; case 'two': return acak(4) ? { t: 'take', c: pilih(g.open.filter(B.takeable)) } : { t: 'skip' };
    case 'ace': return { t: 'drop', c: pilih(H.filter(c => B.isAce(c) && !D.tergembok(g, me, c))) }; case 'target': return { t: 'target', to: pilih(D.sasaran(g, me)) }; case 'pick': return { t: 'pick', i: pilih(g.hands[x.to].map((_, i) => i).filter(i => !D.terkunci(g, x.to, g.hands[x.to][i]))) }; case 'peek': return { t: pilih(['accept', 'ignore']) }; case 'rezeki': return { t: 'rezeki', c: pilih(x.dua) };
    default: return { t: 'pilih', c: pilih(U.pilihan(g)) };
  }
}
let langkah = 0;
for (let i = 0; i < JUMLAH; i++) {
  const dadu = [0, 2, 3][i % 3], ulti = (i / 3 | 0) % 2 > 0, chaos = (i / 6 | 0) % 2 > 0, n = 2 + (i / 12 | 0) % 5, r = R.create('MEJA', { token: T(0), name: 'A', look: 0 }), [h] = r.players, putus = new Set(), hidup = p => !putus.has(p), botSaja = i % 4 === 3; let id = 10, basi = null;
  for (let k = 1; k < n; k++) if (botSaja || !acak(3)) R.ops.bot({}, r, h, semua); else R.ops.join({ token: T(k), name: 'P' + k, look: k }, r, undefined, semua); R.ops.set({ dadu, ulti, chaos, mode: acak(2) ? 41 : 31, sessions: 1 + acak(3), level: 1 + acak(3), timer: pilih([0, 10, 20]), skill: pilih(['234A', '234A', '', '24A', '3']) }, r, h, semua); R.ops.start({}, r, h, semua);
  A.equal(!!r.game.ult, ulti); A.equal(!!r.game.chaos, chaos); A.equal(r.game.dadu?.n || 0, dadu);
  for (let k = 0; r.game && r.game.phase !== 'over'; k++) {
    A.ok(k < 12000, 'permainan tidak selesai'); const g = r.game, kartu = [...g.stock, ...g.open, ...g.hands.flat()]; A.equal(kartu.length, 52); A.equal(new Set(kartu).size, 52); A.ok(B.valid(g), 'state tidak sah'); A.ok(B.valid(JSON.parse(JSON.stringify(g)))); langkah++;
    if (g.ult) { const B2 = [...g.ult.bola, ...Object.values(g.ult.punya)]; A.equal(new Set(B2.map(b => b.id)).size, B2.length, 'bola kembar'); for (const p of g.players) A.ok(g.ult.energi[p.id] >= 0 && g.ult.energi[p.id] <= 150); if (g.phase !== 'rebut' && !g.usai) for (const j of U.JENIS) A.ok(B2.filter(b => b.j === j).length <= U.BANK[j].maks); }
    if (k % 5 === 0 || U.PANGGUNG.includes(g.phase) || U.FASE.includes(g.phase)) { for (const p of r.players) rahasia(g, R.view(r, p, hidup).game, g.players.findIndex(q => q.id === p.id)); rahasia(g, B.view(g, -1), -1); }
    for (const e of g.ev) if (e.k === 'amuk') catat(e.e); else if (['klaim', 'ulti', 'putar', 'juara', 'lepas'].includes(e.k)) catat(e.k + (e.j && typeof e.j === 'string' ? ':' + e.j : ''));
    if (g.phase === 'end') { A.ok(!g.usai && !g.sela && !g.lewat && !g.ult?.foto && !Object.keys(g.oyen.efek).length, 'sisa ronde lama'); if (r.players.length < 6 && !acak(3)) R.ops.join({ token: T(id), name: 'S' + id, look: id++ % 8 }, r, undefined, semua); R.ops.act({ a: { t: 'next' }, v: g.v }, r, r.players.find(p => !p.bot && p === (r.players.find(q => !q.bot))), semua); A.ok(r.game.session === g.session + 1); if (r.game.ult) A.equal(r.game.ult.bola.length, r.game.players.length); continue; }
    if (basi && basi !== g && !acak(3)) { const v = r.game.v; for (const q of r.players) if (!q.bot) R.ops.act({ a: { t: pilih(['stock', 'discard', 'putar', 'ambil', 'habis', 'jahil']), c: 'AS', id: '1.1', ke: -1, i: 7 }, v: basi.vg - 1 }, r, q, semua); if (g.phase !== 'menang') A.equal(r.game.v, v, 'langkah basi diterima'); if (r.game !== g) continue; } basi = g;
    const orang = r.players.filter(p => !p.bot && g.players.some(q => q.id === p.id)), menonton = r.players.filter(p => !p.bot && !orang.includes(p)); kini += acak(1500);
    for (const p of menonton) { const v = g.v; for (const t of ['klaim', 'usil', 'elus', 'putar']) R.ops.act({ a: { t }, v }, r, p, semua); R.ops.sapa({ s: 'jahil:5' }, r, p); A.equal(r.game.v, v, 'penonton tidak boleh ikut campur'); }
    if (g.players.length > 2 && orang.length > 1 && !acak(120)) { R.ops.leave({}, r, pilih(orang)); catat('keluar'); if (!r.game) A.fail('ruang bubar'); continue; }
    if (orang.length && !acak(3)) { const p = pilih(orang), v = g.v; R.ops.act({ a: { t: pilih(['klaim', 'klaim', 'usil', 'usil', 'usil', 'elus']) }, v: -1 }, r, p, semua); if (r.game.v !== v) { catat('luar giliran'); continue; } }
    if (orang.length && !acak(6)) { const p = pilih(orang), ke = pilih(r.players.filter(q => q !== p)), v = g.v, out = R.ops.sapa({ s: `jahil:${pilih([0, 1, 2, 3, 4, 6, 7])}:${ke.id}` }, r, p); if (out) A.equal(!!out.ubah, r.game.v !== v); if (r.game.v !== v) continue; }
    if (U.PANGGUNG.includes(g.phase)) { // berebut: sebagian orang memilih sendiri, sisanya menunggu habis
      const x = g.ctx; if (g.phase === 'rebut' && !acak(2)) { const p = pilih(orang.length ? orang : r.players), b = pilih(g.ult.bola); kini = Math.max(kini, acak(4) ? x.buka + acak(4000) : x.buka - 1 - acak(3000)); const dini = kini < x.buka, v = g.v; R.ops.act({ a: { t: 'ambil', id: b.id, ke: x.ke }, v }, r, p, semua); if (dini || !x.ikut.includes(p.id)) A.equal(r.game.v, v, 'klaim dini atau bukan peserta'); if (r.game.v !== v) { catat('rebut sendiri'); continue; } }
      if (g.phase === 'menang' && acak(3)) { const p = r.players.find(q => q.id === x.hak); if (p && !p.bot) { kini = Math.max(kini, x.buka) + acak(2500); R.ops.act({ a: { t: 'putar' }, v: 0 }, r, p, semua); if (r.game !== g) continue; } }
      const ms = R.otomatis(r, semua); A.ok(ms !== null && ms < 40000, 'panggung macet'); kini += ms; A.ok(R.jalan(r, semua), 'panggung tidak bergerak'); continue;
    }
    const a = g.players[g.actor], q = r.players.find(p => p.id === a.id); if (a.bot || !acak(30)) { if (!a.bot && acak(2)) putus.add(q); const ms = R.otomatis(r, hidup); if (ms !== null) kini += ms; else if (!a.bot) kini += 1; let ok = R.jalan(r, hidup); for (let z = 0; !ok && z < 5; z++) { kini += R.otomatis(r, semua) ?? 1000; ok = R.jalan(r, semua); } putus.clear(); A.ok(ok, 'macet di ' + g.phase); if (!a.bot) catat('waktu habis'); }
    else { const x = asal(g, g.actor); R.ops.act({ a: x, v: g.vg }, r, q, semua); A.notEqual(r.game.v, g.v, `langkah sah ditolak: ${JSON.stringify(x)} ${g.phase} ${JSON.stringify(g.ctx)}`); }
  }
}
{ // satu layar: bergantian, semua dijalankan dari satu perangkat. Urutan langkah yang sama dengan seed yang sama selalu berakhir sama
  for (let i = 0; i < Math.max(12, JUMLAH / 6); i++) {
    const n = 2 + i % 5, awal = { mode: i % 2 ? 41 : 31, sessions: 2, seed: [i + 1, 5, 9, bagian + 7], dadu: [0, 2, 3][i % 3], ulti: true, chaos: i % 4 < 2, gantian: true, jam: 1000, players: Array.from({ length: n }, (_, k) => ({ id: 'l' + k, name: 'P' + k, seat: k, ...(k > 1 && i % 3 === 0 ? { bot: 2 } : {}) })) }, rekam = []; let s = B.create(awal), jam = 1000; const lakukan = a => { const x = B.apply(s, a); if (x) { rekam.push(a); s = x; } return x; };
    for (let k = 0; s.phase !== 'over'; k++) {
      A.ok(k < 9000, 'satu layar tidak selesai'); jam += 300 + acak(1200); if (s.phase === 'end') { lakukan({ t: 'next', kini: jam }); continue; } const kartu = [...s.stock, ...s.open, ...s.hands.flat()]; A.equal(new Set(kartu).size, 52); A.ok(B.valid(s));
      if (s.phase === 'rebut' && s.ctx.siap === false) { A.equal(BOT.antre(s).length, 0, 'jam tidak jalan sebelum Siap'); A.ok(lakukan({ t: 'siap', p: s.actor, kini: jam })); continue; } if (U.PANGGUNG.includes(s.phase)) { const e = BOT.antre(s).find(e => e.t === 'habis'); if (s.phase === 'menang' && acak(2)) { jam = Math.max(jam, s.ctx.buka); A.ok(lakukan({ t: 'putar', p: s.actor, kini: Math.min(jam, s.ctx.habis) })); continue; } if (s.phase === 'rebut' && acak(2)) { jam = Math.max(jam, s.ctx.buka); if (lakukan({ t: 'ambil', p: s.actor, id: pilih(s.ult.bola).id, ke: s.ctx.ke, kini: jam })) continue; } jam = Math.max(jam, e.at); A.ok(lakukan({ t: 'habis', kini: jam })); continue; }
      if (!acak(4)) lakukan({ t: pilih(['usil', 'usil', 'elus', 'klaim']), p: acak(n), kini: jam }); if (U.PANGGUNG.includes(s.phase)) continue; A.ok(lakukan({ ...asal(s, s.actor), p: s.actor, kini: jam }), 'ditolak di ' + s.phase);
    }
    let u = B.create(awal); for (const a of rekam) u = B.apply(u, a); u.gid = s.gid; A.deepEqual(u, s, 'seed dan urutan langkah yang sama harus berakhir sama');
  }
}
Date.now = asli; console.log(`Kacau ${bagian} OK: ${JUMLAH} permainan, ${langkah} langkah. ${Object.entries(hit).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
