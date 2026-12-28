// Memeriksa server yang sudah menyala, di Node maupun Cloudflare: node test/daring.js https://alamat-game
// Membuka halaman dan semua berkasnya, memainkan satu permainan penuh berempat lewat jaringan, lalu memastikan bot melangkah sendiri.
const B = require('../engine.js'), A = require('assert'), URL0 = (process.argv[2] || 'http://127.0.0.1:3000').replace(/\/$/, ''), tag = Math.random().toString(36).slice(2, 10);
const tok = n => `tes-${tag}-${n}`.padEnd(24, 'x'), nap = ms => new Promise(r => setTimeout(r, ms));
const post = async (op, n, body = {}) => { const r = await fetch(`${URL0}/api/${op}`, { method: 'POST', body: JSON.stringify({ token: tok(n), ...body }) }); return { code: r.status, ...(await r.json()) }; };
let ws = false;
async function listen(n, code) { // sambungan kabar: WebSocket (Cloudflare) atau EventSource (Node)
  const q = `/api/events?code=${code}&token=${tok(n)}`, st = { last: null, sig: [], n: 0 }, terima = d => { if (d === 'pong') return st.pong = true; const j = JSON.parse(d); if (j.sig) st.sig.push(j.sig); else if (!j.hb) { st.last = j; st.n++; } };
  if (ws) { const w = new WebSocket(URL0.replace(/^http/, 'ws') + q); await new Promise((ok, no) => { w.onopen = ok; w.onerror = () => no(Error('WebSocket ditolak')); }); w.onmessage = e => terima(e.data); Object.defineProperty(st, 'tutup', { get: () => w.readyState > 1 }); st.stop = () => w.close(); st.ping = () => w.send('ping'); return st; }
  const c = new AbortController(), r = await fetch(URL0 + q, { signal: c.signal }); A.equal(r.status, 200); st.stop = () => c.abort();
  (async () => { let buf = ''; const d = new TextDecoder(); try { for await (const x of r.body) { buf += d.decode(x, { stream: true }); const p = buf.split('\n\n'); buf = p.pop(); for (const m of p) if (m.startsWith('data: ')) terima(m.slice(6)); } } catch { /* ditutup */ } st.tutup = true; })(); return st;
}
const until = async (f, ms, pesan) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('Terlalu lama: ' + pesan); await nap(25); } };
module.exports = { URL0, tok, nap, post, listen, until, pakaiWS: v => { ws = v; } };
if (require.main === module) (async () => {
  const t0 = Date.now(), html = await (await fetch(URL0 + '/')).text(), v = /SELOGO_SERVER="([\w-]+)"/.exec(html)?.[1]; A.ok(v, 'bukan halaman SELOGO'); ws = /SELOGO_WS=true/.test(html);
  const sw = await (await fetch(URL0 + '/sw.js')).text(), list = JSON.parse(/F=(\[.*?\]);/.exec(sw)[1]); const res = await Promise.all(list.map(f => fetch(`${URL0}/${f.replace('./', '')}`).then(async r => [f, r.status, (await r.arrayBuffer()).byteLength, r.headers.get('cache-control')])));
  for (const [f, s, n, c] of res) { A.equal(s, 200, f); A.ok(n > 100, f); if (/\?v=/.test(f)) A.match(c, /immutable/, f); }
  const og = /og:image" content="([^"]+)"/.exec(html)[1], kartu = await fetch(og.replace(/^https?:\/\/[^/]+/, URL0)); A.ok(og.startsWith('http'), og); A.equal(kartu.status, 200); A.equal(kartu.headers.get('content-type'), 'image/jpeg');
  for (const u of ['/server.js', '/ruang.js', '/api/nope', '/../server.js']) A.equal((await fetch(URL0 + u)).status, 404, u);
  console.log(`Halaman: ${res.length} berkas, versi ${v}, sambungan ${ws ? 'WebSocket' : 'EventSource'}`);
  A.equal((await fetch(URL0 + '/api/create', { method: 'POST', body: 'bukan json' })).status, 400); A.equal((await post('join', 1, { code: 'QQQQ', name: 'x' })).code, 409);
  const awal = await post('create', 0, { name: 'Andi<b>', look: 4 }); A.equal(awal.code, 200); const code = awal.room.code; A.equal(awal.room.players[0].look, 4); A.equal(awal.room.players[0].name, 'Andib');
  for (const n of [1, 2, 3]) A.equal((await post('join', n, { code: code.toLowerCase(), name: 'P' + n, look: 4 })).code, 200); for (const n of [7, 8]) A.equal((await post('join', n, { code, name: 'P' + n })).code, 200); A.equal((await post('join', 4, { code, name: 'Tujuh' })).code, 409); A.equal((await post('sync', 4, { code })).code, 409); for (const n of [7, 8]) await post('leave', n, { code });
  const subs = []; for (const n of [0, 1, 2, 3]) subs.push(await listen(n, code)); await until(() => subs[0].last?.players.filter(p => p.on).length === 4, 6000, 'semua tersambung'); A.equal(new Set(subs[0].last.players.map(p => p.look)).size, 4);
  if (ws) { subs[0].ping(); await until(() => subs[0].pong, 4000, 'balasan ping'); }
  await post('set', 0, { code, mode: 31 }); await post('poke', 1, { code, id: subs[2].last.me }); await until(() => subs[3].sig.length, 4000, 'colekan sampai'); A.equal(subs[3].sig[0].poke, subs[2].last.me);
  let g = (await post('start', 0, { code })).room.game, steps = 0; A.equal(g.players.length, 4); const jeda = [];
  while (g.phase !== 'over') { // tiap langkah dikirim pemain yang sedang giliran, lalu semua orang harus menerima kabarnya
    A.ok(++steps < 700); const n = subs[0].last.players.findIndex(p => p.id === g.players[g.actor].id), w = (await post('sync', n, { code })).room.game, h = w.hands[w.actor], third = w.ctx?.k === '3', best = B.best(h, w.mode).c;
    if (steps % 9 === 0) for (const [i, s] of subs.entries()) if (s.last.game && i !== n) s.last.game.hands.forEach((x, p) => { if (s.last.game.players[p].id !== s.last.me) A.ok(x.every(c => c === ''), 'kartu bocor'); });
    const a = { draw: { t: 'stock' }, discard: { t: 'discard', c: best || h[0] }, two: { t: 'skip' }, ace: { t: 'drop', c: h.find(B.isAce) }, target: third && steps % 2 ? { t: 'skip' } : { t: 'target', to: (w.actor + 1) % w.players.length }, pick: third ? { t: 'pick', i: 0 } : { t: 'ignore' }, peek: { t: steps % 3 ? 'accept' : 'ignore' } }[w.phase], t = Date.now();
    g = (await post('act', n, { code, v: w.v, a })).room.game; A.ok(g.v > w.v, 'langkah sah ditolak: ' + w.phase); await until(() => subs.every(s => s.last.game.v >= g.v), 6000, 'kabar langkah'); jeda.push(Date.now() - t);
  }
  jeda.sort((a, b) => a - b); console.log(`Permainan selesai: ${steps} langkah, semua pemain menerima kabar dalam ${jeda[jeda.length >> 1]} ms (median), paling lama ${jeda.at(-1)} ms`);
  subs[3].stop(); await until(() => subs[0].last.players[3].on === false, 12000, 'pemain putus terlihat'); subs[3] = await listen(3, code); await until(() => subs[0].last.players[3].on === true, 6000, 'pemain kembali');
  await post('start', 0, { code }); await post('leave', 3, { code }); await until(() => subs[0].last.game?.players.length === 3, 6000, 'lanjut bertiga'); await until(() => subs[3].tutup, 6000, 'sambungan yang keluar ditutup');
  for (const n of [2, 1, 0]) await post('leave', n, { code }); A.equal((await post('sync', 0, { code })).code, 409);
  { // sendirian lawan satu bot
    const kode = (await post('create', 5, { name: 'Sendiri', look: 1 })).room.code, s = await listen(5, kode); A.equal((await post('bot', 5, { code: kode })).room.players.length, 2); await post('start', 5, { code: kode }); const t = Date.now(); let g, aku;
    const jalan = () => g.log.some(e => e.p !== aku && ['draw', 'take', 'drop', 'ace'].includes(e.k));
    for (;;) { A.ok(Date.now() - t < 25e3, 'bot tidak melangkah'); await nap(120); g = (await post('sync', 5, { code: kode })).room.game; aku = g.players.findIndex(p => !p.bot); if (g.actor < 0 || jalan()) break; if (g.actor !== aku) continue; const h = g.hands[aku], third = g.ctx?.k === '3';
      await post('act', 5, { code: kode, v: g.v, a: { draw: { t: 'stock' }, discard: { t: 'discard', c: B.best(h, 41).c || h[0] }, two: { t: 'skip' }, ace: { t: 'drop', c: h.find(B.isAce) }, target: third ? { t: 'skip' } : { t: 'target', to: 1 - aku }, pick: third ? { t: 'pick', i: 0 } : { t: 'ignore' }, peek: { t: 'ignore' } }[g.phase] }); }
    console.log(`Bot melangkah sendiri dalam ${((Date.now() - t) / 1000).toFixed(1)} detik`); await post('leave', 5, { code: kode }); await until(() => s.tutup, 6000, 'ruang yang tinggal bot ditutup'); A.equal((await post('sync', 5, { code: kode })).code, 409); }
  console.log(`Semua lolos dalam ${Math.round((Date.now() - t0) / 1000)} detik`); process.exit(0);
})().catch(e => { console.error('GAGAL:', e.message); process.exit(1); });
