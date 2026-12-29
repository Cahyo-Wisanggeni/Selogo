// Pesta kemenangan: meriam konfeti dari dua sisi, kartu yang menyembur, kembang api di belakang pemenang, piala di atas kepalanya, dan kamera yang mengitarinya.
// Hanya tontonan di layar hasil. Berhenti sendiri; yang tersisa hanya pemenang yang masih menari.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T, TAU, ball } = W, { sin, cos, exp, PI, min, max, random, sqrt } = Math, v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), acak = (a, b) => a + random() * (b - a), clamp = (x, a, b) => min(b, max(a, x));
  const KEMBANG = [['#ffb800', '#fff0a8'], ['#ff2f6d', '#ffb3c9'], ['#0f9dff', '#b5e6ff'], ['#1fc24a', '#c9ffb8'], ['#9a4dff', '#e2ccff'], ['#ff6a1a', '#ffd9a8']], KERTAS = ['#f8c451', '#e2563a', '#7fd0ff', '#8fe388', '#fffaf0', '#f58aa6', '#c9a2ff'];

  /* o: { world, cam, mat, noda, kartu(kode), layar(u, v, jauh) = titik dunia di layar (0..1), stir, hemat(), suara(nama, x, titik, kuat) } */
  function pesta(o) {
    const { world, cam, mat, noda } = o, Y = v3(0, 1, 0), a = v3(), b = v3();
    const terbang = (q, dt) => { q.v.multiplyScalar(exp(-dt * q.rem)); q.v.y -= q.berat * dt; q.p.addScaledVector(q.v, dt); };
    const api3 = noda.kolam(ball(1, 7, 5), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false }), 460, world, (q, dt) => { terbang(q, dt); const u = q.t / q.umur, l = q.v.length(); if (l > .001) (q.q ||= new T.Quaternion()).setFromUnitVectors(Y, a.copy(q.v).divideScalar(l)); q.s.set(q.r, q.r * (1 + l * 1.5), q.r); q.redup = (1 - u * u) * (u > .55 ? .55 + .45 * sin(q.t * 38 + q.fase) : 1); });
    const kertas = noda.kolam(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ side: T.DoubleSide }), 340, world, (q, dt) => { terbang(q, dt); q.p.x += sin(q.t * 4 + q.fase) * .22 * dt; q.p.z += cos(q.t * 3.3 + q.fase) * .22 * dt; q.e.addScaledVector(q.w, dt); });
    const kilap = noda.kolam(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: mat.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), 12, world, q => { const u = q.t / q.umur; q.besar = .4 + 1.6 * sqrt(u); q.redup = 1 - u; (q.q ||= new T.Quaternion()).copy(cam.quaternion); }); api3.m.renderOrder = kilap.m.renderOrder = 4;
    const pialaku = W.piala(mat); pialaku.visible = false; world.add(pialaku); const kartu = ['AS', 'back', 'KS', 'back', 'QS', 'back', 'JS', 'back'].flatMap(c => [0, 1, 2].map(() => { const m = o.kartu(c); m.visible = false; m.castShadow = false; world.add(m); return { m, v: v3(), w: v3(), t: 9 }; }));

    let t = -1, juara = null, besar = false, roket = [], jadwal = [], tendang = 0;
    function letus(p, k) { // satu kembang api: bola penuh, cincin, atau dua lapis
      const n = o.hemat() ? 26 : 52, [w1, w2] = KEMBANG[k % KEMBANG.length], jenis = k % 3, laju = acak(2.3, 3.1); kilap.tambah({ p: p.clone(), umur: .32, s: v3(.8, .8, .8), c: w1 });
      for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y), h = i * 2.39996, d = jenis === 1 ? b.set(cos(i / n * TAU), sin(i / n * TAU), 0).applyQuaternion(cam.quaternion) : b.set(cos(h) * r, y, sin(h) * r), l = laju * (jenis === 2 && i % 2 ? .5 : 1) * acak(.88, 1.06); api3.tambah({ p: p.clone(), v: d.clone().multiplyScalar(l), rem: 2.1, berat: .95, r: acak(.017, .027), umur: acak(1.1, 1.75), c: i % 3 ? w1 : w2, fase: random() * 9 }); }
    }
    function luncur(u, v, k) { const ke = o.layar(u, v, 5), dari = o.layar(u + acak(-.05, .05), 1.02, 5); roket.push({ dari, ke, t: 0, k }); o.suara('kembang', 0, ke, .8); }
    function meriam(sisi, kuat = 1) { // sisi: -1 kiri, 1 kanan
      const p = o.layar(sisi < 0 ? -.02 : 1.02, .92, 2.5), tuju = o.layar(sisi < 0 ? .46 : .54, .02, 2.9), n = (o.hemat() ? 40 : 95) * kuat; a.copy(tuju).sub(p).normalize(); const arah = a.clone(); o.suara('meriam', 0, p); tendang = 1;
      kilap.tambah({ p: p.clone(), umur: .3, s: v3(.9, .9, .9), c: '#fff1c0' }); for (let i = 0; i < n; i++) kertas.tambah({ p: p.clone(), v: arah.clone().multiplyScalar(acak(2.4, 7.4)).add(v3(acak(-1, 1), acak(-.6, 1), acak(-1, 1)).multiplyScalar(1.05)), rem: 1.7, berat: 2.3, e: v3(random() * 6, random() * 6, random() * 6), w: v3(acak(-9, 9), acak(-9, 9), acak(-5, 5)), s: v3(acak(.03, .05), acak(.045, .085), 1), c: KERTAS[i % 7], umur: acak(2.6, 4.4), fase: random() * 9 });
    }
    function sembur() { // kartu menyembur dari meja di depan pemenang
      const d = a.copy(juara.home).setY(0).normalize().clone(), p = d.clone().multiplyScalar(.7).setY(.06); kartu.forEach((q, i) => { const h = i / kartu.length * TAU; q.t = -(i % 8) * .045; q.m.position.copy(p); q.m.scale.setScalar(.16); q.m.rotation.set(random() * 6, random() * 6, random() * 6); q.v.set(cos(h) * acak(.5, 1.25), acak(3.1, 4.5), sin(h) * acak(.5, 1.25)); q.w.set(acak(-7, 7), acak(-7, 7), acak(-7, 7)); }); o.suara('terbang', 0, p);
    }
    const api = {
      get aktif() { return t >= 0; }, menari: 0,
      mulai(f, pas) { // pas: tepat di target, pesta penuh. Selain itu versi yang lebih singkat
        api.berhenti(); juara = f; besar = pas; t = 0; tendang = 1.4; noda.kilatkan('#fff6d8', pas ? .85 : .5, .45); const J = jadwal; J.push([.05, () => { meriam(-1); meriam(1); }], [.3, () => o.suara('pesta', 0, null)], [.35, sembur]); if (pas) J.push([1.5, () => { meriam(-1, .7); }], [1.75, () => meriam(1, .7)], [2.6, sembur], [4.4, () => { meriam(-1, .8); }]);
        const n = pas ? 15 : 6, akhir = pas ? 8.6 : 3.8; for (let i = 0; i < n; i++) { const w = .5 + (akhir - .5) * (i / n) ** 1.1 + acak(0, .16), k = i + (random() * 6 | 0); J.push([w, () => luncur(t > (pas ? 3 : 1.8) ? acak(.04, .5) : i % 2 ? acak(.06, .34) : acak(.66, .95), acak(.1, .36), k)]); } J.sort((x, y) => x[0] - y[0]); o.stir(akhir * 1000 + 3000);
      },
      berhenti() { t = -1; juara = null; jadwal = []; roket = []; pialaku.visible = false; for (const q of kartu) { q.m.visible = false; q.t = 9; } for (const x of [api3, kertas, kilap]) { x.isi.length = 0; x.m.visible = false; } },
      // kamera ikut merayakan: mulai dari samping lalu mengitar pelan, dan tersentak tiap meriam berbunyi
      kamera() { if (t < 0) return null; const k = exp(-t * 1.5); return { az: -1.15 * k * cos(t * 1.1) + sin(t * .55) * .16 * (1 - k), pitch: .16 * k + sin(t * .8) * .03, D: 1 - .16 * k - .035 * tendang }; },
      langkah(dt, jam) {
        if (t < 0) return false; t += dt; tendang *= exp(-dt * 5); while (jadwal.length && jadwal[0][0] <= t) jadwal.shift()[1]();
        for (let i = roket.length - 1; i >= 0; i--) { const r = roket[i]; r.t += dt / .42; const k = min(1, r.t), p = a.lerpVectors(r.dari, r.ke, 1 - (1 - k) ** 2); api3.tambah({ p: p.clone(), v: v3(acak(-.15, .15), -.4, acak(-.15, .15)), rem: 2, berat: .6, r: .013, umur: .4, c: '#ffe2a0', fase: 0 }); if (k >= 1) { roket.splice(i, 1); letus(r.ke, r.k); } }
        for (const q of kartu) { if (q.t > 5) { q.m.visible = false; continue; } q.t += dt; if (q.t < 0) continue; q.m.visible = true; q.v.multiplyScalar(exp(-dt * .9)); q.v.y -= 3.6 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x * dt; q.m.rotation.y += q.w.y * dt; q.m.rotation.z += q.w.z * dt; if (q.m.position.y < -.6) q.t = 9; }
        if (juara && besar) { const u = clamp((t - .7) / .55, 0, 1), jatuh = u < 1 ? (1 - u) ** 2 * 2.2 : Math.abs(sin((t - 1.25) * 7)) * .13 * exp(-(t - 1.25) * 2.6); juara.head.updateWorldMatrix(true, false); pialaku.visible = t > .7; pialaku.position.copy(juara.home).setY(juara.home.y + juara.head.position.y + juara.puncak + .0 + juara.root.position.y - juara.home.y + jatuh); pialaku.rotation.y = jam * 1.7; pialaku.scale.setScalar(1.3); if (random() < dt * 7) kilap.tambah({ p: pialaku.position.clone().add(v3(acak(-.2, .2), acak(.05, .5), acak(-.2, .2))), umur: .5, s: v3(.13, .13, .13), c: '#fff1b0' }); }
        let ada = false; for (const x of [api3, kertas, kilap]) ada = x.langkah(dt, jam) || ada; return true;
      },
      tampak(x) { for (const p of [api3, kertas, kilap]) { p.m.visible = x; p.m.count = x ? 1 : 0; } pialaku.visible = x; for (const q of kartu) q.m.visible = x && q === kartu[0]; },
    };
    return api;
  }
  BK.pesta = pesta;
})(self);
