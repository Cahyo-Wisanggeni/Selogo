// Menjalankan semua tes aturan bersamaan.
const { spawn } = require('child_process'), path = require('path');
const jobs = [['rules.test.js'], ['shuffle.test.js'], ['server.test.js'], ['worker.test.js'], ['bot.test.js'], ['timer.test.js'], ['sapa.test.js'], ['nonton.test.js'], ['tahan.test.js'], ['dadu.test.js'], ['ultimate.test.js'], ['oyen.test.js'], ['bahasa.test.js'], ['dadu-ruang.test.js', '260'], ['dadu-ruang.test.js', '260'], ...[0, 1, 2].map(i => ['kacau.test.js', String(i), '96']), ...[0, 1, 2, 3].map(i => ['sim.test.js', String(i), '500'])];
let bad = 0;
Promise.all(jobs.map(([f, ...a]) => new Promise(ok => spawn(process.execPath, [path.join(__dirname, f), ...a], { stdio: 'inherit' }).on('exit', c => { if (c) { bad++; console.error('GAGAL: ' + f, ...a); } ok(); })))).then(() => { console.log(bad ? `${bad} tes gagal` : 'Semua tes lolos'); process.exit(bad ? 1 : 0); });
