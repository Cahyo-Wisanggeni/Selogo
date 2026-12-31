// Menjalankan semua tes, sebanyak inti prosesornya (paling sedikit dua). Cloudflare menjalankan ini sebelum memasang, di mesin yang intinya sedikit.
const { spawn } = require('child_process'), path = require('path'), os = require('os'), INTI = Math.max(2, os.availableParallelism?.() ?? os.cpus().length);
const jobs = [['server.test.js'], ['rules.test.js'], ['shuffle.test.js'], ['worker.test.js'], ['bot.test.js'], ['timer.test.js'], ['sapa.test.js'], ['nonton.test.js'], ['tahan.test.js'], ['dadu.test.js'], ['ultimate.test.js'], ['oyen.test.js'], ['bahasa.test.js'], ['dadu-ruang.test.js', '260'], ['dadu-ruang.test.js', '260'], ...[0, 1, 2].map(i => ['kacau.test.js', String(i), '96']), ...[0, 1, 2, 3].map(i => ['sim.test.js', String(i), '500'])];
let bad = 0;
const jalan = ([f, ...a]) => new Promise(ok => spawn(process.execPath, [path.join(__dirname, f), ...a], { stdio: 'inherit' }).on('exit', c => { if (c) { bad++; console.error('GAGAL: ' + f, ...a); } ok(); }));
const pekerja = async () => { for (let j; (j = jobs.shift());) await jalan(j); };
Promise.all(Array.from({ length: INTI }, pekerja)).then(() => { console.log(bad ? `${bad} tes gagal` : 'Semua tes lolos'); process.exit(bad ? 1 : 0); });
