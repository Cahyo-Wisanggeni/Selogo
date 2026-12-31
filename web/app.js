// Tampilan dan alur SELOGO. Dunia 3D (scene.js) dimuat belakangan dan boleh tidak ada: tanpa itu dipakai meja 2D.
{
const screen_ = window.screen, B = window.Selogo, BOT = window.SelogoBot, { art, sound, nets, bahasa: BHS } = window.BK, { tr, trn, pesan } = BHS, U = B.ULTI, O = B.OYEN, PANGGUNG = U.PANGGUNG; if (BHS.awal) BHS.pasang(BHS.awal); document.documentElement.classList.remove('nanti'); // kamusnya sudah dimuat bersama halaman; kalau gagal, tetap bahasa Indonesia
const $ = (q, r = document) => r.querySelector(q), all = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => String(n).replace('-', '−');
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const k of ['token', 'set', 'local', 'room', 'tutor']) try { const v = localStorage.getItem('boker.' + k); if (v !== null) { if (localStorage.getItem('selogo.' + k) === null) localStorage.setItem('selogo.' + k, v); localStorage.removeItem('boker.' + k); } } catch { /* penyimpanan diblokir */ } // simpanan dari nama lama game ini
const mem = {
  get(k) { try { return JSON.parse(localStorage.getItem('selogo.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('selogo.' + k) : localStorage.setItem('selogo.' + k, JSON.stringify(v)); } catch { /* penyimpanan diblokir: jalan tanpa ingatan */ } },
};
const LOGO = { S: 'waru', H: 'hati', C: 'keriting', D: 'wajik' };
const ico = s => `<svg aria-hidden="true"><use href="#${s}"/></svg>`;
const say = c => tr('{0} ' + LOGO[B.suit(c)], B.rank(c));
const dan = L => L.reduce((a, b) => tr`${a} dan ${b}`, L.shift() ?? ''), ramai = (k, n, ...v) => tr(n > 1 ? k + '|n' : k, ...v); // ramai: pemenangnya lebih dari satu

/* ---------- gambar ---------- */
{
  const st = document.createElement('style');
  st.textContent = art.FOLK.map(([, c], i) => `.a-${i}{--a:${c}}.a-${i} i{background-image:url("wajah-${i}.webp${window.SELOGO_SERVER ? '?v=' + window.SELOGO_SERVER : ''}")}`).join(''); document.head.append(st);
}
const muka = document.createElement('style'), dek = document.createElement('style'); document.head.append(muka, dek);
const punggung = i => { // punggung kartu ikut latar
  art.punggung(i); const k = [art.tema.i, i].join(), pasang = u => { if (k === [art.tema.i, art.punggung.i].join()) dek.textContent = art.cssKartu('back') + `.l .cards .card,.r .cards .card{background:#fff url("${u}") center/100% 100%}`; };
  if (art.tema.i) { dek.textContent = art.cssKartu('back'); art.sisi().then(pasang, () => {}); } else pasang(art.sideURL());
};
let dipakai = '';
async function kartu(i, skill = B.SKILL) { // tema kartu pilihan pemain, dan tanda skill yang sedang jalan
  const k = i + skill; if (k === dipakai) return; if (i && !dipakai) kartu(0, skill); dipakai = k;
  if (i) try { await art.muat(); } catch { if (dipakai === k) { dipakai = ''; if (where === 'home') toast(tr`Kartu Klasik belum bisa dimuat. Cek koneksimu.`); return art.tema.i ? undefined : kartu(0, skill); } return; }
  if (dipakai !== k) return; Object.assign(art.tema, { i, skill }); muka.textContent = B.SUITS.flatMap(s => B.RANKS.map(r => art.cssKartu(r + s))).join('\n'); punggung(art.punggung.i); sizes = null; D3?.kartu();
}
const card = (c, x = '') => (B.isCard(c) ? `<span class="card k-${c} ${x}" data-c="${c}"></span>` : `<span class="card k-back back ${x}"></span>`);
const mini = c => `<span class="card mini k-${B.isCard(c) ? c : 'back'}" style="--w:23px"></span>`;
const av = (i, mood = 'idle', x = '') => `<span class="av a-${i} ${x}"><i class="${mood}"></i></span>`; // wajah avatar nomor i; ekspresinya: idle, win, bust
const face = (i, mood) => av(i, mood, 'face');

/* ---------- status aplikasi ---------- */
const TOKEN = mem.get('token') || (() => { const t = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); mem.set('token', t); return t; })();
const set = { mode: 41, sessions: 1, names: ['Pemain 1', 'Pemain 2'], me: '', tab: 'net', vol: 75, mus: 45, bisu: false, latar: 0, bantu: false, cepat: false, calm: false, flat: false, looks: null, rupa: -1, bots: 3, level: 2, isi: false, skill: B.SKILL, timer: 0, dadu: 0, ulti: false, chaos: false, kartu: 0, grafis: 0, mutu: 2, pov: 1, pegang: 0, ramai: 1, usil: true, peka: 50, arah: 'landscape', bahasa: 'id', ...mem.get('set') }; // grafis: 0 otomatis, 1 hemat, 2 penuh; mutu: tingkat terakhir yang terbukti lancar di perangkat ini
if (set.versi !== 2) { for (const k of ['calm', 'flat', 'bantu', 'cepat']) set[k] = false; set.versi = 2; } // simpanan lama: mulai dari bawaan yang baru
if (set.mesin !== 2) { set.mesin = 2; set.mutu = 2; set.tajam = 0; delete set.halus; if (set.sejak) { set.flat = false; delete set.sejak; } } // cara menggambarnya jauh lebih ringan dari sebelumnya: tingkat kualitas yang dulu diturunkan otomatis dinilai lagi dari atas
if (set.flat && set.sejak && Date.now() - set.sejak > 3 * 864e5) { set.flat = false; delete set.sejak; } // dipindah otomatis karena terasa berat: beberapa hari kemudian meja 3D dicoba lagi
if (!set.empat) { set.empat = 1; if (set.skill) set.skill += '4'; } // perisai kartu 4 datang belakangan: menyala juga di simpanan lama, kecuali semua skillnya memang dimatikan
set.names = Array.from({ length: B.MAKS }, (_, i) => (Array.isArray(set.names) && typeof set.names[i] === 'string' ? set.names[i] : ''));
if (![1, 2, 3].includes(set.level)) set.level = 2; if (!(Number.isInteger(set.bots) && set.bots >= 1 && set.bots < B.MAKS)) set.bots = 3;
set.skill = B.susun(set.skill); if (!B.TIMER.includes(set.timer)) set.timer = 0; if (!B.DADU.DADU.includes(set.dadu)) set.dadu = 0; set.ulti = !!set.ulti; set.chaos = !!set.chaos; if (!art.KARTU[set.kartu]) set.kartu = 0;
const isLook = k => Number.isInteger(k) && k >= 0 && k < B.LOOKS, deck12 = Array.from({ length: B.LOOKS }, (_, k) => k).sort(() => Math.random() - .5);
// Hanya yang berubah di jendela ini yang ditulis, jadi jendela lain yang masih terbuka tidak menimpa pilihan tema dan setelan terbaru.
const huruf = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); let tulisan = huruf(mem.get('set') || {}); // isi simpanan terakhir yang diketahui jendela ini
const save = () => { const kini = mem.get('set') || {}; for (const k in set) if (JSON.stringify(set[k]) !== tulisan[k]) kini[k] = set[k]; for (const k in tulisan) if (!(k in set)) delete kini[k]; mem.set('set', kini); tulisan = huruf(set); };
{ const g = mem.get('local'); if (g?.players?.some?.(p => p?.look >= B.LOOKS)) { g.players.forEach((p, i) => { p.look = i; }); mem.set('local', g); } } // simpanan dari versi lama yang avatarnya lebih banyak
if (!isLook(set.rupa)) { set.rupa = deck12[0]; save(); } // pemain baru dapat avatar acak
if (!Array.isArray(set.looks) || !set.looks.every(isLook) || new Set(set.looks).size !== set.looks.length) set.looks = []; set.looks = [...set.looks, ...deck12.filter(k => !set.looks.includes(k))].slice(0, B.MAKS);
let kind = null;      // 'local' | 'net'
let full = null;      // state lengkap untuk satu perangkat
let net = null, room = null;
let G = null;         // tampilan state yang sedang digambar (sudah disensor)
let V = 0;            // pemain yang duduk di sisi bawah
let open = false;     // satu perangkat: kartu pemain ini sudah dibuka?
let undi = false; // empat kartu skill sedang diundi, isinya belum boleh terlihat di pinggir meja
let gulung = false; // dadu giliran pertama sesi sedang menggelinding
let banyak = []; // kartu sendiri yang sedang dipilih untuk skill dadu
let sel = null, busy = false, queue = [], epoch = 0, spin = false, dealing = false;
let fresh = -1e5, keys = false; // kapan meja terakhir berubah; pemain memakai keyboard?
let D3 = null, where = 'home', awal = false; // awal: beranda pembuka, sebelum tombol Main ditekan
const deep = () => !!D3 && root.classList.contains('tiga'), mataku = () => deep() && !!set.pov && where === 'game' && $('#result').hidden && !root.classList.contains('juara'); // mataku: meja sedang dilihat dari mata pemain
// Kursi di layar. Sampai 4 pemain: tempat tetap di meja persegi. 5-6 pemain: meja panjang 1-2-1-2, setiap orang melihat dirinya di ujung bawah dan urutan main tetap searah jarum jam.
const RUPA6 = { 5: [10, 11, 12, 13, 16], 6: [10, 11, 12, 13, 14, 15] }, kursiN = (n, i, aku, asal = B.seats(n)) => (n > 4 ? RUPA6[n][(i - aku + n) % n] : asal[i]), kursi = (s, p, v = V) => kursiN(s.players.length, p, v, s.players.map(q => q.seat));
const nonton = () => kind === 'net' && room?.status === 'wait'; // datang di tengah permainan
const look = p => G.players[p].look ?? G.players[p].seat; // rupa karakter pemain
const laju = () => (set.cepat ? 2.2 : mataku() ? 1.2 : 1.35), rest = ms => wait(ms / laju()); // kecepatan kartu dan kamera

/* ---------- umpan balik ---------- */
const still = matchMedia('(prefers-reduced-motion:reduce)');
const calm = () => still.matches || set.calm;
const buzz = p => { if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(p); } catch { /* tidak didukung */ } };
// Satu pintu untuk semua efek: kecil = suara saja, sedang = tulisan + goyang tipis, besar = perayaan.
function feel(tier, key, text) {
  sound.play(key);
  if (tier === 'small') return;
  if (text) pop(text, tier === 'large' ? 1500 : 1100);
  if (kind === 'net' || tier === 'large') buzz(tier === 'large' ? [60, 50, 120] : 30);
  if (calm()) return;
  if (mataku()) return D3.mata.hentak(0, tier === 'large' ? -1.1 : -.5, .3);
  const t = tier === 'large' ? 1 : .4, el = deep() ? $('#dunia') : $('#stage .table');
  el?.animate(Array.from({ length: 9 }, (_, i) => { const k = t * t * (1 - i / 8) ** 2; return { transform: `translate(${Math.sin(i * 2.6) * 14 * k}px,${Math.sin(i * 3.4 + 1) * 9 * k}px)` }; }), { duration: 380 });
  if (tier === 'large' && !deep()) for (let i = 0; i < 26; i++) {
    const e = document.createElement('span'); e.className = 'bit'; e.innerHTML = ico('SHCD'[i % 4]); e.style.cssText = `left:${(i * 37 + 11) % 100}%;color:${['var(--aksi)', '#fff', 'var(--utama)', 'var(--lembut)'][i % 4]}`;
    document.body.append(e);
    e.animate([{ transform: 'translateY(-8vh) rotate(0)' }, { transform: `translateY(108vh) rotate(${(i % 2 ? 1 : -1) * (200 + i * 20)}deg)` }], { duration: 1500 + (i * 131) % 1300, delay: (i * 53) % 500, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' });
    setTimeout(() => e.remove(), 3500);
  }
}
function pop(t, ms = 1100) {
  const b = $('#stage')?.getBoundingClientRect(); if (!b?.width) return;
  for (const e of all('.pop')) e.remove();
  const e = document.createElement('div'); e.className = 'pop'; e.textContent = t; e.style.left = b.x + b.width / 2 + 'px'; e.style.top = b.y + b.height * .46 + 'px';
  document.body.append(e);
  if (!calm()) e.animate([{ scale: .3, opacity: 0 }, { scale: 1.14, opacity: 1, offset: .18 }, { scale: 1, opacity: 1, offset: .28 }, { scale: 1, opacity: 1, offset: .8 }, { scale: 1.1, opacity: 0 }], { duration: ms, fill: 'forwards' });
  setTimeout(() => e.remove(), ms);
}
function sorakTulisan(t, kecil, ms) { // tulisan kemenangan: hurufnya berjatuhan satu per satu lalu melompat bergantian
  for (const e of all('.pop,.raya')) e.remove(); const e = document.createElement('div'); e.className = 'raya'; e.style.setProperty('--n', Math.max(7, [...t].length)); const b = document.createElement('b'); e.append(b); e.setAttribute('aria-hidden', 'true');
  [...t].forEach((c, i) => { const x = document.createElement('i'); x.textContent = c === ' ' ? '\u00a0' : c; b.append(x); x.animate([{ transform: 'translateY(-60vh) rotate(-24deg)', opacity: 0 }, { transform: 'translateY(9%) scale(1.14,.82)', opacity: 1, offset: .62 }, { transform: 'translateY(-9%) scale(.95,1.07)', offset: .8 }, { transform: 'none' }], { duration: 520, delay: 180 + i * 55, fill: 'both', easing: 'cubic-bezier(.4,0,.7,1)' }); x.animate([{ translate: '0 0' }, { translate: '0 -16%', offset: .25 }, { translate: '0 0', offset: .5 }, { translate: '0 0' }], { duration: 760, delay: 900 + i * 60, iterations: Infinity, easing: 'ease-in-out' }); });
  if (kecil) { const k = document.createElement('span'); k.textContent = kecil; e.append(k); k.animate([{ scale: 0, opacity: 0 }, { scale: 1.12, opacity: 1, offset: .7 }, { scale: 1, opacity: 1 }], { duration: 380, delay: 820, fill: 'both' }); }
  document.body.append(e); setTimeout(() => e.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-30px) scale(1.06)' }], { duration: 260, fill: 'forwards' }), ms - 260); setTimeout(() => e.remove(), ms);
}
const ikon = (k, z, s = z) => (B.DADU.KARTU[k] || U.BANK[k] ? art.lambang(k, z) : O.NAMA[k] ? art.amuk(k, z) : art.seal(k, s));
function banner(p, k, title, ms = 1150, kelas = '') { // spanduk aksi untuk skill dan Ultimate
  const b = $('#stage')?.getBoundingClientRect(); if (!b?.width) return; for (const e of all('.aksi,.pop')) e.remove();
  const e = document.createElement('div'); e.className = 'aksi ' + kelas; e.style.top = b.y + b.height * .46 + 'px'; e.innerHTML = `<div>${av(look(p), 'win')}<b>${ikon(k, 60, undefined)}${title}</b></div>`; document.body.append(e);
  if (!calm()) { e.animate([{ clipPath: 'inset(-60px 100% -60px 0)' }, { clipPath: 'inset(-60px 0 -60px 0)', offset: .16, easing: 'linear' }, { clipPath: 'inset(-60px 0 -60px 0)', offset: .84 }, { clipPath: 'inset(-60px 0 -60px 100%)' }], { duration: ms, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); e.firstChild.animate([{ transform: 'translateX(-50vw)' }, { transform: 'translateX(-10px)', offset: .2 }, { transform: 'translateX(14px)', offset: .82 }, { transform: 'translateX(50vw)' }], { duration: ms, fill: 'forwards', easing: 'ease-out' }); }
  banner.end = performance.now() + ms - 100; setTimeout(() => e.remove(), ms - 20);
}
const toast = (t, ms = 3200) => { const e = $('#toast'); e.textContent = pesan(t); e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, ms); };

/* ---------- layar & kamera ---------- */
function screen(id) {
  for (const m of ['home', 'lobby', 'game']) $('#' + m).hidden = m !== id;
  if (id !== 'game') { epoch++; queue = []; lock(false); G = null; spin = dealing = gulung = undi = false; for (const e of all('.undian,.terbang')) e.remove(); $('#result').hidden = true; D3?.calmDown(); panggung.tutup(true); D3?.bola?.bersih(); D3?.oyen?.bersih(); pesta = ''; $('#keadaan').hidden = true; for (const e of all('.seruan,.bisik,.mukaoyen,.putaran,.bolaterbang')) e.remove(); }
  where = id; root.classList.toggle('pov', mataku()); shut(); if ($('#sapa')) tutupSapa(); for (const e of all('.balon,.barang,.tepuk,.tanda,.kabar,.raya,.balik')) e.remove(); if (id === 'game') $('#toast').hidden = true; awake(id !== 'home'); root.classList.toggle('main', id === 'game'); root.classList.remove('putar', 'juara'); document.title = 'SELOGO'; scrollTo(0, 0); mood(); if (id !== 'game') pose(900); fence(id !== 'home'); arahkan();
}
// Tombol Kembali di HP: menutup jendela dulu, lalu bertanya, supaya tidak ada yang keluar meja tanpa sengaja.
function fence(on) { try { if (on) { fence.on = true; if (!history.state?.meja) history.pushState({ meja: 1 }, ''); } else if (fence.on) { fence.on = false; if (history.state?.meja) history.back(); } } catch { /* bingkai tidak mengizinkan */ } }
addEventListener('popstate', () => {
  const d = all('dialog[open]').pop(); if (where === 'home') { stamp(); return d?.close(); } if (history.state?.meja) return; fence(true);
  if (d) d.close(); else DO.quit();
});
const mood = (jeda = 0) => where === 'game' && G && (G.phase === 'menang' || (G.actor < 0 && G.results.length)) ? sound.music(true, 0, set.latar, sound.KEMENANGAN, jeda) : sound.music(true, where !== 'game' ? 0 : G && G.stock.length <= 12 && G.actor >= 0 ? 2 : 1, set.latar); // papan hasil punya lagunya sendiri
const arahSuara = p => { const d = p !== V && mataku() && D3.arahKursi()[kursi(G, p)]; return d ? d.sisi * Math.sin(Math.min(1.57, d.beda)) * .8 : 0; }; // dari kiri atau kanan, menurut arah kepalaku
function rectOf(name) { // bagian layar yang kosong untuk adegan 3D
  const W = innerWidth, H = innerHeight, tall = W <= 860 && !(H <= 520 && W >= 600);
  if (name === 'home') { const p = $('#logo'), s = $('.setup'), y = p.offsetTop + p.offsetHeight + 10; if (awal) { const h = Math.max(120, H - y - 14), t = Math.min(h, W * .56), geser = tall ? -Math.min(60, (h - t) * .16) : 0; $('#masuk').style.top = y + h / 2 + geser + t * (tall ? .33 : .25) + 'px'; return { x: 0, y: y + geser, w: W, h }; } return tall ? { x: 0, y, w: W, h: Math.max(150, s.offsetTop - y - 6) } : { x: 8, y, w: s.offsetLeft - 24, h: Math.max(150, H - y - 24) }; }
  if (name === 'lobby') { const s = $('.room'); return tall ? { x: 0, y: 14, w: W, h: Math.max(150, s.offsetTop - 26) } : { x: 8, y: 40, w: Math.max(260, s.offsetLeft - 30), h: H - 80 }; }
  if (name === 'cermin') { const d = $('#d-avatar'); return tall ? { x: 0, y: 12, w: W, h: Math.max(120, d.offsetTop - 14) } : { x: 8, y: 20, w: Math.max(220, d.offsetLeft - 24), h: H - 50 }; }
  if (name === 'win') { const t = $('.top').offsetHeight; return tall ? { x: W * .1, y: t + 4, w: W * .8, h: Math.min(330, Math.max(210, H * .36)) - 14 } : { x: 10, y: t + 10, w: Math.min(W * .54, W - Math.min(560, W * .5) - 60), h: H - t - 40 }; }
  const b = $('#stage').getBoundingClientRect(); return { x: b.x, y: b.y - 6, w: b.width, h: b.height - 2 };
}
function pose(ms = 700) { // arahkan kamera sesuai layar yang tampil
  if (awal && where === 'home') rectOf('home'); // letak tombol Main, juga tanpa 3D
  if (!deep()) return;
  if (pal !== null) return D3.mirror(chosen(), rectOf('cermin'), ms);
  if (where === 'home') {
    const bot = set.tab === 'bot', trio = guests(), lawan = musuh(), rupa = set.tab === 'net' ? [0, ...trio] : bot ? [0, ...lawan.slice(0, set.bots)] : isiKursi().map(i => set.looks[i]), n = rupa.length, seats = rupa.map((_, i) => kursiN(n, i, 0)).slice(set.tab === 'local' ? 0 : 1), wajah = rupa.slice(set.tab === 'local' ? 0 : 1);
    D3.people(seats.map((seat, k) => ({ seat, look: wajah[k] }))); D3.sync({ stock: 22, open: 0, fans: seats.map(seat => ({ seat, n: 4 })), turn: null, me: 0 }); return D3.view({ name: awal ? 'judul' : 'home', rect: rectOf('home'), seat: 0 }, ms);
  }
  if (where === 'lobby') {
    const n = room.players.length, me = Math.max(0, room.players.findIndex(p => p.id === room.me)), at = n > 1 ? room.players.map((_, i) => kursiN(n, i, me)) : [0];
    D3.people(room.players.map((p, i) => ({ seat: at[i], look: p.look ?? i }))); D3.sync({ stock: 30, open: 0, fans: at.map(seat => ({ seat, n: 0 })), turn: null, me: at[me] }); return D3.view({ name: 'lobby', rect: rectOf('lobby'), seat: at[me] }, ms);
  }
  if (!G) return;
  if (G.phase === 'menang') return; // perayaannya sedang berjalan, tunggu Putar Balik Waktu atau papan hasilnya
  root.classList.toggle('juara', !$('#result').hidden); root.classList.toggle('pov', mataku());
  if (!$('#result').hidden) return D3.cheer(kursi(G, champ()), rectOf('win'), G.results[G.results.length - 1].why === 'target', false, para(G, champ()));
  return D3.view({ name: 'play', rect: rectOf('play'), seat: kursi(G, V) }, ms);
}
const juaraLalu = s => (s.actor >= 0 && s.sessions > 1 && s.results.length ? kursi(s, s.results[s.results.length - 1].win) : null); // kursi pemenang sesi sebelumnya
function sync3() { // samakan isi meja 3D dengan state yang sedang digambar
  if (!deep() || !G) return;
  const end = G.actor < 0, my = mine(), top = G.open[G.open.length - 1];
  D3.people(G.players.map((_, i) => ({ seat: kursi(G, i), look: look(i) })));
  D3.sync({ stock: G.stock.length, open: G.open.length, top: top || null, fans: G.players.map((_, i) => ({ seat: kursi(G, i), n: G.hands[i].length, faces: i === V && !end ? urut(G.hands[i]) : end ? G.hands[i] : null })), turn: end || spin || PANGGUNG.includes(G.phase) ? null : kursi(G, G.actor), atas: O.efek(G, 'bongkar') ? G.stock[G.stock.length - 1] || null : null, me: kursi(G, V), piala: juaraLalu(G), hot: { stock: my && G.phase === 'draw', open: my && G.phase === 'draw' && terbuka() || buangSini() }, dadu: !end && !G.drawn && !gulung && G.dadu?.mata || null });
  D3.aims(bidikan().map(i => kursi(G, i)));
}
// Nama dan tombol DOM mengikuti titik jangkar di dunia 3D. Dipanggil tiap bingkai gambar.
const buangSini = () => mataku() && mine() && G.phase === 'discard' && sel != null; // kartu sudah dipilih: tumpukan terbuka menjadi tempat membuangnya
const urut = H => { const baru = new Set(dealing ? [] : G.fresh[V]); return B.isCard(H[0]) && !(kind === 'local' && !open) ? [...H].sort((a, b) => baru.has(a) - baru.has(b) || ord(a) - ord(b)) : H.map(() => 'back'); }; // urutan kartu di tanganku, dari kiri
let sizes = null, seen3 = -1;
function place() {
  if (!G || where !== 'game' || !deep()) return;
  if (mataku()) return placePov(); if (sizes && D3.rev() === seen3) return; seen3 = D3.rev();
  const a = D3.anchors(), st = $('#stage').getBoundingClientRect();
  if (!sizes) sizes = { seats: all('#stage .seat[data-p]').map(e => ({ e, w: e.offsetWidth, h: e.offsetHeight, naik: e.classList.contains('t') ? 0 : ($('.efek', e)?.offsetHeight + 3 || 0), k: ['l', 't', 'r'].find(k => e.classList.contains(k)), s: kursi(G, +e.dataset.p) })), piles: ['stock', 'open'].map(k => [k, $(`[data-pile=${k}]`)]), say: $('#stage .say') };
  const kotakNama = []; for (const { e, w, h, k, s, naik } of sizes.seats) {
    const p = a.seats[s]; if (!p) continue; const u = (p.head.y - p.top.y) / .42;
    let x = k === 't' ? p.head.x + u * .36 : p.chest.x - w / 2, y = k === 't' ? p.head.y - h / 2 : p.chest.y + u * (s === 12 || s === 14 ? .02 : .2) - naik;
    x = Math.min(Math.max(x - st.x, 7), st.width - w - 7); y = Math.min(Math.max(y - st.y, 2), st.height - h - 4);
    kotakNama.push([x, y, w, h]); for (const [n, v] of [['--x', x], ['--y', y], ['--hx', p.head.x - st.x - x], ['--hy', p.head.y - st.y - y], ['--hs', u * .95]]) e.style.setProperty(n, v.toFixed(1) + 'px');
  }
  const low = Math.max(...Object.values(a.piles).map(p => p.y + p.h - st.y));
  for (const [k, e] of sizes.piles) { const p = a.piles[k]; if (!e) continue; e.style.setProperty('--ly', (low - p.y - p.h + st.y + 7).toFixed(1) + 'px'); for (const [n, v] of [['--x', p.x - st.x], ['--y', p.y - st.y], ['--pw', p.w], ['--ph', p.h]]) e.style.setProperty(n, v.toFixed(1) + 'px'); }
  if (sizes.say) { // kalimat giliran di bawah tumpukan; kalau menabrak nama atau tanda efek, ia turun
    const h = sizes.say.offsetHeight, w = sizes.say.offsetWidth, x0 = (st.width - w) / 2; let y = low + ($('.tunjuk') ? 48 : 33); for (const [x, t, l, b] of [...kotakNama].sort((a, b) => a[1] - b[1])) if (h && x < x0 + w && x + l > x0 && t < y + h && t + b > y) y = t + b + 4;
    sizes.say.style.setProperty('--sy', Math.min(y + h / 2, st.height - h / 2 + 4).toFixed(1) + 'px');
  }
}

// Dari mata pemain: nama melayang di atas kepala, tumpukan ditandai di tempatnya, dan tombol kartuku menempel tepat di atas kartu 3D-nya.
const tulis = (e, t) => { if (e.gayaku !== t) { e.gayaku = t; e.style.cssText = t; } }, geserKe = (e, sifat, t) => { if (e['g' + sifat] !== t) { e['g' + sifat] = t; e.style[sifat] = t; } }; // menulis gaya yang sama pun membuat browser menghitung ulang halaman, jadi yang tidak berubah dilewati
function placePov() {
  const a = D3.anchors(), dia = D3.arahKursi(), W = innerWidth, H = innerHeight, tegak = W < H, atas = (tegak ? 132 : 96) + (G?.tut ? 62 : G?.dadu ? (tegak ? 52 : 34) : 0) + ($('#hubung').hidden ? 0 : 42);
  if (!sizes?.pov) sizes = { pov: true, seats: all('#stage .seat[data-p]').map(e => ({ e, id: $('.id', e), w: $('.id', e).offsetWidth, h: $('.id', e).offsetHeight, s: kursi(G, +e.dataset.p), hit: $('.hit', e) })), piles: ['stock', 'open'].map(k => [k, $(`[data-pile=${k}]`)]), slots: all('#me .slot'), buang: $('#me .buangku'), usil: all('#stage .usil'), chip: $('#keadaan').hidden ? null : $('#keadaan').getBoundingClientRect() }, [...sizes.piles.map(x => x[1]), ...sizes.usil, ...sizes.slots, sizes.buang, ...sizes.seats.flatMap(x => [x.id, x.hit])].forEach(e => { if (e) e.gayaku = e.gtransform = e.gtranslate = null; }); // baru pindah tampilan: tulis semuanya sekali
  let kiri = 0, kanan = 0; const pinggir = []; for (const { e, id, w, h, s, hit } of [...sizes.seats].sort((a, b) => !!dia[a.s]?.depan - !!dia[b.s]?.depan)) { // yang di luar layar ditaruh dulu di pinggir, yang terlihat menghindarinya
    const p = dia[s], b = a.seats[s]; if (!p || !b) continue; const luar = !p.depan || p.x < -20 || p.x > W + 20; let x = p.x - w / 2, y = p.y - h - 4;
    if (luar) { x = p.sisi > 0 ? 10 : W - w - 10; y = H * .3 + (p.sisi > 0 ? kiri++ : kanan++) * (h + 10); pinggir.push([x, y, w, h]); } else { x = Math.min(Math.max(x, 8), W - w - 8); y = Math.min(Math.max(y, atas), H * .62); const c = sizes.chip; if (c && x < c.right + 6 && x + w > c.left && y < c.bottom + 5 && y + h > c.top) y = c.bottom + 5; for (const [X, Y, l, t] of pinggir) if (x < X + l + 6 && x + w > X - 6 && y < Y + t && y + h > Y) x = X < W / 2 ? X + l + 6 : X - w - 6; } // jangan tertindih chip Oyen dan sisa bola
    const L = luar ? (p.sisi > 0 ? 'kiri' : 'kanan') : ''; if (e.dataset.luar !== L) e.dataset.luar = L; geserKe(id, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);
    if (hit) { const t = Math.abs(b.head.y - b.top.y) / .42, r = t * 1.05; tulis(hit, p.depan ? `left:${(b.head.x - r / 2).toFixed(0)}px;top:${(b.head.y - r * .55).toFixed(0)}px;width:${r.toFixed(0)}px;height:${(r * 1.5).toFixed(0)}px` : 'display:none'); } // area tekannya tidak terlihat, jadi cukup bilangan bulat
  }
  for (const [k, e] of sizes.piles) { const p = a.piles[k]; if (e) tulis(e, p.depan ? `left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;--geser:${Math.min(0, W - 92 - p.x - p.w / 2).toFixed(1)}px` : 'display:none'); }
  if (sizes.usil.length) { const q = D3.usilTitik(); for (const e of sizes.usil) { const p = q[e.dataset.u], r = p && Math.max(p.r, tegak ? 30 : 26); tulis(e, p && p.x > -r && p.x < W + r && p.y > -r && p.y < H + r ? `left:${(p.x - r).toFixed(1)}px;top:${(p.y - r).toFixed(1)}px;width:${(r * 2).toFixed(1)}px;height:${(r * 2).toFixed(1)}px;--geser:${Math.max(0, 96 - p.x) + Math.min(0, W - 96 - p.x)}px` : 'display:none'); } }
  for (const e of all('.balon')) letakBalon(e);
  const K = D3.kartuku(); sizes.slots.forEach((e, i) => { const c = e.dataset.v || $('.card', e)?.dataset.c, k = K.find(x => x.c === c) || (c ? null : K[i]); geserKe(e, 'transform', k ? `matrix(${k.m.map(n => n.toFixed(4)).join()},${k.x.toFixed(2)},${k.y.toFixed(2)})` : 'translate(-999px,-999px)'); });
  const T = sizes.buang, k = T && K.find(x => x.c === sel); if (T) { const w = sizes.bw ||= T.offsetWidth, h = sizes.bh ||= T.offsetHeight, l = k ? Math.hypot(k.m[2], k.m[3]) || 1 : 1, r = h / 2 + 11; geserKe(T, 'translate', k ? `${Math.min(Math.max(k.x + k.m[0] * 50 - k.m[2] / l * r - w / 2, 8), W - w - 8).toFixed(2)}px ${Math.max(k.y + k.m[1] * 50 - k.m[3] / l * r - h / 2, 8).toFixed(2)}px` : '-999px -999px'); } // translate, bukan transform: scale saat disorot ikut mengalikan transform, sehingga tombolnya lari dari kursor dan bergetar
}

/* ---------- dunia 3D: dimuat setelah halaman bisa dipakai ---------- */
let building = null; const MUTU = () => [set.mutu, 0, 2][set.grafis] ?? 2;
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + (window.SELOGO_SERVER ? '?v=' + window.SELOGO_SERVER : ''); s.onload = ok; s.onerror = no; document.body.append(s); });
function build() {
  if (set.flat || building) return building;
  return building = (async () => {
    const t = document.createElement('canvas').getContext('webgl2'); if (!t) return; t.getExtension('WEBGL_lose_context')?.loseContext();
    for (const f of ['three.js', 'world.js', 'bahan.js', 'efek.js', 'hiasan.js', 'sekitar.js', 'ramai.js', 'tokoh.js', 'pov.js', 'bekas.js', 'jahil.js', 'pesta.js', 'bola.js', 'ngamuk.js', 'scene.js', 'kendali.js']) await script(f).catch(e => { if (!['jahil.js', 'pesta.js', 'bola.js', 'ngamuk.js'].includes(f)) throw e; }); // empat tontonan ini boleh tidak ada: permainannya tetap 3D
    let lost = false; const w = await BK.scene($('#dunia'), { looks: set.tab === 'net' ? guests() : set.tab === 'bot' ? musuh().slice(0, set.bots) : set.looks, calm: calm(), fixed: set.paksa || set.grafis > 0, mutu: MUTU(), pov: !!set.pov, pegang: set.pegang, ramai: set.ramai, tajam: set.grafis ? 0 : set.tajam, halus: set.grafis ? undefined : set.halus, onMutu: (m, d, h) => { if (!set.grafis) { set.mutu = m; set.tajam = d; set.halus = h; save(); } }, suasana: set.latar, onFrame: () => { place(); detakPov(); panggung.letakBola(); }, bunyi: (jenis, kuat, pan) => sound.play('pantul', jenis, pan, kuat), suara: (k, x, pan, kuat) => sound.play(k, x, pan, kuat), onSlow: () => flatten('', true), onLost: () => { if (lost) return; lost = true; if (!D3) return; flatten(); D3 = null; } });
    while (busy) await wait(120); if (set.flat || lost) return;
    D3 = w; w.start(); w.rush(laju()); root.classList.add('tiga'); pasangKendali(); refresh(); await w.load(w.DECK); w.again();
  })().catch(e => { console.warn('Tanpa 3D:', e); building = null; D3 = null; root.classList.remove('tiga'); });
}
function refresh() { // gambar ulang layar yang sedang tampil, tanpa mengubah permainan
  sizes = null; crew(); if (where === 'lobby' && room) lobby(); else if (where === 'game' && G) { draw(); pose(0); } else pose(0);
}
function flatten(msg, keep) { if (keep) { set.flat = true; set.sejak = Date.now(); save(); } root.classList.remove('tiga', 'putar', 'juara'); D3?.stop(); refresh(); if (msg) toast(msg, 6000); }
function flat(on) { set.flat = on; delete set.sejak; save(); if (on) flatten(); else if (D3) { D3.start(); root.classList.add('tiga'); refresh(); D3.suasana(set.latar, false); } else { building = null; build(); } }

// Tahan sebentar tombol mulai kalau meja 3D hampir siap, supaya tidak berganti tampilan di tengah permainan.
async function ready(b) {
  if (set.flat || D3 || !building) return; const t = b?.innerHTML; if (b) { b.disabled = true; b.textContent = tr`Menyiapkan meja`; }
  await Promise.race([building, wait(3500)]); if (b) { b.disabled = false; b.innerHTML = t; }
}

/* ---------- latar ---------- */
function latar(i) { // satu pilihan untuk dunia 3D, meja 2D, dan warna antarmuka
  if (!art.LATAR[i]) return; const ganti = i !== set.latar; set.latar = i; if (ganti) save(); root.dataset.latar = i; $('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--dasar').trim());
  for (const b of all('[data-do=pilihlatar]')) b.setAttribute('aria-checked', +b.dataset.v === i); punggung(i); if (i === 4) all(JUDUL).forEach(gunting); if (ganti) { D3?.suasana(i); mood(); }
}
// Latar Kolase: judul disusun seperti guntingan koran, tiap huruf punya kotak sendiri. Di latar lain hurufnya tampil biasa.
const JUDUL = 'h2,.aksi b,.pop,.kodeku h2';
function gunting(e) {
  if (e.id === 'logo') return; for (const n of [...e.childNodes]) {
    if (n.nodeType !== 3 || !n.data.trim()) continue; const kata = n.data.trim().split(/\s+/), panjang = n.data.trim().length > 15, f = document.createDocumentFragment(); // judul panjang: hanya kata pertamanya yang digunting
    kata.forEach((w, i) => { if (i) f.append(' '); const s = document.createElement('span'); if (panjang && i) s.textContent = w; else { s.className = 'gt'; const balik = (w.length * 7 + i * 3) % Math.max(1, w.length); [...w].forEach((h, k) => { const b = document.createElement('i'); b.textContent = h; b.className = 'g' + ((k * 5 + w.charCodeAt(0) + i) % 4) + (k === balik && w.length > 1 ? ' merah' : (k + i) % 3 === 1 ? ' hitam' : ''); s.append(b); }); } f.append(s); }); n.replaceWith(f);
  }
}
new MutationObserver(L => { if (set.latar !== 4) return; for (const m of L) { const t = m.target; if (t.matches?.(JUDUL)) gunting(t); for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches(JUDUL)) gunting(n); for (const e of n.querySelectorAll(JUDUL)) gunting(e); } } }).observe(document.body, { childList: true, subtree: true });
if (!art.LATAR[set.latar]) { set.latar = 0; tulisan.latar = '0'; } // latar yang tidak dikenal (halaman versi lama dari simpanan luring) hanya diganti di layar, simpanannya dibiarkan
const medali = () => art.LATAR.map((n, i) => `<button type="button" role="radio" aria-checked="${i === set.latar}" data-do="pilihlatar" data-v="${i}" aria-label="${tr`Latar ${tr(n)}`}" title="${tr(n)}">${art.latar(i)}</button>`).join('');
const medaliku = () => { for (const e of all('.latar')) e.innerHTML = medali(); }; medaliku();

/* ---------- pengaturan mode & sesi ---------- */
const seg = (judul, aksi, isi, kini, bantu = '') => `<div class="opsi"><span>${judul}${bantu ? `<button type="button" class="tanya" data-do="bantu" data-v="${bantu}" aria-label="${tr`Apa itu ${judul}?`}">?</button>` : ''}</span><div class="seg" role="group" aria-label="${judul}">${isi.map(([v, t]) => `<button type="button" data-do="${aksi}" data-v="${v}" aria-pressed="${v === kini}">${t}</button>`).join('')}</div></div>`;
const levels = v => seg(tr`Tingkat bot`, 'level', BOT.TINGKAT.map((t, i) => [i + 1, tr(t)]), v.level);
const settings = v => `${seg(tr`Target`, 'mode', [[41, tr`Pas 41`], [31, tr`Maks 31`]], v.mode)}
  <div class="opsi"><span>${tr`Jumlah sesi`}</span><div class="step"><button type="button" class="btn alt" data-do="ses" data-v="-1" aria-label="${tr`Kurangi sesi`}">−</button><span>${v.sessions}</span><button type="button" class="btn alt" data-do="ses" data-v="1" aria-label="${tr`Tambah sesi`}">+</button></div></div>
  ${seg(tr`Timer`, 'timer', B.TIMER.map(t => [t, t ? t + 's' : tr`Mati`]), v.timer)}
  <div class="opsi"><span>${tr`Skill`}</span><div class="seg jurus" role="group" aria-label="${tr`Skill yang jalan`}">${[...B.SKILL].map(k => `<button type="button" data-do="skill" data-v="${k}" aria-pressed="${B.aktif(v, k)}" aria-label="${tr`Skill ${tr(JURUS[k])}`}">${art.seal(k, 26)}${tr(JURUS[k])}</button>`).join('')}</div></div>
  ${seg(tr`Dadu`, 'dadu', [[0, tr`Mati`], [2, tr`2 dadu`], [3, tr`3 dadu`]], v.dadu)}
  ${seg(tr`Ultimate`, 'aturulti', [[0, tr`Mati`], [1, tr`Nyala`]], +!!v.ulti, 'ulti')}
  ${seg(tr`Full Chaos`, 'aturchaos', [[0, tr`Mati`], [1, tr`Nyala`]], +!!v.chaos, 'chaos')}`;
const JURUS = { 2: '2', 3: '3', 4: '4', A: '2 As' };
const ringkas = v => `<div class="chips ringkas"><b>${v.mode === 31 ? tr`Maks 31` : tr`Pas 41`}</b><b>${trn('{0} sesi', v.sessions)}</b>${v.timer ? `<b>${tr`${v.timer} detik`}</b>` : ''}${v.dadu ? `<b>${tr`${v.dadu} dadu`}</b>` : ''}${v.ulti ? `<button type="button" data-do="bantu" data-v="ulti"><b>${tr`Ultimate`}</b></button>` : ''}${v.chaos ? `<button type="button" data-do="bantu" data-v="chaos"><b>${tr`Full Chaos`}</b></button>` : ''}${[...B.SKILL].filter(k => !B.aktif(v, k)).map(k => `<b>${tr`Tanpa skill ${tr(JURUS[k])}`}</b>`).join('')}</div>`; // aturan pilihan host, untuk yang bukan host
function pilihan() { // isi pengaturan di beranda
  $('#set-bot').innerHTML = seg(tr`Jumlah bot`, 'jml', [1, 2, 3, 4, 5].map(k => [k, k]), set.bots) + levels(set) + settings(set);
  $('#set-local').innerHTML = (set.isi ? levels(set) : '') + settings(set); $('#isibot').checked = set.isi;
  $('#names').classList.toggle('isi', set.isi); crew();
}
const knob = () => { $('#vol').value = set.vol; $('#mus').value = set.mus; for (const k of ['bantu', 'cepat', 'calm', 'flat', 'usil']) $('#' + k).checked = set[k]; $('#penuh').checked = !!document.fullscreenElement; for (const b of all('#dek button')) b.setAttribute('aria-checked', +b.dataset.v === set.kartu); $('#peka').value = set.peka; $('#rpeka').hidden = !(set.pov && matchMedia('(hover:hover) and (pointer:fine)').matches); for (const b of all('#rpov button')) b.setAttribute('aria-pressed', +b.dataset.v === +!!set.pov); $('#rpegang').hidden = !set.pov; for (const b of all('#rpegang button')) b.setAttribute('aria-pressed', +b.dataset.v === +!!set.pegang); for (const b of all('#rramai button')) b.setAttribute('aria-pressed', +b.dataset.v === set.ramai); $('#rarah').hidden = !HP(); for (const b of all('#rarah button')) b.setAttribute('aria-pressed', b.dataset.v === set.arah); for (const b of all('#rgrafis button')) b.setAttribute('aria-pressed', +b.dataset.v === set.grafis); };
function change(patch) {
  if (room && where === 'lobby') return run(net.set(patch));
  const a = document.activeElement, k = a?.dataset?.do && `#${a.closest('form')?.id} [data-do="${a.dataset.do}"][data-v="${a.dataset.v}"]`;
  Object.assign(set, patch); save(); pilihan(); if (k) $(k)?.focus({ preventScroll: true });
}
// Tombol yang menunggu jaringan menulis apa yang sedang dikerjakan, lalu kembali seperti semula kalau gagal.
const press = async (b, t, p) => { const h = b.innerHTML; b.disabled = true; b.textContent = t; await run(p); if (b.isConnected) { b.disabled = false; b.innerHTML = h; } };
const run = p => Promise.resolve(p).catch(e => toast(e?.say || tr`Koneksi bermasalah. Coba lagi.`));

/* ---------- pembuka: intro logo, lalu beranda dengan satu tombol Main; panel pengaturan muncul setelah ditekan ---------- */
const ingat = (k, v) => { try { return v === undefined ? sessionStorage[k] : (sessionStorage[k] = v); } catch { /* bingkai tidak mengizinkan */ } };
function masuk(diam) {
  if (!awal && !$('#home').classList.contains('awal')) return; awal = false; ingat('masuk', 1); $('#intro')?.remove(); const l = $('#logo'), a = l.getBoundingClientRect(); $('#home').classList.remove('awal', 'tunggu'); root.classList.remove('judul'); const b = l.getBoundingClientRect();
  if (diam || calm()) return pose(0); sound.play('terpilih'); buzz(35); scrollTo(0, 0); pose(1000);
  l.animate([{ transformOrigin: '0 0', transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.width / b.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,1.25,.5,1)' });
}
// Kartu babalab sebelum logo SELOGO: hurufnya muncul tiga ketukan, matanya terbuka dan saling mengintip, lalu melihat ke atas tepat sebelum huruf S jatuh. Ketukan melewatkan kartu ini saja.
async function studio(e) {
  const k = document.createElement('div'), jam = (n, g, o) => n.animate(g, { fill: 'both', ...o }); k.className = 'studio'; k.innerHTML = art.babalab(); e.insertBefore(k, $('.besar', e));
  const diam = sound.play('babalab'); let lewat = false;
  all('b', k).forEach((b, i) => jam(b, [{ transform: 'translateY(40%) scale(.2)', opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'scale(1.08,1.12)', opacity: 1, offset: .55, easing: 'ease-in-out' }, { transform: 'scale(1.03,.94)', offset: .78, easing: 'ease-in-out' }, { transform: 'none', opacity: 1 }], { duration: 400, delay: 120 + Math.min(i, 2) * 170 }));
  all('i', k).forEach(i => jam(i, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.16)', offset: .6 }, { transform: 'none' }], { duration: 200, delay: 920 }));
  all('u', k).forEach(u => { const l = `${+u.parentNode.style.getPropertyValue('--l') * 28}% 0`; jam(u, [{ translate: '0 0' }, { translate: '0 0', offset: .22, easing: 'cubic-bezier(.3,1.4,.5,1)' }, { translate: l, offset: .34 }, { translate: l, offset: .86, easing: 'cubic-bezier(.3,1.4,.5,1)' }, { translate: '0 -28%', offset: .97 }, { translate: '0 -28%' }], { duration: 1000, delay: 920 }); });
  await Promise.race([wait(1920), new Promise(ok => { const l = () => { lewat = true; ok(); }; e.addEventListener('pointerdown', l, { once: true }); addEventListener('keydown', l, { once: true }); })]); if (lewat) diam?.();
  jam(k, [{ transform: 'none' }, { transform: 'translateY(-1.5%)', offset: .2, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(106%) rotate(3deg)' }], { duration: 520, delay: lewat ? 0 : 60 }).finished.then(() => k.remove(), () => {}); return lewat;
}
async function pembuka() {
  awal = true; root.classList.add('judul'); const e = $('#intro'), H = $('#home'); if (calm() || document.hidden || (window.SELOGO_SERVER && ingat('segar') === window.SELOGO_SERVER)) { e.remove(); return pose(0); }
  H.classList.add('tunggu'); e.classList.add('tahan'); const P = art.hurufLogo(); e.innerHTML = `<i class="sinar"></i><div class="besar">${[0, 1, 2].map(k => P.map((p, i) => `<b data-i="${i}">${p.alas[k]}</b>`).join('')).join('')}${P.map((p, i) => `<b data-i="${i}">${p.muka}</b>`).join('')}<u>${P.map(p => p.kilat).join('')}</u></div>`;
  sound.wake(); if (!set.bisu && set.vol > 0 && await sound.nyala(240)) await sound.siap(1500); // kalau browser menahan suara sampai ada klik, pembukanya tetap jalan tanpa bunyi
  if (await studio(e) && !set.bisu) await sound.nyala(240); /* ketukan tadi membuka suaranya */ if (!e.isConnected) return; sound.play('buka');
  let lewati = false, lepas; const ketuk = new Promise(ok => { lepas = () => { lewati = true; ok(); }; }), jeda = ms => (lewati ? Promise.resolve() : Promise.race([wait(ms), ketuk])); e.addEventListener('pointerdown', lepas); const tombol = k => { if (['Enter', ' ', 'Escape'].includes(k.key)) lepas(); }; addEventListener('keydown', tombol);
  const L = e.lastElementChild, W = innerWidth, T = innerHeight, tiba = [0, 1, 2, 3, 4, 5].map(i => 520 + i * 130), gerak = [];
  for (const b of L.querySelectorAll('b')) { // huruf jatuh dari atas, keping menggelinding dari kiri dan kanan
    const i = +b.dataset.i, p = P[i], s = b.firstChild; s.style.transformOrigin = p.O ? '50% 44%' : '50% 72%'; const sisi = i === 3 ? -1 : 1;
    gerak.push(p.O ? s.animate([{ transform: `translate(${sisi * W * .75}px,0) rotate(${sisi * 900}deg)`, easing: 'cubic-bezier(.2,.7,.3,1)' }, { transform: `translate(${-sisi * 10}px,0) rotate(${-sisi * 14}deg)`, offset: .82 }, { transform: 'none' }], { duration: 760, delay: tiba[i] - 620, fill: 'both' })
      : s.animate([{ transform: `translateY(${-T * .8}px) rotate(${i % 2 ? 24 : -24}deg) scale(1.25)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(0) scale(1.14,.82)', offset: .55, easing: 'ease-out' }, { transform: 'translateY(-14px) scale(.95,1.07)', offset: .76, easing: 'ease-in' }, { transform: 'none' }], { duration: 760, delay: tiba[i] - 418, fill: 'both' }));
  }
  e.classList.remove('tahan'); const bunyi = [3, 5].filter(i => P[i].O).map(i => sound.play('guling', 0, .3, 1, (tiba[i] - 560) / 1000)); for (let i = 0; i < 6; i++) bunyi.push(sound.play('huruf', i, [-.45, -.27, -.09, .09, .27, .45][i], 1, tiba[i] / 1000)); // tepat saat hurufnya mendarat
  ketuk.then(() => { for (const b of bunyi) b?.(); }); await jeda(tiba[5] + 300);
  if (!lewati) { // semua sudah mendarat: kilat, hentakan, dan logo kartu berhamburan
    sound.play('logo'); $('u', L).animate([{ opacity: 0 }, { opacity: .95, offset: .25 }, { opacity: 0 }], { duration: 420 }); L.animate([{ transform: 'none' }, { transform: 'scale(1.13)', offset: .3 }, { transform: 'scale(.985)', offset: .7 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
    const r = L.getBoundingClientRect(); for (let i = 0; i < 20; i++) { const c = document.createElement('span'), a = i / 20 * 6.283 + .2, d = Math.min(W, T) * (.42 + (i * 37 % 10) / 28); c.className = 'percik'; c.innerHTML = ico('SHCD'[i % 4]); c.style.cssText = `left:${r.x + r.width / 2}px;top:${r.y + r.height / 2}px;color:${art.TONE['SHCD'[i % 4]]}`; e.insertBefore(c, L); c.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * 1.35}px),calc(-50% + ${Math.sin(a) * d}px)) rotate(${i % 2 ? 260 : -260}deg) scale(1)`, opacity: 1, offset: .7 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * 1.5}px),calc(-50% + ${Math.sin(a) * d * 1.1 + 40}px)) rotate(${i % 2 ? 330 : -330}deg) scale(.5)`, opacity: 0 }], { duration: 1050, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'both' }); }
  }
  await jeda(950); if (!set.flat && !D3) { L.classList.add('napas'); await jeda(200); await Promise.race([ketuk, building, wait(4200)]); } // sekalian menunggu meja 3D
  removeEventListener('keydown', tombol); if (!e.isConnected) return; for (const g of gerak) g.finish(); L.classList.remove('napas'); pose(0);
  const a = L.getBoundingClientRect(), b = $('#logo').getBoundingClientRect(), ke = { transform: `translate(${b.x - a.x}px,${b.y - a.y}px) scale(${b.width / a.width})` }; e.classList.add('buka'); sound.play('terbang');
  await L.animate([{ transform: 'none' }, ke], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {}); sound.play('mendarat'); e.remove(); H.classList.remove('tunggu');
}

/* ---------- beranda ---------- */
function home(msg) {
  kind = null; room = null; $('#lobby').innerHTML = ''; tab(set.tab, true); screen('home');
  const g = mem.get('local');
  kartu(set.kartu); $('#resume').hidden = !(B.valid(g) && g.phase !== 'over') || !!guest;
  if (msg) toast(msg, 5000); else segar();
}
// Datang lewat tautan undangan: cukup isi nama lalu gabung.
let guest = '';
function invited(c) { guest = c || ''; $('#p-net').classList.toggle('und', !!guest); $('#tabs').hidden = !!guest; $('#undkode').textContent = guest; $('#myname').enterKeyHint = guest ? 'go' : 'done'; if (guest) { $('#code').value = guest; tab('net', true); } }
function tab(v, still) {
  set.tab = v; save();
  for (const t of ['net', 'bot', 'local']) { $('#p-' + t).hidden = t !== v; $('#t-' + t).setAttribute('aria-pressed', t === v); }
  if (!still) pose(500);
}
function crew() {
  const penuh = Math.min(B.MAKS, Math.max(4, set.names.filter(n => n.trim()).length + 1)), isi = isiKursi();
  all('#names .nama').forEach((e, i) => { e.hidden = i >= penuh && !set.names[i].trim(); $('#nm' + i).placeholder = set.isi && isi.includes(i) ? 'Bot ' + BOT.NAMA[set.looks[i]] : tr`Kosong`; }); // baris kelima dan keenam muncul begitu dibutuhkan
  all('#names .ganti').forEach((e, i) => { e.innerHTML = av(set.looks[i]) + ico('i-pena'); }); for (const q of ['#wajahku', '#wajahbot']) $(q).innerHTML = av(set.rupa) + ico('i-pena');
}

/* ---------- pilih avatar ---------- */
// Kursi yang terisi di mode satu layar. Dengan bot: penuh sampai 4, atau sampai 6 kalau orangnya sudah lebih dari 4.
function isiKursi() { const ada = set.names.map((n, i) => (n.trim() ? i : -1)).filter(i => i >= 0); if (!set.isi) return ada; const kosong = set.names.map((_, i) => i).filter(i => !ada.includes(i)); return [...ada, ...kosong.slice(0, Math.max(0, (ada.length > 4 ? B.MAKS : 4) - ada.length))].sort((a, b) => a - b); }
let pal = null; // sedang memilih untuk: 'me' (beranda), 'room' (ruang online), atau nomor kursi (satu perangkat)
const chosen = () => (pal === 'room' ? room.players.find(p => p.id === room.me).look : pal === 'me' ? set.rupa : set.looks[pal]);
const owner = k => { // nama orang lain yang sudah memakai avatar ini
  if (pal === 'room') return room.players.find(p => p.look === k && p.id !== room.me && !p.bot)?.name; // avatar bot boleh diambil
  const j = pal === 'me' ? -1 : set.looks.indexOf(k); return j >= 0 && j !== pal ? set.names[j].trim() : '';
};
const others = () => [6, 2, 1, 4].filter(k => k !== set.rupa), guests = () => { const o = others(); return [o[0], set.rupa, o[1]]; }; // tiga orang di beranda, aku di tengah
const musuh = () => deck12.filter(k => k !== set.rupa && BOT.NAMA[k].toLowerCase() !== set.me.trim().toLowerCase()); // avatar bot, dipakai sebanyak set.bots
function palette(who) { pal = who; gallery(); $('#d-avatar').showModal(); root.classList.add('cermin'); pose(650); $('#galeri [aria-checked=true]')?.focus({ preventScroll: true }); }
function gallery() {
  const k = chosen(), f = document.activeElement?.dataset?.v; if (gallery.at === BHS.kini + k + art.FOLK.map((_, i) => owner(i)).join()) return; gallery.at = BHS.kini + k + art.FOLK.map((_, i) => owner(i)).join();
  $('#tampil').innerHTML = `${av(k, 'win')}<h2>${art.FOLK[k][0]}</h2>`;
  $('#galeri').innerHTML = art.FOLK.map(([n], i) => { const o = owner(i); return `<button role="radio" aria-checked="${i === k}" data-do="muka" data-v="${i}" ${o ? 'disabled' : ''}>${av(i, i === k ? 'win' : 'idle')}<span>${o ? tr`Dipakai ${esc(o)}` : n}</span></button>`; }).join('');
  if (f) $(`#galeri [data-v="${f}"]`)?.focus({ preventScroll: true });
}
function wear(k) {
  if (!isLook(k) || k === chosen() || owner(k)) return; sound.play('flip');
  if (pal === 'room') { set.rupa = k; save(); return run(net.look(k)).then(() => { if (pal === 'room') { gallery(); pose(0); } }); }
  if (pal === 'me') set.rupa = k; else { const j = set.looks.indexOf(k); if (j >= 0) set.looks[j] = set.looks[pal]; set.looks[pal] = k; } // avatar kursi kosong ditukar
  save(); crew(); gallery(); pose(0);
}
function shut() { if (pal === null) return; pal = null; gallery.at = ''; root.classList.remove('cermin'); crew(); $('#d-avatar').close(); }
$('#d-avatar').addEventListener('close', () => { if (pal !== null) { shut(); pose(650); } });

/* ---------- online ---------- */
let finding = null;
const link = { token: TOKEN, room: () => room, toast, onRoom: r => onRoom(r), onGone: m => gone(m), onSig: x => onSig(x), onLink: ok => signal(ok) };
const getNet = () => finding ||= (async () => {
  if (window.SELOGO_SERVER) return net = nets.server(link);
  const db = window.claude?.use ? await Promise.race([window.claude.use('db'), wait(20000)]) : null;
  if (!db) { finding = null; throw { say: window.claude?.use ? tr`Mode online butuh akun Claude yang diundang ke halaman ini.` : tr`Mode online perlu dibuka lewat server SELOGO.` }; }
  return net = nets.shared(db, link);
})();
function gone(msg) { mem.set('room', null); home(msg); mark(''); }
// Alamat halaman ikut membawa kode ruang, jadi menyalin tautannya langsung mengantar teman ke ruang ini. Di claude.ai tautan itu yang disalin tombol Bagikan.
let goal = null;
function mark(code) { invited(''); goal = code ? '#ruang-' + code : ''; if (!history.state?.meja) stamp(); }
function stamp() { // ditunda sampai penjaga tombol Kembali dilepas, supaya riwayat halaman tetap rapi
  const h = goal; goal = null; if (h === null || location.hash === h) return;
  try { if (window.SELOGO_SERVER) history.replaceState(history.state, '', h || location.pathname + location.search); else location.replace(location.href.split('#')[0] + (h || '#')); } catch { /* bingkai tidak mengizinkan */ }
}
let cutAt = 0, linkT = 0;
function signal(ok) { // tanda koneksi: baru muncul kalau putusnya lebih dari sedetik
  const e = $('#sinyal'); clearTimeout(linkT);
  if (!ok) { linkT = setTimeout(() => { cutAt = 1; e.className = ''; e.textContent = tr`Menyambung ulang`; e.hidden = !room; }, 1200); return; }
  if (cutAt && !e.hidden) { e.className = 'pulih'; e.textContent = tr`Tersambung lagi`; linkT = setTimeout(() => { e.hidden = true; }, 1500); } else e.hidden = true; cutAt = 0;
}
function onSig(x) { // reaksi antar pemain, atau colekan untuk yang lama diam
  if (typeof x.sorot === 'string') { if (where === 'game' && G && x.by !== room?.me) panggung.sorotDari(x.by, x.sorot); return; } // ia sedang melihat-lihat bola Ultimate
  if (typeof x.sapa === 'string') { const i = G ? G.players.findIndex(p => p.id === x.by) : -1; if (i >= 0 && x.by !== room?.me && where === 'game') tampilSapa(i, x.sapa); return; }
  const who = room?.players.find(p => p.id === x.by); if (!who || !x.poke) return; sound.play('colek');
  if (x.poke !== room.me) return; buzz([90, 60, 90, 60, 160]); toast(tr`${who.name} mencolekmu`); if (!calm()) $('#me').animate([0, -9, 8, -6, 4, 0].map(k => ({ transform: `translateX(${k}px)` })), { duration: 420 });
}
let poked = -1e5;
function waitBar() { // sedang menunggu orang lain: colek, atau lewati kalau orangnya hilang
  const e = $('#tunggu'); if (!e || !room || !G || G.actor < 0) return; if (PANGGUNG.includes(G.phase)) { if (e.dataset.h) { e.dataset.h = ''; e.innerHTML = ''; } return; } /* panggung punya batas waktunya sendiri */ const p = G.players[G.actor], q = room.players.find(x => x.id === p.id), n = esc(p.name), need = p.skip ? 8e3 : room.host === room.me ? 60e3 : 120e3, ago = performance.now() - room.got, idle = (room.since || 0) + ago, off = (room.gone || []).find(x => x[0] === p.id), lost = off ? off[1] + ago : 0;
  const skip = `<button class="btn alt" data-do="pass">${tr`Lewati ${n}`}</button>`, poke = performance.now() - poked > 9000 ? `<button class="btn alt" data-do="poke">${tr`Colek ${n}`}</button>` : ''; let h = '';
  if (p.bot) { /* bot selalu melangkah sendiri */ } else if (q && !q.on) h = !p.skip && lost > 20e3 ? skip : ''; else if (idle > Math.min(need, 12e3)) h = idle > need ? poke + skip : poke;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
}
function hostDiam() { // host tidak kunjung melanjutkan sesi: setelah 30 detik tombolnya muncul untuk semua
  const e = $('#hostdiam'); if (!e || !room || G?.phase !== 'end' || $('button', e) || (room.since || 0) + performance.now() - room.got < 31e3) return;
  e.innerHTML = `<button class="btn big" data-do="next">${tr`Lanjut sesi ${G.session + 1}`}</button>`;
}
setInterval(() => { if (where === 'game' && kind === 'net') { waitBar(); hostDiam(); } }, 1000);
function onRoom(r) {
  const was = room; room = r; kind = 'net';
  mem.set('room', { code: r.code, at: Date.now() });
  if (was?.code !== r.code) mark(r.code);
  { // avatar pilihanku ternyata sudah dipakai orang di ruang ini
    const mine = r.players.find(p => p.id === r.me), other = r.players.find(p => p.look === set.rupa && p !== mine);
    if (mine && !was && r.status !== 'play' && other) toast(tr`${art.FOLK[set.rupa][0]} sudah dipakai ${other.name}`, 3500);
  }
  if (r.status !== 'lobby' && r.game) {
    if (was && was.status !== 'lobby') for (const p of r.players) if (!p.main && !was.players.some(q => q.id === p.id)) { toast(tr`${p.name} menonton`); sound.play('join'); }
    if (r.status === 'wait' && was?.status !== 'wait') toast(tr`Kamu ikut main di ronde berikutnya`, 4000);
    if (!G) V = Math.max(0, r.game.players.findIndex(p => p.id === r.me)); open = r.status === 'play';
    if (!G || where !== 'game') { $('#d-info').close(); screen('game'); setTimeout(() => kendali?.mulai()); }
    return show(r.game);
  }
  if (was && was.status !== 'lobby' && r.note) toast(r.note, 5000);
  lobby(was);
}
const address = () => (window.SELOGO_SERVER ? (window.SELOGO_LAN || location.origin) + '/#ruang-' + room.code : '');
const invite = () => { const u = address(); return tr`Ayo main SELOGO! Kode ruang: ${room.code}` + (u ? '\n' + u : ''); };
function lobby(was) {
  const r = room, boss = r.host === r.me, n = r.players.filter(p => p.on).length, from = where, more = was && was.code === r.code && r.players.length > was.players.length, url = address();
  const f = document.activeElement?.dataset?.do + document.activeElement?.dataset?.v;
  const bots = r.players.filter(p => p.bot).length, atur = boss && r.status === 'lobby';
  const row = (p, i) => { const ket = p.bot || p.id === r.me ? '' : !p.on ? tr`Terputus` : '', t = `${av(p.look)}${p.id === r.me ? ico('i-pena') : ''}<span>${p.bot ? ico('i-bot') : ''}${esc(p.name)}${ket ? `<small>${ket}</small>` : ''}</span>`; return p.id === r.me ? `<button class="aku" data-do="face" aria-label="${tr`${esc(p.name)}, ganti avatar`}">${t}</button>` : `<div class="${more && i === r.players.length - 1 ? 'new' : ''}">${t}${atur ? `<button class="buang" data-do="${p.bot ? 'buangbot' : 'usir'}" data-v="${p.id}" aria-label="${tr`Keluarkan ${(p.bot ? 'bot ' : '') + esc(p.name)}`}">×</button>` : ''}</div>`; };
  // Bingkai papannya dipertahankan supaya tidak masuk ulang dan berkedip setiap ada perubahan.
  if (from !== 'lobby' || !$('#lobby .room')) $('#lobby').innerHTML = '<div class="papan room"></div>';
  const can = navigator.share && window.SELOGO_SERVER;
  const html = `
    <div class="kodeku"><div><h2>${tr`Kode ruang`}</h2><div class="codebig" style="--e:${Math.max(3.2, [...r.code].reduce((t, c) => t + ({ W: 1.02, M: .88 }[c] || .74), .5)).toFixed(2)}">${esc(r.code)}</div></div>${url ? `<button class="qr" data-do="qr" aria-label="${tr`Perbesar kode QR`}">${BK.qr.svg(url)}</button>` : ''}</div>
    <div class="bagi"><button class="btn alt" data-do="share">${ico(can ? 'i-bagi' : 'i-copy')}${can ? tr`Bagikan` : url ? tr`Salin tautan` : tr`Salin undangan`}</button>${url ? `<a class="btn kedua wa" href="https://wa.me/?text=${encodeURIComponent(invite())}" target="_blank" rel="noopener">${ico('i-omong')}WhatsApp</a>` : ''}</div>
    <div class="who">${Array.from({ length: Math.min(B.MAKS, Math.max(4, r.players.length + (atur ? 1 : 0))) }, (_, i) => (r.players[i] ? row(r.players[i], i) : atur ? `<button class="none" data-do="tambahbot" data-v="${i}">${ico('i-bot')}${tr`Tambah bot`}</button>` : '<div class="none"></div>')).join('')}</div>
    ${boss ? (bots ? levels(r) : '') + settings(r) : ringkas(r) + `<p class="untung">${tr`Menunggu host memulai`}</p>`}
    <div class="opsi"><span>${tr`Latar`}</span><div class="latar" role="radiogroup" aria-label="${tr`Latar`}">${medali()}</div></div>
    ${boss ? `<div class="lekat"><button class="btn big" data-do="start" ${n < 2 ? 'disabled' : ''}>${n < 2 ? tr`Menunggu pemain lain` : tr`Mulai main`}</button></div>` : ''}
    ${window.SELOGO_SERVER ? '' : `<p class="hint">${tr`Undang temanmu sebagai Editor lewat tombol Bagikan.`}</p>`}
    <div class="row"><button class="link" data-do="leave">${tr`Keluar ruang`}</button><span class="foot"><button class="link" data-do="rules">${tr`Cara main`}</button><claude-share></claude-share></span></div>`;
  if (pal !== null) gallery();
  if (from === 'lobby' && html === lobby.html) return; $('#lobby .room').innerHTML = lobby.html = html;
  if (from !== 'lobby') { for (const d of all('dialog[open]')) if (d.id !== 'd-rules') d.close(); screen('lobby'); } else pose(600);
  if (more) sound.play('join');
  for (const b of all('#lobby [data-do]')) if (b.dataset.do + b.dataset.v === f) b.focus({ preventScroll: true }); // teman masuk: layar host tidak ikut meloncat ke tombol yang terakhir ditekan
}

/* ---------- urutan tampil: animasi dulu, lalu gambar ---------- */
const lock = b => { busy = b; $('#game').setAttribute('aria-busy', b); };
function show(s) { queue.push(s); if (!busy) drain(); }
async function drain() {
  const my = epoch, cut = () => my !== epoch; lock(true);
  try {
    while (queue.length && !cut()) {
      const s = queue.shift(), old = G;
      if (old && old.gid === s.gid && s.v <= old.v) { if (s.v === old.v) { G = s; if (drawn !== folk()) draw(); } continue; } // kabar rutin tidak menggambar ulang meja
      const side = below(s, old);
      try { await turnTo(s, old, side, my, cut); } catch (e) { // galat tampilan tidak boleh menghentikan permainan
        console.warn(e); if (cut()) return; spin = dealing = gulung = undi = false; sel = null; G = s; [V, open] = side; fresh = performance.now();
        if (deep()) { flatten(); D3 = null; } else draw();
      }
    }
  } finally { if (!cut()) { lock(false); giliran(); } D3?.rush(laju()); }
}
const orangnya = s => Math.max(0, s.players.findIndex(p => !p.bot)), sendiri = s => kind === 'local' && s.players.some(p => p.bot) && s.players.filter(p => !p.bot).length === 1; // satu orang lawan bot: tidak perlu serah terima perangkat
const sudut = s => (sendiri(s) ? orangnya(s) : s.phase === 'menang' ? V : s.actor >= 0 && !s.players[s.actor].bot ? s.actor : V); // satu layar: dari kursi mana meja digambar
function below(s, old) { // siapa yang duduk di sisi bawah, dan apakah kartunya boleh terlihat
  if (kind === 'net') { const i = s.players.findIndex(p => p.id === room.me); return i < 0 ? [Math.min(V, s.players.length - 1), false] : [i, true]; }
  if (sendiri(s)) return [orangnya(s), true]; if (s.phase === 'menang') return [Math.min(V, s.players.length - 1), false]; if (s.phase === 'rebut' && s.ctx.siap === false && !s.players[s.actor].bot) return [s.actor, false]; /* perangkatnya sedang berpindah tangan */ if (s.actor >= 0 && s.players[s.actor].bot) return [V, false]; // bot sedang main: perangkatnya mungkin sudah berpindah tangan
  const p = s.actor >= 0 ? s.actor : V; return [p, p !== V || !old || s.session !== old.session ? !!s.tut : open];
}
const tutupLembar = () => { $('.skill')?.remove(); $('#stage .table')?.removeAttribute('inert'); }; // gerakan kartunya jangan tertutup lembar pilihan
// Pesta kemenangan. J: semua yang menang, w: yang tampil paling depan. Tidak ditunggu, jadi Putar Balik Waktu bisa memotongnya di tengah jalan.
let pesta = ''; // sesi yang kemenangannya sedang dirayakan
function rayakan(s, J, why, w = J[0]) {
  const pas = why === 'target', juara = J.map(i => s.players[i].name).join(' & '), n = J.length, raya = deep() && !calm(), unggul = (kind === 'local' && !sendiri(s)) || J.includes(V); pesta = s.gid + '.' + s.session; tutupLembar(); tutupHubung();
  if (deep()) { sync3(); root.classList.add('juara'); root.classList.remove('pov'); { const b = $('#dunia').getBoundingClientRect(); D3.cheer(kursi(s, w), calm() ? rectOf('win') : { x: b.width * .14, y: b.height * .34, w: b.width * .72, h: b.height * .64 }, pas, true, J.filter(p => p !== w).map(p => kursi(s, p))); } D3.tatap(null); D3.tegang(0); if (set.ramai) sorak(pas ? 9000 : 4500, 1); }
  if (pas) feel('large', 'win', raya ? '' : 'SELOGO!'); else sound.play(unggul ? 'juara' : 'end'); mood(pas ? 'win' : unggul ? 'juara' : 'end'); // lagu kemenangan masuk tepat setelah fanfarenya
  if (raya) sorakTulisan(pas ? 'SELOGO!' : ramai('{0} menang!', n, juara), pas ? ramai('{0} pas {1}', n, juara, s.mode) : '', pas ? 3100 : 2100); return rest(pas ? (raya ? 3000 : 1500) : raya ? 2000 : 0);
}
const pudarRaya = () => { for (const e of all('.raya')) { e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); setTimeout(() => e.remove(), 160); } };
async function bubar(s, side) { // kemenangannya batal: pestanya dibongkar, mejanya kembali ke kartu sebelum langkah itu
  pesta = ''; pudarRaya(); D3?.calmDown(); root.classList.remove('juara'); G = s; [V, open] = side; sel = null; banyak = []; tutupLembar(); draw(); mood(); await pose(deep() && !calm() ? 700 : 0);
}
function sentuh(old, s) { // perubahan ringan di luar giliran: Oyen disentuh, atau ada yang mengklaim. Pilihan kartuku tidak ikut hilang
  G = s; panggung.meja(); panggung.sentuhan(old, s); panggung.selisih(old, s); panggung.hampir(old, s); { const e = $('#me .dayaku'), h = panggung.dayaku(); if (e && h && e.outerHTML !== h) e.outerHTML = h; } if (sizes?.pov) sizes = null;
}
async function turnTo(s, old, side, my, cut) {
  if (old && s.vg !== undefined && s.gid === old.gid && s.session === old.session && s.vg === old.vg && s.players.length === old.players.length) return sentuh(old, s);
  const first = s.ev.find(e => e.k === 'spin'), deal = first || s.ev.find(e => e.k === 'lead'), bola = deal && s.ev.find(e => e.k === 'bola'), live = !document.hidden && queue.length < 2, move = live && !calm();
  const less = old && old.players.length !== s.players.length; // ada yang keluar
  if (old && move && s.v === old.v + 1 && !deal && !less && s.ev.length) tutupLembar();
  if (old && move && s.v === old.v + 1 && !deal && !less) await (deep() ? act3(s.ev, old, s, side) : animate(s.ev, s, side)).catch(e => console.warn(e));
  else if (old && live && calm() && !deal) for (const e of s.ev) { if (e.k === 'putar') await panggung.mundur(e, s, () => !cut()); else await panggung.main(e, s); if (cut()) return; }
  if (cut()) return; if (old?.phase === 'menang' && s.phase !== 'menang' && s.actor >= 0 && pesta) { await bubar(s, side); if (cut()) return; }
  if (move && ['two', 'target', 'ace', ...B.DADU.FASE, ...U.FASE].includes(s.phase) && s.actor === V) await wait(Math.max(0, (banner.end || 0) - performance.now())); // lembar pilihan muncul setelah spanduk lewat
  if (cut()) return;
  if (deal || !old) kartu(set.kartu, B.susun(s.skill));
  const seat = old && kursi(old, Math.min(V, old.players.length - 1)), dulu = V; sel = null; banyak = []; G = s; [V, open] = side;
  if (deal) { pesta = ''; D3?.calmDown(); $('#result').hidden = true; root.classList.remove('juara'); if (sound._.lagu() === sound.KEMENANGAN) mood(); }
  const d0 = deal && move && s.ev.find(e => e.k === 'dadu'), pertama = async () => { if (!d0) return; gulung = true; draw(); try { await lemparan(d0); } finally { gulung = false; } }; // lemparan giliran pertama sesi
  if (deal && move && (deep() || first)) {
    if (kind === 'local' && !s.tut && !sendiri(s)) { V = orangnya(s); open = false; }
    undi = !!(s.dadu && first); spin = true; draw(); if (undi) { try { await undian(s, my); } finally { undi = false; } if (cut()) return; jejer(); }
    if (deep()) await intro(s, first, my, bola); else { if (bola) await belumBagi(() => panggung.ungkap(bola.b, () => my === epoch)); if (cut()) return; await roll(first.p, my); }
    spin = dealing = false; if (cut()) return;
    gulung = !!d0; [V, open] = side; draw(); await pose(kind === 'local' && !s.tut && !sendiri(s) ? 900 : 0); if (cut()) return;
    await pertama(); if (cut()) return;
  } else if (deep() && s.phase !== 'menang' && (seat !== kursi(s, V) || (dulu !== V && s.players.length > 4) || deal)) { // pindah kursi: kamera mengitari meja
    root.classList.add('putar'); fresh = performance.now(); draw(); await pose(old && !deal ? 850 : 0); root.classList.remove('putar'); if (cut()) return;
  }
  const last = s.actor < 0 && s.results[s.results.length - 1], news = last && old && old.actor >= 0; if (last) mem.set('tutor', 1); // sudah pernah main sampai selesai
  const calon = s.phase === 'menang' && old && old.phase !== 'menang' && s.ev.find(e => e.k === 'juara'); if (calon && live) { rayakan(s, calon.j || [calon.p], 'target'); fresh = performance.now(); return draw(); } // masih bisa diputar balik: tombolnya harus muncul sekarang, jadi pestanya tidak ditunggu
  if (news && live) { // rayakan dulu, baru papan hasil. Kalau pestanya sudah jalan sejak kemenangan sementara, langsung ke papannya
    if (pesta !== s.gid + '.' + s.session) await rayakan(s, last.ranks.map((r, i) => (r === 1 ? i : -1)).filter(i => i >= 0), last.why, champ()); if (cut()) return; pudarRaya(); if (deep()) D3.view({ name: 'win', rect: rectOf('win'), seat: kursi(s, champ()) }, 900); // pemenang bergeser memberi tempat bagi papan hasil
  }
  if (bola && live && !(move && (deep() || first))) { // tanpa pembukaan 3D, bolanya tetap diperlihatkan sebelum kartunya terlihat dibagikan
    if (deal && deep()) mejaKosong(s); await belumBagi(() => panggung.ungkap(bola.b, () => my === epoch)); if (cut()) return;
  }
  if (deal && !deep() && !first) { await pertama(); if (cut()) return; }
  fresh = performance.now(); draw(); mood(); suasanaMeja(); if (deal || !old) { hidup?.mulai(); usil.mulai(); $('#stage .usils').innerHTML = ''; if (sizes?.pov) sizes.usil = []; hud(); }
  catatLangkah(s); for (const e of s.ev) if (e.k === 'out' && old) toast(tr`${e.who} keluar`);
  if (last && !news && deep()) pose(0);
  if (live && calm()) for (const e of s.ev) cue(e, s);
  if (old && !deal) { panggung.selisih(old, s); panggung.hampir(old, s); panggung.sentuhan(old, s); }
  if (s.actor === V && !PANGGUNG.includes(s.phase) && !(old?.phase === 'rebut' && old.turn === s.turn && !s.ev.some(e => e.k === 'dadu')) && (open || kind === 'local') && (!old || old.actor !== V || old.turn !== s.turn)) { sound.play('giliran'); buzz([50, 70, 50]); }
  ingatkan(s);
}
// Belum juga bergerak saat gilirannya: diingatkan pelan, paling banyak tiga kali. Batal begitu meja berubah.
let tIngat = 0;
function ingatkan(s, n = 0) {
  clearTimeout(tIngat); if (!s || s.actor !== V || s.tut || n > 2 || PANGGUNG.includes(s.phase)) return;
  tIngat = setTimeout(() => { if (G?.gid !== s.gid || G.vg !== s.vg || where !== 'game' || s.actor !== V || busy) return; sound.play('ingat'); buzz(40); ingatkan(s, n + 1); }, n ? 14000 : 10000);
}
// Ketuk layar saat kartu orang lain sedang bergerak: animasinya dipercepat sampai selesai.
addEventListener('pointerdown', () => { if (busy && where === 'game' && !mataku()) D3?.rush(3.2); });
function cue(e, s) { // spanduk skill hanya kalau skill-nya benar jalan: buangan yang langsung menang, atau 2 tanpa kartu yang bisa diambil, cukup bunyi biasa
  sound.dari(e.p >= 0 ? arahSuara(e.p) : 0); setTimeout(() => sound.dari(0)); hidup?.lihat(e); if (set.ramai && deep() && ['steal', 'ace', 'pakai', 'perisai'].includes(e.k)) sorak(1500, .7);
  if (e.k === 'steal') sound.play('steal'); else if (['draw', 'take', 'two', 'ignore'].includes(e.k)) sound.play('draw');
  const act = (k, key, t) => { feel('medium', key); banner(e.p, k, t); if (deep()) D3.kaget(); };
  if (e.k === 'ace' && s.actor < 0) feel('small', 'drop'); else if (e.k === 'ace') act('A', 'ace', tr`2 As!`);
  if (e.k === 'pakai') { act(e.id, 'skill', tr(B.DADU.KARTU[e.id].nama)); if (e.q !== undefined) setTimeout(() => G && tanda(e.q, e.id), 700); }
  if (e.k === 'perisai') { act('4', deep() ? 'skill' : 'tangkis', tr`Perisai!`); hubung({ a: e.q, b: [e.p], k: '4', kata: 'perisai' }); }
  if (e.k === 'aim') hubung({ a: e.p, b: [e.q], k: e.by }); if (e.k === 'steal') hubung({ a: e.p, b: [e.q], kata: 'ambil' }); if (e.k === 'ignore' && e.q !== undefined) hubung({ a: e.p, b: [e.q], kata: 'batal' });
  if (e.k === 'pakai' && KENA[e.id]) hubung({ a: e.p, b: e.q === undefined ? lawannya(e.p) : [e.q, e.q2].filter(p => p !== undefined), k: e.id }); if (e.k === 'pantul') hubung({ a: e.p, b: [G.turn], k: 'pantul' }); if (e.k === 'tangkis') hubung({ a: e.p, b: [], k: 'tangkis' });
  if (e.k === 'pindah') sound.play('steal'); if (e.k === 'taruh') feel('small', 'drop'); if (e.k === 'kabar' && e.r === V && !e.diam) kabar(e.lihat);
  if (['lewat', 'lagi', 'tangkis', 'pantul', 'buka', 'kocok'].includes(e.k)) { tanda(e.p, { lewat: 'lewati', lagi: 'mainlagi', buka: 'bongkar', kocok: 'kocoktangan' }[e.k] || e.k); sound.play({ tangkis: 'tangkis', pantul: 'tangkis', buka: 'steal' }[e.k] || 'flip'); }
  if (e.k === 'dadu' && calm()) sound.play('dadu');
  if (e.k === 'drop') { const r = B.rank(e.c); if (r === '2' && s.phase === 'two') act('2', 'skill', tr`Skill ${2}`); else if (r === '3' && s.phase === 'target') act('3', 'skill', tr`Skill ${3}`); else feel('small', 'drop'); }
}
/* 3D: pembukaan dan tiap langkah */
const belumBagi = async f => { root.classList.add('belumbagi'); try { await f(); } finally { root.classList.remove('belumbagi'); } }; // kartunya disembunyikan sampai bola ronde ini selesai diperlihatkan
const mejaKosong = s => D3.sync({ stock: 0, open: 0, fans: s.players.map((_, i) => ({ seat: kursi(s, i), n: 0 })), turn: null, me: null, piala: juaraLalu(s) });
async function intro(s, first, my, bola) {
  const seat = p => kursi(s, p), n = s.players.length;
  {
    D3.people(s.players.map((_, i) => ({ seat: seat(i), look: look(i) }))); mejaKosong(s);
    await pose(1200); if (my !== epoch) return; if (bola) { await panggung.ungkap(bola.b, () => my === epoch); if (my !== epoch) return; }
    if (first) { await D3.spin(seat(first.p), () => sound.play('tick')); if (my !== epoch) return; sound.play('terpilih'); }
    spin = false; dealing = true; $('#me').innerHTML = hand(); for (const e of all('#me .slot')) e.classList.add('hid'); $('#stage .say').textContent = tr`Membagikan kartu`; sizes = null;
    const slots = all('#me .slot'), rects = slots.map(e => e.firstElementChild.getBoundingClientRect()), mine = kind === 'net' || s.tut || sendiri(s) ? slots.map(e => e.firstElementChild.dataset.c) : null;
    await D3.deal({ order: s.players.map((_, k) => seat((s.turn + k) % n)), me: seat(V), rects, faces: mine, total: 52, done: (r, x, w) => { if (w === 'go') sound.play('deal'); else slots[r]?.classList.remove('hid'); } });
  }
}
function slotRect(s, c) { // di mana kartu ini akan berada di tanganku nanti?
  if (mataku()) return new DOMRect(0, 0, 1, 1); const me = $('#me'), b = me.getBoundingClientRect(), g = document.createElement('section'), keep = [G, sel]; g.className = 'me'; g.style.cssText = `position:fixed;visibility:hidden;left:${b.x}px;top:${b.y}px;width:${b.width}px;height:${b.height}px`;
  G = s; sel = null; g.innerHTML = hand(); [G, sel] = keep; $('.play').append(g); const e = $(`[data-c="${c}"]`, g); const r = e?.getBoundingClientRect(); g.remove(); return r || b;
}
async function act3(ev, old, s, side) {
  const acak = ev.some(e => e.k === 'amuk' && ['klepto', 'tornado', 'reset'].includes(e.e)), seat = p => kursi(old, p), me = p => p === V && open, gain = p => !acak && s.hands[p].find(c => c && !old.hands[p].includes(c)), left = s.stock.length;
  const land = () => { G = s; sel = null; $('#me').innerHTML = hand(); sizes = null; }, pull = (p, from, x = {}) => { const c = me(p) ? gain(p) || null : null; return D3.take({ seat: seat(p), from, left, me: me(p) && !!c, c, rect: c && slotRect(s, c), land, ...x }); };
  const cardEl = c => $(`#me [data-c="${c}"]`), gone = el => { const r = el.getBoundingClientRect(); el.closest('.slot').classList.add('hid'); return r; };
  D3.hot({});
  const ganti = () => { if (s.actor < 0) return; G = s; sel = null; $('#me').innerHTML = hand(); sizes = null; sync3(); panggung.meja(); place(); }; // isi tangan dan tumpukan bertukar di tengah amukan Oyen
  for (const e of ev) {
    if (e.k === 'putar') { const my = epoch; await panggung.mundur(e, s, () => my === epoch); if (my !== epoch) return; await bubar(s, side); old = s; continue; }
    if (await panggung.main(e, s, { land: ganti })) continue;
    if (e.k === 'perisai' && me(e.q)) { G = { ...G, phase: 'tahan' }; draw(); } // sasarannya sudah dipilih: petunjuk dan tombol tunjuknya dilepas
    cue(e, s);
    if (e.k === 'dadu') await lemparan(e);
    if (e.k === 'draw' || e.k === 'take') D3.dadu(null);
    if (['lewat', 'tangkis', 'pantul', 'buka'].includes(e.k)) await rest(700);
    if (e.k === 'pakai') await (e.q !== undefined && !me(e.p) ? D3.point({ seat: seat(e.p), to: seat(e.q) }) : rest(950));
    if (e.k === 'pindah') { await D3.kirim(e.a.map(([a, b, n]) => [a, b, n].map((x, j) => (j < 2 ? (x < 0 ? (x === -1 ? 'stock' : 'open') : me(x) && !mataku() ? $('#me .hand').getBoundingClientRect() : seat(x)) : x)))); /* dari mata pemain tanganku kartu 3D: kotak DOM-nya kosong */ if (e.a.some(x => me(x[0]) || me(x[1]))) land(); }
    if (e.k === 'draw') await pull(e.p, 'stock');
    if (e.k === 'perisai') { // tertahan, kartu 4-nya terbuang, lalu pemiliknya dan penyerangnya mengambil kartu tertutup
      await rest(620); root.classList.add('berperisai'); await D3.perisai({ seat: seat(e.q), to: seat(e.p), me: me(e.q), kena: () => { sound.play('tangkis'); buzz(me(e.p) || me(e.q) ? [40, 40, 80] : 0); } }).finally(() => root.classList.remove('berperisai'));
      const el = me(e.p) && cardEl(e.c); await D3.drop({ seat: seat(e.p), c: e.c, me: me(e.p), rect: el ? gone(el) : me(e.p) && $('#me .hand').getBoundingClientRect(), index: Math.floor(Math.random() * 4) }); sound.play('draw'); await pull(e.p, 'stock', { left: left + 1 }); sound.play('draw'); await pull(e.q, 'stock');
    }
    if (e.k === 'take') await pull(e.p, 'open', { c: e.c, left: s.open.length, next: s.open[s.open.length - 1] });
    if (e.k === 'two') await pull(e.p, 'open', { left: s.open.length, next: s.open[s.open.length - 1] });
    if (e.k === 'drop' || e.k === 'ace' || e.k === 'taruh') { const el = me(e.p) && cardEl(e.c); const penting = tegang() > .45 && e.k === 'drop' && !calm(); if (penting) { D3.tatap(seat(e.p)); if (!me(e.p)) await rest(420); } await D3.drop({ seat: seat(e.p), c: e.c, me: me(e.p), rect: el ? gone(el) : me(e.p) && $('#me .hand').getBoundingClientRect(), index: Math.floor(Math.random() * old.hands[e.p].length) }); if (penting) { sound.play('detak', 1); for (const i of s.players.map((_, k) => k).filter(k => k !== e.p && k !== V)) if (Math.random() < .5) D3.raut(seat(i), 1); setTimeout(() => D3?.tatap(null), 900); } }
    if (e.k === 'aim' && !me(e.p)) await D3.point({ seat: seat(e.p), to: seat(e.q) });
    if (e.k === 'steal') {
      const lost = me(e.q) && old.hands[V].find(c => !s.hands[V].includes(c)), el = lost && cardEl(lost), c = me(e.p) ? gain(e.p) : lost || null;
      await D3.steal({ seat: seat(e.p), me: me(e.p), to: seat(e.q), toMe: !!el, c, rect: me(e.p) && slotRect(s, c), myRect: el && gone(el), index: 1 + Math.floor(Math.random() * 2), land }); sound.play('draw'); await pull(e.q, 'stock');
    }
    if (e.k === 'ignore') { if (!me(e.p)) await D3.peek({ seat: seat(e.p), to: seat(e.q) }); await pull(e.p, 'stock'); }
  }
}
/* 2D: kartu terbang antar-kotak */
const seatEl = p => $(`#game [data-p="${p}"]`);
async function roll(to, my) {
  const n = G.players.length, steps = n * (n === 2 ? 4 : 3) + to;
  for (let i = 0; i <= steps && my === epoch; i++) {
    for (const e of all('.lit')) e.classList.remove('lit');
    seatEl(i % n)?.classList.add('lit'); sound.play('tick');
    await rest(90 + 260 * (i / steps) ** 3);
  }
  if (my === epoch) sound.play('terpilih'); await rest(700);
}
async function animate(ev, s, side) {
  const cards = p => (p === V ? $('#me .hand') : $('.cards', seatEl(p))), pile = k => $(`[data-pile=${k}]`);
  for (const e of ev) {
    if (e.k === 'putar') { const my = epoch; await panggung.mundur(e, s, () => my === epoch); if (my !== epoch) return; await bubar(s, side); continue; }
    if (await panggung.main(e, s, { land: () => { if (s.actor >= 0) { G = s; sel = null; draw(); } } })) continue;
    if (e.k !== 'drop' && e.k !== 'ace' && e.k !== 'taruh') cue(e, s);
    if (e.k === 'dadu') await lemparan(e);
    if (['lewat', 'tangkis', 'pantul', 'buka'].includes(e.k)) await rest(700); if (e.k === 'pakai') await rest(950);
    if (e.k === 'pindah') await Promise.all(e.a.map(([a, b]) => fly(a < 0 ? pile(a === -1 ? 'stock' : 'open') : cards(a), b < 0 ? pile(b === -1 ? 'stock' : 'open') : cards(b))));
    if (e.k === 'draw' || e.k === 'ignore') await fly(pile('stock'), cards(e.p));
    if (e.k === 'take') await fly(pile('open'), cards(e.p), e.c);
    if (e.k === 'two') await fly(pile('open'), cards(e.p));
    if (e.k === 'drop' || e.k === 'ace' || e.k === 'taruh') { const src = e.p === V && $(`#me [data-c="${e.c}"]`), box = src && src.getBoundingClientRect(); if (src) src.style.visibility = 'hidden'; await fly(box || cards(e.p), pile('open'), e.c); cue(e, s); }
    if (e.k === 'perisai') { await rest(900); const src = e.p === V && $(`#me [data-c="${e.c}"]`), box = src && src.getBoundingClientRect(), atas = $('.card', pile('open')); if (src) src.style.visibility = 'hidden'; await fly(box || cards(e.p), pile('open'), e.c); if (atas) atas.outerHTML = card(e.c); sound.play('draw'); await fly(pile('stock'), cards(e.p)); await fly(pile('stock'), cards(e.q)); }
    if (e.k === 'steal') { await fly(cards(e.q), cards(e.p)); await fly(pile('stock'), cards(e.q)); }
  }
}
async function fly(a, b, c) {
  if (!a || !b) return;
  const A = a.getBoundingClientRect ? a.getBoundingClientRect() : a, Z = b.getBoundingClientRect(), t = document.createElement('div');
  t.innerHTML = card(c); const g = t.firstChild; g.classList.add('ghost');
  g.style.cssText = `--w:58px;left:${A.x + A.width / 2 - 29}px;top:${A.y + A.height / 2 - 41}px`;
  document.body.append(g);
  const an = g.animate([{ transform: 'none' }, { transform: `translate(${Z.x + Z.width / 2 - A.x - A.width / 2}px,${Z.y + Z.height / 2 - A.y - A.height / 2}px) rotate(8deg)` }], { duration: 340 / laju(), easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
  await Promise.race([an.finished, wait(600)]); g.remove();
}

/* ---------- meja ---------- */
const nm = p => esc(G.players[p]?.name), cap = p => (G.players[p]?.bot ? ico('i-bot') : ''), tropi = p => (juaraLalu(G) === kursi(G, p) ? ico('i-skor').replace('<svg', '<svg data-tropi') : ''); // cap: tanda bot di depan nama
const bidikan = () => (mine() && (G.phase === 'target' || (G.phase === 'dpilih' && G.ctx.butuh === 'L')) ? (G.dadu ? B.DADU.sasaran(G, V) : G.players.map((_, i) => i).filter(i => i !== V)).filter(i => !(G.ctx?.lawan || []).includes(i)) : []); // lawan yang boleh ditunjuk sekarang
const terbuka = () => B.ambilan(G.open[G.open.length - 1]) && !G.tut && !B.DADU.tertutup(G, V);
const mine = () => !!G && G.actor === V && open && !spin && !dealing && !gulung && (kind === 'local' || room.game.players[V]?.id === room.me);
const bad = t => G.mode === 31 && t > 31;
const online = p => kind !== 'net' || room.players.find(q => q.id === G.players[p].id)?.on !== false;
const para = (s, w) => (s.phase === 'over' && s.sessions > 1 ? [] : s.results[s.results.length - 1].ranks.flatMap((r, i) => (r === 1 && i !== w ? [kursi(s, i)] : []))); // kursi pemenang lain di ronde yang sama
const champ = () => { const r = G.results[G.results.length - 1]; return G.phase === 'over' && G.sessions > 1 ? B.board(G)[0].i : r.win; };

let drawn = '';
const folk = () => (room ? room.host + JSON.stringify(room.players.map(p => [p.id, p.name, p.on])) : '');
const end = () => G.phase === 'end' || G.phase === 'over';
function draw() {
  const f = document.activeElement?.dataset?.f; drawn = folk();
  const at = {}, n6 = G.players.length > 4; G.players.forEach((p, i) => { at[n6 ? kursi(G, i) : (p.seat - G.players[V].seat + 4) % 4] = i; });
  $('#meta').innerHTML = G.tut ? `<b>${tr`Latihan`}</b><b>${tr`${Math.min(6, step())} dari ${6}`}</b>` : `<b>${tr`Target ${G.mode}`}</b>${G.sessions > 1 ? `<b>${tr`Sesi ${G.session}/${G.sessions}`}</b>` : ''}`;
  const top = G.open[G.open.length - 1], my = mine(), sheet = my ? skill() : '', canOpen = my && G.phase === 'draw' && terbuka(), canStock = my && G.phase === 'draw', buang = buangSini(), T = k => (kendali?.bisa ? `<kbd>${k}</kbd>` : ''), ket = mataku() && canStock ? [`<span class="ket">${T('T')}${tr('Ambil|tumpukan')}</span>`, canOpen ? `<span class="ket">${T('B')}${tr('Ambil|tumpukan')}${set.bantu ? `<small>${tr`jadi ${num(B.gain(G.hands[V], top, G.mode))}`}</small>` : ''}</span>` : ''] : ['', buang ? `<span class="ket">${tr`Buang di sini`}</span>` : ''];
  $('#game').classList.toggle('awal', spin || dealing);
  const incar = bidikan(), thin = G.actor >= 0 && !spin && G.stock.length <= 2 * G.players.length;
  const seat = (k, i) => i === undefined ? '' : `<div class="seat ${k} ${G.actor === i && !spin ? 'on' : ''} ${online(i) ? '' : 'off'}" data-p="${i}">${!incar.length && bisaSapa() ? `<button class="hit" data-do="sapa" data-v="${i}" tabindex="-1" aria-label="${tr`Lempar ke ${nm(i)}`}"></button>` : ''}${incar.includes(i) ? `<button class="hit" data-do="target" data-v="${i}" tabindex="-1" aria-hidden="true"></button>` : ''}<div class="id">${G.players[i].bot ? `<span class="robot">${face(look(i), rautP(i))}</span>` : face(look(i), rautP(i))}${incar.includes(i) ? `<button class="nm tunjuk" data-do="target" data-v="${i}" data-f="t${i}" aria-label="${tr`Tunjuk ${nm(i)}`}">${tr`<span class="kata">Tunjuk </span>${nm(i)}`}</button>` : `<span class="nm">${tropi(i)}${cap(i)}${nm(i)}</span>`}${panggung.daya(i)}${efekHtml(i)}</div><div class="cards" role="img" aria-label="${tr`${G.hands[i].length} kartu`}">${G.hands[i].map(() => card('')).join('')}</div></div>`;
  const was = $('.skill .papan'), stay = was?.dataset.k === G.gid + G.vg ? was.scrollTop : -1; // lembar yang sama: jangan masuk ulang atau meloncat ke atas
  $('#stage').innerHTML = `<div class="table ${n6 ? 'panjang' : ''}" ${sheet ? 'inert' : ''}><div class="top-wood"></div>${n6 ? seat('l dekat', at[11]) + seat('l jauh', at[12]) + seat('t', at[13]) + seat('r jauh', at[14]) + seat('r dekat', at[15]) + seat('r', at[16]) : seat('l', at[1]) + seat('t', at[2]) + seat('r', at[3])}
    <div class="piles"><button class="pile ${canStock ? 'go' : ''}" ${G.stock.length > 1 ? 'data-n' : ''} data-do="stock" data-f="stock" data-pile="stock" ${canStock ? '' : 'disabled'} aria-label="${tr`Tumpukan tertutup, sisa ${G.stock.length}`}${B.isCard(G.stock[G.stock.length - 1]) ? ', ' + say(G.stock[G.stock.length - 1]) : ''}">${G.stock.length ? card(G.stock[G.stock.length - 1]) : '<span class="hole"></span>'}${ket[0]}<span class="${thin ? 'sisa' : ''}">${G.stock.length}</span></button>
    <button class="pile ${canOpen || buang ? 'go' : ''} ${canStock && top && !canOpen ? 'no' : ''}" ${G.open.length > 1 ? 'data-n' : ''} data-do="${buang ? 'drop' : 'open'}" data-f="open" data-pile="open" ${canOpen || buang ? '' : 'disabled'} aria-label="${top ? tr`Tumpukan terbuka, teratas ${say(top)}` : tr`Tumpukan terbuka, kosong`}">${top ? card(top) : '<span class="hole"></span>'}${ket[1]}</button></div>
    ${G.tut && my && !sheet ? `<div class="say guru">${av(look(2))}<span>${tip()}</span></div>` : `<p class="say ${my && (['draw', 'discard'].includes(G.phase) || incar.length) ? 'aku' : ''}">${mataku() && !my ? '' : prompt()}${prompt() ? JAM() : ''}</p>`}${dadu2()}<div class="usils">${usil.html()}</div></div>${sheet}`;
  jejer(); hud(); antre(); hubung(hubungan(G), true); panggung.gambar();
  all('#stage .tunjuk').forEach((b, i) => { b.dataset.n = i + 1; }); // angka papan ketik untuk menunjuknya, sama dengan urutan di pintasan
  if (stay >= 0 && sheet) { const p = $('.skill .papan'); p.classList.add('tetap'); p.scrollTop = stay; }
  $('#me').innerHTML = hand(); waitBar(); jarum();
  { const t = $('#stage .say').textContent.trim() || $('.skill h2')?.textContent || prompt().replace(/<[^>]+>/g, ''); if (t !== $('#kabar').textContent) $('#kabar').textContent = t; } // untuk pembaca layar
  if (G.actor < 0) for (const e of all('.pop,.aksi')) e.remove();
  $('#b-info').hidden = !G.results.length || G.sessions < 2; $('#info').innerHTML = boardHtml();
  const R = $('#result'), fin = end();
  if (!fin) R.hidden = true; else if (R.hidden || R.dataset.v !== BHS.kini + G.gid + G.v + room?.host) { R.dataset.v = BHS.kini + G.gid + G.v + room?.host; R.innerHTML = result(); R.hidden = false; R.scrollTop = 0; hostDiam(); }
  for (const id of ['stage', 'me']) $('#' + id).inert = fin;
  const back = f && $(`#game [data-f="${f}"]:not(:disabled)`);
  if (back) back.focus(); else if (keys && !$('dialog[open]')) $(fin ? '#result .btn' : '.skill button:not(:disabled), .tunjuk, .pile.go, #me .bar button, #me button.slot')?.focus();
  document.title = (kind === 'net' || sendiri(G)) && my ? tr`Giliranmu!` + ' SELOGO' : 'SELOGO';
  root.classList.toggle('pov', mataku()); sizes = null; if (deep()) { if (!spin && !dealing && !fin) sync3(); if (mataku()) D3.pilih(my && G.phase === 'discard' ? sel : null, all('#me .slot.redup').map(e => $('.card', e)?.dataset.c)); place(); }
}

function prompt() { // satu kalimat pendek: giliran siapa, atau apa yang harus dilakukan
  if (spin) return G.session > 1 || G.tut ? '' : tr`Mengundi pemain pertama`;
  if (dealing || G.actor < 0) return '';
  if (kind === 'local' && !open && !G.players[G.actor].bot) return tr`Serahkan ke ${nm(V)}`;
  if (PANGGUNG.includes(G.phase)) return ''; if (U.FASE.includes(G.phase) && !mine()) return tr`${nm(G.actor)} memakai ${tr(U.BANK[G.ctx?.j]?.nama || 'Ultimate')}`;
  if (mine()) return { draw: tr('Ambil 1 kartu|tumpukan'), discard: tr`Buang 1 kartu`, target: tr`Tunjuk lawan`, dpilih: G.ctx?.butuh === 'L' ? tr`Tunjuk lawan` : '' }[G.phase] || '';
  return tr`Giliran ${nm(G.actor)}`;
}

const ord = c => 'SHCD'.indexOf(B.suit(c)) * 20 - B.value(c) - B.RANKS.indexOf(B.rank(c)) / 100; // per logo, dari nilai terbesar
const jadi = (t, best) => `<em class="jadi ${t === G.mode ? 'pas' : bad(t) ? 'lewat' : best ? 'best' : ''}">${t === G.mode ? tr`pas ${num(t)}|kipas` : tr`jadi ${num(t)}|kipas`}</em>`; // bantuan hitung: skor kalau pilihan ini diambil
function hand() {
  const H = G.hands[V], on = G.actor === V && !spin && !dealing, arc = (i, n) => `--d:${(i - (n - 1) / 2).toFixed(1)}`;
  const id = extra => `<div class="${on ? 'on' : ''}" data-p="${V}"><div class="id">${bisaSapa() ? `<button class="diriku" data-do="sapa" data-f="sapa" aria-label="${tr`Reaksi`}">${face(look(V), rautP(V))}${ico('i-omong')}</button>` : face(look(V))}<span class="nm">${tropi(V)}${nm(V)}</span>${extra}${efekHtml(V)}</div>${panggung.dayaku()}</div>`;
  const shut = kind === 'local' && !open;
  if (shut || spin || !B.isCard(H[0])) {
    return `${id(nonton() ? `<span class="sc nonton">${tr`Menonton`}</span>` : '')}<div class="hand">${spin && deep() ? '' : H.map((_, i) => `<span class="slot" style="${arc(i, H.length)}">${card('')}</span>`).join('')}</div><div class="bar">${kind === 'local' && !spin && !dealing && G.actor >= 0 && !PANGGUNG.includes(G.phase) && !G.players[G.actor].bot ? `<button class="btn big" data-do="reveal" data-f="reveal">${tr`Buka kartu ${nm(V)}`}</button>` : nonton() ? '<span class="tunggu" id="tunggu"></span>' : ''}</div>`;
  }
  const baru = new Set(dealing ? [] : G.fresh[V]);
  const cards = [...H].sort((a, b) => baru.has(a) - baru.has(b) || ord(a) - ord(b)), n = cards.length;
  const my = mine(), drop = my && G.phase === 'discard', keep = drop && sel ? H.filter(c => c !== sel) : H, sc = B.score(keep), help = drop && set.bantu && !G.tut, top = help && B.best(H, G.mode), must = G.tut && drop && want(H), macet = c => B.DADU.tergembok(G, V, c), cap2 = c => (macet(c) ? `<i class="cap">${art.lambang('gembok', 30)}</i>` : B.DADU.terkunci(G, V, c) ? `<i class="cap">${art.lambang('kuncidiri', 30)}</i>` : ''), pas = keep.length < 5 && sc.total === G.mode;
  const chip = dealing ? '' : `<span class="sc ${bad(sc.total) ? 'bad' : pas ? 'pas' : ''}" style="--p:${Math.min(1, Math.max(0, sc.total / G.mode)).toFixed(3)}">${tr`Skor ${num(sc.total)}`}${ico(sc.suit)}</span>`;
  const nomor = i => (kendali?.bisa && !HP() ? `<kbd class="no">${i + 1}</kbd>` : ''); // angka di papan ketik untuk memilih kartu ini
  const slots = cards.map((c, i) => {
    const t = help ? B.score(H.filter(x => x !== c)).total : 0, plus = B.suit(c) === sc.suit, em = !set.bantu || dealing || G.tut ? '' : help ? jadi(t, c === top.c) : `<em class="${plus ? '' : 'neg'}">${plus ? '+' : '−'}${B.value(c)}</em>`;
    const cls = `slot ${c === sel && drop ? 'sel' : ''} ${baru.has(c) ? 'fresh' : ''} ${(must && c !== must) || (drop && macet(c)) ? 'redup' : ''}`, st = `style="${arc(i, n)}"`;
    return drop ? `<button class="${cls}" ${st} data-do="pick" data-v="${c}" data-f="${c}" aria-pressed="${c === sel}" aria-label="${say(c)}" ${(must && c !== must) || macet(c) ? 'disabled' : ''}>${card(c)}${cap2(c)}${em}${nomor(i)}</button>` : `<span class="${cls}" ${st}>${card(c)}${cap2(c)}${em}</span>`;
  }).join('');
  let bar = '';
  if (drop) bar = !sel ? '' : mataku() ? `<button class="btn buangku" data-do="drop" data-f="drop" aria-label="${tr`Buang ${say(sel)}`}">${tr`Buang`}${help ? `<small>${tr`jadi ${num(sc.total)}`}</small>` : ''}</button>` : `<button class="btn big" data-do="drop" data-f="drop">${tr`Buang ${say(sel)}`}</button>`; // dari mata pemain tombolnya melayang tepat di atas kartu yang dipilih
  else if (my && G.phase === 'draw') {
    const c = G.open[G.open.length - 1], ok = terbuka();
    bar = `<button class="btn" data-do="stock" data-f="b-stock">${mini(G.stock[G.stock.length - 1])}${tr`Tertutup`}</button>${ok ? `<button class="btn kedua" data-do="open" data-f="b-open">${mini(c)}${say(c)}${set.bantu ? `<small>${tr`jadi ${num(B.gain(H, c, G.mode))}`}</small>` : ''}</button>` : ''}`;
  } else if (my && G.phase === 'dpilih' && G.ctx.butuh === 'L') bar = G.tut ? '' : luas(`<button class="btn alt" data-do="abaikan" data-f="skip">${tr`Abaikan`}</button>`);
  else if (my && G.phase === 'target') bar = G.ctx.k === '3' && !G.tut ? luas(`<button class="btn alt" data-do="skip" data-f="skip">${tr`Lewati`}</button>`) : '';
  else if (kind === 'net' && G.actor >= 0 && !my && !dealing) bar = '<span class="tunggu" id="tunggu"></span>';
  return `${id(chip)}<div class="hand">${slots}</div><div class="bar ${drop && sel && mataku() ? 'atas' : ''}">${bar}</div>`;
}

// Memilih kartu dari mata pemain: hanya tangan dan tumpukan buangnya yang diperbarui. Menggambar ulang seluruh meja membuat bingkai tersendat tepat saat kartunya terangkat.
function angkat() {
  const f = document.activeElement?.dataset?.f, o = $('#stage [data-pile=open]'), buang = buangSini(); $('#me').innerHTML = hand(); waitBar();
  if (o) { o.classList.toggle('go', buang); o.dataset.do = buang ? 'drop' : 'open'; o.disabled = !buang; $('.ket', o)?.remove(); if (buang) o.insertAdjacentHTML('beforeend', `<span class="ket">${tr`Buang di sini`}</span>`); }
  D3.hot({ open: buang }); D3.pilih(sel, all('#me .slot.redup').map(e => $('.card', e)?.dataset.c)); sizes = null; place(); if (f) $(`#me [data-f="${f}"]:not(:disabled)`)?.focus();
}

/* ---------- lembar skill ---------- */
const luas = h => h.replace(/<\/button>/g, '<i class="luas"></i></button>'); // area sentuh yang lebih besar daripada gambar tombolnya
const worth = c => B.merit(B.gain(G.hands[V], c, G.mode), G.mode), tops = cs => { const m = Math.max(...cs.map(worth)); return m > B.merit(B.score(G.hands[V]).total, G.mode) ? m : null; }; // nilai terbaik, hanya kalau memang memperbaiki skor
const pemilik = p => `<span class="milik">${av(look(p))}${nm(p)}</span>`; // pemilik kartu di judul lembar: wajah dan namanya
const slot = (c, v, top) => `<button class="slot ${sel === v ? 'sel' : ''}" data-do="pick" data-v="${v}" data-f="k${v}" aria-label="${say(c)}">${card(c)}${set.bantu && !G.tut && G.phase !== 'ace' ? jadi(B.gain(G.hands[V], c, G.mode), worth(c) === top) : ''}</button>`;
function skill() {
  const guru = G.tut ? `<div class="guru">${av(look(2))}<span>${tip()}</span></div>` : '', box = (k, t, h, wide, kelas = '') => `<div class="skill ${kelas}"><div class="papan ${wide ? 'lebar' : ''}" data-k="${G.gid + G.vg}" role="dialog" aria-label="${t.replace(/<[^>]*>/g, '')}"><h2>${ikon(k, 50, 46)}<span>${t}</span>${JAM()}</h2>${guru}${h}</div></div>`, ph = G.phase, to = G.ctx?.to, k = G.ctx?.k;
  const acts = (aksi, teks, mati, lain = '') => luas(`<div class="acts"><button class="btn" data-do="${aksi}" ${mati ? 'disabled' : ''}>${teks}</button>${lain}</div>`), abaikan = `<button class="btn alt" data-do="ignore" ${G.tut ? 'disabled' : ''}>${tr`Abaikan`}</button>`;
  if (B.DADU.FASE.includes(ph)) return lembarDadu(box, acts); if (U.FASE.includes(ph) || ph === 'rezeki') return panggung.lembar(box, acts);
  if (ph === 'two') { const list = G.open.filter(B.takeable).sort((a, b) => (set.bantu ? worth(b) - worth(a) : 0) || ord(a) - ord(b)), top = tops(list); return box('2', tr`Ambil 1 kartu`, `<div class="pickrow">${list.map(c => slot(c, c, top)).join('')}</div>${acts('take', tr`Ambil`, !sel, `<button class="btn alt" data-do="skip">${tr`Lewati`}</button>`)}`, list.length > 5); }
  if (ph === 'ace') return box('A', tr`Buang 1 As`, `<div class="pickrow">${G.hands[V].filter(c => B.isAce(c) && !B.DADU.tergembok(G, V, c)).map(c => slot(c, c)).join('')}</div>${acts('acedrop', tr`Buang`, !sel)}`);
  if (ph === 'pick' && k === 'A') return box('A', tr`Kartu ${pemilik(to)}`, `<div class="pickrow">${G.hands[to].map((c, i) => (G.ctx.kunci?.includes(i) ? `<span class="slot redup">${card(c)}<i class="cap">${art.lambang('kuncidiri', 30)}</i></span>` : slot(c, i, tops(G.hands[to])))).join('')}</div>${acts('accept', tr`Ambil`, sel == null, abaikan)}`);
  if (ph === 'pick') return box('3', tr`Kartu ${pemilik(to)}`, `<div class="pickrow">${G.hands[to].map((_, i) => `<button class="slot" data-do="blind" data-v="${i}" data-f="b${i}" ${G.ctx.kunci?.includes(i) ? 'disabled' : ''} aria-label="${tr`Kartu ke-${i + 1}`}">${card(G.hands[to][i])}</button>`).join('')}</div>`);
  if (ph === 'peek') return box(k, tr`Kartu ${pemilik(to)}`, `<div class="balik slot" role="img" aria-label="${say(G.ctx.c)}">${card(G.ctx.c)}${set.bantu && !G.tut ? jadi(B.gain(G.hands[V], G.ctx.c, G.mode), worth(G.ctx.c) === tops([G.ctx.c])) : ''}</div>${acts('accept', tr`Ambil`, false, abaikan)}`);
  return '';
}

/* ---------- Mode Dadu: kartu aktif di pinggir meja, lembar pilihan, tanda efek, dadu ---------- */
const incarKini = () => bidikan().length > 0, perlu = () => ({ tukardua: 2, duapilih: 2 }[G.ctx?.id] || 1) - (G.ctx?.kartu?.length || 0); // berapa kartu sendiri yang masih harus dipilih
function jejer(mata = G?.dadu?.mata, cocok = !spin && !gulung && !!mata) { // empat kartu aktif dengan angkanya, dan jumlah dadu terakhir
  const e = $('#jejer'), d = G?.dadu; e.hidden = !d; e.classList.toggle('undi', undi); $('#game').classList.toggle('berdadu', !!d); if (!d) return; const j = mata?.reduce((a, b) => a + b, 0), kini = cocok && G.actor >= 0 && !(G.drawn && mata === d.mata);
  const h = `<b class="jumlah ${kini ? 'ada' : ''}">${kini ? j : ico('i-dadu')}</b>${d.aktif.map(a => `<button data-do="jurus" data-v="${a.k}" class="${B.DADU.KARTU[a.k].kuat ? 'kuat' : ''} ${kini && a.j === j ? 'kena' : ''}" aria-label="${a.j}: ${tr(B.DADU.KARTU[a.k].nama)}">${art.jurus(a.k, false)}<b>${a.j}</b></button>`).join('')}${d.arah < 0 ? `<i class="arah" aria-label="${tr`Arah berbalik`}">${art.lambang('balikarah', 34)}</i>` : ''}`;
  const kunci = BHS.kini + d.aktif.map(a => a.k + a.j).join() + kini + j + d.arah; const babak = G.gid + '.' + G.session, baru = e.dataset.s && e.dataset.s !== babak && G.session > 1; if (e.dataset.k !== kunci) { e.dataset.k = kunci; e.innerHTML = h; } if (baru && !undi) { e.classList.remove('baru'); void e.offsetWidth; e.classList.add('baru'); } e.dataset.s = babak; // sesi baru: angkanya berganti, jadi diputar sebentar
}
function efekHtml(p) { // efek yang sedang berjalan pada pemain ini, dan kartunya yang sudah kuketahui
  if (!G.dadu || G.actor < 0) return ''; const E = G.dadu.efek.filter(e => e.p === p && e.k !== 'bongkar'), K = p === V ? G.dadu.efek.filter(e => e.p === p && e.k === 'bongkar').map(e => e.c) : G.hands[p].filter(B.isCard); if (!E.length && !K.length) return '';
  return `<span class="efek">${E.map(e => `<i title="${tr(B.DADU.KARTU[e.k].nama)}">${art.lambang(e.k, 26)}</i>`).join('')}${K.map(mini).join('')}</span>`;
}
const isiLihat = l => (l.kartu ? l.kartu.map(([p, c]) => `<span class="slot">${av(look(p))}<small>${nm(p)}</small>${card(c)}</span>`).join('') : l.tumpukan ? l.tumpukan.map((c, i) => `<span class="slot">${card(c)}<em>${i + 1}</em></span>`).join('') : l.skor ? `${pemilik(l.skor[0])}<strong>${num(l.skor[1])}</strong>` : `${pemilik(l.logo[0])}<strong class="logo" style="color:${art.TONE[l.logo[1]]}">${ico(l.logo[1])}</strong>`);
function lembarDadu(box, acts) {
  const x = G.ctx, D = B.DADU, abaikan = `<button class="btn alt" data-do="abaikan" ${G.tut ? 'disabled' : ''}>${tr`Abaikan`}</button>`;
  if (G.phase === 'dadu') { const asli = x.id === 'tiru' ? G.dadu.terakhir : x.id; return box(x.id, tr(D.KARTU[x.id].nama), `<div class="tawar">${art.jurus(x.id, false)}${asli !== x.id ? art.jurus(asli) : ''}</div><p>${tr(D.KARTU[asli].teks)}</p>${acts('pakai', tr`Pakai`, false, abaikan)}`); }
  const nama = tr(D.KARTU[x.id].nama); if (G.phase === 'dlihat') { const l = x.lihat; return box(x.id, nama, `<div class="pickrow lihat">${isiLihat(l)}</div>${acts('lanjutkan', tr`Lanjut`, false)}`); }
  if (x.butuh === 'L') return '';
  if (x.butuh === 'B') return box(x.id, tr`Kartu ${pemilik(x.lawan[0])}`, `<div class="pickrow">${G.hands[x.lawan[0]].map((c, i) => `<button class="slot" data-do="buta" data-v="${i}" data-f="b${i}" ${x.kunci?.includes(i) ? 'disabled' : ''} aria-label="${tr`Kartu ke-${i + 1}`}">${card(c)}${x.kunci?.includes(i) ? `<i class="cap">${art.lambang('kuncidiri', 30)}</i>` : ''}</button>`).join('')}</div>${luas(`<div class="acts">${abaikan}</div>`)}`);
  if (x.butuh === 'T') { const list = G.open.filter(B.takeable).sort((a, b) => ord(a) - ord(b)); return box(x.id, tr`Ambil 1 kartu`, `<div class="pickrow">${list.map(c => slot(c, c)).join('')}</div>${acts('terbuka', tr`Ambil`, !sel, abaikan)}`, list.length > 5); }
  const n = perlu(), buang = x.wajib || x.butuh === '+', boleh = D.pilihan(G, V).filter(c => !G.tut || c === '4D'), H = [...G.hands[V], ...(x.butuh === '+' ? [x.t] : [])].filter(c => !x.kartu.includes(c)).sort((a, b) => ord(a) - ord(b));
  return box(x.id, trn(buang ? 'Buang {0} kartu' : 'Pilih {0} kartumu', n), `<div class="pickrow">${H.map(c => `<button class="slot ${banyak.includes(c) ? 'sel' : ''}" data-do="pilihkartu" data-v="${c}" data-f="k${c}" aria-pressed="${banyak.includes(c)}" aria-label="${say(c)}" ${boleh.includes(c) ? '' : 'disabled'}>${card(c)}</button>`).join('')}</div>${acts('kartuku', buang ? tr`Buang` : tr`Pilih`, banyak.length !== n, x.wajib ? '' : abaikan)}`, H.length > 5);
}
// Undian kartu skill di awal game: empat baris miring bergulir berlawanan arah, berhenti satu per satu, lalu kartunya terbang ke pinggir meja.
// Hasilnya sudah ditentukan engine; di sini hanya ditampilkan. Isi tiap baris: semua kartu sejenis (kuat atau ringan) yang boleh keluar di game ini.
async function undian(s, my) {
  const D = B.DADU, W = innerWidth, H = innerHeight, atas = $('.top').getBoundingClientRect().bottom, ruang = H - atas, SUDUT = 15 * Math.PI / 180, tinggi = Math.min(150, Math.max(56, ruang / 4.8)), kiri = Math.min(W * .25, 190), sela = tinggi * .11, k = tinggi * .84, langkah = k * 1.13, lebar = W / Math.cos(SUDUT) + H * Math.sin(SUDUT) + 40;
  const e = document.createElement('div'); e.className = 'undian'; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--t', tinggi + 'px'); e.style.setProperty('--k', k + 'px');
  const R = s.dadu.aktif.map((a, i) => {
    const kuat = D.KARTU[a.k].kuat, isi = D.KUNCI.filter(x => D.KARTU[x].kuat === kuat && (s.ulti || !(x in D.ENERGI)) && !(s.players.length < 3 && D.BERTIGA.includes(x))).sort(() => Math.random() - .5), n = isi.length, m = n + Math.ceil(lebar / langkah) + 3, y = (i - 1.5) * (tinggi + sela), b = document.createElement('div');
    b.className = 'lajur' + (kuat ? ' kuat' : ''); b.style.width = lebar + 'px'; b.innerHTML = `<div class="rel">${Array.from({ length: m }, (_, j) => `<i style="left:${j * langkah - k / 2}px">${art.jurus(isi[j % n], false)}</i>`).join('')}</div><div class="nama"><b>${a.j}</b><span>${tr(D.KARTU[a.k].nama)}</span></div>`; b.lastChild.style.width = Math.min(420, W / 2 + kiri - k * .72 - 14) + 'px'; e.append(b);
    const arah = i % 2 ? -1 : 1, x0 = -kiri - y * Math.tan(SUDUT); b.style.transform = `translate(-50%,-50%) rotate(-15deg) translateY(${y}px)`; b.style.setProperty('--x', x0 + 'px');
    return { b, rel: b.firstChild, isi, n, x0, arah, w: isi.indexOf(a.k), P: n * langkah, henti: [2100, 3000, 3900, 5200][i], rem: [900, 900, 1000, 1700][i], v: langkah * [.0125, .0135, .0125, .0135][i], lewat: 0 };
  });
  e.style.setProperty('--y', atas + ruang / 2 - kiri * Math.tan(SUDUT) + 'px'); $('#game').append(e); const letak = (r, sisa) => { const x = r.x0 - r.w * langkah - r.arah * sisa, geser = x - r.P * Math.ceil((x + lebar / 2 + langkah) / r.P); r.rel.style.transform = `translate3d(${geser}px,0,0)`; return geser; };
  const sisa = (r, t) => { const u = (t - (r.henti - r.rem)) / r.rem; return u <= 0 ? r.v * r.rem / 3 + r.v * (r.henti - r.rem - t) : r.v * r.rem / 3 * (1 - Math.min(1, u)) ** 3; };
  let laju2 = laju(); const buru = () => { laju2 = laju() * 3; }, lanjut = () => my === epoch && e.isConnected; e.addEventListener('pointerdown', buru);
  try {
    for (const r of R) { letak(r, sisa(r, 0)); r.b.animate([{ translate: `${-r.arah * 110}vw 0` }, { translate: '0 0' }], { duration: 420 / laju(), easing: 'cubic-bezier(.2,.8,.3,1)' }); }
    e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); sound.play('undi'); if (deep()) D3.stop();
    await new Promise(ok => {
      let t = 0, dulu = performance.now(), genderang = 260, tik = 0, tegang = false;
      const maju = kini => {
        if (!lanjut()) return ok(); t += Math.min(120, kini - dulu) * laju2; dulu = kini; const aktif = R.find(r => t < r.henti);
        for (const r of R) {
          if (r.beres) continue; const q = sisa(r, t); r.geser = letak(r, q);
          const c = Math.round(q / langkah); if (r === aktif && c !== r.lewat) { r.lewat = c; if (kini - tik > 48) { tik = kini; sound.play('tik', R.indexOf(r)); } }
          if (t >= r.henti) { r.beres = true; const j = Math.round((r.x0 - r.geser) / langkah); r.pilih = r.rel.children[j]; r.pilih.classList.add('pilih'); r.b.classList.add('beres'); const i = R.indexOf(r); sound.play('henti', i); buzz(i === 3 ? [50, 40, 90] : 35); e.animate(Array.from({ length: 7 }, (_, z) => { const g = (i === 3 ? 1.5 : 1) * (1 - z / 6) ** 2; return { transform: `translate(${Math.sin(z * 2.6) * 9 * g}px,${Math.sin(z * 3.4 + 1) * 7 * g}px)` }; }), { duration: 300 }); }
        }
        if (aktif && t > genderang) { const p = t / R[3].henti; sound.play('genderang', p); genderang = t + 330 - 190 * p; } if (!tegang && t > R[2].henti + 80) { tegang = true; sound.play('tegang'); }
        if (t < R[3].henti) requestAnimationFrame(maju); else ok();
      }; requestAnimationFrame(maju);
    });
    if (!lanjut()) return; await wait(1500 / laju2); if (!lanjut()) return; if (deep()) D3.start();
    const ke = all('#jejer button'); sound.play('terbang'); for (const r of R) { r.pilih.style.opacity = 0; r.b.animate([{ translate: '0 0' }, { translate: `${r.arah * 115}vw 0` }], { duration: 460, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' }); }
    const dari = R.map(r => { const g = r.pilih.getBoundingClientRect(); return [g.x + g.width / 2, g.y + g.height / 2]; }); e.animate([{ background: getComputedStyle(e).backgroundColor }, { background: 'transparent' }], { duration: 460, fill: 'forwards' });
    await Promise.all(R.map(async (r, i) => { // kartunya mendarat satu per satu
      const g = ke[i].getBoundingClientRect(), c = document.createElement('div'); c.className = 'terbang'; c.innerHTML = art.jurus(s.dadu.aktif[i].k, false); c.style.cssText = `left:${g.x}px;top:${g.y}px;width:${g.width}px`; document.body.append(c); const x = dari[i][0] - g.x - g.width / 2, y = dari[i][1] - g.y - g.height / 2, z = k * 1.2 / g.width;
      await c.animate([{ transform: `translate(${x}px,${y}px) rotate(-15deg) scale(${z})` }, { transform: `translate(${x * .45}px,${y * .55 - 20}px) rotate(6deg) scale(${1 + (z - 1) * .55})`, offset: .55 }, { transform: 'none' }], { duration: 560 / laju() + 120, delay: i * 90, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' }).finished.catch(() => {});
      c.remove(); if (!lanjut()) return; ke[i].style.visibility = 'visible'; ke[i].animate([{ scale: 1.3 }, { scale: 1 }], { duration: 220 }); sound.play('deal');
    }));
  } finally { e.remove(); for (const c of all('.terbang')) c.remove(); if (D3 && root.classList.contains('tiga')) D3.start(); for (const b of all('#jejer button')) b.style.visibility = ''; }
}
function tanda(i, k) { // lambang skill muncul sebentar di atas pemain yang terkena
  if (!G?.players[i] || !B.DADU.KARTU[k]) return; const r = letakWajah(i), e = document.createElement('div'); e.className = 'tanda'; e.innerHTML = art.lambang(k, 76); e.style.left = r.x + r.width / 2 + 'px'; e.style.top = r.y + r.height / 2 + 'px'; document.body.append(e);
  if (!calm()) e.animate([{ scale: .2, opacity: 0 }, { scale: 1.2, opacity: 1, offset: .2 }, { scale: 1, opacity: 1, offset: .32 }, { scale: 1, opacity: 1, offset: .8 }, { scale: .7, opacity: 0 }], { duration: 1100, fill: 'forwards' }); setTimeout(() => e.remove(), 1090);
}
function kabar(l) { const e = document.createElement('div'); e.className = 'papan kabar'; e.innerHTML = `<div class="pickrow lihat">${isiLihat(l)}</div>`; document.body.append(e); setTimeout(() => e.remove(), 3400); } // hasil intipan yang memantul kepadaku
const dadu2 = (m = G.actor >= 0 && !G.drawn && !spin && !dealing && !gulung && G.dadu?.mata) => (m ? `<div class="dadu2">${m.map(n => `<i>${art.daduSVG(n)}</i>`).join('')}</div>` : ''); // meja 2D
/* ---------- urutan main: siapa sekarang, siapa sesudahnya, dan ke arah mana putarannya ---------- */
const akuDisebut = () => kind === 'net' || sendiri(G), sebut = p => (p === V && akuDisebut() ? tr`kamu` : G.players[p].name); // satu layar bergantian: semua disebut namanya
function urutan(p = G.turn) { // pemain mulai dari p menurut arah putaran; lompat: kena Lewati, jadi gilirannya hangus
  const n = G.players.length, a = B.arah(G), L = Array.from({ length: n }, (_, k) => ({ p: (p + a * k + n * n) % n })); for (const x of L.slice(1)) x.lompat = !!G.dadu?.efek.some(e => e.k === 'lewati' && e.p === x.p) || !!G.lewat?.includes(G.players[x.p].id); // G.lewat: kemenangannya baru saja diputar balik
  const lagi = !!G.dadu?.lagi; return { L, lagi, lalu: lagi ? p : (L.slice(1).find(x => !x.lompat) || L[0]).p };
}
/* ---------- skill yang menyangkut pemain lain: siapa mengenai siapa, dengan wajah keduanya ---------- */
// {0} = yang memakai, {1} = yang kena. Kalau yang kena aku, kalimatnya diambil dari KENAKU. Tanda ini menetap selama orangnya masih melihat kartu itu.
const KENA = { A: '{0} melihat kartu {1}', 3: '{0} memilih 1 kartu {1}', ambil: '{0} mengambil 1 kartu {1}', batal: '{0} tidak jadi mengambil kartu {1}', tukarpilih: '{0} menukar kartu dengan {1}', tukardua: '{0} menukar 2 kartu dengan {1}', tukaracak: '{0} menukar 1 kartu dengan {1}', adutukar: '{0} mengadu tukar {1}', lewati: '{0} melewati giliran {1}', bongkar: '{0} membuka 1 kartu {1}', gembok: '{0} menggembok kartu {1}', bungkam: '{0} membungkam {1}', pantul: '{0} memantulkan skill ke {1}', tangkis: '{0} menangkis skill itu', perisai: '{0} tertahan kartu 4 milik {1}', intipsatu: '{0} mengintip 1 kartu {1}', intipdua: '{0} mengintip 2 kartu {1}', intipskor: '{0} mengintip skor {1}', intiplogo: '{0} mengintip logo {1}', wajibtertutup: '{0} membatasi ambilan {1}', kocoktangan: '{0} mengocok kartu {1}', intipsemua: '{0} mengintip kartu semua lawan', geser: '{0} menggeser kartu semua pemain', sedotenergi: '{0} menyedot energi {1}', vampirenergi: '{0} mengisap semua energi {1}' };
const KENAKU = { A: '{0} melihat kartu<b>mu</b>', 3: '{0} memilih 1 kartu<b>mu</b>', ambil: '{0} mengambil 1 kartu<b>mu</b>', batal: '{0} tidak jadi mengambil kartu<b>mu</b>', tukarpilih: '{0} menukar kartu dengan <b>kamu</b>', tukardua: '{0} menukar 2 kartu dengan <b>kamu</b>', tukaracak: '{0} menukar 1 kartu dengan <b>kamu</b>', lewati: '{0} melewati giliran<b>mu</b>', bongkar: '{0} membuka 1 kartu<b>mu</b>', gembok: '{0} menggembok kartu<b>mu</b>', bungkam: '{0} membungkam <b>kamu</b>', pantul: '{0} memantulkan skill ke <b>kamu</b>', perisai: '{0} tertahan kartu 4-<b>mu</b>', intipsatu: '{0} mengintip 1 kartu<b>mu</b>', intipdua: '{0} mengintip 2 kartu<b>mu</b>', intipskor: '{0} mengintip skor<b>mu</b>', intiplogo: '{0} mengintip logo<b>mu</b>', wajibtertutup: '{0} membatasi ambilan<b>mu</b>', kocoktangan: '{0} mengocok kartu<b>mu</b>', sedotenergi: '{0} menyedot energi<b>mu</b>', vampirenergi: '{0} mengisap semua energi<b>mu</b>' };
const lawannya = p => G.players.map((_, i) => i).filter(i => i !== p && !G.dadu?.efek.some(e => e.k === 'kebal' && e.p === i));
function hubungan(s) { // dari keadaan meja: ada yang sedang melihat atau memilih kartu orang lain
  const x = s?.ctx; if (!x || s.actor < 0) return null; if (['pick', 'peek'].includes(s.phase)) return { a: s.actor, b: [x.to], k: x.k }; if (s.phase === 'dpilih' && x.lawan?.length && KENA[x.id]) return { a: s.actor, b: x.lawan, k: x.id };
  if (s.phase === 'dlihat') { const e = s.log.findLast?.(e => e.k === 'pakai'); if (e && KENA[e.id]) return { a: s.actor, b: e.q === undefined ? lawannya(s.actor) : [e.q], k: e.id }; } return null;
}
let hubT = 0, hubKunci = '', hubMulai = 0;
const tutupHubung = () => { clearTimeout(hubT); hubKunci = ''; $('#hubung').hidden = true; for (const e of all('.seat.diincar')) e.classList.remove('diincar'); };
function hubung(h, tetap) { // h: { a, b, k, kata }. tetap: jangan ditutup sampai mejanya berubah
  const e = $('#hubung'); if (where !== 'game' || !G || G.actor < 0 && !h || G.tut) return tutupHubung(); if (h && h.a === V && h.kata !== 'perisai' && open && akuDisebut()) h = null; // yang memakai sudah melihat lembar pilihannya sendiri
  if (!h) { if (hubKunci) { clearTimeout(hubT); hubT = setTimeout(tutupHubung, Math.max(0, hubMulai + 2500 - performance.now())); } return; }
  const { a, b, k } = h, kena = b.includes(V) && akuDisebut(), kata = h.kata || k, aman = kata === 'perisai', kunci = [a, b, kata, BHS.kini].join(); clearTimeout(hubT); if (!tetap) hubT = setTimeout(tutupHubung, aman ? 3900 : kena ? 3400 : 2700); for (const q of all('#stage .seat')) q.classList.toggle('diincar', b.includes(+q.dataset.p)); if (kunci === hubKunci) return;
  hubKunci = kunci; hubMulai = performance.now(); const pelaku = `<b>${esc(sebut(a)).replace(/^./u, x => x.toUpperCase())}</b>`, isi = kena && b.length === 1 && KENAKU[kata] ? tr(KENAKU[kata], pelaku) : tr((KENA[kata] || '{0}') + (a === V && akuDisebut() ? '|aku' : ''), pelaku, `<b>${dan(b.map(p => esc(sebut(p))))}</b>`), lambang = B.DADU.KARTU[k] ? art.lambang(k, 34) : k ? art.seal(k, 30) : '';
  e.classList.toggle('kena', kena); e.classList.toggle('aman', aman && kena); e.innerHTML = `<span class="muka">${av(look(a))}<i>${lambang}</i>${b.slice(0, 5).map(p => av(look(p))).join('')}</span><span class="isi">${isi}</span>`; e.hidden = false;
  if (!calm()) e.animate([{ transform: 'translateY(-14px) scale(.86)', opacity: 0 }, { transform: 'translateY(0) scale(1.05)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
  if (kena && !aman) { sound.play('incar'); buzz([70, 50, 70]); if (!calm()) { const t = document.createElement('div'); t.className = 'incaran'; document.body.append(t); t.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: .35, offset: .45 }, { opacity: .9, offset: .6 }, { opacity: 0 }], { duration: 1500 }); setTimeout(() => t.remove(), 1480); } }
}
let antreKunci = '', antreP = -1;
function antre(p = G?.turn) {
  const e = $('#antre'), ada = where === 'game' && !!G && G.actor >= 0 && !spin && !dealing && !G.tut && G.phase !== 'menang'; e.hidden = !ada; if (!ada) { antreKunci = ''; antreP = -1; D3?.arah(null); return; }
  const { L, lagi, lalu } = urutan(p), k = [p, lalu, lagi, V, G.gid, B.arah(G), L.map(x => [x.p, x.lompat, look(x.p), G.players[x.p].name]), BHS.kini].join(); if (deep()) D3.arah(p === lalu ? null : kursi(G, p), kursi(G, lalu), B.arah(G)); if (k === antreKunci) return; antreKunci = k;
  const panah = '<svg class="panah" viewBox="0 0 12 20"><path d="M2.500 2.500 9.500 10l-7 7.500"/></svg>';
  e.classList.toggle('penuh', L.length > 4); e.innerHTML = L.map((x, i) => `${i ? panah : ''}<span class="or ${i ? '' : 'kini'} ${x.p === lalu && i ? 'lalu' : ''} ${x.lompat ? 'lompat' : ''} ${x.p === V && akuDisebut() ? 'aku' : ''}">${av(look(x.p))}${!i || x.p === lalu || x.lompat ? `<b>${i ? esc(sebut(x.p)) : lagi ? tr`Main lagi: ${esc(sebut(x.p))}` : x.p === V && akuDisebut() ? tr`<em>Giliran </em>kamu` : tr`<em>Giliran </em>${esc(sebut(x.p))}`}${x.lompat ? `<small>${tr`dilewati`}</small>` : ''}</b>` : ''}</span>`).join('');
  if (antreP >= 0 && antreP !== p && !calm()) e.animate([{ transform: 'translateX(26px)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' }); antreP = p;
}

/* ---------- kembali setelah lama tidak melihat layar: diingatkan giliran siapa, sesudahnya siapa, dan apa yang terakhir terjadi ---------- */
let gerakT = performance.now(), pergiT = 0, akhirnya = null, tBalik = 0;
const DIAM = 45e3, PERGI = 12e3;
function catatLangkah(s) { for (const e of s.ev || []) if (e.k === 'drop' || e.k === 'perisai') akhirnya = { gid: s.gid, sesi: s.session, p: e.p, c: e.c }; else if (e.k === 'steal') akhirnya = { gid: s.gid, sesi: s.session, p: e.p }; }
function sambut(coba = 0) {
  clearTimeout(tBalik); if (where !== 'game' || !G || G.actor < 0 || G.tut || document.hidden || $('dialog[open]') || $('.skill')) return; if ((busy || spin || dealing || queue.length) && coba < 24) { tBalik = setTimeout(() => sambut(coba + 1), 250); return; } // tunggu gerakan yang tertinggal selesai
  $('.balik')?.remove(); const { lagi, lalu } = urutan(), aku = mine(), q = akhirnya?.gid === G.gid && akhirnya.sesi === G.session && G.players[akhirnya.p] ? akhirnya : null, e = document.createElement('div'), kamu = p => p === V && akuDisebut();
  e.className = 'papan balik'; e.setAttribute('role', 'status'); e.innerHTML = `${av(look(G.actor))}<div><h2>${aku ? tr`Giliranmu!` : tr`Giliran ${esc(sebut(G.actor))}`}</h2><p>${aku ? esc(prompt().replace(/<[^>]+>/g, '')) || tr`Tentukan pilihanmu` : lagi ? tr`Ia main sekali lagi` : kamu(lalu) ? tr`Habis itu kamu` : tr`Habis itu ${esc(sebut(lalu))}`}</p>${q ? `<p class="kecil">${kamu(q.p) ? (q.c ? tr`Terakhir: Kamu membuang ${say(q.c)}` : tr`Terakhir: Kamu mengambil kartu lawan`) : q.c ? tr`Terakhir: ${esc(sebut(q.p))} membuang ${say(q.c)}` : tr`Terakhir: ${esc(sebut(q.p))} mengambil kartu lawan`}</p>` : ''}</div>`;
  document.body.append(e); if (aku) sound.play('ingat'); setTimeout(() => { e.classList.add('pudar'); setTimeout(() => e.remove(), 350); }, 4800);
}
const pergi = () => { if (!pergiT) pergiT = performance.now(); }, pulang = () => { if (document.hidden || !pergiT) return; const lama = performance.now() - pergiT; pergiT = 0; gerakT = performance.now(); if (lama > PERGI) tBalik = setTimeout(sambut, 350); };
document.addEventListener('visibilitychange', () => (document.hidden ? pergi() : pulang())); addEventListener('blur', pergi); addEventListener('focus', pulang);
for (const k of ['pointermove', 'pointerdown', 'keydown']) addEventListener(k, () => { const n = performance.now(); if (n - gerakT > DIAM && !pergiT) sambut(); gerakT = n; }, { passive: true, capture: true });

function pindahGiliran(p) { // tanda giliran pindah saat dadunya dilempar, tidak menunggu semua gerakan selesai
  for (const e of all('#game .on[data-p]')) e.classList.remove('on'); for (const e of all(`#game [data-p="${p}"]`)) e.classList.add('on'); const t = $('#stage .say'); if (t) { t.classList.remove('aku'); t.textContent = mataku() ? '' : tr`Giliran ${G.players[p].name}`; } if (deep()) D3.turn(kursi(G, p), kursi(G, V)); antre(p);
}
async function lemparan(e) { pindahGiliran(e.p); jejer(e.m); sound.play('dadu'); await (deep() ? D3.dadu(e.m, kursi(G, e.p)) : gulir(e.m)); jejer(e.m, true); await rest(320); }
async function gulir(m) { // dadu 2D menggelinding dari tepi meja
  const t = $('#stage .table'); if (!t) return; $('.dadu2', t)?.remove(); t.insertAdjacentHTML('beforeend', dadu2(m)); const D = all('.dadu2 i', t), lama = 1000 / laju(), acak = () => 1 + Math.floor(Math.random() * 6), T = setInterval(() => { for (const e of D) e.innerHTML = art.daduSVG(acak()); }, 95);
  await Promise.all(D.map((e, i) => e.animate([0, .12, .24, .38, .5, .62, .74, .86, 1].map(k => { const s = 1 - (1 - k) ** 2, y = Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) * 74; return { offset: k, transform: `translate(${(s - 1) * (150 - i * 26)}px,${-y}px) rotate(${(s - 1) * (520 + i * 90)}deg)` }; }), { duration: lama - i * 70, easing: 'linear' }).finished.catch(() => {}).then(() => { e.dataset.jadi = 1; })));
  clearInterval(T); D.forEach((e, i) => { e.innerHTML = art.daduSVG(m[i]); });
}

/* ---------- skor & hasil ---------- */
function boardHtml() {
  return `<div><table><thead><tr><th>#</th><th>${tr('Pemain|tabel')}</th><th>${tr`Skor`}</th><th>${tr`Menang`}</th></tr></thead><tbody>${B.board(G).map(r => `<tr><td>${r.place}</td><td>${nm(r.i)}</td><td>${r.totals.slice(-4).map(t => (t === null ? '–' : num(t))).join(', ')}</td><td>${r.wins}</td></tr>`).join('')}</tbody></table></div>`;
}
function result() {
  const r = G.results[G.results.length - 1], over = G.phase === 'over', many = G.sessions > 1, boss = kind === 'local' || room.host === room.me;
  const champs = B.board(G).filter(x => x.place === 1), order = G.players.map((_, i) => i).sort((a, b) => r.ranks[a] - r.ranks[b]), worst = Math.max(...r.ranks);
  const juara = order.filter(i => r.ranks[i] === 1).map(nm), nJ = juara.length, namaJ = dan(juara), hits = r.why === 'target' ? 'SELOGO! ' + ramai('{0} pas {1}', nJ, namaJ, G.mode) : ramai('{0} menang', nJ, namaJ);
  const row = i => {
    const H = G.hands[i], s = B.score(H), t = r.totals[i], cs = [...H].sort((a, b) => (B.suit(b) === s.suit) - (B.suit(a) === s.suit) || B.value(b) - B.value(a));
    return `<div data-p="${i}" class="res ${bad(t) ? 'bust' : ''} ${r.ranks[i] === 1 ? 'top1' : ''}"><b>${r.ranks[i]}</b>${(w => (i === V && bisaSapa() ? `<button class="diriku" data-do="sapa" aria-label="${tr`Reaksi`}">${w}${ico('i-omong')}</button>` : w))(av(look(i), r.ranks[i] === 1 ? 'win' : r.ranks[i] === worst ? 'bust' : 'idle'))}<span>${cap(i)}${nm(i)}</span><strong>${num(t)}</strong><div class="pickrow">${cs.map(c => card(c)).join('')}</div></div>`;
  };
  if (G.tut) return `<div class="papan"><div class="win">${deep() ? '' : face(look(V), 'win')}<div><h2>${tr`SELOGO! Kamu sudah bisa main`}</h2></div></div>${row(V)}
    <div class="acts"><button class="btn big" data-do="tohome">${tr`Main sekarang`}</button>${tutDadu() ? '' : `<button class="btn kedua" data-do="practice" data-v="dadu">${tr`Latihan dadu`}</button>`}<button class="btn alt" data-do="practice" data-v="${tutDadu() ? 'dadu' : ''}">${tr`Ulangi latihan`}</button></div></div>`;
  const ket = r.why === 'stock' ? tr`Kartu tertutup habis` : many ? tr`Sesi ${G.session} dari ${G.sessions}` : '';
  return `<div class="papan"><div class="win">${deep() ? '' : face(look(champ()), 'win')}<div><h2>${over && many ? ramai('{0} juara', champs.length, dan(champs.map(c => nm(c.i)))) : hits}</h2>${ket ? `<p>${ket}</p>` : ''}</div></div>
    ${order.map(row).join('')}${many ? `<div class="info">${boardHtml()}</div>` : ''}
    <div class="acts">${boss ? `<button class="btn big" data-do="${over ? 'again' : 'next'}">${over ? tr`Main lagi` : tr`Lanjut sesi ${G.session + 1}`}</button>` : `<div id="hostdiam"><p>${tr`Menunggu host`}</p></div>`}${over && boss ? `<button class="btn alt" data-do="tohome">${kind === 'net' ? tr`Kembali ke ruang` : tr`Ke menu`}</button>` : ''}</div></div>`;
}

/* ---------- latihan: satu giliran sungguhan yang dipandu ---------- */
const tutDadu = () => (G || full)?.tut === 'dadu', langkahDadu = () => ({ dadu: 1, dpilih: { K: 2, L: 3, B: 4 }[G.ctx?.butuh], draw: 5 }[G.phase] || 6);
const step = () => (tutDadu() ? langkahDadu() : { draw: 1, discard: G.hands[0].includes('3H') ? 2 : 6, target: 3, pick: 4, peek: 5 }[G.phase] || 6);
const want = H => (tutDadu() ? '7C' : H.includes('3H') ? '3H' : '4D');
const tip = () => tr(tutDadu() ? ['', 'Dadunya berjumlah 3, sama dengan angka Tukar Pilih. Tekan Pakai.', 'Pilih 4 wajik, logonya beda sendiri.', 'Tunjuk satu lawan.', 'Ambil satu kartu tertutupnya.', 'Dapat Q waru. Lanjut seperti biasa: ambil 1 kartu.', 'J waru! Buang 7 keriting.'][step()] : {
  draw: 'Kejar 41. Ketuk tumpukan yang menyala.', discard: G.hands[0].includes('3H') ? 'Kartu bersegel emas punya skill. Buang 3 hati.' : 'Buang 4 wajik, logonya beda sendiri.',
  target: 'Tunjuk satu lawan.', pick: 'Ambil satu kartunya.', peek: 'J waru, logonya sama. Tekan Ambil.',
}[G.phase] || '');
function practice(jenis) {
  const dd = jenis === 'dadu';
  const s = B.create({ mode: 41, sessions: 1, dadu: dd ? 2 : 0, players: [set.me.trim() || tr`Kamu`, 'Budi', 'Citra', 'Dewi'].map((name, i) => ({ id: 'l' + i, name, seat: i, look: i ? others()[i - 1] : set.rupa })) });
  const hands = [dd ? ['AS', 'KS', '7C', '4D'] : ['AS', 'KS', 'QS', '4D'], dd ? ['8H', 'QS', '9D', '5S'] : ['8H', '7C', '9D', '5S'], [dd ? 'KD' : 'JS', '6H', '10C', '2D'], ['QD', '8S', '6C', '9H']], open1 = ['9C'], atas = dd ? 'JS' : '3H', used = new Set([...hands.flat(), ...open1, atas]);
  Object.assign(s, { hands, open: open1, stock: [...B.SUITS.flatMap(x => B.RANKS.map(k => k + x)).filter(c => !used.has(c)), atas], fresh: hands.map(() => []), turn: 0, actor: 0, starter: 0, drawn: false, phase: dd ? 'dadu' : 'draw', ctx: dd ? { k: 'D', id: 'tukarpilih' } : null, results: [], tut: dd ? 'dadu' : true, ev: [{ k: 'lead', p: 0, n: 1 }], log: [{ k: 'lead', p: 0, n: 1 }] });
  if (dd) { s.ev.push({ k: 'dadu', p: 0, m: [1, 2] }); Object.assign(s.dadu, { aktif: [{ k: 'tukarpilih', j: 3 }, { k: 'tangkis', j: 4 }, { k: 'duapilih', j: 10 }, { k: 'mainlagi', j: 11 }], efek: [], tahu: [], sudah: true, ulang: false, lagi: false, terakhir: '', mata: [1, 2] }); }
  kind = 'local'; room = null; V = 0; open = true; screen('game'); keep(s); kendali?.mulai();
}
function guide(a) { // hanya langkah yang sedang diajarkan yang boleh, dan kartu yang diambil selalu J waru
  if (a.t === 'pick') { const to = full.ctx.to, from = full.hands.findIndex(h => h.includes('JS')), i = full.hands[from].indexOf('JS'); [full.hands[from][i], full.hands[to][a.i]] = [full.hands[to][a.i], full.hands[from][i]]; }
  if (a.t === 'buta') { const to = full.ctx.lawan[0], from = full.hands.findIndex(h => h.includes('QS')), i = full.hands[from].indexOf('QS'); [full.hands[from][i], full.hands[to][a.i]] = [full.hands[to][a.i], full.hands[from][i]]; } // kartu yang didapat selalu Q waru
  return { pakai: 1, kartu: a.c === '4D', lawan: 1, buta: 1, stock: 1, discard: a.c === want(full.hands[0]), target: 1, pick: 1, accept: 1, next: 1 }[a.t];
}
function nag() { const e = $('.guru'); sound.play('tap'); if (!e) return; e.classList.remove('goyang'); void e.offsetWidth; e.classList.add('goyang'); }

/* ---------- arah layar HP: landscape kecuali diganti di Setelan ---------- */
const HP = () => matchMedia('(pointer:coarse)').matches, miring = () => (innerWidth > innerHeight ? 'landscape' : 'portrait'); let arahT = 0, sendiriPenuh = false, tolakPenuh = false;
async function arahkan(tekan) { // tekan: dipanggil dari ketukan, jadi browser mengizinkan layar penuh. Tanpa layar penuh, arah layar tidak bisa dikunci.
  if (!HP()) return; const o = screen_.orientation;
  if (where === 'home' || set.arah === 'auto') { try { o?.unlock?.(); } catch { /* memang belum terkunci */ } if (sendiriPenuh && document.fullscreenElement) document.exitFullscreen().catch(() => {}); sendiriPenuh = false; return cekArah(); }
  if (tekan && o?.lock && !tolakPenuh) { try { if (!document.fullscreenElement && document.fullscreenEnabled) { await root.requestFullscreen({ navigationUI: 'hide' }); sendiriPenuh = true; } await o.lock(set.arah); } catch { /* tidak didukung, misalnya iPhone: pemain diajak memutar HP-nya */ } }
  cekArah();
}
function cekArah() { // arahnya belum sesuai dan tidak bisa dikunci: ajak memutar
  clearTimeout(arahT); const d = $('#d-arah'), salah = () => HP() && where === 'game' && set.arah !== 'auto' && miring() !== set.arah; if (!salah()) { if (d.open) d.close(); return; }
  arahT = setTimeout(() => { if (!salah() || d.open || $('dialog[open]')) return; const l = set.arah === 'landscape'; $('#arahisi').innerHTML = `<i class="hp ${l ? '' : 'tegak'}" aria-hidden="true"></i><h2>${tr`Putar HP-mu`}</h2><p>${tr`Meja ini diatur untuk posisi ${tr(set.arah)}.`}</p><div class="acts"><button class="btn" data-do="arah" data-v="${miring()}">${tr`Main ${tr(miring())} saja`}</button></div>`; d.showModal(); }, 900);
}

/* ---------- langkah pemain ---------- */
function act(...as) {
  if (busy) return;
  if (full?.tut && kind === 'local' && !guide(as[0])) return nag();
  if (kind === 'net') { lock(true); const my = epoch; return run((async () => { for (const a of as) { await net.act(a); } })()).finally(() => { if (my === epoch && busy) { lock(false); if (queue.length) drain(); } }); }
  let s = full; const ev = [];
  for (const a of as) { const x = B.apply(s, { ...a, p: s.actor, kini: kiniMeja() }); if (!x) return; ev.push(...x.ev); s = x; }
  s.v = full.v + 1; s.ev = ev; keep(s);
}
// Jam meja: semua tenggat dan jeda dihitung dengannya. Online dari server, tanpa server dari perangkat ini.
const kiniMeja = () => (kind === 'net' ? (room?.kini || 0) + performance.now() - (room?.got || 0) : Math.max(Date.now(), full?.jam || 0));
function bebas(a, p = V) { // langkah di luar giliran: mengklaim, memilih bola, memutar balik waktu, menyentuh Oyen. Tidak menunggu animasi
  if (kind === 'net') return run(net.act(a)); const n = full && B.apply(full, { ...a, p, kini: kiniMeja() }); if (n) keep(n); return n;
}
function keep(s) { { const w = B.waktu(s) * 1000, balik = full?.sela && full.gid === s.gid && PANGGUNG.includes(full.phase); if (!PANGGUNG.includes(s.phase)) jam = !w ? 0 : balik && jam > 0 ? Math.max(1000, jam) : jam > 0 && BOT.sama(full, s) ? Math.min(jam, w) : w; } /* selama panggung jam gilirannya berhenti */ full = s; if (!s.tut) mem.set('local', s); show(B.view(s, sudut(s))); }
// Batas waktu giliran. Online dihitung server, di sini hanya ditampilkan; tanpa server jamnya berjalan di perangkat ini.
let jam = 0, detak = performance.now(), terakhir = '';
const JAM = () => (B.waktu(G) && G.actor >= 0 && !PANGGUNG.includes(G.phase) && !G.players[G.actor].bot && !spin && !dealing && !G.tut ? '<b class="jam" aria-hidden="true"></b>' : '');
function jarum() {
  const e = all('.play .jam'), w = B.waktu(G); if (!e.length || !w || PANGGUNG.includes(G.phase)) return; const penuh = w * 1000, ms = kind === 'local' ? jam : room?.game?.v === G.v ? room.sisa - (performance.now() - room.got) : penuh, s = Math.max(0, Math.min(w, Math.ceil(ms / 1000)));
  for (const x of e) { if (x.dataset.s !== String(s)) x.dataset.s = s; x.style.setProperty('--k', Math.max(0, Math.min(1, ms / penuh)).toFixed(3)); x.classList.toggle('gawat', s <= 5); }
  const k = G.gid + G.vg + '.' + s; if (mine() && !busy && s <= 5 && k !== terakhir) { terakhir = k; if (s) sound.play('detik', s); else { sound.play('habis'); toast(tr`Waktu habis`, 1600); buzz(60); } }
}
setInterval(() => {
  const t = performance.now(), dt = t - detak; detak = t; if (where !== 'game' || !G || G.actor < 0) return;
  if (kind === 'local' && PANGGUNG.includes(full?.phase)) { if (full.ctx.buka !== null && (document.hidden || $('dialog[open]') || (busy && kiniMeja() > full.ctx.buka - (full.ctx.rebut && !full.gantian ? U.MUNDUR : 0) - 150))) { for (const s of [full, G]) if (s.ctx?.buka) { s.ctx.buka += dt; s.ctx.habis += dt; } giliran(); } return; } // satu perangkat: selama menunya terbuka, panggungnya ikut menunggu
  if (!B.waktu(G)) return; if (kind === 'local' && jam > 0 && !busy && full.actor >= 0 && !full.players[full.actor].bot && open && !document.hidden && !$('dialog[open]')) { jam -= Math.min(dt, 1000); if (jam <= 0) { jarum(); const n = B.pass(full, true, kiniMeja()); if (n) { delete n.players[full.actor].skip; jam = 0; return keep(n); } } }
  jarum();
}, 200);
/* ---------- reaksi antar pemain: ekspresi, lemparan, dan kalimat siap pakai ---------- */
const RAUT = [['Tertawa', 'win', 'tawa'], ['Kaget', 'oh', 'kaget'], ['Marah', 'marah', 'marah'], ['Tepuk tangan', 'win', 'tepuk']], KATA = ['Cepetan dong', 'Nyaris!', 'Kartuku jelek', 'Mantap!', 'Aduh!', 'Main lagi yuk'];
const bisaSapa = () => !!G && !G.tut && !nonton() && (kind === 'net' || sendiri(G)), rautKini = {}; let sapaAt = -1e5, lemparAt = -1e5, bidik = null, barangKini = null;
const wajahDi = i => (!$('#result').hidden ? $(`.res[data-p="${i}"] .av`) : i === V ? $('#me .face') : $(`#stage .seat[data-p="${i}"] .face`));
function letakWajah(i) { // kotak wajah pemain i di layar: tokoh 3D-nya, atau avatarnya
  if (mataku() && i !== V && !D3.arahKursi()[kursi(G, i)]?.depan) return $(`#stage .seat[data-p="${i}"] .id`)?.getBoundingClientRect() || new DOMRect(innerWidth / 2 - 30, 100, 60, 60);
  if (deep() && i !== V && $('#result').hidden) { const a = D3.anchors().seats[kursi(G, i)]; if (a) { const h = Math.abs(a.head.y - a.top.y) * 2.2; return new DOMRect(a.head.x - h / 2, a.head.y - h / 2, h, h); } }
  const r = wajahDi(i)?.getBoundingClientRect(); return r?.width ? r : new DOMRect(innerWidth / 2 - 30, innerHeight * .4, 60, 60);
}
function rautkan(i, k, ms = 2200) { // wajah DOM ikut berekspresi sebentar
  const e = wajahDi(i); rautKini[i] = { m: k, s: performance.now() + ms }; const isi = e?.querySelector('i'), asal = isi?.dataset.asal ?? isi?.className; if (isi) { isi.dataset.asal = asal; isi.className = k; }
  setTimeout(() => { if ((rautKini[i]?.s || 0) > performance.now() + 30) return; delete rautKini[i]; for (const x of all(`[data-p="${i}"] .av i`)) x.className = x.dataset.asal || 'idle'; }, ms + 40); return e;
}
const rautP = i => ((rautKini[i]?.s || 0) > performance.now() ? rautKini[i].m : undefined);
function goyang(e, k) { if (!e || calm()) return; e.animate([[0, -5, 3, -5, 3, -4, 0].map(y => ({ transform: `translateY(${y}px)` })), [{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .2 }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], [0, -5, 5, -5, 5, -3, 0].map(x => ({ transform: `translateX(${x}px)` })), [0, -7, 6, -7, 6, 0].map(r => ({ transform: `rotate(${r}deg)` })), [{ transform: 'none' }, { transform: 'translateY(7px) scale(1.12,.82)', offset: .15 }, { transform: 'translateY(-4px) scale(.95,1.07)', offset: .45 }, { transform: 'none' }]][k], { duration: k === 4 ? 520 : 900, easing: 'ease-in-out' }); }
function balon(i, teks) {
  if (deep() && i !== V && $('#result').hidden) D3.bicara(kursi(G, i), Math.min(2400, 700 + teks.length * 55));
  $(`.balon[data-p="${i}"]`)?.remove(); const e = document.createElement('div'); e.className = 'balon'; e.dataset.p = i; e.textContent = teks; document.body.append(e); letakBalon(e);
  if (!calm()) e.animate([{ scale: .4, opacity: 0 }, { scale: 1.08, opacity: 1, offset: .7 }, { scale: 1, opacity: 1 }], { duration: 240, easing: 'ease-out' }); setTimeout(() => e.remove(), 2800);
}
function letakBalon(e) { // balon ucapan menempel di atas kepala, juga saat kamera menoleh
  if (e.lebar !== innerWidth || !e.w) { e.lebar = innerWidth; e.w = e.offsetWidth; e.h = e.offsetHeight; } const r = letakWajah(+e.dataset.p), { w, h } = e, x = r.x + r.width / 2, mataNya = mataku() && +e.dataset.p !== V, bawah = !mataNya && r.y - h - 14 < 58, kiri = Math.min(Math.max(8, x - w / 2), innerWidth - w - 8); if (e.classList.contains('bawah') !== bawah) e.classList.toggle('bawah', bawah);
  const px = v => v.toFixed(1) + 'px'; tulis(e, `left:${px(kiri)};top:${px(bawah ? r.bottom + 12 : mataNya ? Math.max(48, r.y - h - 12) : r.y - h - 12)};--ekor:${px(Math.min(w - 18, Math.max(18, x - kiri)))}`);
}
function tepukan(i) { // dua telapak kecil di dekat wajah: untuk avatar yang tidak punya badan
  const r = letakWajah(i), e = document.createElement('div'); e.className = 'tepuk'; e.innerHTML = art.telapak + art.telapak; e.style.left = r.x + r.width / 2 + 'px'; e.style.top = r.bottom - r.height * .16 + 'px'; document.body.append(e); setTimeout(() => e.remove(), 1900);
}
const namaLempar = i => (i === 4 ? tr`Siram air` : tr('Lempar ' + art.BARANG[i][0]));
const TIMPA = [['kena', 'win'], ['kena', 'marah'], ['bunga', 'win'], ['kuah', 'marah'], ['basah', 'marah']]; // bunyi dan raut yang kena, urut seperti art.BARANG
function tumpah(i, b) { // sisa mie atau air di wajah yang kena
  const r = letakWajah(i), w = Math.max(34, r.width), x = r.x + r.width / 2, taruh = (n, l, t) => { const e = document.createElement('div'); e.className = 'barang'; e.innerHTML = art.sisa(b); e.style.cssText = `width:${l}px;height:${l}px;left:${x - l / 2}px;top:${t}px`; document.body.append(e); return e; };
  if (b === 3) { const l = w * .98, e = taruh(0, l, r.y - l * .42); if (calm()) return setTimeout(() => e.remove(), 1500); return e.animate([{ transform: 'translateY(-26px) scale(.7) rotate(-14deg)', opacity: 0 }, { transform: 'scale(1.12,.86) rotate(6deg)', opacity: 1, offset: .08 }, { transform: 'rotate(6deg)', offset: .16 }, { transform: 'rotate(2deg)', offset: .5 }, { transform: 'rotate(7deg)', opacity: 1, offset: .78 }, { transform: `translate(${w * .7}px,${w * .9}px) rotate(110deg) scale(.6)`, opacity: 0 }], { duration: 2100, fill: 'both' }).finished.catch(() => {}).then(() => e.remove()); }
  if (calm()) return; for (let n = 0; n < 16; n++) { const l = w * (.14 + (n * 7 % 5) * .035), e = taruh(n, l, r.y + r.height * .1), a = (n * 61 % 16 / 15 - .5) * 2, d = w * (.35 + (n * 5 % 7) / 8); e.animate(Array.from({ length: 8 }, (_, q) => { const k = q / 7; return { transform: `translate(${a * d * k * 1.5}px,${-w * .55 * k + w * 1.9 * k * k}px) scale(${1 - k * .4})`, opacity: k < .75 ? 1 : 0 }; }), { duration: 640 + n % 4 * 90, delay: n * 22, fill: 'both' }).finished.catch(() => {}).then(() => e.remove()); }
}
async function terbang(i, j, b) { // lemparan di meja 2D dan di layar hasil
  const p = letakWajah(i), q = letakWajah(j), e = document.createElement('div'), T = ([x, y], r, s) => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`, a = [p.x + p.width / 2, p.y + p.height / 2], c = [q.x + q.width / 2, q.y + q.height / 2], naik = Math.min(170, 60 + Math.hypot(a[0] - c[0], a[1] - c[1]) * .3); e.className = 'barang'; e.innerHTML = art.barang(b); document.body.append(e); if (calm()) { e.style.transform = T(c, 0, 1); await wait(500); return e.remove(); }
  if (b === 4) { c[0] -= (Math.sign(c[0] - a[0]) || 1) * Math.max(26, q.width * .5); c[1] -= Math.max(30, q.height * .62); }
  await e.animate(Array.from({ length: 13 }, (_, n) => { const k = n / 12; return { transform: T([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k - naik * 4 * k * (1 - k)], b > 2 ? Math.sin(k * 9) * 12 : k * (b === 1 ? 620 : 300), .6 + Math.min(.4, k * 2)) }; }), { duration: 680, fill: 'forwards' }).finished.catch(() => {});
  if (b === 3) return e.remove(); // mangkoknya pindah ke kepala, lihat tumpah()
  if (b === 4) { const s = Math.sign(c[0] - a[0]) || 1; await e.animate([{ transform: T(c, 0, 1) }, { transform: T(c, s * 118, 1) }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {}); e.animate([{ transform: T(c, s * 118, 1), opacity: 1 }, { transform: T(c, s * 118, 1), opacity: 1, offset: .6 }, { transform: T([c[0], c[1] - 24], s * 118, .8), opacity: 0 }], { duration: 760, fill: 'forwards' }).finished.catch(() => {}).then(() => e.remove()); return; }
  const d = Math.sign(a[0] - c[0]) || 1; e.animate(Array.from({ length: 9 }, (_, n) => { const k = n / 8; return { transform: T([c[0] + d * 60 * k, c[1] - 70 * k + 190 * k * k], 300 - k * 260, 1 - k * .5), opacity: 1 - k ** 3 }; }), { duration: 560, fill: 'forwards' }).finished.catch(() => {}).then(() => e.remove());
}
async function tampilSapa(i, s) {
  const [j, v, ke] = s.split(':'), n = +v, seat = p => kursi(G, p), tiga = deep() && $('#result').hidden;
  const sisi = G.players[i] ? arahSuara(i) : 0; if (j === 'kata' && KATA[n]) { sound.play('kata', 0, sisi); return balon(i, tr(KATA[n])); }
  if (j === 'muka' && RAUT[n]) { sound.play(RAUT[n][2], 0, sisi); const e = rautkan(i, RAUT[n][1]); if (tiga && i !== V) return D3.raut(seat(i), n); goyang(e, n); if (n === 3) tepukan(i); return; }
  if (j === 'jahil') return usil.tampil(i, n, ke === undefined ? i : G.players.findIndex(p => p.id === ke));
  const t = G.players.findIndex(p => p.id === ke); if (j !== 'lempar' || t < 0 || t === i || !art.BARANG[n]) return; sound.play('lempar', n, i === V ? .2 : sisi);
  const my = epoch, kena = () => { if (my !== epoch || !G?.players[t]) return; sound.play(TIMPA[n][0], n, t === V ? 0 : arahSuara(t)); if (t === V) { buzz(n === 2 ? 20 : 60); if (tiga && mataku()) { if (n < 2) sound.play('dengung', n); if (n !== 2) sound.redam([.6, 1, 0, .7, .9][n], [1.3, 1.9, 0, 1.5, 1.7][n]); } } if (n > 2 && (!tiga || (t === V && !mataku()))) tumpah(t, n); const e = rautkan(t, 'oh', 700); goyang(e, 4); hidup?.kena(i, t, n); setTimeout(() => { if (my === epoch) rautkan(t, TIMPA[n][1], n > 2 ? 2000 : 1500); }, 700); };
  if (tiga) await D3.lempar(n, { from: i === V ? null : seat(i), to: t === V ? null : seat(t), dari: letakWajah(V), ke: letakWajah(V), kena }); else { await terbang(i, t, n); kena(); }
}
function sapa(s) { // kirim reaksiku
  const t = performance.now(), l = s.startsWith('lempar'); if (!bisaSapa() || t - sapaAt < jedaSapa() || (l && t - lemparAt < jedaLempar())) return; sapaAt = t; if (l) lemparAt = t; tutupSapa(); tampilSapa(V, s);
  if (kind === 'net') return net.sapa(s).catch(() => {});
  const q = l && G.players.findIndex(p => p.id === s.split(':')[2]), my = epoch; if (l && G.players[q]?.bot && !hidup?.nyala()) setTimeout(() => { if (my === epoch && G?.players[q]) tampilSapa(q, TIMPA[s[7]]?.[1] === 'marah' ? ['muka:2', 'kata:4', `lempar:${[1, 3, 4][Math.random() * 3 | 0]}:${G.players[V].id}`][Math.random() * 3 | 0] : ['muka:0', 'kata:3', 'muka:3'][Math.random() * 3 | 0]); }, 2700); // suasana sepi: bot hanya membalas lemparanku
}
/* ---------- suasana meja: bot yang mengobrol dan usil, tegang di akhir, dan ramai di sekitarnya (hidup.js, ramai.js) ---------- */
const tegang = () => (set.ramai && G && G.actor >= 0 && !G.tut && !spin && !dealing ? Math.max(0, Math.min(1, (12 - G.stock.length) / 8)) : 0); // hanya dari sisa tumpukan, yang memang terlihat semua orang
const sorak = (ms, kuat) => { if (!D3 || !deep() || calm()) return; D3.sorak(ms, kuat); }; // suaranya sudah ada di fanfare menang
function suasanaMeja() { if (deep()) D3.tegang(where === 'game' ? tegang() : 0); }
const hidup = (() => {
  if (!BK.hidup) return null; const nyala = () => set.ramai > 0 && where === 'game' && bisaSapa() && kind === 'local' && !open3() && $('#result').hidden && G.actor >= 0 && !spin && !dealing;
  const h = BK.hidup({ aktif: nyala, kadar: () => set.ramai, G: () => G, aku: () => V, rupa: look, genting: () => tegang() > .45, menunggu: () => (mine() && !busy ? performance.now() - fresh : 0),
    bolehAku: () => !busy && (!mine() || (G.players.length === 2 && !sel && performance.now() - fresh > 5000)), // selagi aku memilih kartu, tidak ada yang melempariku
    kata(i, teks) { sound.play('kata', 0, arahSuara(i)); balon(i, teks); if (deep() && !tegang()) { D3.tatap(kursi(G, i)); clearTimeout(h.t); h.t = setTimeout(() => D3?.tatap(null), 1500); } },
    muka: (i, n) => tampilSapa(i, 'muka:' + n), lempar: (i, b, j) => tampilSapa(i, `lempar:${b}:${G.players[j].id}`) });
  h.nyala = nyala; h.boleh = () => !busy && !mine(); return h;
})();
/* ---------- barang jahil: muncul acak di meja, kuambil, lalu kupakai ke pemain lain. Lampu dan Oyen juga bisa diusili. Tontonannya di jahil.js; kartu dan giliran tidak tersentuh ---------- */
const usil = (() => {
  const MUAT = [[0, 27], [1, 27], [2, 24], [3, 14], [4, 6], [7, 2]], LAMA = 13000, LANGKA = ['', 'Langka', 'Super langka', 'Mythic'], LAMPU = 5, OYEN = 6, PIANO = 7; // MUAT: peluang tiap barang, dalam persen
  let ada = null, sampai = 0, punya = null, nanti = 0, alam = 0, akhir = -1e6, botT = 0; const kini = () => performance.now(), jeda = () => (kind === 'net' ? 5000 : 1000);
  const undi = () => { let x = Math.random() * 100; for (const [k, p] of MUAT) if ((x -= p) < 0) return k; return 0; }, acak = (a, b) => a + Math.random() * (b - a);
  const nyala = () => set.usil && !!D3?.usil && mataku() && bisaSapa() && !calm() && G.actor >= 0 && !spin && !dealing, siapAlam = () => kini() > alam;
  const segar = () => { const e = $('#stage .usils'); if (e) e.innerHTML = api.html(); if (sizes?.pov) sizes.usil = all('#stage .usil'); hud(); };
  function kirim(k, j) { // j: yang diganggu; lampu tidak butuh sasaran
    const t = kini(); if (t - akhir < jeda() || t - sapaAt < (kind === 'net' ? jedaSapa() : 300)) { sound.play('tap'); toast(tr`Tunggu sebentar`, 1200); return false; } akhir = sapaAt = t; const s = k === LAMPU ? 'jahil:5' : `jahil:${k}:${G.players[j].id}`; tampilSapa(V, s); if (kind === 'net') net.sapa(s).catch(() => {}); else bebas({ t: 'jahil', i: k }); return true;
  }
  const api = {
    LANGKA, get punya() { return punya; }, nyala, siapAlam, mulai() { ada = punya = null; D3?.usil?.bersih(); const t = kini(); nanti = t + acak(7000, 12000); alam = t + 7000; botT = t + acak(22000, 40000); },
    html() {
      if (!nyala()) return ''; const T = x => (kendali?.bisa && !HP() ? `<kbd>${x}</kbd>` : ''), tg = ada !== null ? art.JAHIL[ada][2] : 0;
      return `${siapAlam() ? `<button class="usil alam" data-do="lampu" data-u="lampu" tabindex="-1" aria-label="${tr`Matikan lampu`}"><span>${tr`Matikan lampu`}</span></button>` : ''}${G.oyen ? `<button class="usil kucing" data-do="oyenmu" data-u="oyen" tabindex="-1" aria-label="${tr`Oyen`}"><span>${tr`Oyen`}</span></button>` : ''}${ada !== null ? `<button class="usil benda t${tg}" data-do="ambiljahil" data-u="barang" tabindex="-1" aria-label="${tr`Ambil ${tr(art.JAHIL[ada][0])}`}"><span>${T('F')}${tr(art.JAHIL[ada][0])}${tg ? `<small>${tr(LANGKA[tg])}</small>` : ''}</span></button>` : ''}`;
    },
    detik() { // tiap detik
      const t = kini(); if (!nyala()) { if (ada !== null) { ada = null; D3?.usil?.buang(); segar(); } return; }
      if (ada !== null && t > sampai) { ada = null; D3.usil.buang(); nanti = t + acak(6000, 12000); segar(); }
      else if (ada === null && punya === null && t > nanti && !busy) { ada = undi(); sampai = t + LAMA; D3.usil.taruh(ada, art.JAHIL[ada][2], innerWidth < innerHeight); segar(); }
      const e = $('#stage .usils'); if (e && (!!$('.alam', e) !== siapAlam() || !$('.kucing', e) !== !G.oyen)) segar();
      if (t > botT && hidup?.nyala()) { botT = t + acak(30000, 60000) * (set.ramai > 1 ? .75 : 1.2); const B = G.players.map((_, i) => i).filter(i => G.players[i].bot && G.actor !== i), i = B.sort((a, b) => hidup.SIFAT[look(b) % 8].jahil * Math.random() - hidup.SIFAT[look(a) % 8].jahil * Math.random())[0]; if (i === undefined) return; // yang paling jahil lebih sering
        const lawan = G.players.map((_, j) => j).filter(j => j !== i && (j !== V || hidup.boleh())), j = lawan.includes(V) && Math.random() < .5 ? V : lawan[Math.random() * lawan.length | 0], u = Math.random(); if (j === undefined) return; const k = u < .12 && hidup.boleh() ? LAMPU : u < .24 ? OYEN : undi(); tampilSapa(i, k === LAMPU ? 'jahil:5' : `jahil:${k}:${G.players[j].id}`); bebas({ t: 'jahil', i: k }, i); }
    },
    ambil() { if (ada === null || !nyala()) return; punya = ada; ada = null; sound.play('ambil'); buzz(15); D3.usil.angkat(); segar(); if (!mem.get('jahil')) { mem.set('jahil', 1); toast(kendali?.bisa && !HP() ? tr`Lihat ke pemain, lalu tekan F` : tr`Lihat ke pemain, lalu ketuk tombolnya`, 2600); } },
    pakai() { // F: ambil yang ada di meja, atau pakai yang sudah di tangan
      if (punya === null) return api.ambil(); if (!nyala()) return; const j = sasar(); if (j === null) return toast(kendali?.bisa ? tr`Arahkan pandangan ke pemain dulu` : tr`Usap layar sampai melihat pemainnya`, 1700);
      if (kirim(punya, j)) { punya = null; nanti = kini() + acak(6000, 13000); segar(); }
    },
    alam(k) { if (!nyala() || !siapAlam()) return; const L = G.players.map((_, i) => i).filter(i => i !== V), j = k === LAMPU ? V : G.actor !== V ? G.actor : L[Math.random() * L.length | 0]; if (kirim(k, j)) segar(); }, // Oyen mendatangi yang sedang giliran
    tampil(i, k, t) { // dari siapa pun, juga dari pemain lain di meja online
      const n = art.JAHIL[k]; if (!n || !set.usil || t < 0 || (t === i && k !== LAMPU)) return; if (k === LAMPU || k === OYEN) alam = Math.max(alam, kini() + 18000);
      const my = epoch, kena = () => { if (my !== epoch || !G?.players[t]) return; if (k === LAMPU) return void G.players.forEach((_, j) => j !== i && rautkan(j, 'oh', 1600)); const e = rautkan(t, 'oh', 900); goyang(e, 4); if (t === V) { buzz([60, 40, 90]); const tuli = { 0: 2.6, 1: 1.5, 3: 3.6, 7: 2 }[k]; if (mataku() && tuli) sound.redam(k === 1 ? .7 : k === PIANO ? .5 : 1, tuli); if (k === 0) sound.play('dengung', 1); } hidup?.kena(i, t, 1); setTimeout(() => { if (my === epoch) rautkan(t, 'marah', 1500); }, 900); };
      if (i !== V || k === LAMPU) { const a = G.players[i].name, b = G.players[t].name, aku = t === V; toast(k === LAMPU ? (i === V ? tr`Kamu mematikan lampu` : tr`${a} mematikan lampu`) : k === OYEN ? (aku ? tr`${a} menyuruh Oyen mengganggu kamu` : tr`${a} menyuruh Oyen mengganggu ${b}`) : k === PIANO ? (aku ? tr`${a} menjatuhkan piano ke kamu` : tr`${a} menjatuhkan piano ke ${b}`) : aku ? tr`${a} memakai ${tr(n[0])} ke kamu` : tr`${a} memakai ${tr(n[0])} ke ${b}`, 1900); }
      if (!(deep() && $('#result').hidden && D3.jahil(k, { from: i === V && mataku() ? null : kursi(G, i), to: t === V && mataku() ? null : kursi(G, t), kena }))) { if (!calm()) sound.play(['ledak', 'klakson', 'tampar', 'ember', 'ayam', 'lampu', 'meong', 'piano'][k], k === 1 ? 1 : 0); kena(); } // meja 2D dan gerak dikurangi: cukup bunyi dan wajahnya
      else if (t !== i && !tegang() && t !== V) { D3.tatap(kursi(G, t)); clearTimeout(api.t); api.t = setTimeout(() => D3?.tatap(null), k === PIANO ? 3700 : 2600); }
    },
  };
  return api;
})();
const open3 = () => document.hidden || !!$('dialog[open]') || !!$('.skill');
let oyenT = performance.now() + 45000, anginT = performance.now() + 20000, detakT = 0;
setInterval(() => {
  if (where === 'game' && G && !open3()) usil.detik();
  if (where !== 'game' || !G || open3() || !set.ramai || G.actor < 0 || spin || dealing) return; const t = performance.now(), k = tegang(), r = set.ramai; hidup?.detak();
  if (k > .6 && !calm() && t - detakT > 1900 - k * 700) { detakT = t; sound.play('detak', k > .9 ? 1 : 0); } if (!deep()) return;
  if (t > anginT) { anginT = t + (r > 1 ? 24000 : 42000) + Math.random() * 20000; D3.angin(); if (!calm()) sound.play('angin'); }
  if (t > oyenT && !busy && !G.tut) { oyenT = t + (r > 1 ? 70000 : 120000) + Math.random() * 40000; if (D3.oyenNaik()) setTimeout(() => hidup?.ucap('oyen'), 2200); }
}, 1000);
function tutupSapa() { bidik = barangKini = null; $('#sapa').hidden = true; delete $('#sapa').dataset.oyen; }
function bukaSapa(to) { // to = lawan yang diketuk; tanpa itu semua pilihan tampil
  bidik = to ?? null; const e = $('#sapa'), t = performance.now(); delete e.dataset.oyen; const tunggu = Math.max(0, jedaSapa() - t + sapaAt), tungguL = Math.max(tunggu, jedaLempar() - t + lemparAt), mati = x => (x ? 'disabled' : ''), lawan = G.players.map((_, i) => i).filter(i => i !== V);
  const barang = `<div class="baris">${art.BARANG.map((_, i) => `<button data-do="barang" data-v="${i}" aria-label="${namaLempar(i)}" aria-pressed="${barangKini === i}" ${mati(tungguL)}>${art.barang(i)}</button>`).join('')}</div>`;
  e.innerHTML = to != null ? `<h3>${nm(to)}</h3>${barang}` : barangKini !== null ? `<div class="baris">${lawan.map(i => `<button data-do="kena" data-v="${i}" aria-label="${tr`Lempar ke ${nm(i)}`}">${av(look(i))}<span>${nm(i)}</span></button>`).join('')}</div>`
    : `<div class="baris">${RAUT.map(([n, m], i) => `<button data-do="raut" data-v="${i}" aria-label="${tr(n)}" ${mati(tunggu)}>${av(look(V), m)}${i === 3 ? `<b>${art.telapak}</b>` : ''}</button>`).join('')}</div><div class="kata">${KATA.map((k, i) => `<button data-do="kata" data-v="${i}" ${mati(tunggu)}>${tr(k)}</button>`).join('')}</div>${mataku() ? '' : barang}`; e.classList.toggle('pada', to != null || barangKini !== null);
  e.hidden = false; const r = (to != null ? letakWajah(to) : wajahDi(V)?.getBoundingClientRect()) || letakWajah(V), w = e.offsetWidth, h = e.offsetHeight, atas = r.y - h - 12; e.style.left = Math.min(Math.max(10, r.x + r.width / 2 - w / 2), innerWidth - w - 10) + 'px'; e.style.top = Math.max(8, atas > 56 ? atas : Math.min(r.bottom + 12, innerHeight - h - 10)) + 'px';
  clearTimeout(bukaSapa.t); if (tungguL) bukaSapa.t = setTimeout(() => { if (!e.hidden && barangKini === null) bukaSapa(bidik ?? undefined); }, (tunggu || tungguL) + 30);
}
// Oyen diketuk: diusili, dielus, atau disuruh mengganggu orang. Jedanya dihitung engine, sama untuk usil dan elus.
let kucing = null, dariOyen = null;
function bukaOyen(b) {
  const e = $('#sapa'), y = G?.oyen; if (!y || G.actor < 0) return; bidik = barangKini = null; dariOyen = b || dariOyen; clearTimeout(kucing); const t = kiniMeja(), tidur = Math.ceil((y.tidur - t) / 1000), jeda = Math.ceil(((y.jeda[G.players[V].id] || 0) - t) / 1000), siap = y.rage >= O.PENUH, boleh = panggungBoleh() && !nonton(), mati = !boleh || siap || tidur > 0 || jeda > 0 ? 'disabled' : '';
  const ket = tidur > 0 ? tr`Tidur ${tidur} detik lagi` : siap ? tr`Siap mengamuk` : jeda > 0 && boleh ? tr`Tunggu ${jeda} detik` : tr`Marah ${y.rage} dari 100`;
  e.innerHTML = `<h3>${tr`Oyen`}<button type="button" class="tanya" data-do="bantu" data-v="chaos" aria-label="${tr`Apa itu ${tr`Full Chaos`}?`}">?</button></h3><p class="marahnya" style="--r:${tidur > 0 ? 0 : y.rage / 100}"><i></i><span>${ket}</span></p><div class="baris oyenan"><button data-do="usiloyen" ${mati}>${art.oyen(2, 54)}<span>${tr`Usil`}<small>+${O.NAIK.usil}</small></span></button><button data-do="elusoyen" ${mati}>${art.oyen(0, 54)}<span>${tr`Elus`}<small>−${-O.NAIK.elus}</small></span></button>${usil.nyala() && usil.siapAlam() ? `<button data-do="oyen">${art.jahil(6)}<span>${tr`Suruh ganggu`}</span></button>` : ''}</div>`;
  e.classList.add('pada'); e.dataset.oyen = 1; e.hidden = false; const r = (dariOyen?.isConnected ? dariOyen : $('.oyenku'))?.getBoundingClientRect() || new DOMRect(innerWidth / 2, innerHeight / 2, 0, 0), w = e.offsetWidth, h = e.offsetHeight; e.style.left = Math.min(Math.max(10, r.x + r.width / 2 - w / 2), innerWidth - w - 10) + 'px'; e.style.top = Math.min(Math.max(8, r.y - h - 12), innerHeight - h - 10) + 'px';
  kucing = setTimeout(() => { if (!e.hidden && e.dataset.oyen) bukaOyen(); }, 500);
}
const sentuhOyen = t => { if (bebas({ t }) === null) sound.play('tap'); tutupSapa(); };
addEventListener('pointerdown', e => { if (!$('#sapa').hidden && !e.target.closest?.('#sapa,[data-do=sapa],[data-do=oyenmu]')) tutupSapa(); }, true);

/* ---------- tampilan dari mata pemain: bidikan, barang lempar, reaksi, dan kendalinya ---------- */
let kendali = null, senjata = 0, hudKunci = '', diamSejak = performance.now(), sasaranKini = null;
const jedaSapa = () => (kind === 'net' ? 1100 : 600), jedaLempar = () => (kind === 'net' ? 2000 : 700), siapLempar = () => performance.now() - lemparAt >= jedaLempar() && performance.now() - sapaAt >= jedaSapa(); // online sedikit lebih lama daripada batas servernya di ruang.js
const jedaPov = () => !!$('dialog[open]') || !!$('.skill') || !$('#sapa').hidden || busyBuka() || panggung.buka || panggung.jendela;
const busyBuka = () => !!$('#me [data-do=reveal]') || !!$('.undian');
function hud() { // digambar ulang hanya kalau isinya berubah
  const e = $('#hud'), ada = mataku(); e.hidden = !ada; if (!ada) return; const bisa = bisaSapa(), k = [bisa, look(V), kendali?.bisa, usil.punya, BHS.kini].join(); if (k === hudKunci) return tandaHud(); hudKunci = k; const T = x => (kendali?.bisa && !HP() ? `<kbd>${x}</kbd>` : '');
  $('.alat', e).innerHTML = bisa ? `${usil.punya !== null ? `<div class="barisan jahil t${art.JAHIL[usil.punya][2]}"><button data-do="pakaijahil" aria-label="${tr`Pakai ${tr(art.JAHIL[usil.punya][0])}`}">${art.jahil(usil.punya)}${T('F')}</button></div>` : ''}<div class="barisan">${art.BARANG.map((_, i) => `<button data-do="senjata" data-v="${i}" aria-label="${namaLempar(i)}">${art.barang(i)}${T('ZXCAS'[i])}</button>`).join('')}</div><div class="barisan kecil">${RAUT.map(([n, m], i) => `<button data-do="rautku" data-v="${i}" aria-label="${tr(n)}">${av(look(V), m)}${i === 3 ? `<b>${art.telapak}</b>` : ''}${T('QWER'[i])}</button>`).join('')}<button data-do="sapa" aria-label="${tr`Kalimat`}">${ico('i-omong')}${T('V')}</button></div>` : '';
  tandaHud();
}
function tandaHud() { for (const b of all('#hud [data-do=senjata]')) b.setAttribute('aria-pressed', +b.dataset.v === senjata); }
function sasar() { // lawan yang paling dekat dengan arah pandang
  const d = D3.arahKursi(); let j = null, m = .5; G.players.forEach((_, i) => { const x = i !== V && d[kursi(G, i)]; if (x && x.beda < m) { m = x.beda; j = i; } }); if (j === null && G.players.length === 2) j = 1 - V; return j;
}
function lemparKe(b, j) { // b: barang, j: lawan. Tanpa j: yang sedang kulihat
  if (!bisaSapa()) return; senjata = b; tandaHud(); j ??= sasar(); if (j === null) return toast(kendali?.bisa ? tr`Arahkan pandangan ke pemain dulu` : tr`Usap layar sampai melihat pemainnya`, 1700);
  if (!siapLempar()) return sound.play('tap'); sapa(`lempar:${b}:${G.players[j].id}`);
}
function pasangKendali() {
  if (kendali || !BK.kendali) return; const k = $('#klik');
  kendali = BK.kendali({
    D3, aktif: mataku, jeda: jedaPov, peka: () => set.peka, telan: () => { ate = performance.now(); }, lirih: () => sound.play('sorot'),
    ambil: c => !busy && mine() && G.phase === 'discard' && performance.now() - fresh > 200 && !$(`#me .slot[data-v="${c}"]`)?.disabled,
    buang: c => { if (busy || !mine() || G.phase !== 'discard') return; sel = c; act({ t: 'discard', c }); },
    jahil: () => usil.pakai(), lempar: i => lemparKe(i), raut: i => bisaSapa() && sapa('muka:' + i), kata: () => bisaSapa() && DO.sapa({}), menu: () => DO.menu(),
    klik: b => { if (b.disabled) return; if (b.dataset.do === 'sapa' && b.classList.contains('hit')) return lemparKe(senjata, +b.dataset.v); b.click(); },
    berubah: on => { root.classList.toggle('kunci', on); if (on) k.hidden = true; },
  });
  hudKunci = ''; if (G && where === 'game') { hud(); kendali.mulai(); }
}
let povT = 0, tolehT = 0;
function detakPov() { // tiap bingkai: kendali, tanda bidikan, jeda lemparan, dan kepala yang ikut menoleh ke yang sedang main
  const n = performance.now(), dt = Math.min(.05, (n - povT) / 1000); povT = n; kendali?.langkah(dt); if (!mataku() || !G) { if (!$('#hud').hidden || !$('#klik').hidden) $('#hud').hidden = $('#klik').hidden = true; return; }
  const s = $('#silang'), b = kendali?.bidik, j = !b || b.classList.contains('hit') ? sasar() : null, jenis = !b || b.disabled ? '' : b.classList.contains('slot') ? 'kartu' : b.dataset.pile ? 'tumpukan' : b.dataset.do === 'target' ? 'tunjuk' : b.classList.contains('hit') ? 'lawan' : 'tombol'; if (s.dataset.k !== jenis) s.dataset.k = jenis;
  if (j !== sasaranKini) { sasaranKini = j; for (const e of all('#stage .seat')) e.classList.toggle('dibidik', +e.dataset.p === j && bisaSapa()); }
  if (Math.abs(D3.mata.yaw - tolehT) > .03) sound.toleh(tolehT = D3.mata.yaw);
  const sisa = Math.max(0, Math.min(1, (lemparAt + jedaLempar() - n) / jedaLempar())), h = $('#hud [data-do=senjata]')?.parentNode; if (h && h.dataset.s !== sisa.toFixed(2)) { h.dataset.s = sisa.toFixed(2); h.style.setProperty('--s', sisa.toFixed(3)); }
  $('#klik').hidden = !(kendali?.ajak && !jedaPov() && !spin && !dealing);
  // kalau pemain lama tidak menoleh sendiri, kepalanya condong sedikit ke arah kejadian
  const m = D3.mata, d = G.actor >= 0 && G.actor !== V && !spin && !dealing ? D3.arahKursi()[kursi(G, G.actor)] : null, sendiriLama = n - m.sentuh > (mine() ? 1100 : 2600); if (sendiriLama && !kendali?.kunci && !kendali?.menyeret) { const kuat = innerWidth < innerHeight ? .24 : .11; m.lirik(d ? Math.max(-kuat, Math.min(kuat, d.arah * .5)) : 0, null, mine() ? 1.6 : .8); } else m.lirik(null);
}
let botT = 0, antreT = 0;
const milikku = s => full === s && kind === 'local' && where === 'game';
function giliran() { // tanpa server: bot melangkah setelah kartu sebelumnya selesai bergerak, dan yang di luar giliran jalan menurut jamnya sendiri
  clearTimeout(botT); clearTimeout(antreT); const s = full, a = kind === 'local' && where === 'game' && s?.actor >= 0 && s.players[s.actor]; if (!a) return;
  if (!s.tut) antre2(s); if (!a.bot || PANGGUNG.includes(s.phase)) return;
  botT = setTimeout(() => {
    if (!milikku(s)) return; if (busy) return giliran();
    const x = BOT.langkah(B.view(s, s.actor), s.actor, a.bot), n = (x && B.apply(s, { ...x, p: s.actor, kini: kiniMeja() })) || B.pass(s, false, kiniMeja()); if (!n) return; delete n.players[s.actor].skip; keep(n);
  }, (450 + Math.random() * 500 + (s.phase === 'peek' ? 500 : 0) + (U.FASE.includes(s.phase) ? 900 : 0)) / laju());
}
function antre2(s, lewati = 0) { // bot memilih bola, mengklaim, memutar balik waktu, menyentuh Oyen; dan tenggat panggung
  const e = BOT.antre(s)[lewati]; if (!e) return;
  antreT = setTimeout(() => {
    if (!milikku(s)) return; const panggungnya = PANGGUNG.includes(s.phase); if (!panggungnya && (busy || open3())) return void (antreT = setTimeout(() => milikku(s) && antre2(s, lewati), 700)); if (panggungnya && e.at > kiniMeja() + 30) return antre2(s, lewati); // tenggatnya digeser selagi menunya terbuka
    const n = BOT.laksana(s, e, Math.max(kiniMeja(), e.at)); if (n) keep(n); else antre2(s, lewati + 1);
  }, Math.max(20, e.at - kiniMeja()));
}
function local(players) { kind = 'local'; room = null; open = false; screen('game'); const s = B.create({ mode: set.mode, sessions: set.sessions, skill: set.skill, timer: set.timer, dadu: set.dadu, ulti: set.ulti, chaos: set.chaos, gantian: players.filter(p => !p.bot).length > 1, jam: Date.now(), players }); full = null; V = orangnya(s); keep(s); kendali?.mulai(); }
function resume(s) {
  s = structuredClone(s);
  if (!B.valid(s)) { mem.set('local', null); return home(tr`Permainan tersimpan tidak bisa dibaca.`); }
  kind = 'local'; room = null; full = s; jam = B.waktu(s) * 1000; if (s.ctx?.buka) { const d = Math.max(0, Date.now() - s.jam); s.ctx.buka += d; s.ctx.habis += d; s.jam += d; } /* ditinggal di tengah panggung: sisa waktunya dilanjutkan */ open = false; V = orangnya(s); V = sudut(s); screen('game'); show({ ...B.view(s, V), ev: [] }); kendali?.mulai();
}

/* ---------- Ultimate dan Oyen Mengamuk: gambar dan tontonannya di panggung.js ---------- */
const satuLayar = () => kind === 'local' && !!G && !sendiri(G), panggungBoleh = () => kind === 'net' || sendiri(G) || open, pemegang = () => G.players.findIndex(p => p.id === G.ctx?.hak);
const panggung = BK.panggung({
  G: () => G, V: () => V, nm, nmPolos: p => G.players[p].name, sebut: p => (p === V && akuDisebut() ? tr`Kamu` : nm(p)), look, av, card, slot, dan, esc, tops, pemilik, say, ico, calm, deep, D3: () => D3, seat: p => kursi(G, p), kini: () => kiniMeja(), rest, laju, letak: p => letakWajah(p),
  namaLogo: l => tr(LOGO[l]), kirim: a => bebas(a, satuLayar() ? full.actor : V), sorot: id => { if (kind === 'net') net.sorot(id).catch(() => {}); }, mine: () => mine(), nonton, gantian: satuLayar, akuDisebut: () => akuDisebut(), sembunyi: () => spin || dealing || undi, buzz, banner, kbd: h => (kendali?.bisa && !HP() ? `<kbd>${h}</kbd>` : ''), toast, sel: () => sel, boleh: () => panggungBoleh() && !nonton(),
});
const terang = (gambar, nama, teks) => { $('#jurus').innerHTML = `<div class="terang">${gambar}<h2>${nama}</h2></div><p>${teks}</p>`; $('#d-jurus').showModal(); };

const DO = {
  aturulti: d => change({ ulti: d.v === '1' }), aturchaos: d => change({ chaos: d.v === '1' }), bantu: d => { tutupSapa(); $('#isibantu').innerHTML = panggung.bantu(d.v); $('#d-bantu').showModal(); $('#d-bantu').scrollTop = 0; },
  ulti: () => act({ t: 'ulti' }), klaim: () => { if (panggungBoleh()) bebas({ t: 'klaim' }); }, putar: (d, b) => { if (b) b.disabled = true; bebas({ t: 'putar' }, satuLayar() ? pemegang() : V); }, siap: () => bebas({ t: 'siap' }, full.actor), ambilbola: d => panggung.ambil(d.v),
  pilihulti: () => sel && act({ t: 'pilih', c: sel }), pilihrezeki: () => sel && act({ t: 'rezeki', c: sel }), logominta: d => { panggung.logo = d.v; sel = null; sound.play('flip'); draw(); },
  lihatulti: d => terang(art.bola(d.v, 132), tr(U.BANK[d.v].nama), tr(U.BANK[d.v].teks)), lihatamuk: d => terang(art.amuk(d.v, 132), tr(O.NAMA[d.v]), tr(O.TEKS[d.v])), bisikan: () => { if (panggungBoleh()) panggung.bacaLagi(); },
  oyenmu: (d, b) => { if ($('#sapa').dataset.oyen && !$('#sapa').hidden) tutupSapa(); else bukaOyen(b); }, usiloyen: () => sentuhOyen('usil'), elusoyen: () => sentuhOyen('elus'),
  tab: d => tab(d.v), mode: d => change({ mode: +d.v }), timer: d => change({ timer: +d.v }), dadu: d => change({ dadu: +d.v }), skill: d => { const v = B.susun((room && where === 'lobby' ? room : set).skill); change({ skill: B.susun(v.includes(d.v) ? v.replace(d.v, '') : v + d.v) }); }, level: d => change({ level: +d.v }), jml: d => { change({ bots: +d.v }); pose(400); },
  tambahbot: () => run(net.bot()), buangbot: d => run(net.bot(d.v)),
  usir: d => { const p = room?.players.find(q => q.id === d.v); if (!p) return; $('#d-quit h2').textContent = tr`Keluarkan ${p.name}?`; $('#quitmsg').textContent = ''; $('#quitacts').innerHTML = `<button class="btn" data-do="dousir" data-v="${p.id}">${tr`Keluarkan`}</button><button class="btn alt" data-do="close">${tr`Batal`}</button>`; $('#d-quit').showModal(); }, // teman bisa salah ketuk, jadi ditanya dulu
  dousir: d => { $('#d-quit').close(); run(net.kick(d.v)); },
  ses: d => change({ sessions: Math.min(20, Math.max(1, (room && where === 'lobby' ? room : set).sessions + +d.v)) }),
  grafis: d => { set.grafis = +d.v; if (!set.grafis) { set.mutu = 2; set.tajam = 0; delete set.halus; } save(); knob(); sound.play('flip'); D3?.grafis(MUTU(), set.paksa || set.grafis > 0); }, dek: d => { set.kartu = +d.v; save(); knob(); sound.play('flip'); kartu(set.kartu, art.tema.skill); },
  rules: () => { const v = where === 'game' && G ? G : room || set; for (const k of B.SKILL) $('#r' + k).closest('article').hidden = !B.aktif(v, k); const pilih = where === 'game' && G ? !!G.dadu : where !== 'lobby' || !!room?.dadu; $('#rD').hidden = $('#semuajurus').hidden = !pilih; { const main = where === 'game' && G, ulti = main ? !!G.ulti : where !== 'lobby' || !!room?.ulti; $('#rU').hidden = !ulti; for (const k in B.DADU.ENERGI) { const b = $(`#semuajurus [data-v="${k}"]`); if (b) b.hidden = !ulti; } } $('#latihdadu').hidden = where !== 'home'; $('#d-menu').close(); $('#d-rules').showModal(); }, menu: () => { knob(); $('#menuquit').hidden = where !== 'game'; $('#d-menu').showModal(); }, tombol: () => { const d = $('#d-tombol'); for (const b of all('[data-pov]', d)) b.hidden = !set.pov; d.showModal(); }, info: () => $('#d-info').showModal(), close: (d, b) => b.closest('dialog').close(),
  mkroom: () => enter(n => n.create(set.me, set.rupa)), resume: () => { const s = mem.get('local'); if (s) resume(s); },
  start: (d, b) => press(b, tr`Memulai`, net.start()),
  leave: () => { net.leave(); mem.set('room', null); home(); mark(''); },
  share: () => (navigator.share && window.SELOGO_SERVER ? navigator.share({ title: 'SELOGO', text: invite() }).catch(e => { if (e?.name !== 'AbortError') copy(invite()); }) : copy(invite())),
  qr: () => { $('#qrisi').innerHTML = BK.qr.svg(address()); $('#d-qr').showModal(); },
  face: () => palette(where === 'lobby' ? 'room' : 'me'), swap: d => palette(+d.v), muka: d => wear(+d.v),
  latar: () => { sound.play('flip'); latar((set.latar + 1) % art.LATAR.length); }, pilihlatar: d => { sound.play('flip'); latar(+d.v); },
  acak: () => { const rest = art.FOLK.map((_, k) => k).filter(k => k !== chosen() && !owner(k)); wear(rest[Math.floor(Math.random() * rest.length)]); },
  practice: async (d, b) => { $('#d-rules').close(); await ready(b.closest('.result') ? null : b); practice(d.v); }, uninvite: () => { mark(''); home(); }, masuk: () => masuk(),
  mute: () => { set.bisu = !set.bisu; save(); voice(); if (!set.bisu) sound.play('turn'); },
  sapa: d => { const to = d.v === undefined ? undefined : +d.v, sama = !$('#sapa').hidden && (bidik ?? undefined) === to; barangKini = null; if (sama) tutupSapa(); else bukaSapa(to); },
  arah: d => { set.arah = d.v; save(); knob(); sound.play('flip'); tolakPenuh = false; if ($('#d-arah').open) $('#d-arah').close(); arahkan(true); },
  ambiljahil: () => usil.ambil(), pakaijahil: () => usil.pakai(), lampu: () => usil.alam(5), oyen: () => { tutupSapa(); usil.alam(6); }, senjata: d => lemparKe(+d.v), rautku: d => sapa('muka:' + d.v), pegang: d => { set.pegang = +d.v; save(); knob(); sound.play('flip'); D3?.pegang(set.pegang); }, ramai: d => { set.ramai = +d.v; save(); knob(); sound.play('flip'); D3?.ramai(set.ramai); suasanaMeja(); hidup?.mulai(); }, pov: d => { set.pov = +d.v; save(); knob(); sound.play('flip'); if (!D3) return; D3.pandang(!!set.pov); if (where === 'game' && G) { draw(); pose(800); } },
  raut: d => sapa('muka:' + d.v), kata: d => sapa('kata:' + d.v), kena: d => sapa(`lempar:${barangKini}:${G.players[+d.v].id}`),
  barang: d => { const lawan = G.players.length === 2 ? 1 - V : bidik; if (lawan !== null) return sapa(`lempar:${d.v}:${G.players[lawan].id}`); barangKini = +d.v; bukaSapa(); },
  poke: () => { poked = performance.now(); waitBar(); sound.play('colek'); net.poke(G.players[G.actor].id).catch(() => {}); }, pass: () => run(net.pass()),
  install: async () => { const p = asked; asked = null; $('#pasang').hidden = true; await p?.prompt(); },
  reveal: () => { open = true; sound.play('flip'); draw(); },
  stock: () => act({ t: 'stock' }), open: () => act({ t: 'open' }),
  pick: d => { // ketuk sekali memilih, ketuk lagi langsung menjalankan
    const v = G.phase === 'pick' ? +d.v : d.v, t = performance.now(); if (busy) return;
    if (sel === v) { if (t - pickAt < 230) return; const go = { discard: 'drop', two: 'take', ace: 'acedrop', umata: 'pilihulti', utakdir: 'pilihulti', uminta: 'pilihulti', rezeki: 'pilihrezeki' }[G.phase]; if (go) return DO[go](); sel = null; } else sel = v;
    pickAt = t; sound.play('pick'); if (G.phase === 'discard' && mataku() && !G.tut) angkat(); else draw();
  },
  drop: () => sel && act({ t: 'discard', c: sel }), acedrop: () => sel && act({ t: 'drop', c: sel }), take: () => sel && act({ t: 'take', c: sel }),
  skip: () => act({ t: 'skip' }), target: d => act({ t: G.phase === 'dpilih' ? 'lawan' : 'target', to: +d.v }), pakai: () => act({ t: 'pakai' }), abaikan: () => act({ t: 'abaikan' }), lanjutkan: () => act({ t: 'lanjut' }),
  pilihkartu: d => { if (busy) return; const n = perlu(); sound.play('pick'); banyak = banyak.includes(d.v) ? banyak.filter(c => c !== d.v) : [...banyak, d.v].slice(-n); draw(); }, kartuku: () => banyak.length === perlu() && act(...banyak.map(c => ({ t: 'kartu', c }))),
  buta: d => { sound.play('flip'); act({ t: 'buta', i: +d.v }); }, terbuka: () => sel && act({ t: 'terbuka', c: sel }), jurus: d => { $('#jurus').innerHTML = `${art.jurus(d.v)}<p>${tr(B.DADU.KARTU[d.v].teks)}</p>`; $('#d-jurus').showModal(); }, blind: d => { sound.play('flip'); act({ t: 'pick', i: +d.v }); },
  accept: () => (G.phase === 'pick' ? act({ t: 'pick', i: sel }, { t: 'accept' }) : act({ t: 'accept' })), ignore: () => act({ t: 'ignore' }),
  next: () => act({ t: 'next' }),
  again: (d, b) => (kind === 'net' ? press(b, tr`Memulai`, net.start()) : local(full.players)),
  tohome: () => (kind === 'net' ? run(net.end()) : home()),
  quit: () => {
    $('#d-menu').close(); $('#d-quit h2').textContent = tr`Keluar?`;
    const over = G?.phase === 'over';
    $('#quitmsg').textContent = G?.tut ? '' : kind === 'local' ? tr`Permainan ini tersimpan.` : over || where !== 'game' || !G.players.some((p, i) => i !== V && !p.bot) ? '' : G.players.length > 2 ? tr`Pemain lain tetap lanjut.` : tr`Permainan akan berhenti.`;
    $('#quitacts').innerHTML = kind === 'local' ? `<button class="btn" data-do="doquit">${tr`Ke menu`}</button><button class="btn alt" data-do="close">${tr`Batal`}</button>`
      : `<button class="btn" data-do="doquit">${tr`Keluar ruang`}</button>${where === 'game' && room.host === room.me ? `<button class="btn alt" data-do="stop">${over ? tr`Kembali ke ruang` : tr`Hentikan untuk semua`}</button>` : ''}<button class="btn alt" data-do="close">${tr`Batal`}</button>`;
    $('#d-quit').showModal();
  },
  doquit: () => { $('#d-quit').close(); if (kind === 'net') DO.leave(); else home(); },
  stop: () => { $('#d-quit').close(); run(net.end()); },
};
// Tombol yang digambar ulang tepat saat sedang ditekan mouse: ketukannya tetap dihitung.
{
  let press = null; const key = b => b.dataset.do + '|' + b.dataset.v;
  addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-do]'); press = b && e.pointerType === 'mouse' && !e.button ? { b, k: key(b) } : null; }, true);
  addEventListener('pointerup', e => {
    const p = press, u = e.target.closest?.('[data-do]'); press = null; if (!p) return; if (!p.b.isConnected) { if (u && !u.disabled && key(u) === p.k) u.click(); return; }
    if (u || p.b.disabled || performance.now() - ate < 80) return; const r = p.b.getBoundingClientRect(), x = e.clientX, y = e.clientY; if (x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8) p.b.click(); // tombolnya turun sedikit saat ditekan, jadi tepinya sempat lepas dari kursor
  }, true);
}
let ate = -1e5, pickAt = -1e5, asked = null, ketuk = -1e5, ketukLalu = -1e5; // waktu terakhir; mulai jauh di masa lalu supaya tidak mengganggu saat halaman baru dibuka
function copy(t) { // clipboard modern hanya ada di alamat aman (https), jadi sediakan cara lama
  const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* ditolak browser */ } a.remove(); return ok; };
  (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => true, old).then(ok => toast(ok ? tr`Undangan disalin` : t, ok ? 2400 : 9000));
}
const voice = () => { const b = $('#b-suara'); b.innerHTML = ico(set.bisu ? 'i-bisu' : 'i-suara'); b.classList.toggle('mati', set.bisu); b.setAttribute('aria-label', set.bisu ? tr`Nyalakan suara` : tr`Matikan suara`); sound.volume(set.bisu ? 0 : set.vol, set.bisu ? 0 : set.mus); };
// Halaman yang dibiarkan terbuka di HP tetap mendapat versi terbaru. Hanya diganti saat di beranda, jadi tidak ada permainan yang terputus.
let dicek = -1e5;
async function segar() {
  const luang = () => where === 'home' && !$('#intro') && !document.hidden && !$('dialog[open]') && !document.activeElement?.matches?.('input');
  if (!window.SELOGO_SERVER || !luang() || performance.now() - dicek < 15e3) return; dicek = performance.now();
  try {
    const v = (await (await fetch('./?cek=' + Date.now(), { cache: 'no-store' })).text()).match(/SELOGO_SERVER="([\w-]+)"/)?.[1];
    if (v && v !== window.SELOGO_SERVER && luang() && sessionStorage.segar !== v) { sessionStorage.segar = v; location.reload(); } // sekali saja per versi
  } catch { /* sedang luring: lain kali */ }
}
document.addEventListener('visibilitychange', () => segar());
// Layar HP tidak padam selama di ruang atau di meja.
let lamp = null;
async function awake(on) { if ((document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('screen-wake-lock') === false) return; try { if (!on) { const l = lamp; lamp = null; await l?.release(); } else if (!lamp && !document.hidden) { lamp = await navigator.wakeLock?.request('screen'); lamp?.addEventListener('release', () => { lamp = null; }); } } catch { /* tidak didukung atau ditolak */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && where !== 'home') awake(true); });
for (const k of ['pointerdown', 'keydown']) addEventListener(k, e => { if (!e.repeat) { ketukLalu = ketuk; ketuk = performance.now(); } }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  if (performance.now() - ate < 80) return;
  // Ketukan kedua yang terlalu cepat tidak boleh menekan tombol baru, apalagi membuka kartu pemain berikutnya.
  if (b.closest('.play') && performance.now() - fresh < 320 && (ketuk < fresh || ketuk - ketukLalu < 300 || b.dataset.do === 'reveal')) return; // ketukan pertama setelah tombolnya muncul tetap dihitung
  if (!['pick', 'blind', 'reveal', 'stock', 'open', 'drop', 'muka', 'acak', 'poke', 'mute', 'latar', 'pilihlatar', 'raut', 'kata', 'kena', 'pilihkartu', 'buta', 'ulti', 'klaim', 'putar', 'ambilbola', 'usiloyen', 'elusoyen', 'logominta'].includes(b.dataset.do)) sound.play('tap');
  DO[b.dataset.do]?.(b.dataset, b);
});
addEventListener('click', () => { if (HP() && where !== 'home' && set.arah !== 'auto' && !tolakPenuh && !(document.fullscreenElement && miring() === set.arah)) arahkan(true); });
// Escape membuka menu dan H membuka daftar tombol, kapan pun di permainan. Saat kursor terkunci, Escape ditangkap browser: lihat kendali.js.
addEventListener('keydown', e => {
  if (where === 'home' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('dialog[open]') || e.target.matches?.('input')) return; const k = e.key.toLowerCase();
  if (k === 'escape') { if (!$('#sapa').hidden) return; e.preventDefault(); DO.menu(); } else if (k === 'h' && where === 'game') { e.preventDefault(); DO.tombol(); }
  else if (where === 'game' && G && k === 'u') { const b = $('#panggung [data-do=putar]') || $('#me [data-do=ulti]') || $('#me [data-do=klaim]'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  else if (where === 'game' && G && panggung.buka && /^[1-6]$/.test(k)) { const id = panggung.nomorBola(+k); e.preventDefault(); e.stopPropagation(); if (id) panggung.ketukBola(id); }
}, true);
// Pintasan papan ketik untuk laptop.
addEventListener('keydown', e => {
  if (where !== 'game' || !G || busy || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('dialog[open]') || e.target.matches?.('input')) return;
  const k = e.key.toLowerCase(), hit = q => { const b = $(q); if (!b || b.disabled) return; e.preventDefault(); b.click(); }, nth = q => { const b = all(q)[+k - 1]; if (b?.matches('button:enabled')) { e.preventDefault(); b.focus(); b.click(); } }; // fokus ikut pindah, supaya Enter berikutnya mengenai kartu ini
  if (k === 'escape' && !$('#sapa').hidden) return tutupSapa();
  if (/^[1-9]$/.test(k)) return nth(incarKini() ? '.tunjuk' : $('.semuatumpukan,.semuatangan:not(.n1)') ? '.takada' : $('.skill') ? '.skill .pickrow:not(.lihat)>.slot' : '#me button.slot'); // kartu yang terkunci ikut dihitung, supaya angkanya sama dengan yang tertulis di kartunya
  if (k === 't') hit('#me [data-do=stock]'); if (k === 'b') hit('#me [data-do=open]'); if (k === 'l') hit('[data-do=skip]'); if (k === 'a') hit('.skill [data-do=accept]'); if (k === 'i') hit('.skill [data-do=ignore], [data-do=abaikan]'); if (k === 'p') hit('.skill [data-do=pakai]');
  if (k === 'enter' && (!document.activeElement?.closest('button') || document.activeElement.closest('button.slot.sel'))) hit(!$('#result').hidden ? '#result .btn.big' : '#panggung [data-do=siap], #panggung [data-do=ambilbola], .skill [data-do=pilihulti], .skill [data-do=pilihrezeki], .skill [data-do=take], .skill [data-do=acedrop], .skill [data-do=pakai], .skill [data-do=kartuku], .skill [data-do=terbuka], .skill [data-do=accept], .skill [data-do=lanjutkan], #me [data-do=drop], #me [data-do=reveal]');
});
// Tarik kartu ke meja untuk membuangnya.
{
  let d = null;
  const end = (e, ok) => { if (!d || e.pointerId !== d.id) return; const { b, on } = d, up = ok && e.clientY < d.y - 90; d = null; if (!on) return; ate = performance.now(); if (up && !busy && mine() && G.phase === 'discard') { sel = b.dataset.v; act({ t: 'discard', c: sel }); } else { b.classList.remove('drag'); b.style.transform = ''; } };
  $('#me').addEventListener('pointerdown', e => { const b = e.target.closest('button.slot'); if (b && !b.disabled && !busy && G?.phase === 'discard' && performance.now() - fresh > 320) d = { b, id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
  addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.on) { if (Math.hypot(x, y) < 12 || !d.b.isConnected) return; d.on = true; try { d.b.setPointerCapture(d.id); } catch { /* penunjuk sudah lepas */ } d.b.classList.add('drag'); } d.b.style.transform = `translate(${x}px,${y}px) scale(1.05)`; });
  addEventListener('pointerup', e => end(e, true)); addEventListener('pointercancel', e => end(e, false));
}
for (const k of ['pointerover', 'pointerout']) $('#stage').addEventListener(k, e => { const p = e.target.closest?.('.pile'); if (p && deep()) D3.hover(p.dataset.pile, k === 'pointerover' && !p.disabled); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && deep()) D3.tilt(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
for (const k of ['pointerup', 'click']) addEventListener(k, () => sound.wake(), true); // jari baru dihitung sebagai izin suara saat diangkat
for (const k of ['pointerdown', 'keydown']) addEventListener(k, e => {
  keys = k === 'keydown'; sound.wake();
  if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button')) e.preventDefault(); // tombol ditahan = satu langkah
}, true);
const loud = () => { set.vol = +$('#vol').value; set.mus = +$('#mus').value; set.bisu = false; save(); voice(); };
$('#vol').addEventListener('input', loud); $('#mus').addEventListener('input', loud);
$('#peka').addEventListener('input', e => { set.peka = +e.target.value; save(); }); $('#vol').addEventListener('change', () => sound.play('turn'));
const hush = () => { root.classList.toggle('tenang', calm()); D3?.calm(calm()); };
still.addEventListener?.('change', hush);
for (const [k, f] of [['bantu', () => where === 'game' && !busy && draw()], ['cepat', () => D3?.rush(laju())], ['calm', hush], ['usil', () => { usil.mulai(); if (G && where === 'game') hud(); }], ['flat', () => flat(set.flat)]]) $('#' + k).addEventListener('change', e => { set[k] = e.target.checked; save(); f(); });
if (document.fullscreenEnabled) {
  $('#l-penuh').hidden = false; $('#penuh').addEventListener('change', e => (e.target.checked ? root.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => { e.target.checked = !!document.fullscreenElement; }));
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) navigator.keyboard?.lock?.(['Escape']).catch(() => {}); /* layar penuh: Escape tetap membuka menu, tahan Escape untuk keluar */ if (!document.fullscreenElement) { if (sendiriPenuh) tolakPenuh = true; sendiriPenuh = false; cekArah(); } $('#penuh').checked = !!document.fullscreenElement; });
}
// Saat mengetik, dunia 3D bergerak lebih jarang supaya papan ketik HP tetap ringan.
for (const k of ['focusin', 'focusout']) addEventListener(k, e => { if (e.target.matches?.('input:not([type=range],[type=checkbox])')) D3?.slack(k === 'focusin' ? 200 : 40); });
for (const d of all('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });
let turning = 0; addEventListener('resize', () => { clearTimeout(turning); turning = setTimeout(() => { if (!deep()) return pose(0); D3.size(); sizes = null; if (!busy) pose(0); place(); }, 120); cekArah(); });

const neterr = t => { $('#neterr').textContent = pesan(t || ''); $('#neterr').hidden = !t; };
async function enter(fn) {
  set.me = $('#myname').value.trim().slice(0, 14); save(); neterr('');
  if (!set.me) { neterr(tr`Isi namamu dulu.`); return $('#myname').focus(); }
  const bs = ['#mk', '#jo', '#ikut'].map(q => $(q)), main = guest ? $('#ikut') : $('#mk'), t = main.textContent; for (const b of bs) b.disabled = true; const slow = setTimeout(() => { main.textContent = tr`Menghubungi ruang`; }, 350);
  try { await fn(await getNet()); invited(''); } catch (e) { neterr(e?.say || tr`Gagal masuk ruang. Coba lagi.`); }
  clearTimeout(slow); main.textContent = t; for (const b of bs) b.disabled = false;
}
// Tanpa mengandalkan pengiriman formulir: di dalam bingkai tersandbox, browser memblokirnya.
DO.join = () => {
  const c = $('#code').value.toUpperCase().replace(/[^A-Z]/g, '');
  if (c.length !== 4) { neterr(tr`Kode ruang terdiri dari 4 huruf.`); return $('#code').focus(); }
  enter(n => n.join(c, set.me, set.rupa));
};
DO.golocal = async (d, b) => {
  const ps = set.names.map((n, i) => ({ id: 'k' + i, name: n.trim(), i, look: set.looks[i] })).filter(p => p.name), ada = ps.map(p => p.name.toLowerCase()), kurang = ps.length < (set.isi ? 1 : 2);
  $('#locerr').hidden = !kurang; $('#locerr').textContent = set.isi ? tr`Isi minimal 1 nama pemain.` : tr`Isi minimal 2 nama pemain.`; if (kurang) return;
  if (set.isi) for (const i of isiKursi()) if (!ps.some(p => p.i === i)) { const n = BOT.NAMA[set.looks[i]]; ps.push({ id: 'b' + i, name: ada.includes(n.toLowerCase()) ? n + ' Bot' : n, i, look: set.looks[i], bot: set.level }); }
  ps.sort((x, y) => x.i - y.i); const at = B.seats(ps.length); await ready(b); local(ps.map((p, k) => ({ ...p, seat: at[k] })));
};
DO.lawanbot = async (d, b) => {
  set.me = $('#namaku').value.trim().slice(0, 14); save(); const at = B.seats(set.bots + 1), lawan = musuh().slice(0, set.bots); await ready(b);
  local([{ id: 'aku', name: set.me || tr`Kamu`, seat: at[0], look: set.rupa }, ...lawan.map((look, i) => ({ id: 'b' + i, name: BOT.NAMA[look], seat: at[i + 1], look, bot: set.level }))]);
};
// Teks undangan yang ditempel utuh: ambil kodenya saja, termasuk dari undangan dalam bahasa lain.
$('#code').addEventListener('paste', e => { const t = e.clipboardData?.getData('text') || '', m = /ruang[-: ]+([a-z]{4})\b/i.exec(t) || /[:：]\s*([A-Z]{4})(?![A-Za-z])/.exec(t); if (m) { e.preventDefault(); $('#code').value = m[1].toUpperCase(); } });
// Enter, atau tombol Selesai di papan ketik HP: pindah ke langkah berikutnya, tidak tiba-tiba memulai.
for (const id of ['#p-net', '#p-bot', '#p-local']) {
  $(id).addEventListener('submit', e => e.preventDefault());
  $(id).addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('input') || e.isComposing) return;
    e.preventDefault(); const at = e.target.id, k = /^nm(\d)$/.exec(at);
    if (at === 'namaku') $('#lawanbot').focus(); else if (k) ($(`#names .nama:not([hidden]) #nm${+k[1] + 1}`) || $('#golocal')).focus();
    else if (guest) $('#ikut').click(); else if (at === 'code' || $('#code').value.trim().length === 4) $('#jo').click(); else $('#mk').focus();
  });
}
for (const [q, o] of [['#myname', '#namaku'], ['#namaku', '#myname']]) $(q).addEventListener('input', e => { set.me = $(o).value = e.target.value; save(); });
$('#isibot').addEventListener('change', e => { set.isi = e.target.checked; save(); pilihan(); pose(400); });

/* ---------- bahasa ---------- */
const lidah = () => { $('#bahasa').innerHTML = BHS.DAFTAR.map(([k, n]) => `<button type="button" role="radio" lang="${k}" data-do="bahasa" data-v="${k}" aria-checked="${k === BHS.kini}">${n}</button>`).join(''); $('#b-bahasa span').textContent = BHS.kini.toUpperCase(); };
DO.bahasa = async d => { // langsung berganti, juga di tengah permainan
  const lama = BHS.kini; if (d.v === lama) return; if (!await BHS.pakai(d.v)) return toast(tr`Koneksi bermasalah. Coba lagi.`); set.bahasa = d.v; sound.play('flip');
  set.names = set.names.map((n, i) => (n === BHS.dalam(lama, 'Pemain {0}', i + 1) ? tr`Pemain ${i + 1}` : n)); save(); // nama bawaan ikut berganti, nama yang diketik sendiri tidak
  set.names.forEach((n, i) => { const e = $('#nm' + i); e.value = n; e.setAttribute('aria-label', tr`Pemain ${i + 1}`); }); all('#names .ganti').forEach((e, i) => e.setAttribute('aria-label', tr`Pilih avatar pemain ${i + 1}`));
  lidah(); medaliku(); dekku(); jurusku(); $('#oleh').innerHTML = art.stikerBabalab(tr`Dibuat oleh Babalab`); tutupSapa(); tutupHubung(); knob(); voice(); pilihan(); neterr(''); refresh(); $(`#bahasa [data-v="${d.v}"]`)?.focus({ preventScroll: true });
};

/* ---------- mulai ---------- */
lidah();
try { history.scrollRestoration = 'manual'; } catch { /* tidak didukung */ }
const dekku = () => { $('#dek').innerHTML = art.KARTU.map((n, i) => `<button type="button" role="radio" data-do="dek" data-v="${i}"><span class="card" style="background-image:url(&quot;${i ? 'klasik-contoh.webp' + art.VER : art.cardURL('KH')}&quot;)"></span>${tr(n)}</button>`).join(''); }; dekku();
$('#logo').innerHTML = art.logo(); $('#oleh').innerHTML = art.stikerBabalab(tr`Dibuat oleh Babalab`); $('#brand').innerHTML = art.logo().replace(/id="l([gk])"/g, 'id="atas-$1"').replace(/#l([gk])/g, '#atas-$1');
$('#names').innerHTML = set.names.map((_, i) => `<div class="nama"><button type="button" class="ganti" data-do="swap" data-v="${i}" aria-label="${tr`Pilih avatar pemain ${i + 1}`}"></button><input id="nm${i}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="${i < B.MAKS - 1 ? 'next' : 'done'}" aria-label="${tr`Pemain ${i + 1}`}" placeholder="${tr`Kosong`}"></div>`).join('');
crew(); set.names.forEach((n, i) => { const e = $('#nm' + i); e.value = n; e.addEventListener('input', () => { set.names[i] = e.value; save(); crew(); pose(300); }); });
$('#myname').value = $('#namaku').value = set.me; pilihan(); voice(); latar(set.latar); root.classList.toggle('tenang', calm());
$('#rdadu').innerHTML = art.daduSVG(5) + art.daduSVG(6); const jurusku = () => { $('#semuajurus').innerHTML = B.DADU.KUNCI.map(k => `<button type="button" data-do="jurus" data-v="${k}" aria-label="${tr(B.DADU.KARTU[k].nama)}">${art.jurus(k)}</button>`).join(''); }; jurusku();
$('#rulti').innerHTML = art.bola('takdir', 46) + art.bola('minta', 46); $('#royen').innerHTML = art.oyen(3, 74); $('#r2').innerHTML = card('2S'); $('#r3').innerHTML = card('3H'); $('#r4').innerHTML = card('4D'); $('#rA').innerHTML = card('AC') + card('AD');
$('#ex').innerHTML = [['2S', '+2'], ['4S', '+4'], ['3D', '−3'], ['5H', '−5']].map(([c, v]) => `<span class="slot">${card(c)}<em class="${v[0] === '+' ? '' : 'neg'}">${v}</em></span>`).join(''); $('#exsum').textContent = '2 + 4 − 3 − 5 = −2';

const linked = () => { const m = /^#ruang-([A-Za-z]{4})$/.exec(location.hash); return m && m[1].toUpperCase(); };
function boot(d) {
  const inv = linked(), last = mem.get('room');
  if (inv) invited(inv);
  home();
  const c = last && Date.now() - last.at < 3 * 3600e3 && (!inv || inv === last.code) && last.code;
  if (d?.g?.players || inv || c || ingat('masuk')) masuk(true); else pembuka().catch(e => { console.warn(e); $('#intro')?.remove(); $('#home').classList.remove('tunggu'); });
  if (d?.g?.players) resume(d.g);
  else if (c) getNet().then(n => n.back(c)).catch(e => { if (e?.gone) { mem.set('room', null); if (!inv || /tidak ditemukan/.test(e.say || '')) mark(''); } else if (e?.say && !e.gone) toast(e.say); });
  // Simpanan luring dibuat paling akhir, supaya tidak berebut jaringan dengan halaman yang sedang dibuka.
  // Tanpa server sendiri: cek sejak awal apakah mode online tersedia, supaya tidak baru ketahuan setelah tombol ditekan.
  if (!window.SELOGO_SERVER) getNet().catch(e => { $('#nethint').textContent = pesan(e.say); $('#nethint').hidden = false; if (!guest && where === 'home' && set.tab === 'net') tab('bot'); });
  requestAnimationFrame(() => setTimeout(async () => { await build(); if (window.SELOGO_SERVER && 'serviceWorker' in navigator) setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 1500); setTimeout(segar, 4000); }, 60));
}
addEventListener('keydown', e => { if (e.key === 'Enter' && awal && !$('#intro') && where === 'home' && !e.target.closest?.('button')) masuk(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); asked = e; $('#pasang').hidden = false; });
addEventListener('hashchange', () => { if (linked() && where === 'home') { masuk(true); invited(linked()); pose(300); } });
const hot = window.claude?.hot;
hot?.snapshot?.(() => (kind === 'local' && full ? { g: full } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
