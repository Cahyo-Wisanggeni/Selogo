// Tes server online lewat HTTP sungguhan: gabung, batas 4 orang, giliran, kerahasiaan kartu, main sampai selesai.
process.env.PORT = 0;
const http = require('http'), A = require('assert');
const orig = http.Server.prototype.listen; let port;
http.Server.prototype.listen = function (...a) { this.once('listening', () => { port = this.address().port; }); return orig.apply(this, a); };
console.log = (l => (...a) => /^(SELOGO|HP di)/.test(a[0]) || l(...a))(console.log);
require('../bot.js').pikir = () => 3; require('../tempo.js').tampil = () => 0; // di sini bot tidak perlu menunggu animasi
require('../server.js');
const B = require('../engine.js');
const tok = n => ('token-pemain-' + n).padEnd(24, 'x');
const post = async (op, n, body = {}) => { const r = await fetch(`http://127.0.0.1:${port}/api/${op}`, { method: 'POST', body: JSON.stringify({ token: tok(n), ...body }) }); return { code: r.status, ...(await r.json()) }; };
const subs = {};
async function listen(n, code) {
  const c = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/api/events?code=${code}&token=${tok(n)}`, { signal: c.signal });
  const st = subs[n] = { stop: () => c.abort(), last: null, status: r.status };
  (async () => { let buf = ''; const d = new TextDecoder(); try { for await (const x of r.body) { buf += d.decode(x, { stream: true }); const p = buf.split('\n\n'); buf = p.pop(); for (const m of p) if (m.startsWith('data: ')) { const j = JSON.parse(m.slice(6)); if (j.sig) (st.sig ||= []).push(j.sig); else if (!j.hb) st.last = j; } } } catch { /* ditutup */ } })();
  return st;
}
const nap = ms => new Promise(r => setTimeout(r, ms));
// Kabar lewat jaringan ditunggu sampai tiba, bukan sekian milidetik: mesin yang sibuk (2 inti di Cloudflare) bisa jauh lebih lambat.
const tiba = async (syarat, apa) => { for (const t = performance.now(); !(await syarat());) { A.ok(performance.now() - t < 20000, 'tidak kunjung tiba: ' + (apa || syarat)); await nap(5); } };
(async () => {
  while (!port) await nap(10);
  const c = (await post('create', 0, { name: 'Andi<script>' })).room.code; A.match(c, /^[A-Z]{4}$/);
  A.equal((await post('join', 1, { code: 'ZZZZ', name: 'x' })).code, 409);
  A.equal((await post('join', 1, { code: c.toLowerCase(), name: 'Budi' })).code, 200);
  await listen(0, c); A.equal((await post('start', 0, { code: c })).code, 409); // Budi belum tersambung
  for (const n of [2, 3]) await post('join', n, { code: c, name: 'P' + n });
  for (const n of [40, 41]) A.equal((await post('join', n, { code: c, name: 'P' + n })).code, 200);
  A.equal((await post('join', 4, { code: c, name: 'Tujuh' })).code, 409); for (const n of [40, 41]) await post('leave', n, { code: c });
  A.equal((await post('sync', 4, { code: c })).code, 409); A.equal((await listen(4, c)).status, 404);
  for (const n of [1, 2, 3]) await listen(n, c);
  await post('set', 1, { code: c, mode: 31 }); A.equal((await post('sync', 0, { code: c })).room.mode, 41); // bukan host
  await post('set', 0, { code: c, mode: 31, sessions: 2 });
  await tiba(() => subs[3].last?.players.length === 4); A.ok(!JSON.stringify(subs[3].last).includes('<')); A.ok(!JSON.stringify(subs[3].last).includes(tok(0)));
  { // avatar: selalu unik, boleh pilih yang kosong, tidak bisa merebut milik orang lain atau memakai nomor ngawur
    const looks = async () => (await post('sync', 0, { code: c })).room.players.map(p => p.look), l = await looks(); A.equal(new Set(l).size, 4); A.ok(l.every(k => k >= 0 && k < B.LOOKS));
    const kosong = Array.from({ length: B.LOOKS }, (_, k) => k).filter(k => !l.includes(k)); await post('look', 0, { code: c, look: kosong[0] }); A.equal((await looks())[0], kosong[0]);
    for (const k of [l[1], -1, B.LOOKS, 1.5, '3', null]) await post('look', 0, { code: c, look: k }); A.equal((await looks())[0], kosong[0]);
    const lain = (await post('create', 8, { name: 'Sari', look: 4 })).room; A.equal(lain.players[0].look, 4); const m = (await post('join', 9, { code: lain.code, name: 'Rara', look: 7 })).room.players[1]; A.equal(m.look, 7);
    const n = (await post('join', 7, { code: lain.code, name: 'Kembar', look: 4 })).room.players[2]; A.notEqual(n.look, 4); A.notEqual(n.look, 7); for (const k of [8, 9, 7]) await post('leave', k, { code: lain.code }); A.equal((await post('sync', 8, { code: lain.code })).code, 409); }
  // colekan sampai ke semua, dibatasi kecepatannya, hanya untuk pemain di ruang ini, dan tidak membocorkan token; celetukan sudah tidak ada
  A.equal((await post('say', 1, { code: c, k: 2 })).code, 404); await post('poke', 1, { code: c, id: 'entah' }); await post('poke', 1, { code: c, id: subs[1].last.me }); await nap(30); A.equal((subs[0].sig || []).length, 0);
  await post('poke', 1, { code: c, id: subs[2].last.me }); await post('poke', 1, { code: c, id: subs[3].last.me }); await tiba(() => subs[0].sig?.length && subs[3].sig?.length); await nap(40); A.deepEqual(subs[0].sig, [{ by: subs[1].last.me, poke: subs[2].last.me }]); A.ok(!JSON.stringify(subs[3].sig).includes(tok(1)));
  let rooms = [], r0 = (await post('start', 0, { code: c })).room; A.equal(r0.game.players.length, 4); A.ok(!r0.game.rng); A.deepEqual(r0.game.players.map(p => p.look), r0.players.map(p => p.look));
  { const v = r0.game.v, h = r0.players.findIndex(p => p.id !== r0.game.players[r0.game.actor].id); await post('pass', h, { code: c }); A.equal((await post('sync', 0, { code: c })).room.game.v, v, 'pemain yang tersambung tidak boleh langsung dilewati'); }
  let steps = 0, stale = 0;
  while (true) {
    rooms = await Promise.all([0, 1, 2, 3].map(async n => (await post('sync', n, { code: c })).room));
    const g = rooms[0].game; if (g.phase === 'over') break; A.ok(++steps < 2000);
    if (g.phase === 'end') { await post('act', 1, { code: c, v: g.v, a: { t: 'next' } }); A.equal((await post('sync', 0, { code: c })).room.game.phase, 'end'); await post('act', 0, { code: c, v: g.v, a: { t: 'next' } }); continue; }
    rooms.forEach((r, i) => r.game.hands.forEach((h, p) => { const own = r.game.players[p].id === r.me, peek = r.game.phase === 'pick' && r.game.ctx.k === 'A' && r.game.ctx.to === p && r.game.players[r.game.actor].id === r.me; if (!own && !peek) A.ok(h.every(x => x === ''), 'kartu bocor'); }));
    const n = rooms.findIndex(r => r.me === g.players[g.actor].id), v = rooms[n].game, h = v.hands[v.actor], other = (n + 1) % 4;
    A.equal((await post('act', other, { code: c, v: g.v, a: { t: 'stock' } })).room.game.v, g.v); // bukan giliran
    const a = { draw: { t: 'stock' }, discard: { t: 'discard', c: h[0] }, two: { t: 'skip' }, ace: { t: 'drop', c: h.find(B.isAce) }, target: { t: 'target', to: (v.actor + 1) % 4 }, pick: { t: 'pick', i: 0 }, peek: { t: 'accept' } }[v.phase];
    const [x, y] = await Promise.all([post('act', n, { code: c, v: g.v, a }), post('act', n, { code: c, v: g.v, a })]); // kirim ganda
    A.equal(Math.max(x.room.game.v, y.room.game.v), g.v + 1); stale++;
  }
  A.equal(rooms[0].game.results.length, 2);
  A.ok((await post('start', 0, { code: c })).room.game.phase !== 'over'); // main lagi
  subs[2].stop(); await tiba(() => !subs[0].last.players[2].on); await listen(2, c); await tiba(() => subs[0].last.players[2].on);
  const sambung = (n, on) => tiba(async () => (await post('sync', n ? 0 : 1, { code: c })).room.players[n].on === on, `pemain ${n} ${on ? 'tersambung' : 'terputus'}`); // putus lalu masuk lagi
  { // pemain hilang lebih dari 20 detik: boleh dilewati
    const now = Date.now; let room = (await post('sync', 0, { code: c })).room; const who = room.players.findIndex(p => p.id === room.game.players[room.game.actor].id), other = (who + 1) % 4; subs[who].stop(); await sambung(who, false);
    await post('pass', other, { code: c }); A.equal((await post('sync', other, { code: c })).room.game.v, room.game.v); Date.now = () => now() + 21000; const after = (await post('pass', other, { code: c })).room; Date.now = now; A.ok(after.game.v > room.game.v); A.notEqual(after.game.players[after.game.actor]?.id, room.players[who].id); await listen(who, c); await sambung(who, true); }
  { // terputus dan sudah pernah dilewati: giliran berikutnya lewat sendiri, dan tandanya hilang begitu ia bermain lagi
    const gone = (await post('sync', 0, { code: c })).room.players[3].id, turn = r => r.game.actor >= 0 && r.game.players[r.game.actor].id === gone, flag = r => !!r.game.players.find(p => p.id === gone).skip;
    const until = async stop => { let r = (await post('sync', 0, { code: c })).room; for (let k = 0; !stop(r); k++) { A.ok(k < 900); const g = r.game;
      if (g.actor < 0) { r = (await post(g.phase === 'over' ? 'start' : 'act', 0, { code: c, v: g.v, a: { t: 'next' } })).room; continue; }
      const n = r.players.findIndex(p => p.id === g.players[g.actor].id), w = (await post('sync', n, { code: c })).room.game, h = w.hands[w.actor], third = w.ctx?.k === '3';
      await post('act', n, { code: c, v: w.v, a: { draw: { t: 'stock' }, discard: { t: 'discard', c: h.find(x => !['2', '3'].includes(B.rank(x))) || h[0] }, two: { t: 'skip' }, ace: { t: 'drop', c: h.find(B.isAce) }, target: third ? { t: 'skip' } : { t: 'target', to: (w.actor + 1) % 4 }, pick: third ? { t: 'pick', i: 0 } : { t: 'ignore' }, peek: { t: 'ignore' } }[w.phase] }); r = (await post('sync', 0, { code: c })).room; } return r; };
    for (let ok = false; !ok;) { // ulangi kalau sesi kebetulan berakhir sebelum gilirannya datang lagi
      await until(r => turn(r) && r.game.phase === 'draw' && r.game.stock.length > 16); subs[3].stop(); await sambung(3, false); const now = Date.now; Date.now = () => now() + 21000; let r = (await post('pass', 0, { code: c })).room; Date.now = now; A.ok(flag(r));
      r = await until(q => turn(q) || q.game.actor < 0); if (turn(r)) { const v = r.game.v; await tiba(async () => { r = (await post('sync', 0, { code: c })).room; return r.game.v > v && !turn(r); }, 'giliran pemain yang hilang harus lewat sendiri'); ok = true; }
      await listen(3, c); await sambung(3, true); if (ok && r.game.actor >= 0) { r = await until(q => turn(q) || q.game.actor < 0); if (turn(r)) { const v = r.game.v; await nap(2700); A.equal((await post('sync', 0, { code: c })).room.game.v, v, 'sudah kembali: jangan dilewati'); await post('act', 3, { code: c, v, a: { t: 'stock' } }); A.ok(!flag((await post('sync', 0, { code: c })).room)); } } } }
  // teman yang telat: ruang penuh ditolak; setelah ada kursi, ia menonton tanpa melihat kartu siapa pun
  for (const n of [40, 41]) A.equal((await post('join', n, { code: c, name: 'P' + n })).room.status, 'wait'); A.equal((await post('join', 5, { code: c, name: 'Telat' })).code, 409); for (const n of [40, 41]) await post('leave', n, { code: c });
  await post('leave', 3, { code: c }); await tiba(() => subs[0].last.game?.players.length === 3, 'permainan lanjut bertiga'); A.equal(subs[0].last.status, 'play'); A.equal(subs[0].last.game.ev.at(-1).k, 'out'); A.match(subs[0].last.game.ev.at(-1).who, /P3/); { const g = subs[0].last.game; A.equal(g.stock.length + g.open.length + g.hands.flat().length, 52); }
  const late = (await post('join', 5, { code: c, name: 'Telat' })).room; A.equal(late.status, 'wait'); A.ok(late.game.hands.flat().every(k => k === '') && late.game.stock.every(k => k === '') && !late.game.rng && late.game.fresh.flat().length === 0, 'penonton melihat kartu'); A.deepEqual(late.players.map(p => p.main), [true, true, true, false]); await listen(5, c); await tiba(() => subs[5].last?.status === 'wait' && subs[0].last.players.length === 4);
  await post('end', 1, { code: c }); A.equal((await post('sync', 0, { code: c })).room.status, 'play', 'hanya host yang boleh menghentikan untuk semua');
  await post('end', 0, { code: c }); await tiba(() => subs[5].last.status === 'lobby'); const four = (await post('start', 0, { code: c })).room; A.equal(four.game.players.length, 4); A.ok(four.game.players.some(p => p.name === 'Telat')); await tiba(() => subs[5].last.status === 'play');
  for (const n of [5, 2]) await post('leave', n, { code: c }); await tiba(() => subs[0].last.game.players.length === 2); await post('leave', 1, { code: c }); await tiba(() => subs[0].last.status === 'lobby'); A.match(subs[0].last.note, /Budi keluar, permainan dihentikan/);
  { // bot: hanya host yang mengatur, teman menggantikan bot, avatarnya mengalah, main sendiri sampai selesai, dan ruang tanpa orang ditutup
    const r = (await post('create', 20, { name: 'Kiki', look: 3 })).room, kode = r.code, lihat = async n => (await post('sync', n, { code: kode })).room; await listen(20, kode); A.equal((await post('start', 20, { code: kode })).code, 409);
    for (let i = 0; i < 7; i++) await post('bot', 20, { code: kode }); let s = await lihat(20); A.equal(s.players.length, 6); A.equal(s.players.filter(p => p.bot && p.on).length, 5); A.equal(new Set(s.players.map(p => p.look)).size, 6); A.ok(!s.players.some(p => p.bot && p.name === 'Kiki'), 'nama bot tidak boleh kembar dengan pemain'); A.equal(s.host, s.me);
    const mau = s.players[1].look; A.equal((await post('join', 21, { code: kode, name: 'Teman', look: mau })).code, 200); await listen(21, kode); s = await lihat(20); A.equal(s.players.length, 6); A.equal(s.players.filter(p => p.bot).length, 4); A.equal(s.players.find(p => p.name === 'Teman').look, mau, 'avatar pilihan teman didahulukan'); A.equal(new Set(s.players.map(p => p.look)).size, 6);
    for (const q of s.players.filter(p => p.bot).slice(0, 2)) await post('bot', 20, { code: kode, buang: q.id }); s = await lihat(20); A.equal(s.players.length, 4);
    await post('bot', 21, { code: kode, buang: s.players.find(p => p.bot).id }); A.equal((await lihat(20)).players.length, 4, 'bukan host'); await post('bot', 20, { code: kode, buang: s.me }); A.equal((await lihat(20)).players.length, 4, 'orang tidak bisa dikeluarkan lewat jalur bot');
    const rebut = s.players.filter(p => p.bot).pop().look; await post('look', 20, { code: kode, look: rebut }); s = await lihat(20); A.equal(s.players[0].look, rebut); A.equal(new Set(s.players.map(p => p.look)).size, 4);
    await post('set', 21, { code: kode, level: 3 }); A.equal((await lihat(20)).level, 2); await post('set', 20, { code: kode, level: 3 }); await post('set', 20, { code: kode, level: 9 }); A.equal((await lihat(20)).level, 3);
    A.equal((await post('start', 21, { code: kode })).room.status, 'lobby'); s = (await post('start', 20, { code: kode })).room; A.deepEqual(s.game.players.map(p => p.bot || 0).sort(), [0, 0, 3, 3]); A.equal((await post('bot', 20, { code: kode })).room.players.length, 4);
    let orang = 0, sela = 0; for (let k = 0; ; k++) { A.ok(k < 6000, 'permainan dengan bot macet'); const a = await lihat(20), g = a.game; if (g.phase === 'over') break; const siapa = g.players[g.actor]; if (siapa.bot) { sela++; await nap(4); continue; }
      const n = siapa.id === a.me ? 20 : 21, w = (await lihat(n)).game; if (w.v !== g.v) continue; const h = w.hands[w.actor]; w.hands.forEach((x, p) => { if (p !== w.actor && !(w.phase === 'pick' && w.ctx.k === 'A')) A.ok(x.every(c => c === ''), 'kartu bocor'); }); orang++;
      await post('act', n, { code: kode, v: w.v, a: { draw: { t: 'stock' }, discard: { t: 'discard', c: h[0] }, two: { t: 'skip' }, ace: { t: 'drop', c: h.find(B.isAce) }, target: { t: 'target', to: (w.actor + 1) % 4 }, pick: { t: 'pick', i: 0 }, peek: { t: 'ignore' } }[w.phase] }); }
    A.ok(orang > 0 && sela > 0); A.equal((await post('start', 20, { code: kode })).code, 200); await post('leave', 21, { code: kode }); await nap(20); A.equal((await lihat(20)).game.players.length, 3, 'lanjut bersama bot'); A.equal((await post('join', 22, { code: kode, name: 'Baru' })).room.status, 'wait'); await post('leave', 22, { code: kode });
    subs[20].stop(); await tiba(async () => { const v = (await lihat(20)).game.v; await nap(400); return (await lihat(20)).game.v === v; }, 'tanpa penonton, bot berhenti'); await listen(20, kode); await nap(30); await post('leave', 20, { code: kode }); A.equal((await post('join', 21, { code: kode, name: 'x' })).code, 409, 'ruang yang tinggal bot harus ditutup'); }
  for (const [u, o] of [['/server.js'], ['/../engine.js'], ['/api/nope', { method: 'POST' }], ['/api/__proto__', { method: 'POST' }]]) A.equal((await fetch(`http://127.0.0.1:${port}${u}`, o)).status, u === '/../engine.js' ? 200 : 404);
  A.equal((await fetch(`http://127.0.0.1:${port}/api/create`, { method: 'POST', body: 'bukan json' })).status, 400);
  const html = await (await fetch(`http://127.0.0.1:${port}/`)).text(), v = /SELOGO_SERVER="([\w-]+)"/.exec(html)[1]; A.ok(html.includes(`app.js?v=${v}`)); A.ok(html.includes(`style.css?v=${v}`)); A.match(html, /SELOGO_LAN="(http:\/\/[\d.]+:\d+)?"/);
  const js = await fetch(`http://127.0.0.1:${port}/app.js?v=${v}`); A.match(js.headers.get('cache-control'), /immutable/); A.equal((await fetch(`http://127.0.0.1:${port}/app.js?v=lama`)).headers.get('cache-control'), 'no-cache');
  const sw = await (await fetch(`http://127.0.0.1:${port}/sw.js`)).text(); A.ok(sw.includes(v)); for (const f of JSON.parse(/F=(\[.*?\]);/.exec(sw)[1])) A.equal((await fetch(`http://127.0.0.1:${port}/${f}`)).status, 200, f);
  console.log(`Server OK (${steps} langkah lewat HTTP)`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
