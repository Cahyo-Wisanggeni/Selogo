// Tampilan dan alur SELOGO. Dunia 3D (scene.js) dimuat belakangan dan boleh tidak ada: tanpa itu dipakai meja 2D.
{
const B = window.Selogo, BOT = window.SelogoBot, { art, sound, nets } = window.BK;
const $ = (q, r = document) => r.querySelector(q), all = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => String(n).replace('-', '−');
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const k of ['token', 'set', 'local', 'room', 'tutor']) try { const v = localStorage.getItem('boker.' + k); if (v !== null) { if (localStorage.getItem('selogo.' + k) === null) localStorage.setItem('selogo.' + k, v); localStorage.removeItem('boker.' + k); } } catch { /* penyimpanan diblokir */ } // simpanan dari nama lama game ini
const mem = {
  get(k) { try { return JSON.parse(localStorage.getItem('selogo.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('selogo.' + k) : localStorage.setItem('selogo.' + k, JSON.stringify(v)); } catch { /* penyimpanan diblokir: jalan tanpa ingatan */ } },
};
const SISI = ['bawah', 'kiri', 'atas', 'kanan'], LOGO = { S: 'waru', H: 'hati', C: 'keriting', D: 'wajik' };
const ico = s => `<svg aria-hidden="true"><use href="#${s}"/></svg>`;
const say = c => `${B.rank(c)} ${LOGO[B.suit(c)]}`;

/* ---------- gambar ---------- */
{ // satu kelas CSS per kartu, supaya gambar kartu tidak ditulis berulang di halaman
  const st = document.createElement('style'), D = ['back', ...B.SUITS.flatMap(s => B.RANKS.map(r => r + s))];
  st.textContent = D.map(c => `.k-${c}{background-image:url("${art.cardURL(c)}")}`).join('\n') + `.l .cards .card,.r .cards .card{background-image:url("${art.sideURL()}")}` + art.FOLK.map(([, , c], i) => `.a-${i}{--a:${c}}.a-${i} i{background-image:url("wajah-${i}.webp${window.SELOGO_SERVER ? '?v=' + window.SELOGO_SERVER : ''}")}`).join(''); document.head.append(st);
}
const card = (c, x = '') => (B.isCard(c) ? `<span class="card k-${c} ${x}" data-c="${c}"></span>` : `<span class="card k-back back ${x}"></span>`);
const mini = c => `<span class="card mini k-${B.isCard(c) ? c : 'back'}" style="--w:23px"></span>`;
const av = (i, mood = 'idle', x = '') => `<span class="av a-${i} ${x}"><i class="${mood}"></i></span>`; // wajah avatar nomor i; ekspresinya: idle, win, bust
const face = (i, mood) => av(i, mood, 'face');

/* ---------- status aplikasi ---------- */
const TOKEN = mem.get('token') || (() => { const t = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); mem.set('token', t); return t; })();
const set = { mode: 41, sessions: 1, names: ['Pemain 1', '', 'Pemain 2', ''], me: '', tab: 'net', vol: 75, mus: 45, bisu: false, calm: false, flat: false, bantu: true, cepat: false, looks: null, rupa: -1, bots: 3, level: 2, isi: false, ...mem.get('set') };
if (!Array.isArray(set.names) || set.names.length !== 4) set.names = ['Pemain 1', '', 'Pemain 2', ''];
for (const [k, v] of [['bots', 3], ['level', 2]]) if (![1, 2, 3].includes(set[k])) set[k] = v;
const isLook = k => Number.isInteger(k) && k >= 0 && k < B.LOOKS, deck12 = Array.from({ length: B.LOOKS }, (_, k) => k).sort(() => Math.random() - .5);
const save = () => mem.set('set', set);
{ const g = mem.get('local'); if (g?.players?.some?.(p => p?.look >= B.LOOKS)) { g.players.forEach((p, i) => { p.look = i; }); mem.set('local', g); } } // simpanan dari versi lama yang avatarnya lebih banyak
if (!isLook(set.rupa)) { set.rupa = deck12[0]; save(); } // pemain baru dapat avatar acak
if (!Array.isArray(set.looks) || set.looks.length !== 4 || !set.looks.every(isLook) || new Set(set.looks).size !== 4) set.looks = deck12.slice(0, 4);
let kind = null;      // 'local' | 'net'
let full = null;      // state lengkap untuk satu perangkat
let net = null, room = null;
let G = null;         // tampilan state yang sedang digambar (sudah disensor)
let V = 0;            // pemain yang duduk di sisi bawah
let open = false;     // satu perangkat: kartu pemain ini sudah dibuka?
let sel = null, busy = false, queue = [], epoch = 0, spin = false, dealing = false;
let fresh = -1e5, keys = false; // kapan meja terakhir berubah; pemain memakai keyboard?
let D3 = null, where = 'home';
const deep = () => !!D3 && root.classList.contains('tiga');
const look = p => G.players[p].look ?? G.players[p].seat; // rupa karakter pemain
const quick = () => (set.cepat ? 1.8 : 1), rest = ms => wait(ms / quick());

/* ---------- umpan balik ---------- */
const still = matchMedia('(prefers-reduced-motion:reduce)');
const calm = () => still.matches || set.calm;
const buzz = p => { if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(p); } catch { /* tidak didukung */ } };
// Satu pintu untuk semua efek: kecil = suara saja, sedang = tulisan + goyang tipis, besar = perayaan.
function feel(tier, key, text, sub) {
  sound.play(key);
  if (tier === 'small') return;
  if (text) pop(text, sub, tier === 'large' ? 1500 : 1100);
  if (kind === 'net' || tier === 'large') buzz(tier === 'large' ? [60, 50, 120] : 30);
  if (calm()) return;
  const t = tier === 'large' ? 1 : .4, el = deep() ? $('#dunia') : $('#stage .table');
  el?.animate(Array.from({ length: 9 }, (_, i) => { const k = t * t * (1 - i / 8) ** 2; return { transform: `translate(${Math.sin(i * 2.6) * 14 * k}px,${Math.sin(i * 3.4 + 1) * 9 * k}px)` }; }), { duration: 380 });
  if (tier === 'large' && !deep()) for (let i = 0; i < 26; i++) {
    const e = document.createElement('span'); e.className = 'bit'; e.innerHTML = ico('SHCD'[i % 4]); e.style.cssText = `left:${(i * 37 + 11) % 100}%;color:${['#ffc928', '#fff', '#16808a', '#d9432a'][i % 4]}`;
    document.body.append(e);
    e.animate([{ transform: 'translateY(-8vh) rotate(0)' }, { transform: `translateY(108vh) rotate(${(i % 2 ? 1 : -1) * (200 + i * 20)}deg)` }], { duration: 1500 + (i * 131) % 1300, delay: (i * 53) % 500, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' });
    setTimeout(() => e.remove(), 3500);
  }
}
function pop(t, sub, ms = 1100) {
  const b = $('#stage')?.getBoundingClientRect(); if (!b?.width) return;
  for (const e of all('.pop')) e.remove();
  const e = document.createElement('div'); e.className = 'pop'; e.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.style.left = b.x + b.width / 2 + 'px'; e.style.top = b.y + b.height * .46 + 'px';
  document.body.append(e);
  if (!calm()) e.animate([{ scale: .3, opacity: 0 }, { scale: 1.14, opacity: 1, offset: .18 }, { scale: 1, opacity: 1, offset: .28 }, { scale: 1, opacity: 1, offset: .8 }, { scale: 1.1, opacity: 0 }], { duration: ms, fill: 'forwards' });
  setTimeout(() => e.remove(), ms);
}
function banner(p, k, title, sub) { // spanduk aksi untuk skill
  const b = $('#stage')?.getBoundingClientRect(); if (!b?.width) return; for (const e of all('.aksi,.pop')) e.remove();
  const e = document.createElement('div'); e.className = 'aksi'; e.style.top = b.y + b.height * .46 + 'px'; e.innerHTML = `<div>${av(look(p), 'win')}<span><b>${art.seal(k)}${title}</b><small>${esc(sub)}</small></span></div>`; document.body.append(e);
  if (!calm()) { e.animate([{ clipPath: 'inset(-60px 100% -60px 0)' }, { clipPath: 'inset(-60px 0 -60px 0)', offset: .16, easing: 'linear' }, { clipPath: 'inset(-60px 0 -60px 0)', offset: .84 }, { clipPath: 'inset(-60px 0 -60px 100%)' }], { duration: 1150, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); e.firstChild.animate([{ transform: 'translateX(-50vw)' }, { transform: 'translateX(-10px)', offset: .2 }, { transform: 'translateX(14px)', offset: .82 }, { transform: 'translateX(50vw)' }], { duration: 1150, fill: 'forwards', easing: 'ease-out' }); }
  banner.end = performance.now() + 1050; setTimeout(() => e.remove(), 1130);
}
// Balon omongan di atas kepala pemain.
function talk(p, text, m) {
  const st = $('#stage').getBoundingClientRect(); let x = st.x + st.width / 2, y = st.y + 80; const el = p === V ? $('#me .av') : $(`#stage [data-p="${p}"] .av`), b = el?.getBoundingClientRect(), a = deep() && p !== V && D3.anchors().seats[G.players[p].seat];
  if (a) { x = a.atas.x; y = a.atas.y; } else if (b?.width) { x = b.x + b.width / 2; y = b.y - 10; }
  $(`.omong[data-p="${p}"]`)?.remove(); const e = document.createElement('div'); e.className = 'omong'; e.dataset.p = p; e.textContent = text; document.body.append(e);
  const w = e.offsetWidth / 2 + 8; e.style.left = Math.min(Math.max(x, w), innerWidth - w) + 'px'; e.style.top = Math.max(y, 100) + 'px'; if (m && deep() && p !== V) D3.mood(G.players[p].seat, m, 2300);
  setTimeout(() => e.remove(), 2600);
}
const toast = (t, ms = 3200) => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, ms); };

/* ---------- layar & kamera ---------- */
function screen(id) {
  for (const m of ['home', 'lobby', 'game']) $('#' + m).hidden = m !== id;
  if (id !== 'game') { epoch++; queue = []; lock(false); G = null; spin = dealing = false; $('#result').hidden = true; D3?.calmDown(); }
  where = id; shut(); if (id === 'game') $('#toast').hidden = true; for (const e of all('.omong')) e.remove(); chat(false); awake(id !== 'home'); root.classList.toggle('main', id === 'game'); root.classList.remove('putar', 'juara'); document.title = 'SELOGO'; scrollTo(0, 0); mood(); if (id !== 'game') pose(900); fence(id !== 'home');
}
// Tombol Kembali di HP: menutup jendela dulu, lalu bertanya, supaya tidak ada yang keluar meja tanpa sengaja.
function fence(on) { try { if (on) { fence.on = true; if (!history.state?.meja) history.pushState({ meja: 1 }, ''); } else if (fence.on) { fence.on = false; if (history.state?.meja) history.back(); } } catch { /* bingkai tidak mengizinkan */ } }
addEventListener('popstate', () => {
  const d = all('dialog[open]').pop(); if (where === 'home') { stamp(); return d?.close(); } if (history.state?.meja) return; fence(true);
  if (d) d.close(); else if (!$('#celoteh').hidden) chat(false); else DO.quit();
});
const mood = () => sound.music(true, where !== 'game' ? 0 : G && G.stock.length <= 12 && G.actor >= 0 ? 2 : 1);
function rectOf(name) { // bagian layar yang kosong untuk adegan 3D
  const W = innerWidth, H = innerHeight, tall = W <= 860 && !(H <= 520 && W >= 600);
  if (name === 'home') { const p = $('.poster p'), s = $('.setup'), y = p.offsetTop + p.offsetHeight + 10; return tall ? { x: 0, y, w: W, h: Math.max(150, s.offsetTop - y - 6) } : { x: 8, y, w: s.offsetLeft - 24, h: Math.max(150, H - y - 24) }; }
  if (name === 'lobby') { const s = $('.room'); return tall ? { x: 0, y: 14, w: W, h: Math.max(150, s.offsetTop - 26) } : { x: 8, y: 40, w: Math.max(260, s.offsetLeft - 30), h: H - 80 }; }
  if (name === 'cermin') { const d = $('#d-avatar'); return tall ? { x: 0, y: 12, w: W, h: Math.max(120, d.offsetTop - 14) } : { x: 8, y: 20, w: Math.max(220, d.offsetLeft - 24), h: H - 50 }; }
  if (name === 'win') { const t = $('.top').offsetHeight; return tall ? { x: W * .1, y: t + 4, w: W * .8, h: Math.min(330, Math.max(210, H * .36)) - 14 } : { x: 10, y: t + 10, w: Math.min(W * .54, W - Math.min(560, W * .5) - 60), h: H - t - 40 }; }
  const b = $('#stage').getBoundingClientRect(); return { x: b.x, y: b.y - 6, w: b.width, h: b.height - 2 };
}
function pose(ms = 700) { // arahkan kamera sesuai layar yang tampil
  if (!deep()) return;
  if (pal !== null) return D3.mirror(chosen(), rectOf('cermin'), ms);
  if (where === 'home') {
    const bot = set.tab === 'bot', seats = set.tab === 'net' ? [1, 2, 3] : bot ? B.seats(set.bots + 1).slice(1) : [0, 1, 2, 3].filter(i => set.names[i].trim() || set.isi), trio = guests(), lawan = musuh();
    D3.people(seats.map((i, k) => ({ seat: i, look: set.tab === 'net' ? trio[i - 1] : bot ? lawan[k] : set.looks[i] }))); D3.sync({ stock: 22, open: 0, fans: seats.map(seat => ({ seat, n: 4 })), turn: null, me: 0 }); return D3.view({ name: 'home', rect: rectOf('home'), seat: 0 }, ms);
  }
  if (where === 'lobby') {
    const n = room.players.length, at = n > 1 ? B.seats(n) : [0], me = Math.max(0, room.players.findIndex(p => p.id === room.me));
    D3.people(room.players.map((p, i) => ({ seat: at[i], look: p.look ?? i }))); D3.sync({ stock: 30, open: 0, fans: at.map(seat => ({ seat, n: 0 })), turn: null, me: at[me] }); return D3.view({ name: 'lobby', rect: rectOf('lobby'), seat: at[me] }, ms);
  }
  if (!G) return;
  root.classList.toggle('juara', !$('#result').hidden);
  if (!$('#result').hidden) return D3.cheer(G.players[champ()].seat, rectOf('win'));
  return D3.view({ name: 'play', rect: rectOf('play'), seat: G.players[V].seat }, ms);
}
function sync3() { // samakan isi meja 3D dengan state yang sedang digambar
  if (!deep() || !G) return;
  const end = G.actor < 0, my = mine(), top = G.open[G.open.length - 1];
  D3.people(G.players.map((p, i) => ({ seat: p.seat, look: look(i) })));
  D3.sync({ stock: G.stock.length, open: G.open.length, top: top || null, fans: G.players.map((p, i) => ({ seat: p.seat, n: G.hands[i].length, faces: end ? G.hands[i] : null })), turn: end || spin ? null : G.players[G.actor].seat, me: G.players[V].seat, hot: { stock: my && G.phase === 'draw', open: my && G.phase === 'draw' && B.takeable(top) && !G.tut } });
  D3.aims(my && G.phase === 'target' ? G.players.filter((_, i) => i !== V).map(p => p.seat) : []);
}
// Nama dan tombol DOM mengikuti titik jangkar di dunia 3D. Dipanggil tiap bingkai gambar.
let sizes = null, seen3 = -1;
function place() {
  if (!G || where !== 'game' || !deep()) return;
  if (sizes && D3.rev() === seen3) return; seen3 = D3.rev();
  const a = D3.anchors(), st = $('#stage').getBoundingClientRect();
  if (!sizes) sizes = { seats: all('#stage .seat[data-p]').map(e => ({ e, w: e.offsetWidth, h: e.offsetHeight, k: ['l', 't', 'r'].find(k => e.classList.contains(k)), s: G.players[+e.dataset.p].seat })), piles: ['stock', 'open'].map(k => [k, $(`[data-pile=${k}]`)]), say: $('#stage .say') };
  for (const { e, w, h, k, s } of sizes.seats) {
    const p = a.seats[s]; if (!p) continue; const u = (p.head.y - p.top.y) / .42;
    let x = k === 't' ? p.head.x + u * .36 : p.chest.x - w / 2, y = k === 't' ? p.head.y - h / 2 : p.chest.y + u * .2;
    x = Math.min(Math.max(x - st.x, 7), st.width - w - 7); y = Math.min(Math.max(y - st.y, 2), st.height - h - 4);
    for (const [n, v] of [['--x', x], ['--y', y], ['--hx', p.head.x - st.x - x], ['--hy', p.head.y - st.y - y], ['--hs', u * .95]]) e.style.setProperty(n, v.toFixed(1) + 'px');
  }
  const low = Math.max(...Object.values(a.piles).map(p => p.y + p.h - st.y));
  for (const [k, e] of sizes.piles) { const p = a.piles[k]; if (!e) continue; e.style.setProperty('--ly', (low - p.y - p.h + st.y + 7).toFixed(1) + 'px'); for (const [n, v] of [['--x', p.x - st.x], ['--y', p.y - st.y], ['--pw', p.w], ['--ph', p.h]]) e.style.setProperty(n, v.toFixed(1) + 'px'); }
  if (sizes.say) { const h = sizes.say.offsetHeight; sizes.say.style.setProperty('--sy', Math.min(low + ($('.tunjuk') ? 48 : 33) + h / 2, st.height - h / 2 - 2).toFixed(1) + 'px'); }
}

/* ---------- dunia 3D: dimuat setelah halaman bisa dipakai ---------- */
let building = null;
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + (window.SELOGO_SERVER ? '?v=' + window.SELOGO_SERVER : ''); s.onload = ok; s.onerror = no; document.body.append(s); });
function build() {
  if (set.flat || building) return building;
  return building = (async () => {
    const t = document.createElement('canvas').getContext('webgl2'); if (!t) return; t.getExtension('WEBGL_lose_context')?.loseContext();
    for (const f of ['three.js', 'world.js', 'tokoh.js', 'scene.js']) await script(f);
    let lost = false; const w = await BK.scene($('#dunia'), { looks: set.tab === 'net' ? guests() : set.tab === 'bot' ? musuh().slice(0, set.bots) : set.looks, calm: calm(), fixed: set.paksa, onFrame: place, onSlow: () => flatten('Meja 3D terasa berat di perangkat ini, jadi diganti tampilan ringan.', true), onLost: () => { if (lost) return; lost = true; if (!D3) return; flatten('Tampilan 3D terputus, jadi memakai meja 2D dulu. Muat ulang halaman untuk menyalakannya lagi.'); D3 = null; } });
    while (busy) await wait(120); if (set.flat || lost) return;
    D3 = w; w.start(); w.rush(quick()); root.classList.add('tiga'); refresh(); await w.load(w.DECK); w.again();
  })().catch(e => { console.warn('Tanpa 3D:', e); building = null; D3 = null; root.classList.remove('tiga'); });
}
function refresh() { // gambar ulang layar yang sedang tampil, tanpa mengubah permainan
  sizes = null; crew(); if (where === 'lobby' && room) lobby(); else if (where === 'game' && G) { draw(); pose(0); } else pose(0);
}
function flatten(msg, keep) { if (keep) { set.flat = true; save(); } root.classList.remove('tiga', 'putar', 'juara'); D3?.stop(); refresh(); if (msg) toast(msg, 6000); }
function flat(on) { set.flat = on; save(); if (on) flatten(); else if (D3) { D3.start(); root.classList.add('tiga'); refresh(); } else { building = null; build(); } }

// Tahan sebentar tombol mulai kalau meja 3D hampir siap, supaya tidak berganti tampilan di tengah permainan.
async function ready(b) {
  if (set.flat || D3 || !building) return; const t = b?.innerHTML; if (b) { b.disabled = true; b.textContent = 'Menyiapkan meja'; }
  await Promise.race([building, wait(3500)]); if (b) { b.disabled = false; b.innerHTML = t; }
}

/* ---------- pengaturan mode & sesi ---------- */
const seg = (judul, aksi, isi, kini, ket) => `<div class="field">${judul}<div class="seg" role="group" aria-label="${judul}">${isi.map(([v, t]) => `<button type="button" data-do="${aksi}" data-v="${v}" aria-pressed="${v === kini}">${t}</button>`).join('')}</div>${ket ? `<small>${ket}</small>` : ''}</div>`;
const SIFAT = ['Sering salah buang, cocok untuk belajar.', 'Main wajar dan memakai semua kartu skill.', 'Mengingat buangan dan mengincar yang paling dekat menang.'];
const levels = v => seg('Tingkat bot', 'level', BOT.TINGKAT.map((t, i) => [i + 1, t]), v.level, SIFAT[v.level - 1]);
const settings = v => `${seg('Target', 'mode', [[41, 'Pas 41'], [31, 'Maks 31']], v.mode, v.mode === 41 ? 'Yang pertama mencapai 41 menang.' : 'Pas 31 menang. Lewat dari 31 jatuh ke peringkat bawah.')}
  <div class="row"><span class="field">Jumlah sesi</span><div class="step"><button type="button" class="btn alt" data-do="ses" data-v="-1" aria-label="Kurangi sesi">−</button><span>${v.sessions}</span><button type="button" class="btn alt" data-do="ses" data-v="1" aria-label="Tambah sesi">+</button></div></div>`;
function pilihan() { // isi pengaturan di beranda
  $('#set-bot').innerHTML = seg('Jumlah bot', 'jml', [[1, '1'], [2, '2'], [3, '3']], set.bots) + levels(set) + settings(set);
  $('#set-local').innerHTML = (set.isi ? levels(set) : '') + settings(set); $('#isibot').checked = set.isi;
  $('#isiket').textContent = set.isi ? 'Kursi tanpa nama dimainkan bot.' : 'Berguna kalau pemainnya kurang.'; $('#names').classList.toggle('isi', set.isi); crew();
}
const knob = () => { $('#vol').value = set.vol; $('#mus').value = set.mus; for (const k of ['calm', 'flat', 'bantu', 'cepat']) $('#' + k).checked = set[k]; $('#penuh').checked = !!document.fullscreenElement; };
function change(patch) {
  if (room && where === 'lobby') return run(net.set(patch));
  const a = document.activeElement, k = a?.dataset?.do && `#${a.closest('form')?.id} [data-do="${a.dataset.do}"][data-v="${a.dataset.v}"]`;
  Object.assign(set, patch); save(); pilihan(); if (k) $(k)?.focus({ preventScroll: true });
}
// Tombol yang menunggu jaringan menulis apa yang sedang dikerjakan, lalu kembali seperti semula kalau gagal.
const press = async (b, t, p) => { const h = b.innerHTML; b.disabled = true; b.textContent = t; await run(p); if (b.isConnected) { b.disabled = false; b.innerHTML = h; } };
const run = p => Promise.resolve(p).catch(e => toast(e?.say || 'Koneksi bermasalah. Coba lagi.'));

/* ---------- beranda ---------- */
function home(msg) {
  kind = null; room = null; $('#lobby').innerHTML = ''; tab(set.tab, true); screen('home');
  const g = mem.get('local');
  const saved = B.valid(g) && g.phase !== 'over', bots = saved && g.players.filter(p => p.bot).length; $('#resume').hidden = !saved || !!guest;
  if (saved) $('#tadi').textContent = g.players.filter(p => !p.bot).map(p => p.name).join(', ') + (bots ? ` lawan ${bots} bot` : '') + (g.sessions > 1 ? `. Sesi ${g.session} dari ${g.sessions}` : '');
  $('#ajak').hidden = !!mem.get('tutor') || !!guest || saved; $('#ulang').hidden = !$('#ajak').hidden;
  if (msg) toast(msg, 5000);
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
  for (const [i, s] of SISI.entries()) $('#nm' + i).placeholder = set.isi ? 'Bot ' + BOT.NAMA[set.looks[i]] : `Sisi ${s}, kosong`;
  all('#names .ganti').forEach((e, i) => { e.innerHTML = av(set.looks[i]) + ico('i-pena'); }); for (const q of ['#wajahku', '#wajahbot']) $(q).innerHTML = av(set.rupa) + ico('i-pena');
}

/* ---------- pilih avatar ---------- */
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
  const k = chosen(), f = document.activeElement?.dataset?.v; if (gallery.at === k + art.FOLK.map((_, i) => owner(i)).join()) return; gallery.at = k + art.FOLK.map((_, i) => owner(i)).join();
  $('#tampil').innerHTML = `${av(k, 'win')}<div><h2>${art.FOLK[k][0]}</h2><p>${art.FOLK[k][1]}</p></div>`;
  $('#galeri').innerHTML = art.FOLK.map(([n], i) => { const o = owner(i); return `<button role="radio" aria-checked="${i === k}" data-do="muka" data-v="${i}" ${o ? 'disabled' : ''}>${av(i, i === k ? 'win' : 'idle')}<span>${o ? 'Dipakai ' + esc(o) : n}</span></button>`; }).join('');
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
  if (!db) { finding = null; throw { say: window.claude?.use ? 'Mode online butuh akun Claude yang diundang ke halaman ini. Kamu tetap bisa main lawan bot.' : 'Mode online perlu dibuka lewat server SELOGO. Kamu tetap bisa main lawan bot.' }; }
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
  if (!ok) { linkT = setTimeout(() => { cutAt = 1; e.className = ''; e.textContent = 'Menyambung ulang'; e.hidden = !room; }, 1200); return; }
  if (cutAt && !e.hidden) { e.className = 'pulih'; e.textContent = 'Tersambung lagi'; linkT = setTimeout(() => { e.hidden = true; }, 1500); } else e.hidden = true; cutAt = 0;
}
const WORDS = [['Waduh!', 'oh'], ['Cepetan dong!', 'oh'], ['Mantap!', 'win'], ['Hahaha!', 'win'], ['Ampun deh', 'bust'], ['Santai dulu', 'idle'], ['Kartuku jelek', 'bust'], ['Dikit lagi, nih!', 'win']];
function onSig(x) {
  const who = room?.players.find(p => p.id === x.by); if (!who) return; const me = x.poke === room.me, name = who.name;
  if (where === 'game' && G) { const p = G.players.findIndex(q => q.id === x.by); if (p < 0) return; if (x.say != null) { talk(p, WORDS[x.say][0], WORDS[x.say][1]); sound.play('omong'); } if (x.poke) talk(p, `Ayo, ${room.players.find(q => q.id === x.poke)?.name || ''}!`, 'oh'); }
  else if (x.say != null) toast(`${name}: ${WORDS[x.say][0]}`);
  if (x.poke) sound.play('colek');
  if (me) { buzz([90, 60, 90, 60, 160]); toast(`${name} mencolekmu${mine() ? '. Sekarang giliranmu!' : ''}`, 3500); if (!calm()) $('#me').animate([0, -9, 8, -6, 4, 0].map(k => ({ transform: `translateX(${k}px)` })), { duration: 420 }); }
}
function chat(on) { // panel celetukan: di atas tombolnya, atau di bawahnya kalau tidak muat
  const c = $('#celoteh'), b = $('.celetuk')?.getBoundingClientRect(); c.hidden = !on || !b; if (c.hidden) return;
  c.innerHTML = WORDS.map(([t], i) => `<button data-do="say" data-v="${i}">${t}</button>`).join(''); const w = c.offsetWidth, h = c.offsetHeight, y = b.y - h - 10;
  c.style.left = Math.max(8, Math.min(b.x + b.width / 2 - w / 2, innerWidth - w - 8)) + 'px'; c.style.top = Math.max(8, y >= 8 ? y : Math.min(b.bottom + 10, innerHeight - h - 8)) + 'px'; if (keys) c.firstChild.focus();
}
let poked = -1e5;
function waitBar() { // sedang menunggu orang lain: colek, atau lewati kalau orangnya hilang
  const e = $('#tunggu'); if (!e || !room || !G || G.actor < 0) return; const p = G.players[G.actor], q = room.players.find(x => x.id === p.id), n = esc(p.name), need = p.skip ? 8e3 : room.host === room.me ? 60e3 : 120e3, ago = performance.now() - room.got, idle = (room.since || 0) + ago, off = (room.gone || []).find(x => x[0] === p.id), lost = off ? off[1] + ago : 0;
  const skip = `<button class="btn alt" data-do="pass">Lewati giliran ${n}</button>`, poke = performance.now() - poked > 9000 ? `<button class="btn alt" data-do="poke">Colek ${n}</button>` : 'Sudah dicolek'; let h = p.bot ? `${n} sedang berpikir` : `Menunggu ${n}`;
  if (p.bot) { /* bot selalu melangkah sendiri */ } else if (q && !q.on) h = p.skip ? `Melewati giliran ${n}` : lost > 20e3 ? skip : `Bisa dilewati ${Math.ceil((20e3 - lost) / 1000)} detik lagi`; else if (idle > Math.min(need, 12e3)) h = idle > need ? poke + skip : poke;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
}
setInterval(() => { if (where === 'game' && kind === 'net') waitBar(); }, 1000);
function onRoom(r) {
  const was = room; room = r; kind = 'net';
  mem.set('room', { code: r.code, at: Date.now() });
  if (was?.code !== r.code) mark(r.code);
  { // avatar pilihanku ternyata sudah dipakai orang di ruang ini
    const mine = r.players.find(p => p.id === r.me), other = r.players.find(p => p.look === set.rupa && p !== mine);
    if (mine && !was && r.status !== 'play' && other) toast(`${art.FOLK[set.rupa][0]} sudah dipakai ${other.name}, jadi kamu memakai ${art.FOLK[mine.look][0]}. Ketuk kartumu untuk ganti.`, 6000);
  }
  if (r.status === 'play' && r.game) {
    if (was?.status === 'play') for (const p of r.players) if (!p.main && !was.players.some(q => q.id === p.id)) { toast(`${p.name} masuk ruang dan ikut permainan berikutnya.`, 4500); sound.play('join'); }
    if (!G) V = Math.max(0, r.game.players.findIndex(p => p.id === r.me)); open = true;
    if (!G || where !== 'game') { $('#d-info').close(); screen('game'); }
    return show(r.game);
  }
  if (was?.status === 'play' && r.note) toast(r.note, 5000);
  lobby(was);
}
const address = () => (window.SELOGO_SERVER ? (window.SELOGO_LAN || location.origin) + '/#ruang-' + room.code : '');
const invite = () => { const u = address(); return `Ayo main SELOGO! Kode ruang: ${room.code}${u ? '\n' + u : ''}`; };
function lobby(was) {
  const r = room, boss = r.host === r.me, n = r.players.filter(p => p.on).length, from = where, more = was && was.code === r.code && r.players.length > was.players.length, url = address();
  const f = document.activeElement?.dataset?.do + document.activeElement?.dataset?.v;
  const bots = r.players.filter(p => p.bot).length, atur = boss && r.status === 'lobby';
  const row = (p, i) => { const t = `${av(p.look)}${p.id === r.me ? ico('i-pena') : ''}<span>${esc(p.name)}<small>${p.bot ? ico('i-bot') + 'Bot' : p.id === r.me ? 'Ganti avatar' : !p.on ? 'Terputus' : p.main ? 'Sedang main' : p.id === r.host ? 'Host' : 'Siap'}</small></span>`; return p.id === r.me ? `<button class="aku" data-do="face">${t}</button>` : `<div class="${more && i === r.players.length - 1 ? 'new' : ''}">${t}${p.bot && atur ? `<button class="buang" data-do="buangbot" data-v="${p.id}" aria-label="Keluarkan bot ${esc(p.name)}">×</button>` : ''}</div>`; };
  // Bingkai papannya dipertahankan supaya tidak masuk ulang dan berkedip setiap ada perubahan.
  if (from !== 'lobby' || !$('#lobby .room')) $('#lobby').innerHTML = '<div class="papan room"></div>';
  const can = navigator.share && window.SELOGO_SERVER;
  const html = `
    <div class="kodeku"><div><h2>Kode ruang</h2><div class="codebig">${esc(r.code)}</div></div>${url ? `<button class="qr" data-do="qr" aria-label="Perbesar kode QR">${BK.qr.svg(url)}</button>` : ''}</div>
    <div class="bagi"><button class="btn teal" data-do="share">${ico(can ? 'i-bagi' : 'i-copy')}${can ? 'Bagikan' : url ? 'Salin tautan' : 'Salin undangan'}</button>${url ? `<a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(invite())}" target="_blank" rel="noopener">${ico('i-omong')}WhatsApp</a>` : ''}</div>
    <div class="who">${[0, 1, 2, 3].map(i => (r.players[i] ? row(r.players[i], i) : atur ? `<button class="none" data-do="tambahbot" data-v="${i}">${ico('i-bot')}Tambah bot</button>` : '<div class="none">Kursi kosong</div>')).join('')}</div>
    ${r.status === 'wait' ? '<p class="untung">Permainan sedang berjalan. Kamu otomatis ikut di permainan berikutnya.</p>' : boss ? (bots ? levels(r) : '') + settings(r) : `<p>Target ${r.mode === 41 ? 'pas 41' : 'maks 31'}, ${r.sessions} sesi. Menunggu host memulai.</p>`}
    ${boss && r.status !== 'wait' ? `<div class="lekat"><button class="btn big" data-do="start" ${n < 2 ? 'disabled' : ''}>${n < 2 ? 'Menunggu pemain lain' : bots ? `Mulai: ${n - bots} orang, ${bots} bot` : `Mulai main ${n} orang`}</button></div>` : ''}
    ${window.SELOGO_SERVER ? '' : '<p class="hint">Teman perlu akun Claude dan diundang ke halaman ini sebagai Editor lewat tombol Bagikan. Tautan halamannya sudah membawa kode ruang.</p>'}
    <div class="row"><button class="link" data-do="leave">Keluar ruang</button><span class="foot"><button class="link" data-do="rules">Cara main</button><claude-share></claude-share></span></div>`;
  if (pal !== null) gallery();
  if (from === 'lobby' && html === lobby.html) return; $('#lobby .room').innerHTML = lobby.html = html;
  if (from !== 'lobby') { for (const d of all('dialog[open]')) if (d.id !== 'd-rules') d.close(); screen('lobby'); } else pose(600);
  if (more) sound.play('join');
  for (const b of all('#lobby [data-do]')) if (b.dataset.do + b.dataset.v === f) b.focus();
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
        console.warn(e); if (cut()) return; spin = dealing = false; sel = null; G = s; [V, open] = side; fresh = performance.now();
        if (deep()) { flatten('Tampilan 3D bermasalah, jadi memakai meja 2D dulu.'); D3 = null; } else draw();
      }
    }
  } finally { if (!cut()) { lock(false); giliran(); } D3?.rush(quick()); }
}
const orangnya = s => Math.max(0, s.players.findIndex(p => !p.bot)), sendiri = s => kind === 'local' && s.players.some(p => p.bot) && s.players.filter(p => !p.bot).length === 1; // satu orang lawan bot: tidak perlu serah terima perangkat
const sudut = s => (sendiri(s) ? orangnya(s) : s.actor >= 0 && !s.players[s.actor].bot ? s.actor : V); // satu layar: dari kursi mana meja digambar
function below(s, old) { // siapa yang duduk di sisi bawah, dan apakah kartunya boleh terlihat
  if (kind === 'net') return [Math.max(0, s.players.findIndex(p => p.id === room.me)), true];
  if (sendiri(s)) return [orangnya(s), true]; if (s.actor >= 0 && s.players[s.actor].bot) return [V, false]; // bot sedang main: perangkatnya mungkin sudah berpindah tangan
  const p = s.actor >= 0 ? s.actor : V; return [p, p !== V || !old || s.session !== old.session ? !!s.tut : open];
}
async function turnTo(s, old, side, my, cut) {
  const first = s.ev.find(e => e.k === 'spin'), deal = first || s.ev.find(e => e.k === 'lead'), live = !document.hidden && queue.length < 2, move = live && !calm();
  const less = old && old.players.length !== s.players.length; // ada yang keluar
  if (old && move && s.v === old.v + 1 && !deal && !less) await (deep() ? act3(s.ev, old, s) : animate(s.ev, s)).catch(e => console.warn(e));
  if (cut()) return; if (old && live) for (const e of s.ev) ramai(e, s);
  if (move && ['two', 'target', 'ace'].includes(s.phase) && s.actor === V) await wait(Math.max(0, (banner.end || 0) - performance.now())); // lembar pilihan muncul setelah spanduk lewat
  if (cut()) return;
  const seat = old?.players[V]?.seat; sel = null; G = s; [V, open] = side;
  if (deal) { D3?.calmDown(); $('#result').hidden = true; root.classList.remove('juara'); }
  if (deal && move && (deep() || first)) {
    if (kind === 'local' && !s.tut && !sendiri(s)) { V = orangnya(s); open = false; }
    spin = true; draw();
    if (deep()) await intro(s, first, my); else await roll(first.p, my);
    spin = dealing = false; if (cut()) return;
    [V, open] = side; draw(); await pose(kind === 'local' && !s.tut && !sendiri(s) ? 900 : 0); if (cut()) return;
  } else if (deep() && (seat !== s.players[V].seat || deal)) { // pindah kursi: kamera mengitari meja
    root.classList.add('putar'); fresh = performance.now(); draw(); await pose(old && !deal ? 850 : 0); root.classList.remove('putar'); if (cut()) return;
  }
  const last = s.actor < 0 && s.results[s.results.length - 1], news = last && old && old.actor >= 0; if (last) mem.set('tutor', 1); // sudah pernah main sampai selesai
  if (news && live) { // rayakan dulu, baru papan hasil
    if (deep()) { sync3(); root.classList.add('juara'); D3.cheer(s.players[champ()].seat, rectOf('win')); }
    if (last.why === 'target') feel('large', 'win', 'SELOGO!', `${s.players[last.win].name} pas ${s.mode}`); else sound.play('end');
    if (!calm()) await rest(last.why === 'target' ? 1500 : deep() ? 900 : 0); if (cut()) return;
  }
  fresh = performance.now(); draw(); mood();
  for (const e of s.ev) if (e.k === 'out' && old) toast(`${e.who} keluar. Permainan tetap lanjut.`, 4500);
  if (last && !news && deep()) pose(0);
  if (live && calm()) for (const e of s.ev) cue(e, s);
  if ((kind === 'net' || sendiri(s)) && s.actor === V && (!old || old.actor !== V || old.turn !== s.turn)) { sound.play('turn'); buzz(40); }
}
function ramai(e, s) { // bot ikut nyeletuk saat ada kartu yang dicuri; sama di semua layar karena dihitung dari nomor langkahnya
  if (e.k !== 'steal') return; const h = (s.v * 13 + e.p * 5 + e.q) % 4; if (s.players[e.p]?.bot && h < 2) talk(e.p, WORDS[3][0], 'win'); else if (s.players[e.q]?.bot && h < 3) talk(e.q, WORDS[0][0], 'oh'); else return; sound.play('omong');
}
// Ketuk layar saat kartu orang lain sedang bergerak: animasinya dipercepat sampai selesai.
addEventListener('pointerdown', () => { if (busy && where === 'game') D3?.rush(3.2); });
function cue(e, s) { // spanduk skill hanya kalau skill-nya benar jalan: buangan yang langsung menang, atau 2 tanpa kartu yang bisa diambil, cukup bunyi biasa
  if (e.k === 'steal') sound.play('steal'); else if (['draw', 'take', 'two', 'ignore'].includes(e.k)) sound.play('draw');
  const who = G?.players[e.p]?.name;
  const act = (k, key, t, sub) => { feel('medium', key); banner(e.p, k, t, sub); };
  if (e.k === 'ace' && s.actor < 0) feel('small', 'drop'); else if (e.k === 'ace') act('A', 'ace', '2 As!', `${who} boleh mengintip kartu lawan`);
  if (e.k === 'drop') { const r = B.rank(e.c); if (r === '2' && s.phase === 'two') act('2', 'skill', 'Skill 2', `${who} boleh mengorek tumpukan terbuka`); else if (r === '3' && s.phase === 'target') act('3', 'skill', 'Skill 3', `${who} boleh mengambil kartu lawan`); else feel('small', 'drop'); }
}
/* 3D: pembukaan dan tiap langkah */
async function intro(s, first, my) {
  const seat = p => s.players[p].seat, n = s.players.length;
  {
    D3.people(s.players.map((p, i) => ({ seat: p.seat, look: look(i) }))); D3.sync({ stock: 0, open: 0, fans: s.players.map(p => ({ seat: p.seat, n: 0 })), turn: null, me: null });
    await pose(1200); if (my !== epoch) return;
    if (first) { await D3.spin(seat(first.p), () => sound.play('tick')); if (my !== epoch) return; sound.play('turn'); }
    spin = false; dealing = true; $('#me').innerHTML = hand(); for (const e of all('#me .slot')) e.classList.add('hid'); $('#stage .say').textContent = 'Membagikan kartu'; sizes = null;
    const slots = all('#me .slot'), rects = slots.map(e => e.firstElementChild.getBoundingClientRect()), mine = kind === 'net' || s.tut || sendiri(s) ? slots.map(e => e.firstElementChild.dataset.c) : null;
    await D3.deal({ order: s.players.map((_, k) => seat((s.turn + k) % n)), me: seat(V), rects, faces: mine, total: 52, done: (r, x, w) => { if (w === 'go') sound.play('deal'); else slots[r]?.classList.remove('hid'); } });
  }
}
function slotRect(s, c) { // di mana kartu ini akan berada di tanganku nanti?
  const me = $('#me'), b = me.getBoundingClientRect(), g = document.createElement('section'), keep = [G, sel]; g.className = 'me'; g.style.cssText = `position:fixed;visibility:hidden;left:${b.x}px;top:${b.y}px;width:${b.width}px;height:${b.height}px`;
  G = s; sel = null; g.innerHTML = hand(); [G, sel] = keep; $('.play').append(g); const e = $(`[data-c="${c}"]`, g); const r = e?.getBoundingClientRect(); g.remove(); return r || b;
}
async function act3(ev, old, s) {
  const seat = p => old.players[p].seat, me = p => p === V && open, gain = p => s.hands[p].find(c => c && !old.hands[p].includes(c)), left = s.stock.length;
  const land = () => { G = s; $('#me').innerHTML = hand(); }, pull = (p, from, x = {}) => { const c = me(p) ? gain(p) : null; return D3.take({ seat: seat(p), from, left, me: me(p), c, rect: c && slotRect(s, c), land, ...x }); };
  const cardEl = c => $(`#me [data-c="${c}"]`), gone = el => { const r = el.getBoundingClientRect(); el.closest('.slot').classList.add('hid'); return r; };
  D3.hot({});
  for (const e of ev) {
    cue(e, s);
    if (e.k === 'draw') await pull(e.p, 'stock');
    if (e.k === 'take') await pull(e.p, 'open', { c: e.c, left: s.open.length, next: s.open[s.open.length - 1] });
    if (e.k === 'two') await pull(e.p, 'open', { left: s.open.length, next: s.open[s.open.length - 1] });
    if (e.k === 'drop' || e.k === 'ace') { const el = me(e.p) && cardEl(e.c); await D3.drop({ seat: seat(e.p), c: e.c, me: !!el, rect: el && gone(el), index: Math.floor(Math.random() * old.hands[e.p].length) }); }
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
  await rest(700);
}
async function animate(ev, s) {
  const cards = p => (p === V ? $('#me .hand') : $('.cards', seatEl(p))), pile = k => $(`[data-pile=${k}]`);
  for (const e of ev) {
    if (e.k !== 'drop' && e.k !== 'ace') cue(e, s);
    if (e.k === 'draw' || e.k === 'ignore') await fly(pile('stock'), cards(e.p));
    if (e.k === 'take') await fly(pile('open'), cards(e.p), e.c);
    if (e.k === 'two') await fly(pile('open'), cards(e.p));
    if (e.k === 'drop' || e.k === 'ace') { const src = e.p === V && $(`#me [data-c="${e.c}"]`), box = src && src.getBoundingClientRect(); if (src) src.style.visibility = 'hidden'; await fly(box || cards(e.p), pile('open'), e.c); cue(e, s); }
    if (e.k === 'steal') { await fly(cards(e.q), cards(e.p)); await fly(pile('stock'), cards(e.q)); }
  }
}
async function fly(a, b, c) {
  if (!a || !b) return;
  const A = a.getBoundingClientRect ? a.getBoundingClientRect() : a, Z = b.getBoundingClientRect(), t = document.createElement('div');
  t.innerHTML = card(c); const g = t.firstChild; g.classList.add('ghost');
  g.style.cssText = `--w:58px;left:${A.x + A.width / 2 - 29}px;top:${A.y + A.height / 2 - 41}px`;
  document.body.append(g);
  const an = g.animate([{ transform: 'none' }, { transform: `translate(${Z.x + Z.width / 2 - A.x - A.width / 2}px,${Z.y + Z.height / 2 - A.y - A.height / 2}px) rotate(8deg)` }], { duration: 340 / quick(), easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
  await Promise.race([an.finished, wait(600)]); g.remove();
}

/* ---------- meja ---------- */
const nm = p => esc(G.players[p]?.name), cap = p => (G.players[p]?.bot ? ico('i-bot') : ''); // cap: tanda bot di depan nama
const mine = () => !!G && G.actor === V && open && !spin && !dealing && (kind === 'local' || room.game.players[V]?.id === room.me);
const bad = t => G.mode === 31 && t > 31;
const online = p => kind !== 'net' || room.players.find(q => q.id === G.players[p].id)?.on !== false;
const champ = () => { const r = G.results[G.results.length - 1]; return G.phase === 'over' && G.sessions > 1 ? B.board(G)[0].i : r.win; };

let thinAt = '', drawn = '';
const folk = () => (room ? room.host + JSON.stringify(room.players.map(p => [p.id, p.name, p.on])) : '');
const end = () => G.phase === 'end' || G.phase === 'over';
function draw() {
  const f = document.activeElement?.dataset?.f; drawn = folk();
  const at = {}; G.players.forEach((p, i) => { at[(p.seat - G.players[V].seat + 4) % 4] = i; });
  $('#meta').innerHTML = G.tut ? `<b>Latihan</b><b>${Math.min(6, step())} dari 6</b>` : `<b>Target ${G.mode}</b>${G.sessions > 1 ? `<b>Sesi ${G.session}/${G.sessions}</b>` : ''}`;
  const top = G.open[G.open.length - 1], my = mine(), sheet = my ? skill() : '', canOpen = my && G.phase === 'draw' && B.takeable(top) && !G.tut, canStock = my && G.phase === 'draw';
  $('#game').classList.toggle('awal', spin || dealing);
  const aim = my && G.phase === 'target', thin = G.actor >= 0 && !spin && G.stock.length <= 2 * G.players.length;
  const seat = (k, i) => i === undefined ? `<div class="seat ${k}"><span class="empty">Kursi kosong</span></div>`
    : `<div class="seat ${k} ${G.actor === i && !spin ? 'on' : ''} ${online(i) ? '' : 'off'}" data-p="${i}">${aim ? `<button class="hit" data-do="target" data-v="${i}" tabindex="-1" aria-hidden="true"></button>` : ''}<div class="id">${G.players[i].bot ? `<span class="robot">${face(look(i))}</span>` : face(look(i))}${aim ? `<button class="nm tunjuk" data-do="target" data-v="${i}" data-f="t${i}" aria-label="Tunjuk ${nm(i)}"><span class="kata">Tunjuk </span>${nm(i)}</button>` : `<span class="nm">${cap(i)}${nm(i)}</span>`}</div><div class="cards" role="img" aria-label="${G.hands[i].length} kartu">${G.hands[i].map(() => card('')).join('')}</div></div>`;
  const was = $('.skill .papan'), stay = was?.dataset.k === G.gid + G.v ? was.scrollTop : -1; // lembar yang sama: jangan masuk ulang atau meloncat ke atas
  $('#stage').innerHTML = `<div class="table" ${sheet ? 'inert' : ''}><div class="top-wood"></div>${seat('l', at[1])}${seat('t', at[2])}${seat('r', at[3])}
    <div class="piles"><button class="pile ${canStock ? 'go' : ''}" ${G.stock.length > 1 ? 'data-n' : ''} data-do="stock" data-f="stock" data-pile="stock" ${canStock ? '' : 'disabled'} aria-label="Tumpukan tertutup, sisa ${G.stock.length}">${G.stock.length ? card('') : '<span class="hole"></span>'}<span class="${thin ? 'sisa' : ''}">${thin ? 'Tinggal' : 'Tertutup'} ${G.stock.length}</span></button>
    <button class="pile ${canOpen ? 'go' : ''} ${canStock && top && !canOpen ? 'no' : ''}" ${G.open.length > 1 ? 'data-n' : ''} data-do="open" data-f="open" data-pile="open" ${canOpen ? '' : 'disabled'} aria-label="Tumpukan terbuka, ${top ? 'teratas ' + say(top) : 'kosong'}">${top ? card(top) : '<span class="hole"></span>'}<span>Terbuka</span></button></div>
    ${G.tut && my && !sheet ? `<div class="say guru">${av(look(2))}<span>${tip()}</span></div>` : `<p class="say ${my && ['draw', 'discard', 'target'].includes(G.phase) ? 'aku' : ''}">${prompt(top)}</p>`}</div>${sheet}`;
  if (stay >= 0 && sheet) { const p = $('.skill .papan'); p.classList.add('tetap'); p.scrollTop = stay; }
  $('#me').innerHTML = hand(); waitBar(); if (busy || end()) chat(false);
  { const t = $('#stage .say').textContent.trim() || $('.skill h2')?.textContent || ''; if (t !== $('#kabar').textContent) $('#kabar').textContent = t; } // untuk pembaca layar
  if (thin && where === 'game' && thinAt !== G.gid + G.session && !G.tut) { thinAt = G.gid + G.session; toast('Kartu tertutup hampir habis. Kalau habis, skor tertinggi menang.', 4500); }
  if (G.actor < 0) for (const e of all('.pop,.aksi')) e.remove();
  $('#aside').innerHTML = $('#info').innerHTML = `<div class="info">${boardHtml()}<div class="log"><h3>Riwayat</h3><ol>${G.log.slice(-9).reverse().map(e => `<li>${tell(e)}</li>`).join('')}</ol></div><div class="legend"><h3>Kartu skill</h3>${[['2', 'Buang 2: ambil dari tumpukan terbuka'], ['3', 'Buang 3: ambil kartu lawan'], ['A', 'Punya 2 As: lihat dan ambil kartu lawan']].map(([k, t]) => `<p>${art.seal(k, 34)}<span>${t}</span></p>`).join('')}</div></div>`;
  const R = $('#result'), fin = end();
  if (!fin) R.hidden = true; else if (R.hidden || R.dataset.v !== G.gid + G.v + room?.host) { R.dataset.v = G.gid + G.v + room?.host; R.innerHTML = result(); R.hidden = false; R.scrollTop = 0; }
  for (const id of ['stage', 'me']) $('#' + id).inert = fin;
  const back = f && $(`#game [data-f="${f}"]:not(:disabled)`);
  if (back) back.focus(); else if (keys && !$('dialog[open]')) $(fin ? '#result .btn' : '.skill button:not(:disabled), .tunjuk, .pile.go, #me .bar button, #me button.slot')?.focus();
  document.title = kind === 'net' && my ? 'Giliranmu! SELOGO' : 'SELOGO';
  sizes = null; if (deep()) { if (!spin && !dealing && !fin) sync3(); place(); }
}

function prompt(top) {
  const tap = '<small>Ketuk untuk mempercepat</small>';
  if (spin) return G.session > 1 || G.tut ? '' : 'Mengundi pemain pertama' + tap;
  if (dealing) return 'Membagikan kartu' + (G.tut ? '' : tap);
  if (G.actor < 0) return '';
  const last = [...G.log].reverse().find(e => !['spin', 'lead'].includes(e.k)), rec = `<small>${tell(last || G.log[G.log.length - 1])}</small>`;
  if (kind === 'local' && !open && !G.players[G.actor].bot) return `Serahkan perangkat ke ${nm(V)}${rec}`;
  if (mine()) {
    if (G.phase === 'draw') return `Giliranmu, ambil 1 kartu${top && !B.takeable(top) ? '<small>Kartu 2, 3, 4 tidak bisa diambil dari tumpukan terbuka.</small>' : rec}`;
    if (G.phase === 'discard') return `Buang 1 kartu${rec}`;
    if (G.phase === 'target') return G.ctx.k === 'A' ? '2 As: tunjuk lawan<small>Kamu akan melihat semua kartunya.</small>' : 'Skill 3: tunjuk lawan<small>Kamu ambil 1 kartunya tanpa melihat.</small>';
    return '';
  }
  const who = nm(G.actor);
  const t = { draw: `Giliran ${who}`, discard: `${who} memilih kartu buangan`, two: `${who} mencari kartu di tumpukan terbuka`, ace: `${who} punya 2 As`, target: `${who} memilih lawan`, pick: `${who} memilih kartu ${nm(G.ctx?.to)}`, peek: `${who} melihat kartu ${nm(G.ctx?.to)}` }[G.phase];
  return `${t}${online(G.actor) ? rec : `<small>${who} sedang terputus.</small>`}`;
}

function tell(e) {
  const p = `<b>${nm(e.p)}</b>`, q = `<b>${nm(e.q)}</b>`, c = B.isCard(e.c) ? say(e.c) : '';
  return {
    spin: `Undian: ${p} jalan duluan`, lead: `Sesi ${e.n | 0}: ${p} jalan duluan`,
    draw: `${p} mengambil kartu tertutup`, take: `${p} mengambil ${c} dari tumpukan terbuka`, drop: `${p} membuang ${c}`,
    two: `${p} mengambil 1 kartu dari tumpukan terbuka`, ace: `${p} punya 2 As dan membuang ${c}`, aim: `${p} menunjuk ${q}`,
    out: `<b>${esc(e.who)}</b> keluar, kartunya dikocok kembali`, steal: `${p} mengambil 1 kartu ${q}`, ignore: `${p} mengembalikan kartu ${q}`, win: `${p} menang dengan skor ${num(e.n | 0)}`,
  }[e.k] || '';
}

const ord = c => 'SHCD'.indexOf(B.suit(c)) * 20 - B.value(c) - B.RANKS.indexOf(B.rank(c)) / 100; // per logo, dari nilai terbesar
function hand() {
  const H = G.hands[V], on = G.actor === V && !spin && !dealing, arc = (i, n) => `--d:${(i - (n - 1) / 2).toFixed(1)}`;
  const id = extra => `<div class="${on ? 'on' : ''}" data-p="${V}"><div class="id">${face(look(V))}<span class="nm">${nm(V)}</span>${extra}${kind === 'net' && !spin ? `<button class="celetuk" data-do="chat" data-f="chat" aria-label="Kirim celetukan">${ico('i-omong')}</button>` : ''}</div></div>`;
  const shut = kind === 'local' && !open;
  if (shut || spin || !B.isCard(H[0])) {
    return `${id('')}<div class="hand">${spin && deep() ? '' : H.map((_, i) => `<span class="slot" style="${arc(i, H.length)}">${card('')}</span>`).join('')}</div><div class="bar">${kind === 'local' && !spin && !dealing && G.actor >= 0 && !G.players[G.actor].bot ? `<button class="btn big" data-do="reveal" data-f="reveal">Buka kartu ${nm(V)}</button>` : ''}</div>`;
  }
  const baru = new Set(dealing ? [] : G.fresh[V]);
  const cards = [...H].sort((a, b) => baru.has(a) - baru.has(b) || ord(a) - ord(b)), n = cards.length;
  const my = mine(), drop = my && G.phase === 'discard', keep = drop && sel ? H.filter(c => c !== sel) : H, sc = B.score(keep), help = drop && set.bantu && !(G.tut && H.includes('3H')), top = help && B.best(H, G.mode), must = G.tut && drop && want(H);
  const pill = (t, n, s, sub) => `<span class="sc ${bad(n) ? 'bad' : n === G.mode ? 'pas' : ''}" style="--p:${Math.min(1, Math.max(0, n / G.mode)).toFixed(3)}">${t} ${num(n)}${s ? ico(s) : ''}<small>${bad(n) ? 'lewat batas' : sub}</small></span>`, of = 'dari ' + G.mode;
  const chip = dealing ? '' : drop && sel ? pill('Jadi', sc.total, sc.suit, of) : H.length < 5 ? pill('Skor', sc.total, sc.suit, of) : help ? pill('Bisa jadi', top.total, null, of) : '';
  const slots = cards.map((c, i) => {
    const plus = B.suit(c) === sc.suit, t = help ? B.score(H.filter(x => x !== c)).total : 0; let tag = '';
    if (!dealing) tag = c === sel && drop ? '<em>Buang</em>' : help ? `<em class="jadi ${bad(t) ? 'lewat' : c === top.c ? 'best' : ''}">${t === G.mode ? 'pas ' : 'jadi '}${num(t)}</em>` : H.length < 5 || (drop && sel) ? `<em class="${plus ? '' : 'neg'}">${plus ? '+' : '−'}${B.value(c)}</em>` : '';
    const cls = `slot ${c === sel && drop ? 'sel' : ''} ${baru.has(c) ? 'fresh' : ''} ${help && t === G.mode ? 'pas' : ''} ${must && c !== must ? 'redup' : ''}`, st = `style="${arc(i, n)}"`;
    return drop ? `<button class="${cls}" ${st} data-do="pick" data-v="${c}" data-f="${c}" aria-pressed="${c === sel}" aria-label="${say(c)}${help ? `, dibuang jadi ${num(t)}` : ''}" ${must && c !== must ? 'disabled' : ''}>${card(c)}${tag}</button>` : `<span class="${cls}" ${st}>${card(c)}${tag}</span>`;
  }).join('');
  let bar = '';
  if (drop) {
    const r = sel && B.rank(sel), note = r === '2' ? 'Skill 2: ambil kartu dari tumpukan terbuka.' : r === '3' ? 'Skill 3: ambil kartu lawan.' : '';
    bar = sel ? `${note}<button class="btn big" data-do="drop" data-f="drop">Buang ${say(sel)}<kbd>Enter</kbd></button>` : 'Ketuk kartu yang mau dibuang, atau tarik ke meja.';
  } else if (my && G.phase === 'draw') {
    const c = G.open[G.open.length - 1], ok = B.takeable(c) && !G.tut, g = ok && set.bantu && B.gain(H, c, G.mode);
    bar = `<button class="btn" data-do="stock" data-f="b-stock">${mini('back')}${ok ? 'Tertutup' : 'Ambil tertutup'}<kbd>T</kbd></button>${ok ? `<button class="btn teal" data-do="open" data-f="b-open">${mini(c)}<span>${say(c)}${set.bantu ? `<small>bisa jadi ${num(g)}</small>` : ''}</span><kbd>B</kbd></button>` : ''}`;
  } else if (my && G.phase === 'target') bar = G.ctx.k === '3' && !G.tut ? '<button class="btn alt" data-do="skip" data-f="skip">Lewati<kbd>L</kbd></button>' : G.tut ? '' : 'Skill ini wajib, tidak bisa dilewati.';
  else if (kind === 'net' && G.actor >= 0 && !my && !dealing) bar = '<span class="tunggu" id="tunggu"></span>';
  return `${id(chip)}<div class="hand">${slots}</div><div class="bar">${bar}</div>`;
}

/* ---------- lembar skill ---------- */
// Nilai terbaik di antara pilihan, hanya kalau memang memperbaiki skor sekarang.
const worth = c => B.merit(B.gain(G.hands[V], c, G.mode), G.mode), tops = cs => { const m = Math.max(...cs.map(worth)); return m > B.merit(B.score(G.hands[V]).total, G.mode) ? m : null; };
const slot = (c, v, dis, top) => { const t = set.bantu && !dis && G.phase !== 'ace' ? B.gain(G.hands[V], c, G.mode) : null; return `<button class="slot ${sel === v && v !== undefined ? 'sel' : ''} ${t === G.mode ? 'pas' : ''}" data-do="pick" data-v="${v}" data-f="k${v}" ${dis ? 'disabled' : ''} aria-label="${say(c)}">${card(c)}${t === null ? '' : `<em class="jadi ${bad(t) ? 'lewat' : worth(c) === top ? 'best' : ''}">jadi ${num(t)}</em>`}</button>`; };
function skill() {
  const guru = G.tut ? `<div class="guru">${av(look(2))}<span>${tip()}</span></div>` : '', box = (k, t, h, wide) => `<div class="skill"><div class="papan ${wide ? 'lebar' : ''}" data-k="${G.gid + G.v}" role="dialog" aria-label="Pilihan skill"><h2>${art.seal(k, 46)}${t}</h2>${guru}${h}</div></div>`, ph = G.phase, H = G.hands[V], to = G.ctx?.to, k = G.ctx?.k;
  const top = set.bantu && (ph === 'two' ? tops(G.open.filter(B.takeable)) : ph === 'pick' && k === 'A' ? tops(G.hands[to]) : null);
  const list = ph === 'two' ? G.open.filter(B.takeable).map(c => [c, set.bantu ? worth(c) : 0]).sort((a, b) => b[1] - a[1] || ord(a[0]) - ord(b[0])) : []; // yang paling menguntungkan di depan
  if (ph === 'two') return box('2', 'Skill 2', `<p>Ambil 1 kartu dari tumpukan terbuka. Kartu 2, 3, dan 4 tidak bisa diambil.</p><div class="pickrow">${list.map(([c]) => slot(c, c, false, top)).join('')}</div><div class="acts"><button class="btn" data-do="take" ${sel ? '' : 'disabled'}>${sel ? 'Ambil ' + say(sel) : 'Pilih kartu'}<kbd>Enter</kbd></button><button class="btn alt" data-do="skip">Lewati<kbd>L</kbd></button></div>`, list.length > 5);
  if (ph === 'ace') return box('A', 'Kamu punya 2 As', `<p>Pasif wajib aktif. Pilih As yang dibuang.</p><div class="pickrow">${H.filter(B.isAce).map(c => slot(c, c)).join('')}</div><button class="btn" data-do="acedrop" ${sel ? '' : 'disabled'}>${sel ? 'Buang ' + say(sel) : 'Pilih As'}<kbd>Enter</kbd></button>`);
  const both = (yes, dis) => `<div class="two"><div><button class="btn" data-do="accept" ${dis ? 'disabled' : ''}>Accept<kbd>A</kbd></button>${G.tut ? '' : `<small>${yes}</small>`}</div><div><button class="btn alt" data-do="ignore" ${G.tut ? 'disabled' : ''}>Ignore<kbd>I</kbd></button>${G.tut ? '' : '<small>Kembalikan kartunya, kamu mengambil dari tumpukan tertutup.</small>'}</div></div>`;
  const swap = `Kartu ini jadi milikmu, ${nm(to)} mengambil ganti dari tumpukan tertutup.`;
  if (ph === 'pick' && k === 'A') return box('A', `Kartu ${nm(to)}`, `<p>Pilih 1 kartu untuk diambil, atau Ignore.</p><div class="pickrow">${G.hands[to].map((c, i) => slot(c, i, false, top)).join('')}</div>${both(sel == null ? 'Pilih kartu dulu.' : swap, sel == null)}`);
  if (ph === 'pick') return box('3', `Kartu ${nm(to)}`, `${G.tut ? '' : '<p>Pilih 1 kartu tanpa melihat isinya.</p>'}<div class="pickrow">${G.hands[to].map((_, i) => `<button class="slot" data-do="blind" data-v="${i}" data-f="b${i}" aria-label="Kartu ke-${i + 1}">${card('')}</button>`).join('')}</div>`);
  if (ph === 'peek') { const t = B.gain(H, G.ctx.c, G.mode), now = B.score(H).total; return box(k, `Kamu dapat ${say(G.ctx.c)}`, `<div class="balik">${card(G.ctx.c)}</div>${set.bantu ? `<p class="untung ${t === G.mode ? 'pas' : ''}">${H.length === 4 ? `Skormu ${num(now)}, bisa jadi ${num(t)}` : `Skormu bisa jadi ${num(t)}`}</p>` : ''}${both(swap)}`); }
  return '';
}

/* ---------- skor & hasil ---------- */
function boardHtml() {
  if (!G.results.length) return `<div><h3>Papan skor</h3><p>Skor muncul setelah sesi pertama selesai.</p></div>`;
  return `<div><h3>Papan skor</h3><table><thead><tr><th>#</th><th>Pemain</th><th>Skor per sesi</th><th>Menang</th></tr></thead><tbody>${B.board(G).map(r => `<tr><td>${r.place}</td><td>${nm(r.i)}</td><td>${r.totals.slice(-4).map(num).join(', ')}</td><td>${r.wins}</td></tr>`).join('')}</tbody></table></div>`;
}
function result() {
  const r = G.results[G.results.length - 1], over = G.phase === 'over', many = G.sessions > 1, boss = kind === 'local' || room.host === room.me;
  const champs = B.board(G).filter(x => x.place === 1), order = G.players.map((_, i) => i).sort((a, b) => r.ranks[a] - r.ranks[b]), worst = Math.max(...r.ranks);
  const hits = r.why === 'target' ? `SELOGO! ${nm(r.win)} pas ${G.mode}` : `${order.filter(i => r.ranks[i] === 1).map(nm).join(' dan ')} menang`;
  const row = i => {
    const H = G.hands[i], s = B.score(H), t = r.totals[i], cs = [...H].sort((a, b) => (B.suit(b) === s.suit) - (B.suit(a) === s.suit) || B.value(b) - B.value(a));
    return `<div class="res ${bad(t) ? 'bust' : ''} ${r.ranks[i] === 1 ? 'top1' : ''}"><b>${r.ranks[i]}</b>${av(look(i), r.ranks[i] === 1 ? 'win' : r.ranks[i] === worst ? 'bust' : 'idle')}<span>${cap(i)}${nm(i)}</span><strong>${num(t)}</strong><div class="pickrow">${cs.map(c => card(c)).join('')}<small>${cs.map((c, k) => (B.suit(c) === s.suit ? (k ? '+' : '') : '−') + B.value(c)).join(' ')}${bad(t) ? ', lewat batas' : ''}</small></div></div>`;
  };
  if (G.tut) return `<div class="papan"><div class="win">${deep() ? '' : face(look(V), 'win')}<div><h2>SELOGO! Kamu sudah bisa main</h2><p>Kamu mengumpulkan 11 + 10 + 10 + 10 = 41.</p></div></div>${row(V)}
    <div class="rules"><article><div>${card('2C')}</div><div><h4>Buang kartu 2</h4><p>Ambil 1 kartu apa pun dari tumpukan terbuka, selain 2, 3, dan 4.</p></div></article><article><div>${card('AH')}${card('AS')}</div><div><h4>Punya 2 As</h4><p>Wajib buang 1 As, lalu lihat dan ambil kartu lawan.</p></div></article></div>
    <div class="acts"><button class="btn big" data-do="tohome">Main sekarang</button><button class="btn alt" data-do="practice">Ulangi latihan</button></div></div>`;
  return `<div class="papan"><div class="win">${deep() ? '' : face(look(champ()), 'win')}<div><h2>${over && many ? `${champs.map(c => nm(c.i)).join(' dan ')} juara` : hits}</h2><p>${over && many ? `Sesi terakhir: ${hits}.` : r.why === 'target' ? `Sesi ${G.session} selesai.` : r.why === 'out' ? 'Pemenangnya keluar, skor sisanya dibandingkan.' : 'Tumpukan tertutup habis, skor dibandingkan.'}</p></div></div>
    ${order.map(row).join('')}${many ? `<div class="info">${boardHtml()}</div>` : ''}
    <div class="acts">${boss ? `<button class="btn big" data-do="${over ? 'again' : 'next'}">${over ? 'Main lagi' : `Lanjut sesi ${G.session + 1}`}</button>` : `<p>Menunggu host ${over ? 'memulai permainan baru' : 'melanjutkan'}.</p>`}${over && boss ? `<button class="btn alt" data-do="tohome">${kind === 'net' ? 'Kembali ke ruang' : 'Ke menu'}</button>` : ''}</div></div>`;
}

/* ---------- latihan: satu giliran sungguhan yang dipandu ---------- */
const step = () => ({ draw: 1, discard: G.hands[0].includes('3H') ? 2 : 6, target: 3, pick: 4, peek: 5 }[G.phase] || 6);
const want = H => (H.includes('3H') ? '3H' : '4D');
const tip = () => ({
  draw: 'Skormu 27: kartu waru dijumlahkan, logo lain mengurangi. Kejar 41! Ketuk tumpukan yang menyala.',
  discard: G.hands[0].includes('3H') ? 'Dapat 3 hati. Segel emas artinya punya skill: mengambil kartu lawan. Ketuk 3 hati, lalu buang.' : 'Kartumu 5, jadi buang 1 lagi. Buang 4 wajik yang mengurangi skor.',
  target: 'Tunjuk siapa saja di meja. Kartunya akan kamu ambil tanpa melihat.', pick: 'Pilih satu kartunya.', peek: 'J waru! Logonya sama dan nilainya 10. Tekan Accept supaya jadi milikmu.',
}[G.phase] || '');
function practice() {
  const s = B.create({ mode: 41, sessions: 1, players: [set.me.trim() || 'Kamu', 'Budi', 'Citra', 'Dewi'].map((name, i) => ({ id: 'l' + i, name, seat: i, look: i ? others()[i - 1] : set.rupa })) });
  const hands = [['AS', 'KS', 'QS', '4D'], ['8H', '7C', '9D', '5S'], ['JS', '6H', '10C', '2D'], ['QD', '8S', '6C', '9H']], open1 = ['9C'], used = new Set([...hands.flat(), ...open1, '3H']);
  Object.assign(s, { hands, open: open1, stock: [...B.SUITS.flatMap(x => B.RANKS.map(k => k + x)).filter(c => !used.has(c)), '3H'], fresh: hands.map(() => []), turn: 0, actor: 0, starter: 0, drawn: false, phase: 'draw', ctx: null, results: [], tut: true, ev: [{ k: 'lead', p: 0, n: 1 }], log: [{ k: 'lead', p: 0, n: 1 }] });
  kind = 'local'; room = null; V = 0; open = true; screen('game'); keep(s);
}
function guide(a) { // hanya langkah yang sedang diajarkan yang boleh, dan kartu yang diambil selalu J waru
  if (a.t === 'pick') { const to = full.ctx.to, from = full.hands.findIndex(h => h.includes('JS')), i = full.hands[from].indexOf('JS'); [full.hands[from][i], full.hands[to][a.i]] = [full.hands[to][a.i], full.hands[from][i]]; }
  return { stock: 1, discard: a.c === want(full.hands[0]), target: 1, pick: 1, accept: 1, next: 1 }[a.t];
}
function nag() { const e = $('.guru'); sound.play('tap'); if (!e) return; e.classList.remove('goyang'); void e.offsetWidth; e.classList.add('goyang'); }

/* ---------- langkah pemain ---------- */
function act(...as) {
  if (busy) return;
  if (full?.tut && kind === 'local' && !guide(as[0])) return nag();
  if (kind === 'net') { lock(true); const my = epoch; return run((async () => { for (const a of as) { await net.act(a); } })()).finally(() => { if (my === epoch && busy) { lock(false); if (queue.length) drain(); } }); }
  let s = full; const ev = [];
  for (const a of as) { const x = B.apply(s, { ...a, p: s.actor }); if (!x) return; ev.push(...x.ev); s = x; }
  s.v = full.v + 1; s.ev = ev; keep(s);
}
function keep(s) { full = s; if (!s.tut) mem.set('local', s); show(B.view(s, sudut(s))); }
let botT = 0;
function giliran() { // tanpa server: bot melangkah setelah kartu sebelumnya selesai bergerak
  clearTimeout(botT); const s = full, a = kind === 'local' && where === 'game' && s?.actor >= 0 && s.players[s.actor]; if (!a || !a.bot) return;
  botT = setTimeout(() => {
    if (full !== s || kind !== 'local' || where !== 'game') return; if (busy) return giliran();
    const x = BOT.langkah(B.view(s, s.actor), s.actor, a.bot), n = (x && B.apply(s, { ...x, p: s.actor })) || B.pass(s); if (!n) return; delete n.players[s.actor].skip; keep(n);
  }, (450 + Math.random() * 500 + (s.phase === 'peek' ? 500 : 0)) / quick());
}
function local(players) { players = players.map(p => ({ ...p, look: p.look ?? set.looks[p.seat] })); kind = 'local'; room = null; open = false; screen('game'); const s = B.create({ mode: set.mode, sessions: set.sessions, players }); V = orangnya(s); keep(s); }
function resume(s) {
  if (!B.valid(s)) { mem.set('local', null); return home('Permainan tersimpan tidak bisa dibaca. Mulai yang baru.'); }
  kind = 'local'; room = null; full = s; open = false; V = orangnya(s); V = sudut(s); screen('game'); show({ ...B.view(s, V), ev: [] });
}

const DO = {
  tab: d => tab(d.v), mode: d => change({ mode: +d.v }), level: d => change({ level: +d.v }), jml: d => { change({ bots: +d.v }); pose(400); },
  tambahbot: () => run(net.bot()), buangbot: d => run(net.bot(d.v)),
  ses: d => change({ sessions: Math.min(20, Math.max(1, (room && where === 'lobby' ? room : set).sessions + +d.v)) }),
  rules: () => { $('#d-menu').close(); $('#d-rules').showModal(); }, menu: () => { knob(); $('#menuquit').hidden = where !== 'game'; $('#d-menu').showModal(); }, info: () => $('#d-info').showModal(), close: (d, b) => b.closest('dialog').close(),
  mkroom: () => enter(n => n.create(set.me, set.rupa)), resume: () => { const s = mem.get('local'); if (s) resume(s); },
  start: (d, b) => press(b, 'Memulai', net.start()),
  leave: () => { net.leave(); mem.set('room', null); home(); mark(''); },
  share: () => (navigator.share && window.SELOGO_SERVER ? navigator.share({ title: 'SELOGO', text: invite() }).catch(e => { if (e?.name !== 'AbortError') copy(invite()); }) : copy(invite())),
  qr: () => { $('#qrisi').innerHTML = BK.qr.svg(address()); $('#qralamat').textContent = address(); $('#d-qr').showModal(); },
  face: () => palette(where === 'lobby' ? 'room' : 'me'), swap: d => palette(+d.v), muka: d => wear(+d.v),
  acak: () => { const rest = art.FOLK.map((_, k) => k).filter(k => k !== chosen() && !owner(k)); wear(rest[Math.floor(Math.random() * rest.length)]); },
  practice: async (d, b) => { await ready(b.closest('.result') ? null : b); practice(); }, uninvite: () => { mark(''); home(); },
  mute: () => { set.bisu = !set.bisu; save(); voice(); if (!set.bisu) sound.play('turn'); }, chat: () => chat($('#celoteh').hidden),
  say: d => { chat(false); if (performance.now() - said < 1300) return; said = performance.now(); talk(V, WORDS[d.v][0]); sound.play('omong'); net.say(+d.v).catch(() => {}); },
  poke: () => { poked = performance.now(); waitBar(); sound.play('colek'); net.poke(G.players[G.actor].id).catch(() => {}); }, pass: () => run(net.pass()),
  install: async () => { const p = asked; asked = null; $('#pasang').hidden = true; await p?.prompt(); },
  reveal: () => { open = true; sound.play('flip'); draw(); },
  stock: () => act({ t: 'stock' }), open: () => act({ t: 'open' }),
  pick: d => { // ketuk sekali memilih, ketuk lagi langsung menjalankan
    const v = G.phase === 'pick' ? +d.v : d.v, t = performance.now(); if (busy) return;
    if (sel === v) { if (t - pickAt < 230) return; const go = { discard: 'drop', two: 'take', ace: 'acedrop' }[G.phase]; if (go) return DO[go](); sel = null; } else sel = v;
    pickAt = t; sound.play('pick'); draw();
  },
  drop: () => sel && act({ t: 'discard', c: sel }), acedrop: () => sel && act({ t: 'drop', c: sel }), take: () => sel && act({ t: 'take', c: sel }),
  skip: () => act({ t: 'skip' }), target: d => act({ t: 'target', to: +d.v }), blind: d => { sound.play('flip'); act({ t: 'pick', i: +d.v }); },
  accept: () => (G.phase === 'pick' ? act({ t: 'pick', i: sel }, { t: 'accept' }) : act({ t: 'accept' })), ignore: () => act({ t: 'ignore' }),
  next: () => act({ t: 'next' }),
  again: (d, b) => (kind === 'net' ? press(b, 'Memulai', net.start()) : local(full.players)),
  tohome: () => (kind === 'net' ? run(net.end()) : home()),
  quit: () => {
    $('#d-menu').close();
    const over = G?.phase === 'over';
    $('#quitmsg').textContent = G?.tut ? 'Latihan akan berhenti. Kamu bisa mengulanginya kapan saja dari menu.' : kind === 'local' ? 'Permainan ini tersimpan dan bisa dilanjutkan dari menu.' : over || where !== 'game' || !G.players.some((p, i) => i !== V && !p.bot) ? 'Kamu akan meninggalkan ruang ini.' : G.players.length > 2 ? 'Pemain lain tetap melanjutkan permainan tanpa kamu.' : 'Tinggal berdua, jadi permainan akan berhenti.';
    $('#quitacts').innerHTML = kind === 'local' ? '<button class="btn" data-do="doquit">Ke menu</button><button class="btn alt" data-do="close">Batal</button>'
      : `<button class="btn" data-do="doquit">Keluar ruang</button>${where === 'game' && room.host === room.me ? `<button class="btn alt" data-do="stop">${over ? 'Kembali ke ruang' : 'Hentikan untuk semua'}</button>` : ''}<button class="btn alt" data-do="close">Batal</button>`;
    $('#d-quit').showModal();
  },
  doquit: () => { $('#d-quit').close(); if (kind === 'net') DO.leave(); else home(); },
  stop: () => { $('#d-quit').close(); run(net.end()); },
};
// Tombol yang digambar ulang tepat saat sedang ditekan mouse: ketukannya tetap dihitung.
{
  let press = null; const key = b => b.dataset.do + '|' + b.dataset.v;
  addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-do]'); press = b && e.pointerType === 'mouse' && !e.button ? { b, k: key(b) } : null; }, true);
  addEventListener('pointerup', e => { const p = press, u = e.target.closest?.('[data-do]'); press = null; if (p && !p.b.isConnected && u && !u.disabled && key(u) === p.k) u.click(); }, true);
}
let ate = -1e5, pickAt = -1e5, said = -1e5, asked = null; // waktu terakhir; mulai jauh di masa lalu supaya tidak mengganggu saat halaman baru dibuka
function copy(t) { // clipboard modern hanya ada di alamat aman (https), jadi sediakan cara lama
  const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* ditolak browser */ } a.remove(); return ok; };
  (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => true, old).then(ok => toast(ok ? 'Undangan disalin. Tempel di grup WhatsApp.' : t, ok ? 3200 : 9000));
}
const voice = () => { const b = $('#b-suara'); b.innerHTML = ico(set.bisu ? 'i-bisu' : 'i-suara'); b.classList.toggle('mati', set.bisu); b.setAttribute('aria-label', set.bisu ? 'Nyalakan suara' : 'Matikan suara'); sound.volume(set.bisu ? 0 : set.vol, set.bisu ? 0 : set.mus); };
// Layar HP tidak padam selama di ruang atau di meja.
let lamp = null;
async function awake(on) { if ((document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('screen-wake-lock') === false) return; try { if (!on) { const l = lamp; lamp = null; await l?.release(); } else if (!lamp && !document.hidden) { lamp = await navigator.wakeLock?.request('screen'); lamp?.addEventListener('release', () => { lamp = null; }); } } catch { /* tidak didukung atau ditolak */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && where !== 'home') awake(true); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  if (performance.now() - ate < 80) return;
  // Ketukan kedua yang terlalu cepat tidak boleh menekan tombol baru, apalagi membuka kartu pemain berikutnya.
  if (b.closest('.play') && performance.now() - fresh < 320) return;
  if (!b.closest('#celoteh') && b.dataset.do !== 'chat') chat(false);
  if (!['pick', 'blind', 'reveal', 'stock', 'open', 'drop', 'muka', 'acak', 'say', 'poke', 'mute'].includes(b.dataset.do)) sound.play('tap');
  DO[b.dataset.do]?.(b.dataset, b);
});
// Pintasan papan ketik untuk laptop.
addEventListener('keydown', e => {
  if (where !== 'game' || !G || busy || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('dialog[open]') || e.target.matches?.('input')) return;
  const k = e.key.toLowerCase(), hit = q => { const b = $(q); if (!b || b.disabled) return; e.preventDefault(); b.click(); }, nth = q => { const b = all(q)[+k - 1]; if (b && !b.disabled) { e.preventDefault(); b.focus(); b.click(); } }; // fokus ikut pindah, supaya Enter berikutnya mengenai kartu ini
  if (k === 'escape') { if (!$('#celoteh').hidden) chat(false); else if (sel != null && !busy) { sel = null; draw(); } return; }
  if (/^[1-9]$/.test(k)) return nth(G.phase === 'target' ? '.tunjuk' : $('.skill') ? '.skill button.slot' : '#me button.slot');
  if (k === 't') hit('#me [data-do=stock]'); if (k === 'b') hit('#me [data-do=open]'); if (k === 'l') hit('[data-do=skip]'); if (k === 'a') hit('.skill [data-do=accept]'); if (k === 'i') hit('.skill [data-do=ignore]');
  if (k === 'enter' && (!document.activeElement?.closest('button') || document.activeElement.closest('button.slot.sel'))) hit(!$('#result').hidden ? '#result .btn.big' : '.skill [data-do=take], .skill [data-do=acedrop], #me [data-do=drop], #me [data-do=reveal]');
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
for (const k of ['pointerdown', 'keydown']) addEventListener(k, e => {
  keys = k === 'keydown'; sound.wake();
  if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button')) e.preventDefault(); // tombol ditahan = satu langkah
}, true);
const loud = () => { set.vol = +$('#vol').value; set.mus = +$('#mus').value; set.bisu = false; save(); voice(); };
$('#vol').addEventListener('input', loud); $('#mus').addEventListener('input', loud);
$('#vol').addEventListener('change', () => sound.play('turn'));
const hush = () => { root.classList.toggle('tenang', calm()); D3?.calm(calm()); };
$('#calm').addEventListener('change', e => { set.calm = e.target.checked; save(); hush(); }); still.addEventListener?.('change', hush);
$('#flat').addEventListener('change', e => flat(e.target.checked));
$('#bantu').addEventListener('change', e => { set.bantu = e.target.checked; save(); if (where === 'game' && !busy) draw(); });
$('#cepat').addEventListener('change', e => { set.cepat = e.target.checked; save(); D3?.rush(quick()); });
if (document.fullscreenEnabled) { $('#l-penuh').hidden = false; $('#penuh').addEventListener('change', e => (e.target.checked ? root.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => { e.target.checked = !!document.fullscreenElement; })); document.addEventListener('fullscreenchange', () => { $('#penuh').checked = !!document.fullscreenElement; }); }
// Saat mengetik, dunia 3D bergerak lebih jarang supaya papan ketik HP tetap ringan.
for (const k of ['focusin', 'focusout']) addEventListener(k, e => { if (e.target.matches?.('input:not([type=range],[type=checkbox])')) D3?.slack(k === 'focusin' ? 200 : 40); });
for (const d of all('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });
let turning = 0; addEventListener('resize', () => { clearTimeout(turning); turning = setTimeout(() => { if (!deep()) return; D3.size(); sizes = null; if (!busy) pose(0); place(); }, 120); });

const neterr = t => { $('#neterr').textContent = t || ''; $('#neterr').hidden = !t; };
async function enter(fn) {
  set.me = $('#myname').value.trim().slice(0, 14); save(); neterr('');
  if (!set.me) { neterr('Isi namamu dulu.'); return $('#myname').focus(); }
  const bs = ['#mk', '#jo', '#ikut'].map(q => $(q)), main = guest ? $('#ikut') : $('#mk'), t = main.textContent; for (const b of bs) b.disabled = true; const slow = setTimeout(() => { main.textContent = 'Menghubungi ruang'; }, 350);
  try { await fn(await getNet()); invited(''); } catch (e) { neterr(e?.say || 'Gagal masuk ruang. Coba lagi.'); }
  clearTimeout(slow); main.textContent = t; for (const b of bs) b.disabled = false;
}
// Tanpa mengandalkan pengiriman formulir: di dalam bingkai tersandbox, browser memblokirnya.
DO.join = () => {
  const c = $('#code').value.toUpperCase().replace(/[^A-Z]/g, '');
  if (c.length !== 4) { neterr('Kode ruang terdiri dari 4 huruf.'); return $('#code').focus(); }
  enter(n => n.join(c, set.me, set.rupa));
};
DO.golocal = async (d, b) => {
  const ps = set.names.map((n, seat) => ({ id: 'k' + seat, name: n.trim(), seat })).filter(p => p.name), ada = ps.map(p => p.name.toLowerCase()), kurang = ps.length < (set.isi ? 1 : 2);
  $('#locerr').hidden = !kurang; $('#locerr').textContent = set.isi ? 'Isi minimal 1 nama pemain.' : 'Isi minimal 2 nama pemain, atau isi kursi kosong dengan bot.'; if (kurang) return;
  if (set.isi) for (let seat = 0; seat < 4; seat++) if (!ps.some(p => p.seat === seat)) { const n = BOT.NAMA[set.looks[seat]]; ps.push({ id: 'b' + seat, name: ada.includes(n.toLowerCase()) ? n + ' Bot' : n, seat, bot: set.level }); }
  await ready(b); local(ps);
};
DO.lawanbot = async (d, b) => {
  set.me = $('#namaku').value.trim().slice(0, 14); save(); const at = B.seats(set.bots + 1), lawan = musuh().slice(0, set.bots); await ready(b);
  local([{ id: 'aku', name: set.me || 'Kamu', seat: at[0], look: set.rupa }, ...lawan.map((look, i) => ({ id: 'b' + i, name: BOT.NAMA[look], seat: at[i + 1], look, bot: set.level }))]);
};
// Teks undangan yang ditempel utuh: ambil kodenya saja.
$('#code').addEventListener('paste', e => { const m = /ruang[-: ]+([a-z]{4})\b/i.exec(e.clipboardData?.getData('text') || ''); if (m) { e.preventDefault(); $('#code').value = m[1].toUpperCase(); } });
// Enter, atau tombol Selesai di papan ketik HP: pindah ke langkah berikutnya, tidak tiba-tiba memulai.
for (const id of ['#p-net', '#p-bot', '#p-local']) {
  $(id).addEventListener('submit', e => e.preventDefault());
  $(id).addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('input') || e.isComposing) return;
    e.preventDefault(); const at = e.target.id, k = /^nm(\d)$/.exec(at);
    if (at === 'namaku') $('#lawanbot').focus(); else if (k) (k[1] < 3 ? $('#nm' + (+k[1] + 1)) : $('#golocal')).focus();
    else if (guest) $('#ikut').click(); else if (at === 'code' || $('#code').value.trim().length === 4) $('#jo').click(); else $('#mk').focus();
  });
}
for (const [q, o] of [['#myname', '#namaku'], ['#namaku', '#myname']]) $(q).addEventListener('input', e => { set.me = $(o).value = e.target.value; save(); });
$('#isibot').addEventListener('change', e => { set.isi = e.target.checked; save(); pilihan(); pose(400); });

/* ---------- mulai ---------- */
try { history.scrollRestoration = 'manual'; } catch { /* tidak didukung */ }
$('#logo').innerHTML = art.logo(); $('#brand').innerHTML = art.logo().replace(/id="l([gk])"/g, 'id="atas-$1"').replace(/#l([gk])/g, '#atas-$1');
$('#names').innerHTML = SISI.map((s, i) => `<div class="nama"><button type="button" class="ganti" data-do="swap" data-v="${i}" aria-label="Pilih avatar sisi ${s}"></button><input id="nm${i}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="${i < 3 ? 'next' : 'done'}" aria-label="Pemain sisi ${s}" placeholder="Sisi ${s}, kosong"></div>`).join('');
crew(); set.names.forEach((n, i) => { const e = $('#nm' + i); e.value = n; e.addEventListener('input', () => { set.names[i] = e.value; save(); pose(300); }); });
if (!window.SELOGO_SERVER) $('#nethint').textContent = 'Tiap pemain memakai HP atau laptop sendiri. Teman perlu akun Claude dan diundang ke halaman ini sebagai Editor.';
$('#myname').value = $('#namaku').value = set.me; pilihan(); voice(); root.classList.toggle('tenang', calm());
$('#r2').innerHTML = card('2S'); $('#r3').innerHTML = card('3H'); $('#rA').innerHTML = card('AC') + card('AD');
$('#ex').innerHTML = [['2S', '+2'], ['4S', '+4'], ['3D', '−3'], ['5H', '−5']].map(([c, v]) => `<span class="slot">${card(c)}<em class="${v[0] === '+' ? '' : 'neg'}">${v}</em></span>`).join(''); $('#exsum').textContent = '2 + 4 − 3 − 5 = −2';

const linked = () => { const m = /^#ruang-([A-Za-z]{4})$/.exec(location.hash); return m && m[1].toUpperCase(); };
function boot(d) {
  const inv = linked(), last = mem.get('room');
  if (inv) invited(inv);
  home();
  const c = last && Date.now() - last.at < 3 * 3600e3 && (!inv || inv === last.code) && last.code;
  if (d?.g?.players) resume(d.g);
  else if (c) getNet().then(n => n.back(c)).catch(e => { if (e?.gone) { mem.set('room', null); if (!inv || /tidak ditemukan/.test(e.say || '')) mark(''); } else if (e?.say && !e.gone) toast(e.say); });
  // Simpanan luring dibuat paling akhir, supaya tidak berebut jaringan dengan halaman yang sedang dibuka.
  // Tanpa server sendiri: cek sejak awal apakah mode online tersedia, supaya tidak baru ketahuan setelah tombol ditekan.
  if (!window.SELOGO_SERVER) getNet().catch(e => { $('#nethint').textContent = e.say; $('#nethint').classList.add('tutup'); if (!guest && where === 'home' && set.tab === 'net') tab('bot'); });
  requestAnimationFrame(() => setTimeout(async () => { await build(); if (window.SELOGO_SERVER && 'serviceWorker' in navigator) setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 1500); }, 60));
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); asked = e; $('#pasang').hidden = false; });
addEventListener('hashchange', () => { if (linked() && where === 'home') { invited(linked()); pose(300); } });
const hot = window.claude?.hot;
hot?.snapshot?.(() => (kind === 'local' && full ? { g: full } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
