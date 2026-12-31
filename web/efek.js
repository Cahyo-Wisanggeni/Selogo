// Tahap akhir gambar 3D: pantulan lantai, pendar benda yang menyala, dan penyelarasan warna tiap latar.
// Urutannya: adegan dari kamera cermin -> adegan HDR -> yang sangat terang dikaburkan bertingkat -> digabung, diwarnai, lalu ke layar.
(function (root) {
  'use strict';
  const W = root.BK && root.BK.world, P = root.BK && root.BK.bahan; if (!W || !P) return; const { T, FLOOR } = W;
  const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const bikin = (f, uniforms, o = {}) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'precision highp float; varying vec2 u; uniform sampler2D t; uniform vec2 p; ' + f, uniforms: { t: { value: null }, p: { value: new T.Vector2() }, ...uniforms }, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, ...o });
  const LAPIS = 5, MAKS = 2.9e6; // jumlah tingkat pendar; titik gambar terbanyak
  function efek(R) {
    const gl = R.getContext(), hdr = !!gl.getExtension('EXT_color_buffer_float'), separuh = hdr || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    const layak = r => { try { return [4, 0].every(samples => { const x = new T.WebGLRenderTarget(8, 8, { ...r, samples, minFilter: T.LinearFilter }); R.setRenderTarget(x); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; R.setRenderTarget(null); x.dispose(); return ok; }); } catch { return false; } }; // dicoba dulu: sebagian GPU HP mengaku bisa, tetapi gambarnya kosong
    const pilihan = [hdr && { type: T.UnsignedInt101111Type, format: T.RGBFormat }, separuh && { type: T.HalfFloatType }].filter(Boolean).find(layak), setengah = !!pilihan, rupa = pilihan || { colorSpace: T.SRGBColorSpace }; // tanpa HDR: warnanya tetap diselaraskan, hanya pendar dan pantulannya yang tidak ada
    const bidang = (o = {}) => new T.WebGLRenderTarget(4, 4, { ...rupa, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    const utama = bidang({ depthBuffer: true, samples: 4 }), pantul = bidang({ depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), tingkat = Array.from({ length: LAPIS }, () => bidang());
    const S = new T.Scene(), layar = new T.Mesh(new T.PlaneGeometry(2, 2)), mata = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); layar.frustumCulled = false; S.add(layar);
    const ambil = bikin('void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 s = min(texture2D(t, u + p * vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.)).rgb, vec3(9.)); float k = max(s.r, max(s.g, s.b)); c += s * smoothstep(1.28, 2.2, k) / (1. + k * .12); } gl_FragColor = vec4(c * .25, 1.); }');
    const turun = bikin('void main(){ vec3 c = texture2D(t, u).rgb * 4.; c += texture2D(t, u - p).rgb + texture2D(t, u + p).rgb + texture2D(t, u + vec2(p.x, -p.y)).rgb + texture2D(t, u - vec2(p.x, -p.y)).rgb; gl_FragColor = vec4(c / 8., 1.); }');
    const naik = bikin('void main(){ vec3 c = texture2D(t, u + vec2(-p.x * 2., 0.)).rgb + texture2D(t, u + vec2(p.x * 2., 0.)).rgb + texture2D(t, u + vec2(0., p.y * 2.)).rgb + texture2D(t, u - vec2(0., p.y * 2.)).rgb; c += 2. * (texture2D(t, u + p).rgb + texture2D(t, u - p).rgb + texture2D(t, u + vec2(p.x, -p.y)).rgb + texture2D(t, u - vec2(p.x, -p.y)).rgb); gl_FragColor = vec4(c / 12., 1.); }', {}, { blending: T.AdditiveBlending });
    const warna = { pendar: { value: null }, kuat: { value: 0 }, bayang: { value: new T.Color() }, terang: { value: new T.Color() }, setel: { value: new T.Vector4(1, 1, 1, 0) }, gelap: { value: 0 }, titip: { value: 0 }, waktu: { value: new T.Vector3() }, gerak: { value: new T.Vector2() } };
    const akhir = bikin(`uniform sampler2D pendar; uniform float kuat, gelap, titip; uniform vec3 waktu; // waktu: kuatnya, fase riaknya, lebar banding tinggi
      uniform vec3 bayang, terang; uniform vec4 setel; uniform vec2 gerak; // setel: pajanan, kontras, pekat. gerak: sejauh mana gambar bergeser selama satu bidikan
      vec3 ambil(){ if (waktu.x > .001) { vec2 d = (u - .5) * vec2(waktu.z, 1.); float r = length(d) + 1e-4, g = sin(r * 34. + waktu.y) * exp(-r * 1.6) * .011 * waktu.x; vec2 s = d / r / vec2(waktu.z, 1.) * g; return vec3(texture2D(t, u + s * 1.5).r, texture2D(t, u + s).g, texture2D(t, u + s * .5).b); } vec3 c = texture2D(t, u).rgb; if (dot(gerak, gerak) > 4e-6) { vec2 a = (u - vec2(.5, .1)) * vec2(1.5, 1.); vec2 g = gerak * smoothstep(.18, .5, length(a)); c = vec3(0.); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; for (int i = 0; i < 9; i++) c += min(texture2D(t, u + g * ((float(i) + n) / 8. - .5)).rgb, vec3(6.)); c /= 9.; } return c; } // kabur gerak saat menoleh cepat; kartu di tangan ikut kamera, jadi tetap tajam
      void main(){ vec3 c = ambil(); if (kuat > 0.) c += texture2D(pendar, u).rgb * kuat; c *= setel.x; float l = dot(c, vec3(.2126, .7152, .0722)), k = smoothstep(0., .75, l); c *= mix(bayang, terang, k); // warna bayangan dan warna cahaya dibedakan
        l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, setel.z), 0.); if (waktu.x > .001) c = mix(c, vec3(l) * vec3(.86, .82, 1.28), waktu.x * .82); c = pow(c / .22, vec3(setel.y)) * .22; c = mix(c, .82 + .18 * (1. - exp((.82 - c) / .18)), step(.82, c)); // bahu lembut: yang sangat terang tidak langsung putih rata
        vec2 q = u - .5; c *= 1. - gelap * smoothstep(.28, .85, length(q * vec2(1.05, 1.))); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, titip > 0. ? dot(c, vec3(.299, .587, .114)) : 1.); }`, warna);
    /* Penghalus tepi satu tahap (cara FXAA mutu tinggi): cari tepi dari beda terang, telusuri sampai kedua ujungnya, lalu geser titik bacanya sesuai letak titik itu di sepanjang tepi.
       Hasilnya mendekati MSAA 4x. Di GPU bawaan laptop MSAA memakan lebih dari separuh waktu gambar, tahap ini hanya sebagian kecilnya. Terangnya dititipkan di kanal alfa. */
    const datar = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), mulus = bikin(`
      float L(vec2 q){ return textureLod(t, q, 0.).a; }
      void main(){ vec4 m = textureLod(t, u, 0.); float o = m.a, n = L(u + vec2(0., p.y)), s = L(u - vec2(0., p.y)), e = L(u + vec2(p.x, 0.)), w = L(u - vec2(p.x, 0.)), hi = max(o, max(max(n, s), max(e, w))), lo = min(o, min(min(n, s), min(e, w))), beda = hi - lo;
        if (beda < max(.028, hi * .09)) { gl_FragColor = vec4(m.rgb, 1.); return; }
        float ne = L(u + p), sw = L(u - p), nw = L(u + vec2(-p.x, p.y)), se = L(u + vec2(p.x, -p.y));
        bool rebah = abs(nw + sw - 2. * w) + 2. * abs(n + s - 2. * o) + abs(ne + se - 2. * e) >= abs(nw + ne - 2. * n) + 2. * abs(w + e - 2. * o) + abs(sw + se - 2. * s); // tepinya mendatar atau tegak
        float a = rebah ? s : w, b = rebah ? n : e, da = abs(a - o), db = abs(b - o), batas = .25 * max(da, db), tengah = .5 * ((da >= db ? a : b) + o), geser = (rebah ? p.y : p.x) * (da >= db ? -1. : 1.);
        vec2 c = u + (rebah ? vec2(0., geser * .5) : vec2(geser * .5, 0.)), d = rebah ? vec2(p.x, 0.) : vec2(0., p.y), q1 = c - d, q2 = c + d; float e1 = L(q1) - tengah, e2 = L(q2) - tengah; bool k1 = abs(e1) >= batas, k2 = abs(e2) >= batas;
        for (int i = 0; i < 9; i++) { if (k1 && k2) break; float x = i < 4 ? 1. : i < 6 ? 1.5 : i < 8 ? 2. : 6.; if (!k1) { q1 -= d * x; e1 = L(q1) - tengah; k1 = abs(e1) >= batas; } if (!k2) { q2 += d * x; e2 = L(q2) - tengah; k2 = abs(e2) >= batas; } }
        float j1 = rebah ? u.x - q1.x : u.y - q1.y, j2 = rebah ? q2.x - u.x : q2.y - u.y; bool dekat = j1 < j2, benar = ((dekat ? e1 : e2) < 0.) != (o - tengah < 0.); float g = benar ? .5 - min(j1, j2) / (j1 + j2) : 0.;
        float r = clamp(abs((2. * (n + s + e + w) + ne + nw + se + sw) / 12. - o) / beda, 0., 1.); r = r * r * (3. - 2. * r); g = max(g, r * r * .62); // titik dan garis yang lebih tipis dari satu piksel
        gl_FragColor = vec4(textureLod(t, u + (rebah ? vec2(0., g * geser) : vec2(g * geser, 0.)), 0.).rgb, 1.); }`, {});
    const merek = String(gl.getParameter(gl.RENDERER)), kartu = /^WebKit|^Mozilla/.test(merek) ? String(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)) : merek, bawaan = /Intel|Iris|UHD|Radeon(\(TM\))? (Graphics|Vega)|SwiftShader|llvmpipe|Basic Render/i.test(kartu) && !/Arc(\(TM\))? [AB]\d/i.test(kartu); // GPU yang menumpang di prosesor
    const gambar = (m, dari, ke, sx, sy) => { m.uniforms.t.value = dari; m.uniforms.p.value.set(sx, sy); layar.material = m; R.setRenderTarget(ke); R.render(S, mata); };

    /* Kedalaman dulu: bentuk semua benda padat digambar tanpa warna, baru setelah itu diwarnai. Titik yang tertutup benda lain tidak ikut dihitung cahayanya,
       jadi GPU bawaan laptop bekerja jauh lebih sedikit dan gambarnya tetap sama. GPU HP sudah melakukan ini sendiri, dan bersama MSAA tidak ada untungnya, jadi di sana dilewati. */
    const padat = new T.Scene(), dalam = new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), kembar = new WeakMap(), HP = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); padat.matrixWorldAutoUpdate = false;
    const dekatDulu = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id;
    const wakil = o => { let k = kembar.get(o); if (!k) { k = new T.Mesh(o.geometry, dalam); k.matrixAutoUpdate = false; k.matrixWorld = o.matrixWorld; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); k.userData.r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); kembar.set(o, k); } k.geometry = o.geometry; k.frustumCulled = o.frustumCulled; return k; }; // bentuk dan letaknya dipakai bersama benda aslinya
    const kumpulkan = o => { if (!o.visible) return; const m = o.material; if (o.isMesh && o.layers.mask & 1 && !o.isInstancedMesh && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && m.visible && m.depthTest && m.depthWrite && !m.transparent && !m.alphaTest && m.side !== T.BackSide) { const k = wakil(o); if (k.userData.r > api.ambang) padat.children.push(k); } for (const c of o.children) kumpulkan(c); }; // yang tembus pandang tidak boleh menutupi apa pun
    function pandang(adegan, cam) { // adegan dari mata pemain
      R.setRenderTarget(utama); if (!api.dulu || utama.samples) return R.render(adegan, cam);
      padat.children.length = 0; kumpulkan(adegan); padat.background = adegan.background; const latar = adegan.background; R.setOpaqueSort(dekatDulu); R.render(padat, cam);
      R.setOpaqueSort(null); R.autoClear = false; adegan.background = null; R.render(adegan, cam); adegan.background = latar; R.autoClear = true;
    }

    let mutu = 2, halus = true, w = 1, h = 1; const kam = new T.PerspectiveCamera(), pos = new T.Vector3(), rot = new T.Matrix4(), lihat = new T.Vector3(), arah = new T.Vector3(); kam.matrixAutoUpdate = false;
    function ukur(cw, ch, dpr) { // hasilnya dpr yang benar-benar dipakai
      const d = Math.min(dpr, Math.sqrt(MAKS / (cw * ch))); w = Math.max(2, Math.floor(cw * d)); h = Math.max(2, Math.floor(ch * d)); /* harus sama persis dengan ukuran kanvasnya: beda satu titik saja membuat seluruh gambar terbaca bergeser dan kabur */ utama.setSize(w, h); datar.setSize(w, h); const k = w * h > 1.4e6 ? .4 : .5; pantul.setSize(Math.round(w * k), Math.round(h * k)); let a = w, b = h; for (const x of tingkat) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); x.setSize(a, b); } return d;
    }
    function bercermin(adegan, cam, sembunyi) { // kamera yang sama, dibalik terhadap bidang lantai
      pos.setFromMatrixPosition(cam.matrixWorld); rot.extractRotation(cam.matrixWorld); arah.set(0, 0, -1).applyMatrix4(rot); lihat.copy(pos).add(arah); pos.y = 2 * FLOOR - pos.y; lihat.y = 2 * FLOOR - lihat.y; kam.up.set(0, 1, 0).applyMatrix4(rot); kam.up.y *= -1; kam.position.copy(pos); kam.lookAt(lihat); kam.updateMatrix(); kam.matrixWorld.copy(kam.matrix); kam.matrixWorldInverse.copy(kam.matrixWorld).invert();
      kam.projectionMatrix.copy(cam.projectionMatrix); kam.projectionMatrix.elements[8] *= -1; kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); P.cermin.uCerminM.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); // gambarnya terbalik kiri-kanan, jadi geseran tengahnya juga dibalik
      const v = sembunyi.map(o => o.visible); for (const o of sembunyi) o.visible = false; P.cermin.uCermin.value = null; R.setRenderTarget(pantul); R.render(adegan, kam); sembunyi.forEach((o, i) => { o.visible = v[i]; }); P.cermin.uCermin.value = pantul.texture;
    }
    const api = {
      hdr: setengah, get mutu() { return mutu; }, set mutu(x) { mutu = x; const n = x > 1 && halus ? 4 : 0; if (utama.samples !== n) { utama.samples = n; utama.dispose(); } P.nuansa.uRinci.value = x > 0 ? 1 : 0; }, get halus() { return halus; }, set halus(b) { halus = b; api.mutu = mutu; }, // halus: MSAA 4x; kalau tidak, tepinya dihaluskan satu tahap di akhir
      utama, ukur, kaca: null, dulu: !HP, ambang: .12, bawaan, maks: MAKS, /* ambang: yang lebih kecil dari ini hampir tidak menutupi apa pun, jadi tidak perlu digambar dua kali */ // versi hemat: karakternya kembali polos
      suasana(t) { const g = t.nuansa; warna.bayang.value.set(...g.bayang); warna.terang.value.set(...g.terang); warna.setel.value.set(...g.setel, 0); api.terangnya = g.setel[0]; api.gelapnya = g.gelap; api.pendar = g.pendar; P.cermin.uLangit.value.set(t.kabut[1]); const [w, k, b] = t.tokoh; P.nuansa.uTepi.value.set(w); P.nuansa.uTepiK.value = k; P.nuansa.uBayang.value.set(...b); },
      gerak: { set(vy, vp) { const l = Math.hypot(vy, vp), k = mutu > 0 ? Math.min(1, Math.max(0, (l - 1.1) / 1.6)) * .0085 : 0; api.sapu = [vy * k, vp * k]; } }, tegang: 0, terangnya: 1, gelapnya: 0, sapu: [0, 0], padam: 0, waktu: 0, // laju menoleh (radian per detik)
      render(adegan, cam, sembunyi, waktu, hemat) {
        P.cermin.uWaktu.value = waktu; adegan.updateMatrixWorld(); adegan.matrixWorldAutoUpdate = false; if (mutu > 1 && setengah) { if (!hemat || !P.cermin.uCermin.value) bercermin(adegan, cam, sembunyi); P.cermin.uCerminK.value = 1; } else P.cermin.uCerminK.value = 0;
        pandang(adegan, cam); adegan.matrixWorldAutoUpdate = true; const terang = mutu > 0 && setengah; warna.kuat.value = terang ? api.pendar : 0;
        if (terang) { gambar(ambil, utama.texture, tingkat[0], .5 / w, .5 / h); for (let i = 1; i < LAPIS; i++) gambar(turun, tingkat[i - 1].texture, tingkat[i], .5 / tingkat[i].width, .5 / tingkat[i].height); R.autoClear = false; for (let i = LAPIS - 1; i > 0; i--) gambar(naik, tingkat[i].texture, tingkat[i - 1], .5 / tingkat[i].width, .5 / tingkat[i].height); R.autoClear = true; }
        warna.setel.value.x = api.terangnya * (1 - .2 * api.tegang) * (1 - .86 * api.padam); warna.gelap.value = Math.min(.95, api.gelapnya + 1.1 * api.tegang + .5 * api.padam); // tegang: pinggir gambar meredup, meja tetap terang
        warna.pendar.value = tingkat[0].texture; warna.waktu.value.set(api.waktu, performance.now() / 1000 * 9, cam.aspect); { const v = 2 * Math.tan(cam.fov * Math.PI / 360), B = .06, g = warna.gerak.value; g.set(Math.max(-B, Math.min(B, api.sapu[0] / (v * cam.aspect))), Math.max(-B, Math.min(B, -api.sapu[1] / v))); } warna.titip.value = utama.samples ? 0 : 1; if (utama.samples) gambar(akhir, utama.texture, null, 0, 0); else { gambar(akhir, utama.texture, datar, 0, 0); gambar(mulus, datar.texture, null, 1 / w, 1 / h); }
        if (api.kaca?.aktif) { R.autoClear = false; R.render(api.kaca.kaca, api.kaca.datar); R.autoClear = true; } // yang menempel di layar
      },
    };
    return api;
  }
  root.BK.efek = efek;
})(self);
