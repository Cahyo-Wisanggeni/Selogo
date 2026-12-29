// Mengompres hasil rakit.py menjadi AAC memakai Chrome atau Edge yang sudah terpasang, lalu menaruhnya di web/suara.
// Jalankan: node kemas.js <folder hasil>. Alamat peramban bisa diatur lewat variabel PERAMBAN.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const S = path.join(process.argv[2], 'kemas'), K = path.join(__dirname, '..', '..', 'web', 'suara'); fs.mkdirSync(K, { recursive: true });
const P = [process.env.PERAMBAN, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const kerja = async () => {
  const antre = await (await fetch('/antre.json')).json(), satu = async ({ nama, kanal, kbps }) => {
    const x = new Float32Array(await (await fetch(`/${nama}.f32`)).arrayBuffer()), n = x.length / kanal, isi = []; let salah;
    const e = new AudioEncoder({ output: c => { const b = new Uint8Array(c.byteLength); c.copyTo(b); isi.push(b); }, error: g => { salah = g; } }); e.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: kanal, bitrate: kbps * 1000, aac: { format: 'adts' } });
    for (let i = 0; i < n; i += 4800) { const m = Math.min(4800, n - i), d = new AudioData({ format: 'f32', sampleRate: 48000, numberOfFrames: m, numberOfChannels: kanal, timestamp: Math.round(i / .048), data: x.subarray(i * kanal, (i + m) * kanal) }); e.encode(d); d.close(); if (e.encodeQueueSize > 40) await new Promise(r => setTimeout(r, 2)); }
    await e.flush(); if (salah) throw salah; await fetch(`/simpan/${nama}`, { method: 'POST', body: new Blob(isi) });
  };
  try { for (let i = 0; i < antre.length; i += 4) await Promise.all(antre.slice(i, i + 4).map(satu)); await fetch('/selesai'); } catch (g) { await fetch('/selesai?' + encodeURIComponent(g)); }
};
const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url), nama = path.basename(u.split('?')[0]);
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end(`<script>(${kerja})()</script>`); }
  if (u.startsWith('/simpan/')) { const w = fs.createWriteStream(path.join(K, nama + '.aac')); q.pipe(w); return w.on('finish', () => { console.log(nama, Math.round(w.bytesWritten / 1024), 'KB'); r.end(); }); }
  if (u.startsWith('/selesai')) { r.end(); console.log(u.length > 9 ? 'GAGAL ' + u : 'selesai'); fs.copyFileSync(path.join(S, 'daftar.json'), path.join(K, 'daftar.json')); c.kill(); s.close(); return setTimeout(() => process.exit(u.length > 9 ? 1 : 0), 300); }
  const f = path.join(S, nama); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', () => { c = spawn(P, ['--headless=new', '--no-first-run', `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'kemas-'))}`, `http://localhost:${s.address().port}/`], { stdio: 'ignore' }); }); let c;
