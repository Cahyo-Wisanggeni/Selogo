// SELOGO di Cloudflare Workers. Halaman dilayani langsung dari Worker; tiap ruang hidup di satu Durable Object.
// Objek itu memegang kartunya, menyimpannya di disk setiap ada perubahan, dan boleh tidur saat semua pemain diam.
import { ruang, BERKAS, VERSI, VIDEO } from './isi.js'; // dibuat oleh rakit.js
const { IDLE, SEPI, Oops, code: kodeBaru, okToken, create, view, ops, otomatis, jalan } = ruang;

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const kode = c => { c = String(c || '').toUpperCase(); return /^[A-Z]{4}$/.test(c) && c; };
const HILANG = 'Ruang tidak ditemukan. Cek lagi kodenya.';

export default {
  async fetch(req, env) {
    const url = new URL(req.url), name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1), pintu = c => env.RUANG.get(env.RUANG.idFromName(c));
    if (name === 'api/events') { const c = kode(url.searchParams.get('code')); return c ? pintu(c).fetch(req) : json({ err: HILANG }, 404); }
    if (name === 'demo.mp4' && req.method === 'GET') return video(req);
    if (!name.startsWith('api/')) return berkas(req, name, url);

    const op = name.slice(4); if (req.method !== 'POST' || (op !== 'create' && !Object.hasOwn(ops, op))) return json({ err: 'Tidak ada' }, 404);
    if (+req.headers.get('content-length') > 4096) return json({ err: 'Terlalu besar' }, 413);
    let b; try { b = JSON.parse((await req.text()).slice(0, 4097)); } catch { /* dijawab di bawah */ }
    if (!b || !okToken(b.token)) return json({ err: 'Permintaan tidak sah' }, 400);
    const kirim = c => pintu(c).fetch('https://ruang/' + op, { method: 'POST', body: JSON.stringify({ ...b, code: c }) });
    if (op !== 'create') { const c = kode(b.code); return c ? kirim(c) : json({ err: HILANG }, 409); }
    for (let i = 0; i < 6; i++) { const r = await kirim(kodeBaru()); if (r.status !== 423) return r; } // 423: kode itu sedang dipakai
    return json({ err: 'Server sedang penuh. Coba lagi nanti.' }, 409);
  },
};

function berkas(req, name, url) {
  const f = Object.hasOwn(BERKAS, name) && BERKAS[name]; if (!f || req.method !== 'GET') return new Response('Tidak ada', { status: 404 });
  // Beberapa detik setelah pemasangan, versi lama dan baru hidup berdampingan. Kode dari versi lain ditolak, lalu halaman memuat ulang sendiri (lihat berkas.js).
  const v = url.searchParams.get('v'); if (v && v !== VERSI && /\.(js|css)$/.test(name)) return new Response('Versi lain', { status: 409, headers: { 'cache-control': 'no-store' } });
  const h = { 'content-type': f.type, etag: f.tag, 'cache-control': v === VERSI ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };
  if ((req.headers.get('if-none-match') || '').replace(/^W\//, '') === f.tag) return new Response(null, { status: 304, headers: h });
  if (name === 'index.html') return new Response(new TextDecoder().decode(f.data).replaceAll('__ASAL__', url.origin), { headers: h });
  if (!f.gz) return new Response(f.data, { headers: h });
  return new Response(f.data, { headers: { ...h, 'content-encoding': 'gzip' }, encodeBody: 'manual' }); // sudah dikompres saat dirakit
}

// Video demo untuk README. Berkasnya tinggal di repo; GitHub mengirimnya sebagai unduhan, jadi di sini diteruskan sebagai video.
// Permintaan sepotong-sepotong ikut diteruskan, karena pemutar di iPhone membutuhkannya.
async function video(req) {
  const minta = req.headers.get('range'), r = await fetch(`https://raw.githubusercontent.com/Cahyo-Wisanggeni/Selogo/${VIDEO}/docs/demo.mp4`, { headers: minta ? { range: minta } : {}, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 86400, '300-599': 0 } } });
  if (!r.ok && r.status !== 416) return new Response('Tidak ada', { status: 404 });
  const h = new Headers({ 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' });
  for (const k of ['content-length', 'content-range']) if (r.headers.has(k)) h.set(k, r.headers.get(k));
  return new Response(r.body, { status: r.status, headers: h });
}

export class Ruang {
  constructor(ctx) {
    this.ctx = ctx; this.r = null; this.mati = new WeakSet();
    this.on = p => !!p.bot || ctx.getWebSockets(p.id).some(w => w.readyState === 1 && !this.mati.has(w));
    ctx.blockConcurrencyWhile(async () => { this.r = (await ctx.storage.get('r')) || null; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // detak dijawab tanpa membangunkan ruang yang tidur
  }
  async fetch(req) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/events') {
        if (req.headers.get('upgrade') !== 'websocket') return json({ err: 'Perlu WebSocket' }, 426);
        const token = url.searchParams.get('token'), p = okToken(token) && this.r?.players.find(q => q.token === token); if (!p) return json({ err: 'Kamu tidak ada di ruang ini.' }, 404);
        const [sini, sana] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(sana, [p.id]); this.tell();
        return new Response(null, { status: 101, webSocket: sini });
      }
      return this.run(url.pathname.slice(1), await req.json());
    } catch (e) {
      if (!(e instanceof Oops)) console.error(e);
      return json({ err: e instanceof Oops ? e.message : 'Permintaan tidak sah' }, e instanceof Oops ? 409 : 400);
    }
  }
  run(op, b) {
    if (op === 'create') {
      if (this.r && Date.now() - this.r.at < IDLE) return json({}, 423);
      this.r = create(b.code, b); this.tell(); return json({ room: view(this.r, this.r.players[0], this.on) });
    }
    const r = this.r; if (!r) throw new Oops(HILANG);
    const p = r.players.find(q => q.token === b.token); if (!p && op !== 'join') throw new Oops(ruang.hilang(r, b.token));
    const was = r.players, out = ops[op](b, r, p, this.on);
    for (const q of was) if (!r.players.includes(q)) for (const w of (out?.usir && this.send(q, { usir: out.usir }), this.ctx.getWebSockets(q.id))) { this.mati.add(w); w.close(1000, 'keluar'); }
    if (!r.players.length) { this.r = null; this.ctx.storage.deleteAlarm(); this.ctx.storage.deleteAll(); return json({}); }
    if (out?.sig) for (const q of r.players) this.send(q, { sig: out.sig });
    if (!SEPI.includes(op) || out?.ubah) this.tell();
    const aku = r.players.find(q => q.token === b.token); return json(aku ? { room: view(r, aku, this.on) } : {});
  }
  send(p, o) { const d = JSON.stringify(o); for (const w of this.ctx.getWebSockets(p.id)) if (!this.mati.has(w)) try { w.send(d); } catch { /* sedang menutup */ } }
  tell() { // simpan dulu, lalu kabari semua orang di ruang
    const r = this.r; r.at = Date.now(); r.rev++; const ms = otomatis(r, this.on);
    this.ctx.storage.put('r', r); this.ctx.storage.setAlarm(r.at + (ms ?? IDLE));
    for (const p of r.players) this.send(p, view(r, p, this.on));
  }
  alarm() { // giliran bot atau pemain yang hilang, atau ruang yang sudah lama sepi
    const r = this.r; if (!r) return; const ms = otomatis(r, this.on);
    if (ms > 200) return this.ctx.storage.setAlarm(Date.now() + ms); // terbangun terlalu dini
    if (ms !== null) { if (jalan(r, this.on)) return this.tell(); const lagi = otomatis(r, this.on); if (lagi !== null) return this.ctx.storage.setAlarm(Date.now() + Math.max(150, lagi)); } // langkahnya batal: jadwalkan yang berikutnya
    if (Date.now() - r.at < IDLE - 1000) return this.ctx.storage.setAlarm(r.at + IDLE);
    for (const w of this.ctx.getWebSockets()) w.close(1000, 'sepi');
    this.r = null; return this.ctx.storage.deleteAll();
  }
  webSocketMessage() { /* pemain mengirim langkah lewat POST; di sini hanya "ping" yang dijawab otomatis */ }
  webSocketClose(ws) {
    this.mati.add(ws); try { ws.close(1000); } catch { /* sudah tertutup */ }
    const p = this.r?.players.find(q => q.id === this.ctx.getTags(ws)[0]); if (p && !this.on(p)) { p.lost = Date.now(); this.tell(); }
  }
  webSocketError(ws) { this.webSocketClose(ws); }
}
