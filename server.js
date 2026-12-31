// Server online SELOGO untuk Node. Tanpa paket tambahan: `node server.js`, lalu buka http://localhost:3000
// Server yang memegang kartu. Tiap pemain hanya dikirimi kartu yang memang boleh ia lihat.
globalThis.crypto ??= require('crypto').webcrypto; // Node 18
const http = require('http'), os = require('os');
const { FILES, file, version, page, worker } = require('./berkas.js');
const { IDLE, SEPI, Oops, code: newCode, okToken, create, view, ops, otomatis, jalan, hilang } = require('./ruang.js');

const PORT = process.env.PORT || 3000, MAX_ROOMS = 5000;
const rooms = new Map(), wires = new WeakMap(), timers = new WeakMap(); // wires: pemain -> sambungannya
const on = p => !!p.bot || (wires.get(p)?.size || 0) > 0;
const send = (p, o) => { const d = `data: ${JSON.stringify(o)}\n\n`; for (const s of wires.get(p) || []) s.write(d); };
function tell(r) { // kabari semua orang di ruang
  r.at = Date.now(); r.rev++; const ms = otomatis(r, on); for (const p of r.players) send(p, view(r, p, on)); jadwal(r, ms);
}
function jadwal(r, ms) { // giliran bot, tenggat, atau pemain yang hilang. Kalau terbangun terlalu dini atau langkahnya batal, dijadwalkan lagi
  clearTimeout(timers.get(r)); if (ms === null) return; const g = r.game;
  timers.set(r, setTimeout(() => { if (r.game !== g) return; const n = otomatis(r, on); if (n === null) return; if (n <= 200 && jalan(r, on)) tell(r); else jadwal(r, otomatis(r, on)); }, ms));
}
function find(code, token) {
  const r = rooms.get(String(code || '').toUpperCase()); if (!r) throw new Oops('Ruang tidak ditemukan. Cek lagi kodenya.');
  return [r, r.players.find(q => q.token === token)];
}
function run(op, b) {
  if (op === 'create') {
    if (rooms.size >= MAX_ROOMS) throw new Oops('Server sedang penuh. Coba lagi nanti.');
    let c; do c = newCode(); while (rooms.has(c)); const r = create(c, b); rooms.set(c, r); tell(r); return r;
  }
  const [r, p] = find(b.code, b.token); if (!p && op !== 'join') throw new Oops(hilang(r, b.token));
  const was = r.players, out = ops[op](b, r, p, on);
  for (const q of was) if (!r.players.includes(q)) { if (out?.usir) send(q, { usir: out.usir }); for (const s of wires.get(q) || []) s.end(); }
  if (!r.players.length) rooms.delete(r.code);
  if (out?.sig) for (const q of r.players) send(q, { sig: out.sig });
  if (!SEPI.includes(op) || out?.ubah) tell(r);
  return r;
}
const lan = () => { const a = Object.values(os.networkInterfaces()).flat().find(x => x.family === 'IPv4' && !x.internal); return a ? `http://${a.address}:${server.address().port}` : ''; };
const asal = req => { const h = req.headers.host || ''; return /^[\w.:[\]-]+$/.test(h) ? `${/^https/.test(req.headers['x-forwarded-proto'] || '') ? 'https' : 'http'}://${h}` : ''; };
const near = host => (/^(localhost|127\.|\[::1\])/.test(host || '') ? lan() : ''); // dibuka di komputer server sendiri: undangan harus memakai alamat Wi-Fi

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  res.setHeader('x-content-type-options', 'nosniff');

  if (req.method === 'GET' && url.pathname === '/api/events') {
    try {
      const token = url.searchParams.get('token'), [r, p] = okToken(token) ? find(url.searchParams.get('code'), token) : [];
      if (!p) throw new Oops('Kamu tidak ada di ruang ini.');
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
      res.write('retry: 1500\n\n');
      if (!wires.has(p)) wires.set(p, new Set()); wires.get(p).add(res); tell(r);
      const hb = setInterval(() => res.write('data: {"hb":1}\n\n'), 10e3); // detak: pemain tahu sambungannya masih hidup
      req.on('close', () => { clearInterval(hb); if (wires.get(p).delete(res) && r.players.includes(p)) { p.lost = Date.now(); tell(r); } });
    } catch (e) { json(404, { err: e instanceof Oops ? e.message : 'Gagal' }); }
    return;
  }

  const op = url.pathname.startsWith('/api/') && url.pathname.slice(5);
  if (op) {
    if (req.method !== 'POST' || (op !== 'create' && !Object.hasOwn(ops, op))) return json(404, { err: 'Tidak ada' });
    let body = '', big = false;
    req.on('data', d => { body += d; if (body.length > 4096 && !big) { big = true; json(413, { err: 'Terlalu besar' }); req.destroy(); } });
    req.on('end', () => {
      if (big) return;
      try {
        const b = JSON.parse(body || '{}'); if (!b || !okToken(b.token)) return json(400, { err: 'Permintaan tidak sah' });
        const r = run(op, b), p = r.players.find(q => q.token === b.token);
        json(200, p ? { room: view(r, p, on) } : {});
      } catch (e) {
        if (!(e instanceof Oops || e instanceof SyntaxError)) console.error(e);
        json(e instanceof Oops ? 409 : 400, { err: e instanceof Oops ? e.message : 'Permintaan tidak sah' });
      }
    });
    return;
  }

  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (req.method !== 'GET' || (name !== 'sw.js' && !FILES.includes(name))) { res.writeHead(404); return res.end('Tidak ada'); }
  let f; try { f = name === 'index.html' ? page({ SELOGO_LAN: near(req.headers.host) }, asal(req)) : name === 'sw.js' ? worker() : file(name); } catch (e) { console.error(e.message); res.writeHead(404); return res.end('Tidak ada'); }
  const keep = url.searchParams.get('v') === version() ? 'public, max-age=31536000, immutable' : 'no-cache';
  const head = { 'content-type': f.type, 'cache-control': keep, etag: f.tag, vary: 'accept-encoding' };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head); return res.end(); }
  const zip = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (zip) head['content-encoding'] = 'gzip';
  res.writeHead(200, head); res.end(zip ? f.gz : f.raw);
});

setInterval(() => { const t = Date.now(); for (const [c, r] of rooms) if (t - r.at > IDLE) rooms.delete(c); }, 600e3).unref();

server.listen(PORT, () => {
  console.log(`SELOGO jalan di http://localhost:${PORT}`);
  for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`HP di Wi-Fi yang sama: http://${a.address}:${PORT}`);
});
