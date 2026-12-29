// Mata pemain: kamera orang pertama. Hanya menghitung arah pandang dan letak kepala; yang menggambar tetap scene.js.
// Semua gerak dikejar secara eksponensial terhadap waktu, bukan terhadap bingkai, jadi terasa sama di layar 60, 90, dan 144 Hz.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T } = W, { sin, cos, exp, PI, abs, min, max } = Math, clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const BATAS = { yaw: 1.92, atas: .72, bawah: -1.12 }; // sejauh mana leher bisa berputar (radian)

  function pov() {
    const base = new T.Quaternion(), qy = new T.Quaternion(), qx = new T.Quaternion(), qz = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), leher = new T.Vector3();
    const s = {
      yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, // kini dan tujuannya
      vYaw: 0, vPitch: 0,                   // laju kini, untuk kabur gerak dan kartu yang tertinggal
      luncur: [0, 0], sentuh: -1e9,          // sisa ayunan jari, dan kapan pemain terakhir menoleh sendiri
      pos: new T.Vector3(), q: new T.Quaternion(), fov: 58, zoom: 0, mauZoom: false,
      kick: [0, 0, 0], vKick: [0, 0, 0], ajak: null, lebar: 1, tekan: 0, // tekan: seberapa jauh kepalaku terbenam karena tertimpa
      gaya: 0, // letak kartu di tangan: 0 kecil di kiri bawah supaya meja terbuka, 1 di tengah, di bawah tumpukan kartu di meja
    };
    // Susunan menurut bentuk layar: tegak (0) sampai lebar (1).
    const susun = aspek => { const k = s.lebar = clamp((aspek - .55) / 1.05, 0, 1), g = s.gaya, hp = root.innerHeight < 500 ? k : 0; return { k, fov: lerp(74, 54, k), pitch: lerp(-.47, g ? -.45 : -.4, k), y: lerp(1.2, 1.16, k), r: lerp(1.86, 1.84, k), ...(g ? { kipas: [0, lerp(-.56, -.672, k), lerp(.56, .72, k)], skala: lerp(.57, .6, k), miring: k * .04, rapat: .19 } : { kipas: [lerp(.05, .275, k) + hp * .015, lerp(-.62, -.585, k) - hp * .035, lerp(.56, .74, k)], skala: lerp(.5, .52, k) + hp * .09, miring: lerp(.03, .07, k), rapat: .17 + hp * .03 }) }; }; // kipas: letak kartu di tanganku dari mata (x positif = kiri), miring: putarannya, rapat: jarak antar kartu. hp: layar pendek, kartunya dibesarkan supaya enak disentuh
    s.susun = susun;
    s.lurus = aspek => { const u = susun(aspek); s.yaw = s.tYaw = 0; s.pitch = s.tPitch = u.pitch; s.luncur = [0, 0]; s.ajak = null; s.sentuh = -1e9; };
    s.toleh = (dx, dy, now) => { s.tYaw = clamp(s.tYaw + dx, -BATAS.yaw, BATAS.yaw); s.tPitch = clamp(s.tPitch + dy, BATAS.bawah, BATAS.atas); s.sentuh = now; s.ajak = null; };
    s.lepas = (vx, vy) => { s.luncur = [clamp(vx, -5, 5), clamp(vy, -4, 4)]; };
    s.lirik = (yaw, pitch, kuat = 1) => { s.ajak = yaw === null ? null : { yaw, pitch, kuat }; }; // ajakan halus; batal begitu pemain menoleh sendiri
    s.hentak = (x, y, z = 0) => { s.vKick[0] += x; s.vKick[1] += y; s.vKick[2] += z; }; // kepala tersentak
    s.langkah = (dt, t, { az, ulur, aspek, tenang }) => {
      const u = susun(aspek), y0 = s.yaw, p0 = s.pitch;
      if (abs(s.luncur[0]) + abs(s.luncur[1]) > .01) { s.tYaw = clamp(s.tYaw + s.luncur[0] * dt, -BATAS.yaw, BATAS.yaw); s.tPitch = clamp(s.tPitch + s.luncur[1] * dt, BATAS.bawah, BATAS.atas); const e = exp(-dt * 5.5); s.luncur[0] *= e; s.luncur[1] *= e; }
      if (s.ajak) { const e = 1 - exp(-dt * 2.6 * s.ajak.kuat); s.tYaw += (s.ajak.yaw - s.tYaw) * e; s.tPitch += ((s.ajak.pitch ?? u.pitch) - s.tPitch) * e; }
      const k = tenang ? 1 : 1 - exp(-dt * 24); s.yaw += (s.tYaw - s.yaw) * k; s.pitch += (s.tPitch - s.pitch) * k; // cepat, tetapi tanpa patah
      if (dt > 0) { const e = 1 - exp(-dt * 30); s.vYaw += ((s.yaw - y0) / dt - s.vYaw) * e; s.vPitch += ((s.pitch - p0) / dt - s.vPitch) * e; }
      s.zoom += ((s.mauZoom ? 1 : 0) - s.zoom) * (tenang ? 1 : 1 - exp(-dt * 11));
      for (let i = 0; i < 3; i++) { const sisa = Math.min(dt, .033), n = 2; for (let j = 0; j < n; j++) { const h = sisa / n; s.vKick[i] += (-s.kick[i] * 190 - s.vKick[i] * 15) * h; s.kick[i] += s.vKick[i] * h; } } // pegas teredam
      const g = tenang ? 0 : 1, napas = sin(t * 1.35) * .0045 * g, ayun = sin(t * .62) * .0032 * g, a = az + s.yaw + ayun + s.kick[0], p = s.pitch + sin(t * .87 + 1) * .0028 * g + s.kick[1];
      qy.setFromAxisAngle(Y, a); qx.setFromAxisAngle(X, clamp(p, -1.3, 1.1)); qz.setFromAxisAngle(Z, s.kick[2] - clamp(s.vYaw, -6, 6) * .0035 * g); // sedikit miring saat menoleh cepat
      s.q.copy(qy).multiply(qx).multiply(qz);
      leher.set(0, .1, -.13).applyQuaternion(s.q); // mata berada di depan poros leher: menoleh juga menggeser pandangan
      s.pos.set(sin(az) * (u.r + .1), u.y - .08 + napas, cos(az) * (u.r + .1) + ulur).add(leher); s.pos.y -= s.tekan;
      s.fov = lerp(u.fov, u.fov * .52, s.zoom);
    };
    return s;
  }
  BK.pov = pov;
})(self);
