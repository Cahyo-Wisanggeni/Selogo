// Server Cloudflare: kode worker yang asli, dengan Durable Object, WebSocket, dan jam tiruan. Ruangnya sesekali "tidur" lalu dibangun lagi dari simpanannya, seperti di Cloudflare.
const A = require('assert'), fs = require('fs'), path = require('path'), ruang = require('../ruang.js'), B = require('../engine.js'), asli = Date.now; let kini = 1e12; Date.now = () => kini;
const kode = fs.readFileSync(path.join(__dirname, '../cloudflare/worker.js'), 'utf8').replace(/^import .*$/m, '').replace('export default {', 'const pintuDepan = {').replace('export class Ruang', 'class Ruang');
const Respons = class { constructor(isi, o = {}) { this.isi = isi; this.status = o.status || 200; this.webSocket = o.webSocket; } async json() { return JSON.parse(this.isi); } };
const { pintuDepan, Ruang } = new Function('ruang', 'BERKAS', 'VERSI', 'VIDEO', 'Response', 'WebSocketPair', 'WebSocketRequestResponsePair', 'console', kode + '\nreturn { pintuDepan, Ruang };')(ruang, {}, 'uji', '', Respons, class { constructor() { const a = { pesan: [] }, b = { readyState: 1, send: d => a.pesan.push(d), close() { this.readyState = 3; } }; a.lawan = b; this[0] = a; this[1] = b; } }, class {}, { ...console, error: e => { throw e; } });
let terbesar = 0;
class Objek { // satu Durable Object: simpanan, alarm, dan soketnya tetap ada walau objeknya dibangun ulang
  constructor() { this.isi = new Map(); this.alarm = null; this.soket = []; this.bangun(); }
  bangun() {
    const o = this; this.ctx = { setWebSocketAutoResponse() {}, blockConcurrencyWhile: f => (o.siap = f()), acceptWebSocket: (w, tag) => o.soket.push({ w, tag }), getWebSockets: t => o.soket.filter(x => x.w.readyState === 1 && (!t || x.tag.includes(t))).map(x => x.w), getTags: w => o.soket.find(x => x.w === w).tag,
      storage: { get: async k => (o.isi.has(k) ? JSON.parse(o.isi.get(k)) : undefined), put: (k, v) => { const d = JSON.stringify(v); terbesar = Math.max(terbesar, d.length); o.isi.set(k, d); }, setAlarm: t => { o.alarm = t; }, deleteAlarm: () => { o.alarm = null; }, deleteAll: () => { o.isi.clear(); o.alarm = null; } } };
    this.r = new Ruang(this.ctx);
  }
  async fetch(url, init) { await this.siap; return this.r.fetch(typeof url === 'string' ? { url, headers: new Map(), json: async () => JSON.parse(init.body) } : url); }
}
const objek = new Map(), env = { RUANG: { idFromName: c => c, get: c => { if (!objek.has(c)) objek.set(c, new Objek()); return objek.get(c); } } }, T = i => ('token' + i).padEnd(20, 'x'), acak = n => Math.floor(Math.random() * n);
const kirim = async (op, b, status = 200) => { const d = JSON.stringify(b), r = await pintuDepan.fetch({ url: 'https://selogo/api/' + op, method: 'POST', headers: new Map([['content-length', String(d.length)]]), text: async () => d }, env); if (status) A.equal(r.status, status, `${op}: ${r.isi}`); return r.json(); };
const sambung = async (c, i) => { const r = await pintuDepan.fetch({ url: `https://selogo/api/events?code=${c}&token=${T(i)}`, method: 'GET', headers: new Map([['upgrade', 'websocket']]) }, env); A.equal(r.status, 101); return r.webSocket; };
(async () => {
  const hit = {}; let langkah = 0;
  for (let g = 0; g < 24; g++) {
    const c = (await kirim('create', { token: T(0), name: 'Host', look: 0 })).room.code, o = objek.get(c), n = 2 + g % 4, orang = 2; await kirim('join', { token: T(1), name: 'Tamu', look: 1, code: c }); for (let i = orang; i < n; i++) await kirim('bot', { token: T(0), code: c });
    A.equal((await kirim('set', { token: T(1), code: c, ulti: true })).room.ulti, false, 'hanya host yang mengatur');
    const { room } = await kirim('set', { token: T(0), code: c, ulti: g % 3 > 0, chaos: g % 2 > 0, dadu: [0, 2, 3][g % 3], mode: g % 4 ? 41 : 31, sessions: 1 + g % 2, timer: 10 }); A.equal(room.ulti, g % 3 > 0); A.equal(room.chaos, g % 2 > 0);
    const S = [await sambung(c, 0), await sambung(c, 1)]; await kirim('start', { token: T(0), code: c });
    for (let k = 0; ; k++) {
      A.ok(k < 6000, 'permainan di worker tidak selesai'); const s = o.r.r.game; langkah++; if (s.phase === 'over') break; if (!acak(9)) { o.bangun(); await o.siap; } // tertidur, lalu bangun lagi dari simpanan
      for (const [i, w] of S.entries()) if (w.lawan.readyState === 1) { const v = JSON.parse(w.pesan.at(-1)); A.equal(v.game.v, o.r.r.game.v, 'kabar tertinggal'); A.ok(!v.game.rng && !v.game.ult?.foto && !JSON.stringify(v).includes(T(1 - i)), 'rahasia bocor'); w.pesan.length = 0; w.pesan.push(JSON.stringify(v)); }
      for (const e of s.ev) if (['klaim', 'ulti', 'putar', 'amuk', 'juara'].includes(e.k)) hit[e.k] = (hit[e.k] || 0) + 1;
      if (s.phase === 'end') { await kirim('act', { token: T(0), code: c, v: s.v, a: { t: 'next' } }); continue; }
      if (!acak(5)) await kirim('act', { token: T(acak(2)), code: c, v: s.v, a: { t: ['usil', 'elus', 'klaim', 'putar'][acak(4)] } }, 0);
      if (!acak(40)) { const i = acak(2), w = S[i].lawan; if (w.readyState === 1) { w.readyState = 3; o.r.webSocketClose(w); S[i] = await sambung(c, i); } } // terputus, lalu tersambung lagi
      if (o.r.r.game !== s && o.r.r.game.v !== s.v) continue; A.ok(o.alarm !== null, 'alarm hilang'); kini = Math.max(kini + 1, o.alarm); o.alarm = null; await o.r.alarm(); // semua yang tidak ditekan orang jalan lewat alarm
    }
    await kirim('leave', { token: T(1), code: c }); await kirim('leave', { token: T(0), code: c }); A.equal(o.isi.size, 0, 'ruang kosong harus terhapus');
  }
  A.ok(hit.klaim && hit.ulti && hit.amuk && hit.juara); A.ok(terbesar < 100e3, 'simpanan ruang terlalu besar: ' + terbesar); // batas Durable Object 128 KB
  Date.now = asli; console.log(`Worker OK: 24 permainan, ${langkah} langkah, simpanan terbesar ${Math.round(terbesar / 1024)} KB, ${Object.entries(hit).map(([k, v]) => k + ' ' + v).join(', ')}`);
})().catch(e => { console.error(e); process.exit(1); });
