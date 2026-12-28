// Membuat web/wajah-0.webp sampai web/wajah-7.webp dari model 3D di tokoh.js: lima ekspresi berjajar (biasa, menang, kalah, kaget, marah).
// Hanya perlu dijalankan kalau bentuk tokoh berubah. Butuh Playwright: node alat/wajah.js [ukuran]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..'), WEB = path.join(DIR, 'web'), PX = +process.argv[2] || 224, html = `<!doctype html><meta charset="utf-8"><canvas id="c" style="width:640px;height:640px"></canvas>${['dadu', 'engine', 'art', 'jurus', 'three', 'world', 'bahan', 'efek', 'hiasan', 'sekitar', 'tokoh', 'scene'].map(f => `<script src="/${f}.js"></script>`).join('')}`;
const srv = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(html); } const n = path.basename(q.url), f = [WEB, DIR].map(d => path.join(d, n)).find(fs.existsSync); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(fs.readFileSync(f)); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 640 } }); await p.goto('http://127.0.0.1:' + srv.address().port);
  const out = await p.evaluate(async PX => {
    const M = await BK.scene(document.querySelector('#c'), { fixed: true }), all = Array.from({ length: BK.world.CAST }, (_, i) => i), rows = await M.portraits(PX * 3, all), res = [];
    for (const row of rows) { // digambar tiga kali lebih besar lalu dikecilkan bertahap: tepinya halus
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = PX * 5; c.height = PX; x.imageSmoothingQuality = 'high';
      for (const [k, m] of ['idle', 'win', 'bust', 'oh', 'marah'].entries()) { const im = await createImageBitmap(await (await fetch(row[m])).blob(), { resizeWidth: PX, resizeHeight: PX, resizeQuality: 'high' }); x.drawImage(im, k * PX, 0); }
      res.push(c.toDataURL('image/webp', .74).split(',')[1]);
    }
    return res;
  }, PX);
  let sum = 0; out.forEach((d, i) => { const f = Buffer.from(d, 'base64'); sum += f.length; fs.writeFileSync(path.join(WEB, `wajah-${i}.webp`), f); }); console.log(out.length, 'berkas,', Math.round(sum / 1024), 'KB'); await b.close(); srv.close();
});
