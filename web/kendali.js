// Kendali orang pertama: kursor terkunci untuk menoleh dan membidik, usapan jari di layar sentuh, dan kartu yang ditarik lalu dilempar ke meja.
// Tidak tahu aturan main. Yang diklik tetap tombol DOM biasa ([data-do]), jadi semua pintu masuknya sama dengan meja 2D.
(function (root) {
  'use strict';
  const BK = root.BK, RAD = Math.PI / 180, { abs, hypot } = Math;

  /* o: { D3, aktif(), jeda(), peka(), ambil(kode), buang(kode), lempar(k), jahil(), raut(k), kata(), menu(), klik(tombol), telan(), berubah(terkunci) } */
  function kendali(o) {
    const doc = document, el = doc.documentElement, bisa = !!el.requestPointerLock && matchMedia('(hover:hover) and (pointer:fine)').matches; let gagal = 0; // gagal: berapa kali browser menolak mengunci kursor
    let kunci = false, mauKunci = false, sendiri = false, bebas = false, alt = false, tolak = 0, bidik = null, genggam = null, jari = null, tekan = null, tekanAt = [0, 0], tahan = new Set(), hitung = 0, lama = [0, 0, 0, 0], terakhir = [root.innerWidth / 2, root.innerHeight / 2];
    const { D3 } = o, laju = () => .00052 + o.peka() / 100 * .0034, tengah = () => [root.innerWidth / 2, root.innerHeight / 2];
    const boleh = () => o.aktif() && !o.jeda() && !doc.hidden;

    /* ---------- kunci kursor ---------- */
    const minta = async () => { if (!bisa || kunci || !boleh()) return false; try { await el.requestPointerLock({ unadjustedMovement: true }); } catch { try { await el.requestPointerLock(); } catch { tolak = performance.now(); } } };
    const lepas = () => { if (kunci) { sendiri = true; doc.exitPointerLock(); } };
    doc.addEventListener('pointerlockchange', () => {
      const k = doc.pointerLockElement === el; if (k === kunci) return; kunci = k; if (kunci) { gagal = 0; mauKunci = true; bebas = alt; if (alt) return lepas(); } else { if (!sendiri) { mauKunci = false; const t = performance.now(); setTimeout(() => { if (!doc.hidden && doc.hasFocus() && boleh()) { mauKunci = true; tolak = t + 300; o.menu(); } }, 60); } /* dilepas browser karena Escape: menunya dibuka. Setelah ditutup, kursornya dikunci lagi */ tekan = null; lepasKartu(false); D3.zoom(false); } sendiri = false; o.berubah(kunci);
    });
    doc.addEventListener('pointerlockerror', () => { tolak = performance.now(); if (navigator.userActivation?.isActive) gagal++; });

    /* ---------- apa yang ada di tengah bidikan ---------- */
    const padaTitik = (x, y) => { // kartu yang sedang tidak bisa dipakai tidak menghalangi tumpukan di belakangnya
      let cadangan = null; for (const e of doc.elementsFromPoint(x, y)) { const b = e.closest?.('#stage [data-do],#stage .pile,#me .slot,#me [data-do]'); if (b) { if (b.dataset.do && !b.disabled) return cadangan && !b.classList.contains('pile') ? cadangan : b; cadangan ||= b; } else if (e.closest?.('.skill,dialog,#sapa,.top')) return cadangan; } return cadangan;
    };
    const kartuDi = b => b?.classList.contains('slot') && b.closest('#me') ? b.dataset.v || b.querySelector('.card')?.dataset.c : null;
    function tandai(b) {
      if (b === bidik) return; bidik?.classList.remove('bidik'); bidik = b; b?.classList.add('bidik');
      if (D3.usil) D3.usil.sorot(b?.dataset.u === 'barang'); const c = kartuDi(b); if (b?.classList.contains('buangku')) { for (const k of ['stock', 'open']) D3.hover(k, false); return; } /* tombol Buang: susunan kartu dibiarkan, supaya tombolnya tidak ikut bergeser */ if (D3.sorot(c || null) && c && !b.disabled) o.lirih(); for (const k of ['stock', 'open']) D3.hover(k, !!b && b.dataset.pile === k && !b.disabled);
    }

    /* ---------- kartu yang digenggam: tekan, arahkan ke meja, lepas ---------- */
    function pegang(b, x, y, id) { const c = kartuDi(b); if (!c || !o.ambil(c)) return false; const m = D3.mata; genggam = { b, c, x, y, id, yaw: m.tYaw, pitch: m.tPitch, on: false }; return true; }
    function seret(x, y) { // x, y: titik di layar tempat kartunya digenggam
      const g = genggam; if (!g) return; const m = D3.mata, jauh = kunci ? hypot(m.tYaw - g.yaw, m.tPitch - g.pitch) > 3.2 * RAD : hypot(x - g.x, y - g.y) > 12; if (!g.on && jauh) { g.on = true; g.x0 = x; } if (g.on) D3.tarik({ c: g.c, x, y });
    }
    function lepasKartu(ok, x, y) {
      const g = genggam; if (!g) return false; genggam = null; D3.tarik(null); if (!g.on) return false; const m = D3.mata, naik = kunci ? m.tPitch - g.pitch > 7 * RAD : g.y - y > 70; if (ok && naik) o.buang(g.c); return true;
    }

    /* ---------- tetikus ---------- */
    addEventListener('mousemove', e => {
      if (!o.aktif()) return; terakhir = [e.clientX, e.clientY]; if (!kunci) return; const x = e.movementX, y = e.movementY; if (abs(x) > 400 || abs(y) > 400) return; // lonjakan palsu dari browser
      const k = laju() * (1 - .5 * D3.mata.zoom); D3.toleh(-x * k, -y * k); if (genggam) seret(...tengah());
    });
    addEventListener('mousedown', e => {
      if (!o.aktif()) return; if (e.button === 2) return D3.zoom(true);
      if (!kunci || e.button) return; e.preventDefault(); const b = tekan = padaTitik(...tengah()); tekanAt = [D3.mata.tYaw, D3.mata.tPitch]; if (b && !b.disabled) pegang(b, ...tengah(), 'm');
    });
    addEventListener('mouseup', e => { if (e.button === 2) return D3.zoom(false); if (!kunci || e.button) return; const b = tekan; tekan = null; if (lepasKartu(true)) return; const c = padaTitik(...tengah()); if (c && c === b || (b && !b.isConnected && c && c.dataset.do === b.dataset.do && c.dataset.v === b.dataset.v)) o.klik(c); else if (b?.isConnected && !b.disabled && b.dataset.do && hypot(D3.mata.tYaw - tekanAt[0], D3.mata.tPitch - tekanAt[1]) < 3.5 * RAD) o.klik(b); }); // tangan yang bergeser sedikit selagi menekan tidak membatalkan pilihannya
    addEventListener('contextmenu', e => { if (o.aktif() && !o.jeda()) e.preventDefault(); });

    /* ---------- jari, dan tetikus saat kursornya bebas: usap untuk menoleh ---------- */
    addEventListener('pointerdown', e => {
      if (kunci || !boleh() || e.button || jari || !e.target.closest?.('#game') || e.target.closest('.top,.skill,#sapa,.hud button,.bar')) return;
      const b = padaTitik(e.clientX, e.clientY); jari = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, t: performance.now(), v: [0, 0], on: false, kartu: null, mouse: e.pointerType === 'mouse', b };
      if (b && !b.disabled && pegang(b, e.clientX, e.clientY, e.pointerId)) jari.kartu = b;
    });
    addEventListener('pointermove', e => {
      const j = jari; if (!j || e.pointerId !== j.id) return; const dx = e.clientX - j.px, dy = e.clientY - j.py, X = e.clientX - j.x, Y = e.clientY - j.y, now = performance.now(); if (!j.on) { if (hypot(X, Y) < (j.b?.dataset.do && !j.b.disabled && !j.kartu ? 20 : 9)) return; /* menekan tombol atau tumpukan: geseran kecil masih ketukan */ j.on = true; if (j.kartu && abs(X) > -Y * 1.3) { genggam = null; D3.tarik(null); j.kartu = null; } }
      if (j.kartu) return seret(e.clientX, e.clientY);
      const k = .0042 * (420 / Math.min(720, Math.max(360, root.innerHeight * .5))) * (j.mouse ? 1 : -1) /* jari: pandangan mengikuti arah usapan, sama seperti gerak mouse. Tetikus yang menyeret tetap menarik dunianya */, dt = Math.max(4, now - j.t) / 1000; D3.toleh(dx * k, dy * k); j.v = [j.v[0] * .6 + dx * k / dt * .4, j.v[1] * .6 + dy * k / dt * .4]; j.px = e.clientX; j.py = e.clientY; j.t = now;
    }, { passive: true });
    const angkat = ok => e => {
      const j = jari; if (!j || e.pointerId !== j.id) return; jari = null; const kartu = lepasKartu(ok, e.clientX, e.clientY); if (!j.on) { genggam = null; if (j.mouse && ok && bisa && !bebas) { if (!j.b || j.b.disabled || j.b.classList.contains('hit')) o.telan(); minta(); } return; } // klik pertama mengunci kursor; kalau tepat di kartu atau tumpukan, sekaligus memilihnya
      o.telan(); if (!kartu && performance.now() - j.t < 70) D3.lepas(...j.v);
    };
    addEventListener('pointerup', angkat(true)); addEventListener('pointercancel', angkat(false));

    /* ---------- Alt ditahan: kursor muncul. Dilepas: kembali membidik ---------- */
    addEventListener('keydown', e => { if (e.key !== 'Alt' || e.ctrlKey || !bisa || !o.aktif() || doc.querySelector('dialog[open]')) return; e.preventDefault(); if (!alt && (kunci || mauKunci && !bebas)) { alt = bebas = true; lepas(); } }); // preventDefault: supaya Alt tidak membuka menu browser
    addEventListener('keyup', e => { if (e.key !== 'Alt' || !alt) return; e.preventDefault(); alt = bebas = false; if (!jari) minta(); }); // kartu yang masih ditarik diselesaikan dulu, baru kursornya dikunci lagi

    /* ---------- papan ketik ---------- */
    const PANAH = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    addEventListener('keydown', e => {
      if (!o.aktif() || e.ctrlKey || e.metaKey || (e.altKey && !alt) || e.target.matches?.('input') || doc.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
      if (k === 'tab' && bisa && !alt && !o.jeda()) { e.preventDefault(); if (kunci) { bebas = true; lepas(); } else { bebas = false; minta(); } return; }
      if (PANAH[e.key] && !o.jeda()) { e.preventDefault(); tahan.add(e.key); return; }
      if (e.repeat) return; if (k === ' ' && !e.target.closest?.('button')) { e.preventDefault(); D3.turunkan(true); return; }
      const i = 'zxcas'.indexOf(k), r = 'qwer'.indexOf(k); if (i >= 0) { e.preventDefault(); o.lempar(i); } else if (r >= 0) { e.preventDefault(); o.raut(r); } else if (k === 'f') { e.preventDefault(); o.jahil(); } else if (k === 'v') { e.preventDefault(); o.kata(); } else if (k === 'm') { e.preventDefault(); o.menu(); }
    });
    addEventListener('keyup', e => { tahan.delete(e.key); if (e.key === ' ') D3.turunkan(false); });
    addEventListener('blur', () => { if (alt) alt = bebas = mauKunci = false; tahan.clear(); D3.turunkan(false); D3.zoom(false); });

    const api = {
      get kunci() { return kunci; }, get bisa() { return bisa; }, get ajak() { return bisa && gagal < 3 && !kunci && !bebas; }, get bebas() { return bebas; }, get menyeret() { return !!genggam?.on; }, get bidik() { return bidik; }, minta, lepas,
      // dipanggil tiap bingkai gambar
      langkah(dt) {
        if (!o.aktif()) { if (kunci) lepas(); if (bidik) tandai(null); mauKunci = mauKunci && kunci; return; }
        if (kunci && !boleh()) lepas(); else if (!kunci && mauKunci && !bebas && !jari && boleh() && performance.now() - tolak > 1200) { tolak = performance.now(); minta(); } // lembar pilihan sudah ditutup: kursornya dikunci lagi
        for (const k of tahan) { const [x, y] = PANAH[k] || [0, 0]; D3.toleh(x * dt * 1.9, y * dt * 1.4); }
        if (genggam?.on) return; { const t = performance.now(), m = D3.mata, d = hypot(m.yaw - lama[0], m.pitch - lama[1]) * 900 + abs(terakhir[0] - lama[2]) + abs(terakhir[1] - lama[3]); if (t - hitung < (d < 1 ? 90 : 28)) return; hitung = t; lama = [m.yaw, m.pitch, ...terakhir]; } // bidikannya diam: cukup sekitar 11 kali per detik. mencari benda di bawah bidikan memaksa halaman menghitung tata letak: cukup sekitar 30 kali per detik
        if (kunci) tandai(padaTitik(...tengah())); else if (bisa && !jari?.on) tandai(o.jeda() ? null : padaTitik(...terakhir)); else if (bidik) tandai(null);
      },
      mulai() { mauKunci = bisa; bebas = false; tolak = 0; minta(); },
    };
    return api;
  }
  BK.kendali = kendali;
})(self);
