// Tampilan Ultimate dan Oyen Mengamuk: energi, bola di meja, perebutannya, jendela Putar Balik Waktu, meteran marah, bisikan, dan bantuannya.
// Aturannya ada di ultimate.js dan oyen.js. Di sini hanya digambar; dunia 3D-nya di bola.js dan ngamuk.js, dan semuanya tetap jalan tanpa itu.
(function (root) {
  'use strict';
  const BK = root.BK, B = root.Selogo, { art, sound } = BK, { tr } = BK.bahasa, U = B.ULTI, O = B.OYEN, T = B.TEMPO;
  const $ = (q, r = document) => r.querySelector(q), all = (q, r = document) => [...r.querySelectorAll(q)], bola = art.bola;
  const el = (kelas, isi = '') => { const e = document.createElement('div'); e.className = kelas; e.innerHTML = isi; return e; };

  /* ---------- kalimat Oyen. Variasinya dipilih engine, jadi tetap sama kalau halaman dibuka ulang ---------- */
  const PUNYA = [n => tr`Psst... ${n} punya As. Jangan bilang siapa-siapa, meong.`, n => tr`As ada di tangan ${n}. Kamu nggak dengar ini dariku, meong.`, n => tr`Sini, deketan. ${n} lagi megang As. Mukamu biasa aja, meong.`, n => tr`Aku habis lewat belakang mereka. ${n} punya As, meong.`];
  const KOSONG = [() => tr`Psst... nggak ada yang pegang As. Aku udah cek, meong.`, () => tr`Udah kuintip semua. Nggak ada As. Capek doang, meong.`, () => tr`Lawanmu nggak ada yang punya As. Tenang, meong.`, () => tr`Aku muter satu meja. As-nya nol. Kakiku pegel, meong.`];
  const rasa = s => { const y = s?.oyen; return !y ? 0 : y.rage >= O.PENUH ? 4 : y.rage >= 70 ? 3 : y.rage >= 45 ? 2 : y.rage >= 20 ? 1 : 0; }; // muka Oyen menurut marahnya

  /* ---------- bantuan ---------- */
  const tabel = L => `<ul class="angka">${L.map(([t, n]) => `<li><span>${t}</span><b class="${n < 0 ? 'neg' : ''}">${n > 0 ? '+' : '−'}${Math.abs(n)}</b></li>`).join('')}</ul>`;
  const kejadian = L => `<ul class="kejadian">${L.map(k => `<li>${art.amuk(k, 54)}<div><h4>${tr(O.NAMA[k])}</h4><p>${tr(O.TEKS[k])}</p></div></li>`).join('')}</ul>`;
  const BANTU = {
    ulti: () => `<div class="row"><h2>${tr`Ultimate`}</h2><button class="btn alt" data-do="close">${tr`Tutup`}</button></div>
      <p class="lead">${tr`Kumpulkan 150 energi, ambil satu bola dari meja, lalu pakai.`}</p>
      <div class="langkahulti" aria-hidden="true"><span class="daya contoh" style="--e:.6"><i></i>${art.petir(20)}<b>90</b></span><u></u><span class="daya contoh penuh" style="--e:1"><i></i>${art.petir(20)}<b>150</b></span><u></u>${bola('takdir', 50)}${bola('minta', 58)}${bola('mata', 50)}</div>
      <ul class="kejadian">${U.JENIS.map(j => `<li>${bola(j, 58)}<div><h4>${tr(U.BANK[j].nama)}${U.BANK[j].langka ? `<small>${tr`Legendary`}</small>` : ''}</h4><p>${tr(U.BANK[j].teks)}</p></div></li>`).join('')}</ul>
      <h3>${tr`Cara dapat energi`}</h3>${tabel([[tr`Menyelesaikan giliran`, U.DAPAT.giliran], [tr`Mengambil kartu dengan skill 2`, U.DAPAT.dua], [tr`Mengambil kartu dengan skill 3`, U.DAPAT.tiga], [tr`Mengambil kartu dengan 2 As`, U.DAPAT.as], [tr`Kartumu diambil lawan`, U.DAPAT.korban], [tr`Kartu 4 menahan serangan`, U.DAPAT.tangkis]])}
      <ul class="catatan"><li>${tr`Bolanya sebanyak pemain, diundi tiap ronde. Satu orang memegang paling banyak satu.`}</li><li>${tr`Dua orang penuh bersamaan: rebutan. Yang paling cepat memilih dapat duluan.`}</li><li>${tr`Setelah dipakai, energimu kembali ke 0.`}</li><li>${tr`Energimu dicuri sampai di bawah 150: bolanya kembali ke meja.`}</li></ul>`,
    chaos: () => `<div class="row"><h2>${tr`Full Chaos`}</h2><button class="btn alt" data-do="close">${tr`Tutup`}</button></div>
      <p class="lead">${tr`Oyen mengamuk begitu marahnya 100. Full Chaos menentukan separah apa.`}</p>
      <div class="duaoyen"><section><header>${art.oyen(2, 76)}<h3>${tr`Full Chaos mati`}</h3><p>${tr`Kartu di tangan dan energi tidak disentuh.`}</p></header>${kejadian(O.BIASA)}</section>
      <section class="parah"><header>${art.oyen(4, 84)}<h3>${tr`Full Chaos nyala`}</h3><p>${tr`Tujuh kejadian tadi, ditambah empat yang mengacak kartu di tangan dan energi.`}</p></header>${kejadian(O.KHUSUS)}</section></div>
      <h3>${tr`Yang mengubah marahnya Oyen`}</h3>${tabel([[tr`Oyen diusili`, O.NAIK.usil], [tr`Piano jatuh`, O.BARANG[7]], [tr`Petasan`, O.BARANG[0]], [tr`Klakson`, O.BARANG[1]], [tr`Barang jahil lain`, O.LAIN], [tr`Ultimate dipakai`, O.NAIK.ulti], [tr`Skill dadu dipakai`, O.NAIK.dadu], [tr`Skill kartu dipakai`, O.NAIK.remi], [tr`Oyen dielus`, O.NAIK.elus]])}
      <ul class="catatan"><li>${tr`Oyen menunggu giliran yang berjalan selesai, baru mengamuk.`}</li><li>${tr`Setelah mengamuk ia tidur 15 detik. Selama itu marahnya tidak bertambah.`}</li><li>${tr`Oyen Pilih Kasih hanya keluar kalau Ultimate menyala.`}</li></ul>`,
  };

  /* o: { G(), V(), room(), nm, sebut, look, av, card, slot, dan, esc, tops, pemilik, calm, deep, D3(), seat(p), kini(), rest, laju, letak(p), kirim(aksi), sorot(id), mine(), nonton(), gantian(), buzz, banner, kbd(huruf), toast, sel(), boleh() } */
  function panggung(o) {
    const id = p => o.G().players[p]?.id, di = i => o.G().players.findIndex(q => q.id === i), tengah = r => [r.x + r.width / 2, r.y + r.height / 2], rebut = s => s?.phase === 'rebut', menang = s => s?.phase === 'menang', kini = () => o.kini();
    const wadah = $('#panggung'), keadaan = $('#keadaan');

    /* ---------- energi ---------- */
    const daya = p => { const s = o.G(); if (!s.ult || s.actor < 0) return ''; const e = U.energi(s, p), b = U.simpan(s, p), penuh = e >= U.PENUH; return `<span class="daya ${penuh ? 'penuh' : ''}" data-e="${p}" style="--e:${(e / U.PENUH).toFixed(3)}" role="img" aria-label="${b ? tr`Energi ${e}, memegang ${tr(U.BANK[b.j].nama)}` : tr`Energi ${e} dari 150`}"><i></i>${art.petir(16)}<b>${e}</b>${b ? bola(b.j, 30) : ''}</span>`; };
    function dayaku() { // punyaku lebih besar, dan menjadi tombol begitu bisa dipakai
      const s = o.G(), p = o.V(); if (!s.ult || s.actor < 0 || s.tut) return ''; const e = U.energi(s, p), b = U.simpan(s, p), penuh = e >= U.PENUH, aku = o.boleh(); let isi = '';
      if (b) { const n = tr(U.BANK[b.j].nama), pakai = aku && o.mine() && U.bisaAktif(s, p); isi = pakai ? `<button class="ultiku siap ${U.BANK[b.j].langka ? 'langka' : ''}" data-do="ulti" data-f="ulti">${bola(b.j, 46)}<span><small>${tr('Pakai|ultimate')}</small>${n}</span>${o.kbd('U')}</button>` : `<button class="ultiku ${U.BANK[b.j].langka ? 'langka' : ''}" data-do="lihatulti" data-v="${b.j}">${bola(b.j, 40)}<span>${n}<small>${b.j === 'putar' ? tr`Dipakai saat lawan menang` : b.j === 'takdir' && !s.stock.length ? tr`Tumpukan tertutup habis` : tr`Dipakai sebelum mengambil kartu`}</small></span></button>`; }
      else if (penuh && aku) { const nanti = s.ult.minta.includes(id(p)); isi = nanti ? `<span class="ultiku nanti">${art.petir(26)}<span>${tr`Menunggu langkah ini selesai`}</span></span>` : s.ult.bola.length ? `<button class="ultiku siap klaim" data-do="klaim" data-f="klaim" ${U.bisaKlaim(s, p) ? '' : 'disabled'}>${art.petir(34)}<span><small>${tr`Energi penuh`}</small>${tr`Ambil Ultimate`}</span>${o.kbd('U')}</button>` : `<span class="ultiku nanti">${art.petir(26)}<span>${tr`Bola di meja habis`}</span></span>`; }
      return `<div class="dayaku">${isi}<span class="daya besar ${penuh ? 'penuh' : ''}" data-e="${p}" style="--e:${(e / U.PENUH).toFixed(3)}" role="img" aria-label="${tr`Energi ${e} dari 150`}"><i></i>${art.petir(20)}<b>${e}<small>/150</small></b></span></div>`;
    }
    function selisih(a, s) { // energi berubah: bilahnya bergeser dari nilai lama dan angkanya muncul sebentar
      if (!a?.ult || !s.ult || a.gid !== s.gid || a.session !== s.session) return; let penuh = false, naikku = 0;
      s.players.forEach((q, p) => {
        const e0 = a.ult.energi[q.id] || 0, e1 = s.ult.energi[q.id] || 0, d = e1 - e0; if (!d) return; if (p === o.V()) naikku = d; if (e1 >= U.PENUH && e0 < U.PENUH) penuh = penuh || p === o.V() ? 2 : 1;
        for (const x of all(`#game .daya[data-e="${p}"]`)) { if (o.calm()) continue; x.firstElementChild.animate([{ transform: `scaleX(${e0 / U.PENUH})` }, { transform: `scaleX(${e1 / U.PENUH})` }], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' }); if (e1 >= U.PENUH && e0 < U.PENUH) x.animate([{ scale: 1 }, { scale: 1.34, offset: .3 }, { scale: .94, offset: .6 }, { scale: 1 }], { duration: 620 }); if (d > 0) { const n = el('plus', `+${d}`); x.append(n); setTimeout(() => n.remove(), 1300); } }
      });
      if (penuh) { sound.play('energipenuh'); if (penuh === 2) o.buzz([30, 40, 80]); } else if (naikku > 0) sound.play('energi');
    }
    function alir(q, p, n) { // kilat kecil terbang dari korban ke pencurinya
      if (o.calm() || !n) return; const a = tengah(o.letak(q)), b = tengah(o.letak(p)), banyak = Math.min(7, 2 + Math.round(n / 20));
      for (let i = 0; i < banyak; i++) { const e = el('barang kilat', art.petir(30)), sx = (i - banyak / 2) * 9, naik = 46 + i * 9; document.body.append(e); e.animate(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return { transform: `translate(${a[0] + (b[0] - a[0]) * t + sx * (1 - t)}px,${a[1] + (b[1] - a[1]) * t - naik * 4 * t * (1 - t)}px) translate(-50%,-50%) scale(${.5 + t * .7}) rotate(${t * 200 * (i % 2 ? 1 : -1)}deg)`, opacity: t > .92 ? 0 : 1 }; }), { duration: 560, delay: i * 70, fill: 'both', easing: 'ease-in' }).finished.catch(() => {}).then(() => e.remove()); }
    }

    /* ---------- tepi kiri meja: Oyen, efek yang sedang jalan, dan bola yang tersisa ---------- */
    let kunciMeja = '', bangunT = 0;
    function meja() {
      const s = o.G(), ada = !!s && s.actor >= 0 && !s.tut && !o.sembunyi(); keadaan.hidden = !ada; if (!ada) { kunciMeja = ''; return; }
      const y = s.oyen, tidur = !!y && kini() < y.tidur, r = y?.rage || 0, k = tidur ? 5 : rasa(s), E = Object.entries(y?.efek || {}), bisik = y?.pesan, L = s.ult?.bola || []; clearTimeout(bangunT); if (tidur) bangunT = setTimeout(meja, Math.max(200, y.tidur - kini() + 60)); // bangun sendiri begitu waktunya habis
      const kunci = [r, k, E.join(), bisik && s.gid + s.session + bisik.v + bisik.as, L.map(b => b.id), s.session, BK.bahasa.kini, !!s.ult].join('|'); if (kunci !== kunciMeja) {
        const lama = +keadaan.dataset.r || 0; kunciMeja = kunci; keadaan.dataset.r = r;
        keadaan.innerHTML = `${y ? `<button class="oyenku r${k}" data-do="oyenmu" style="--r:${r / 100}" aria-label="${tidur ? tr`Oyen sedang tidur` : tr`Oyen, marahnya ${r} dari 100`}"><span>${art.oyen(k, 48)}</span><b>${tidur ? 'Zzz' : r}</b></button>` : ''}
          <span class="efeknya">${E.map(([n, c]) => `<button class="efekmeja" data-do="lihatamuk" data-v="${n}" aria-label="${tr`${tr(O.NAMA[n])}, sisa ${c} giliran`}">${art.amuk(n, 34)}<b>${c}</b></button>`).join('')}</span>
          ${bisik ? `<button class="efekmeja bisikan" data-do="bisikan" aria-label="${tr`Baca lagi bisikan Oyen`}">${art.amuk('bisik', 34)}</button>` : ''}
          ${s.ult ? `<button class="sisabola" data-n="${L.length}" data-do="bantu" data-v="ulti" aria-label="${L.length ? tr`Ultimate di meja: ${L.map(b => tr(U.BANK[b.j].nama)).join(', ')}` : tr`Bola di meja habis`}">${L.length ? L.map(b => bola(b.j, 26)).join('') : '<i>0</i>'}</button>` : ''}`;
        const w = $('.oyenku', keadaan); if (w && r !== lama && !o.calm()) w.animate(r > lama ? [0, -7, 7, -5, 4, 0].map(x => ({ transform: `translateX(${x}px) scale(${x ? 1.08 : 1})` })) : [{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: r > lama ? 380 : 420 });
      }
      const D = o.deep() && o.D3(); D?.oyen?.rasa(k);
    }
    function sentuhan(a, s) { // ada yang mengusili atau mengelus Oyen
      const x = s.oyen?.akhir, n = s.oyen?.n || 0; if (!x || a?.gid !== s.gid || a.session !== s.session || n === (a.oyen?.n || 0)) return; const p = di(x.id), D = o.deep() && o.D3(); sound.play(x.k === 'usil' ? 'oyenkesal' : 'oyensenang'); D?.oyen?.sentuh(x.k); if (p < 0) return; const aku = p === o.V() && o.akuDisebut();
      o.toast(x.k === 'usil' ? (aku ? tr`Kamu mengusili Oyen` : tr`${o.nmPolos(p)} mengusili Oyen`) : aku ? tr`Kamu mengelus Oyen` : tr`${o.nmPolos(p)} mengelus Oyen`, 1700);
    }
    function hampir(a, s) { const r = s.oyen?.rage || 0, r0 = a?.gid === s.gid && a.session === s.session ? a.oyen?.rage || 0 : 0; if (r >= O.PENUH && r0 < O.PENUH) { sound.play('oyenpenuh'); o.buzz([80, 50, 80]); o.toast(tr`Oyen siap mengamuk. Tunggu giliran ini selesai.`, 2600); } else if (r >= 80 && r0 < 80) sound.play('oyengeram'); }

    /* ---------- bola di panggung: awal ronde, memilih, dan berebut ---------- */
    const label = (b, tombol) => { const u = U.BANK[b.j], isi = `${o.deep() ? '' : bola(b.j, 96)}<b>${tr(u.nama)}</b>`; return tombol ? `<button class="bolaku j-${b.j} ${u.langka ? 'langka' : ''}" data-bola="${b.id}" aria-label="${tr(u.nama)}">${isi}</button>` : `<div class="bolaku j-${b.j} ${u.langka ? 'langka' : ''}" data-bola="${b.id}">${isi}</div>`; };
    function letakBola() { // tiap bingkai: tulisannya menempel pada bola 3D-nya
      const D = o.deep() && o.D3(); if (!D?.bola || wadah.hidden) return; const P = D.bola.titik(); for (const e of all('.bolaku', wadah)) { const p = P[e.dataset.bola]; e.style.cssText = p ? `left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;width:${(p.r * 2.3).toFixed(1)}px;height:${(p.r * 2.3).toFixed(1)}px` : 'visibility:hidden'; }
    }
    async function ungkap(L, lanjut) { // bola ronde ini muncul satu per satu di tengah meja
      const D = o.deep() && o.D3(); tutup(); wadah.className = `panggung ungkap ${D ? 'ruang' : 'datar'}`; wadah.innerHTML = `<p class="aba">${tr`Ultimate ronde ini`}</p><div class="bolaan">${L.map(b => label(b)).join('')}</div>`; wadah.hidden = false; document.documentElement.classList.add('dipanggung'); const E = all('.bolaku', wadah); for (const e of E) e.classList.add('belum');
      try {
        if (D?.bola) await D.bola.buka(L.map(b => b), { diam: true }); await o.rest(D ? 420 : 200);
        for (let i = 0; i < L.length; i++) { if (!lanjut()) return; const langka = U.BANK[L[i].j].langka; D?.bola?.muncul(L[i].id); sound.play(langka ? 'bolalangka' : 'bolamuncul', i); E[i].classList.remove('belum'); if (langka) o.buzz(40); await o.rest(620); }
        await o.rest(1000); if (!lanjut()) return; sound.play('bolasimpan'); D?.bola?.tutup(); wadah.classList.add('pergi'); await o.rest(330);
      } finally { tutup(true); }
    }
    let kunciP = '', sorotan = '', oleh = -1, tahapLalu = '', dikirim = '', hitungT = 0, terpilih = '';
    const pemilih = s => (o.gantian() ? s.actor : o.V()), bisaAmbil = s => { const x = s.ctx, p = pemilih(s), q = s.players[p]; return !!q && !q.bot && !o.nonton() && x.ikut.includes(q.id) && !x.dapat[q.id]; }, langsung = s => s.ctx.rebut && !o.gantian(); // langsung: sekali ketuk langsung mengambil, karena sedang berebut
    function tutup(paksa) { if (wadah.hidden && !paksa) return; wadah.hidden = true; wadah.innerHTML = ''; wadah.className = 'panggung'; kunciP = tahapLalu = sorotan = dikirim = terpilih = ''; oleh = -1; document.documentElement.classList.remove('dipanggung'); }
    function gambar() { // dipanggil tiap kali meja digambar
      const s = o.G(); meja(); if (!s || !(rebut(s) || menang(s)) || o.sembunyi()) { if (!wadah.classList.contains('ungkap')) { if (kunciP) { const D = o.deep() && o.D3(); if (D?.bola?.nyala) D.bola.tutup(); } tutup(); } return; }
      const x = s.ctx, D = o.deep() && o.D3(), k = [s.gid, s.session, s.phase, x.ke, x.siap, rebut(s) && o.gantian() ? s.actor : '', BK.bahasa.kini, !!D].join(); document.documentElement.classList.toggle('dipanggung', rebut(s));
      if (k !== kunciP) {
        kunciP = k; tahapLalu = ''; sorotan = ''; dikirim = ''; terpilih = ''; oleh = -1; wadah.className = `panggung ${menang(s) ? 'jendela' : 'pilih'} ${D ? 'ruang' : 'datar'}`;
        if (menang(s)) { const h = di(x.hak), aku = h === o.V() && o.akuDisebut() || o.gantian(); wadah.innerHTML = aku && !o.nonton() && !s.players[h].bot ? `<button class="btn big putarku" data-do="putar">${bola('putar', 62)}<span>${tr`Putar Balik Waktu`}${o.gantian() ? `<small>${o.nm(h)}</small>` : ''}</span>${o.kbd('U')}<i class="sisa"></i></button>` : `<p class="putarnya">${bola('putar', 40)}<span>${tr`${o.nm(h)} bisa memutar balik waktu`}</span><i class="sisa"></i></p>`; }
        else if (x.siap === false) { const L = x.ikut.filter(i => !x.dapat[i]).map(di).filter(p => p >= 0); wadah.innerHTML = `<div class="papan serah">${o.av(o.look(s.actor))}<h2>${tr`Serahkan ke ${o.nm(s.actor)}`}</h2><p>${tr`Saatnya memilih Ultimate. Kartu tetap tertutup.`}</p>${L.length > 1 ? `<div class="antrean">${L.map((p, i) => `<span class="${i ? '' : 'kini'}">${o.av(o.look(p))}<b>${o.nm(p)}</b></span>`).join('')}</div>` : ''}<button class="btn big" data-do="siap" data-f="siap">${tr`Siap`}</button></div>`; if (D?.bola?.nyala) D.bola.tutup(); }
        else { wadah.innerHTML = `<p class="aba" role="status"></p><div class="bolaan">${s.ult.bola.map(b => label(b, true)).join('')}</div><div class="bawahan"><div class="ketbola"></div><div class="peserta"></div></div>`; D?.bola?.buka(s.ult.bola); if (!D) sound.play('bolamuncul'); }
        wadah.hidden = false; if (rebut(s) && x.siap !== false) sound.play('panggung');
      }
      if (rebut(s) && x.siap !== false) {
        const ada = new Set(s.ult.bola.map(b => b.id)); for (const e of all('.bolaku:not(.diambil)', wadah)) if (!ada.has(e.dataset.bola)) { e.classList.add('diambil'); setTimeout(() => e.remove(), 420); } if (sorotan && !ada.has(sorotan)) sorotan = terpilih = ''; if (dikirim && !ada.has(dikirim)) dikirim = '';
        const P = $('.peserta', wadah), h = x.rebut ? x.ikut.map(i => { const p = di(i), b = x.dapat[i]; if (p < 0) return ''; const j = b && s.ult.punya[i]?.j; return `<span class="${b ? 'dapat' : ''}">${o.av(o.look(p), b ? 'win' : 'idle')}${j ? bola(j, 28) : ''}<b>${o.sebut(p)}</b></span>`; }).join('') : ''; if (P && P.dataset.h !== h) { P.dataset.h = h; P.innerHTML = h; }
        ket();
      }
      detik();
    }
    function ket() { // keterangan bola yang disorot, dan tombol ambilnya kalau aku pemilihnya
      const s = o.G(), e = $('.ketbola', wadah); if (!e || !rebut(s)) return; const b = s.ult.bola.find(b => b.id === sorotan), bisa = bisaAmbil(s), buka = s.ctx.buka !== null && kini() >= s.ctx.buka, u = b && U.BANK[b.j], h = u ? `<h3>${tr(u.nama)}${u.langka ? `<small>${tr`Legendary`}</small>` : ''}</h3><p>${tr(u.teks)}</p>${bisa && !langsung(s) ? `<button class="btn" data-do="ambilbola" data-v="${b.id}" ${buka ? '' : 'disabled'}>${tr`Ambil bola ini`}</button>` : ''}` : '';
      if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; e.hidden = !h; } for (const x of all('.bolaku', wadah)) x.classList.toggle('disorot', x.dataset.bola === sorotan); o.deep() && o.D3()?.bola?.sorot(sorotan || null);
    }
    function sorot(id, dari = -1) { if (sorotan === id) return; sorotan = id; oleh = dari; sound.play('sorot'); ket(); }
    function sorotDari(i, id) { const s = o.G(); if (rebut(s) && !langsung(s) && s.ult.bola.some(b => b.id === id)) sorot(id, di(i)); } // pemilih lain sedang melihat bola ini
    function ketukBola(id) { // satu orang memilih: ketuk untuk melihat, ketuk lagi untuk mengambil. Berebut: langsung diambil
      const s = o.G(); if (!rebut(s) || !s.ult.bola.some(b => b.id === id)) return; const bisa = bisaAmbil(s), buka = s.ctx.buka !== null && kini() >= s.ctx.buka;
      if (!bisa) return sorot(id); if (langsung(s)) { if (!buka) { sound.play('tap'); $('.aba', wadah)?.animate([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 200 }); return; } if (dikirim) return; dikirim = id; terpilih = id; sorot(id); setTimeout(() => { dikirim = ''; }, 900); return o.kirim({ t: 'ambil', id, ke: s.ctx.ke }); }
      if (sorotan !== id || !buka) { sorot(id); o.sorot(id); return; } ambil(id);
    }
    function ambil(id) { const s = o.G(); if (!rebut(s) || dikirim || !bisaAmbil(s) || s.ctx.buka === null || kini() < s.ctx.buka) return; dikirim = id; setTimeout(() => { dikirim = ''; }, 900); o.kirim({ t: 'ambil', id, ke: s.ctx.ke }); }
    wadah.addEventListener('pointerdown', e => { const b = e.target.closest?.('button[data-bola]'); if (!b || e.button || !rebut(o.G()) || !langsung(o.G())) return; e.preventDefault(); ketukBola(b.dataset.bola); }); // berebut: dihitung sejak jarinya menyentuh, tidak menunggu dilepas
    wadah.addEventListener('click', e => { const b = e.target.closest?.('button[data-bola]'); if (b && (e.detail === 0 || !langsung(o.G()))) ketukBola(b.dataset.bola); });
    function tahap(s) { const x = s.ctx, t = kini(); if (x.buka === null) return ''; const d = x.buka - t; if (langsung(s) && d > 0 && d <= 3000) return String(Math.ceil(d / 1000)); if (d > 0) return 'masuk'; if (langsung(s) && d > -900) return 'rebut'; return 'pilih' + Math.max(0, Math.ceil((x.habis - t) / 1000)); }
    function detik() { // hitung mundur dan sisa waktunya, menurut jam meja
      const s = o.G(); if (wadah.hidden || !s || !s.ctx) return; const x = s.ctx; if (menang(s)) { const e = $('.sisa', wadah), k = x.buka === null ? 1 : Math.max(0, Math.min(1, (x.habis - kini()) / U.JENDELA)); if (e) e.style.setProperty('--k', k.toFixed(3)); return; } if (!rebut(s) || x.siap === false) return;
      const k = tahap(s), e = $('.aba', wadah); if (!e) return; if (k === tahapLalu) { if (!bisaAmbil(s) && !x.rebut && s.players[s.actor].bot && k.startsWith('pilih') && performance.now() > hitungT) { hitungT = performance.now() + 620; const L = s.ult.bola; sorot(L[(L.findIndex(b => b.id === sorotan) + 1) % L.length].id, s.actor); } return; }
      const angka = /^\d$/.test(k), aku = bisaAmbil(s), sisa = k.startsWith('pilih') ? +k.slice(5) : null; const tunggal = s.actor === o.V() && o.akuDisebut() ? tr`Pilih satu Ultimate` : o.gantian() ? tr`${o.nm(s.actor)}, pilih satu Ultimate` : tr`${o.nm(s.actor)} memilih Ultimate`;
      e.className = `aba ${angka || k === 'rebut' ? 'besar' : ''} ${k === 'rebut' ? 'rebut' : ''}`; e.innerHTML = angka ? k : k === 'rebut' ? tr`REBUT!` : k === 'masuk' ? (langsung(s) ? tr`Ultimate Rush!` : tunggal) : `${langsung(s) ? (aku ? tr`Ketuk satu bola` : x.ikut.includes(id(o.V())) ? tr`Kamu sudah dapat` : tr`Mereka sedang berebut`) : tunggal}<b class="jam ${sisa <= 5 ? 'gawat' : ''}" data-s="${sisa}" style="--k:${Math.min(1, sisa / 15)}"></b>`;
      if (angka) { sound.play('hitung', 3 - +k); o.buzz(30); } if (k === 'rebut') { sound.play('rebut'); o.buzz([40, 30, 90]); } else if (sisa !== null && sisa <= 5 && sisa && aku) sound.play('detik', sisa); if (!o.calm() && (angka || k === 'rebut')) e.animate([{ transform: 'scale(2.1)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .35 }, { transform: 'scale(1)', offset: .55 }, { transform: 'scale(1)', opacity: 1 }], { duration: 620, easing: 'ease-out' });
      tahapLalu = k; wadah.classList.toggle('buka', kini() >= x.buka); wadah.classList.toggle('bisa', aku); ket();
    }
    setInterval(() => { if (!wadah.hidden) detik(); }, 60);

    /* ---------- lembar pilihan sesudah diaktifkan, dan Rezeki Oyen ---------- */
    let logo = 'S';
    function lembar(box, acts) {
      const s = o.G(), me = o.V(), pilih = o.sel(), ord = c => 'SHCD'.indexOf(B.suit(c)) * 20 - B.value(c) - B.RANKS.indexOf(B.rank(c)) / 100, urut = L => [...L].sort((a, b) => ord(a) - ord(b));
      if (s.phase === 'umata') { const L = s.players.map((_, p) => p).filter(p => p !== me), top = o.tops(L.flatMap(p => s.hands[p])); return box('mata', tr`Ambil 1 kartu lawan`, `<div class="semuatangan n${L.length}">${L.map(p => `<section>${o.pemilik(p)}<div class="pickrow">${urut(s.hands[p]).map(c => o.slot(c, c, top)).join('')}</div></section>`).join('')}</div>${acts('pilihulti', pilih ? tr`Ambil ${o.say(pilih)}` : tr`Ambil`, !pilih)}`, true, 'ulti'); }
      if (s.phase === 'utakdir') { const top = o.tops(s.stock); return box('takdir', tr`Pilih takdirmu`, `<div class="semuatumpukan">${B.SUITS.map(l => urut(s.stock.filter(c => B.suit(c) === l))).filter(L => L.length).map(L => `<div class="pickrow">${L.map(c => o.slot(c, c, top)).join('')}</div>`).join('')}</div>${acts('pilihulti', pilih ? tr`Ambil ${o.say(pilih)}` : tr`Ambil`, !pilih)}`, true, 'ulti'); }
      if (s.phase === 'uminta') { const H = s.hands[me], L = B.RANKS.map(r => r + logo), top = o.tops(B.SUITS.flatMap(l => B.RANKS.map(r => r + l)).filter(c => !H.includes(c))); return box('minta', tr`Sebutkan 1 kartu`, `<div class="logoan" role="group" aria-label="${tr`Logo`}">${B.SUITS.map(l => `<button data-do="logominta" data-v="${l}" aria-pressed="${l === logo}" aria-label="${o.namaLogo(l)}" style="color:${art.TONE[l]}">${o.ico(l)}</button>`).join('')}</div><div class="pickrow sebut">${L.map(c => (H.includes(c) ? `<span class="slot redup">${o.card(c)}</span>` : o.slot(c, c, top))).join('')}</div>${acts('pilihulti', pilih ? tr`Minta ${o.say(pilih)}` : tr`Minta`, !pilih)}`, true, 'ulti permintaan'); }
      if (s.phase === 'rezeki') { const L = s.ctx.dua, top = o.tops(L); return box('rezeki', tr`Pilih 1 dari 2`, `<div class="pickrow">${L.map(c => o.slot(c, c, top)).join('')}</div>${acts('pilihrezeki', pilih ? tr`Ambil ${o.say(pilih)}` : tr`Ambil`, !pilih)}`); }
      return '';
    }

    /* ---------- tiap kejadian: tulisan, bunyi, dan geraknya. true = sudah ditangani di sini ---------- */
    const seruan = async (kelas, isi, ms) => { for (const e of all('.seruan')) e.remove(); const e = el('seruan ' + kelas, isi); document.body.append(e); if (!o.calm()) e.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.06)', offset: .12 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .88 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.04)' }], { duration: ms, fill: 'forwards' }); setTimeout(() => e.remove(), ms); };
    function pesan(e, ms = 7000) { // hanya untuk yang dibisiki
      for (const x of all('.bisik')) x.remove(); const L = e.as.map(p => o.nmPolos(p)).map(n => `<b>${o.esc(n)}</b>`), x = el('papan bisik', `${art.oyen(0, 62)}<p>${L.length ? PUNYA[e.v % PUNYA.length](o.dan(L)) : KOSONG[e.v % KOSONG.length]()}</p>`); x.setAttribute('role', 'status'); document.body.append(x); sound.play('bisik'); if (!o.calm()) x.animate([{ transform: 'translate(-50%,24px) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-4px) scale(1.04)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 320 }); clearTimeout(pesan.t); pesan.t = setTimeout(() => x.remove(), ms); x.addEventListener('click', () => x.remove());
    }
    const bacaLagi = () => { const m = o.G()?.oyen?.pesan; if (m) pesan({ as: m.as.map(di).filter(p => p >= 0), v: m.v }); };
    const bolehBisik = p => p === o.V() && (!o.gantian() || o.boleh()); // satu layar: baru tampil saat perangkatnya di tangan orangnya
    const kata = e => { const O2 = tr(O.TEKS[e.e]); if (e.e === 'bisik') return tr`Oyen membisiki ${o.nm(e.p)}.`; if (e.e === 'klepto') return tr`${o.nm(e.p)} dan ${o.nm(e.q)} bertukar satu kartu.`; if (e.e === 'kasih') return tr`${o.nm(e.p)} mendapat 75 energi.`; return O2; };
    async function amuk(e, s, land) { // satu amukan: marah dulu, lalu kejadiannya, lalu keterangannya
      const D = o.deep() && !o.calm() && o.D3(), prank = e.e === 'prank', lama = T.AMUK[e.e], judul = ms => { sound.play(prank ? 'oyennguap' : 'amukjudul'); if (!prank) sound.play('amuk' + e.e); seruan(`amuk ${[e.p, e.q].includes(o.V()) ? 'diatas' : ''}`, `${art.amuk(e.e, 92)}<div><h2>${tr(O.NAMA[e.e])}</h2><p>${kata(e)}</p></div>`, ms); };
      document.documentElement.classList.add('oyenmarah'); sound.play('oyenamuk'); o.buzz([90, 50, 140]);
      try {
        seruan('gawat', `<h2>${tr`Oyen mengamuk!`}</h2>`, 1500 / o.laju() + 200);
        const n = s.players.length; if (D?.oyen?.amuk) await D.oyen.amuk(e, { seat: o.seat, judul, land, atas: O.efek(s, 'bongkar') ? s.stock[s.stock.length - 1] : null, oper: e.arah ? s.players.map((_, p) => [o.seat(p), o.seat((p + e.arah + n) % n)]) : [] }); // dunia 3D memanggil judul() tepat saat kejadiannya terlihat
        else { if (!o.calm()) { const m = el('mukaoyen', art.oyen(4, 320)); document.body.append(m); m.animate(Array.from({ length: 17 }, (_, i) => ({ transform: `translate(-50%,-50%) translate(${Math.sin(i * 2.4) * 16}px,${Math.cos(i * 3.1) * 11}px) scale(${.5 + Math.min(1, i / 5) * .5})`, opacity: i === 16 ? 0 : 1 })), { duration: 1500 / o.laju(), fill: 'forwards' }); await o.rest(1450); m.remove(); if (prank) { const z = el('mukaoyen', art.amuk('prank', 260)); document.body.append(z); z.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-46%)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-46%)' }], { duration: 1900 / o.laju(), fill: 'forwards' }); setTimeout(() => z.remove(), 1900 / o.laju()); } } land?.(); judul(2700 / o.laju() + 200); await o.rest(Math.min(2700, lama - 1500)); }
      } finally { document.documentElement.classList.remove('oyenmarah'); }
    }
    async function kejadianUlti(e, s, x = {}) { // x.land: ganti isi meja di tengah gerakan
      const D = o.deep() && !o.calm() && o.D3(), seat = o.seat, u = U.BANK[e.j];
      if (e.k === 'bola' || e.k === 'panggung' || e.k === 'juara') return true;
      if (e.k === 'klaim') { const n = U.BANK[e.b.j], sudah = !wadah.hidden && all('.bolaku', wadah).some(q => q.dataset.bola === e.b.id); all('.bolaku', wadah).filter(q => q.dataset.bola === e.b.id).forEach(q => { q.classList.add('diambil'); setTimeout(() => q.remove(), 420); }); sound.play(n.langka ? 'klaimlangka' : 'klaim'); if (e.p === o.V()) o.buzz([30, 30, 70]); o.toast(e.p === o.V() && o.akuDisebut() ? tr`Kamu mendapat ${tr(n.nama)}` : tr`${o.nmPolos(e.p)} mendapat ${tr(n.nama)}`, 2400); if (D?.bola) await D.bola.berikan(e.b, seat(e.p), sudah); else await terbangBola(e.b.j, null, e.p); return true; }
      if (e.k === 'lepas') { sound.play('lepas'); o.toast(e.p === o.V() && o.akuDisebut() ? tr`${tr(U.BANK[e.b.j].nama)} terlepas darimu` : tr`${tr(U.BANK[e.b.j].nama)} terlepas dari ${o.nmPolos(e.p)}`, 2600); if (D?.bola) await D.bola.lepas(e.b, seat(e.p)); else await terbangBola(e.b.j, e.p, null); return true; }
      if (e.k === 'sedot') { alir(e.q, e.p, e.n); sound.play('sedot'); if (!o.calm()) await o.rest(180); return true; }
      if (e.k === 'ulti') { sound.play(u.langka ? 'ultilangka' : 'ulti'); o.buzz([50, 40, 130]); o.banner(e.p, e.j, tr(u.nama), 2100, `ultimate j-${e.j} ${u.langka ? 'langka' : ''}`); if (D?.bola) await D.bola.aktifkan(e.j, seat(e.p)); else await o.rest(o.calm() ? 900 : 2100); return true; }
      if (e.k === 'kabul') { sound.play('kabul'); if (D?.bola) await D.bola.kabulkan(seat(e.p)); else { if (!o.calm()) hujanBintang(); await o.rest(1400); } return true; }
      if (e.k === 'amuk') { await amuk(e, s, x.land); return true; }
      if (e.k === 'bisik') { if (e.r === o.V() && bolehBisik(e.r)) pesan(e); return true; }
      return false;
    }
    async function terbangBola(j, dari, ke) { // meja 2D: bola melayang dari tengah meja ke pemiliknya, atau sebaliknya
      if (o.calm()) return; const pusat = () => { const r = ($('#stage .piles') || $('#stage')).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, a = dari === null ? pusat() : tengah(o.letak(dari)), b = ke === null ? pusat() : tengah(o.letak(ke)), e = el('barang bolaterbang', bola(j, 74)); document.body.append(e);
      await e.animate(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return { transform: `translate(${a[0] + (b[0] - a[0]) * t}px,${a[1] + (b[1] - a[1]) * t - 90 * 4 * t * (1 - t) * .6}px) translate(-50%,-50%) scale(${1 - t * .55}) rotate(${t * 360}deg)`, opacity: t > .96 ? 0 : 1 }; }), { duration: 900 / o.laju(), easing: 'cubic-bezier(.5,0,.4,1)', fill: 'forwards' }).finished.catch(() => {}); e.remove();
    }
    function hujanBintang() { for (let i = 0; i < 22; i++) { const e = el('bintangjatuh'); e.style.left = (i * 41 + 7) % 100 + '%'; document.body.append(e); e.animate([{ transform: 'translateY(-12vh) rotate(0) scale(.6)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translateY(70vh) rotate(260deg) scale(1)', opacity: 0 }], { duration: 1100 + i % 5 * 160, delay: i * 38, fill: 'both' }); setTimeout(() => e.remove(), 2700); } }
    async function mundur(e, s, my) { // Putar Balik Waktu: musiknya mati mendadak, waktunya berjalan mundur, kartunya pulang
      const D = o.deep() && !o.calm() && o.D3(), k = document.documentElement; tutup(); sound.henti(); sound.play('waktuhenti'); o.buzz([120, 60, 40, 40, 40, 40, 200]); k.classList.add('waktu'); const p = o.nm(e.p), L = o.dan(e.j.map(q => o.nm(q)));
      const w = el('putaran', `<div class="cakram">${Array.from({ length: 12 }, (_, i) => `<i style="rotate:${i * 30}deg"></i>`).join('')}<u class="jarum1"></u><u class="jarum2"></u></div><h2>${tr`Putar Balik Waktu`}</h2><p>${tr`${p} membatalkan kemenangan ${L}`}</p>`); document.body.append(w);
      try { if (o.calm()) { await o.rest(1900); return; } for (const x of all('.raya')) { x.getAnimations({ subtree: true }).forEach(a => { try { a.updatePlaybackRate(-1.6); a.play(); } catch { /* animasi tak berujung tidak bisa diputar mundur dari akhir */ } }); setTimeout(() => x.remove(), 900); } await o.rest(500); sound.play('waktumundur'); if (D?.mundur) await D.mundur({ seat: o.seat(e.p) }); else { mundurDatar(); await o.rest(2900); } if (!my()) return; sound.play('waktulanjut'); w.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 420, fill: 'forwards' }); await o.rest(420); }
      finally { w.remove(); k.classList.remove('waktu'); }
    }
    function mundurDatar() { for (let i = 0; i < 26; i++) { const e = document.createElement('span'); e.className = 'bit'; e.innerHTML = o.ico('SHCD'[i % 4]); e.style.cssText = `left:${(i * 37 + 11) % 100}%;color:${['var(--aksi)', '#fff', '#b79bff', 'var(--lembut)'][i % 4]}`; document.body.append(e); e.animate([{ transform: 'translateY(108vh) rotate(0)' }, { transform: `translateY(-8vh) rotate(${(i % 2 ? 1 : -1) * 260}deg)` }], { duration: 1300 + i * 131 % 900, delay: i * 53 % 700, easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'both' }); setTimeout(() => e.remove(), 3000); } } // konfetinya naik lagi

    const nomorBola = n => all('button.bolaku:not(.diambil)', wadah)[n - 1]?.dataset.bola;
    return { daya, dayaku, selisih, sentuhan, hampir, meja, gambar, tutup, ungkap, letakBola, sorotDari, ketukBola, ambil, nomorBola, lembar, main: kejadianUlti, mundur, bacaLagi, pesan, seruan, get logo() { return logo; }, set logo(v) { logo = v; }, get buka() { return !wadah.hidden && rebut(o.G()); }, get jendela() { return !wadah.hidden && menang(o.G()); }, bantu: k => BANTU[k](), rasa };
  }
  panggung.BANTU = BANTU; BK.panggung = panggung;
})(self);
