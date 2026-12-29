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
    const warna = { pendar: { value: null }, kuat: { value: 0 }, bayang: { value: new T.Color() }, terang: { value: new T.Color() }, setel: { value: new T.Vector4(1, 1, 1, 0) }, gelap: { value: 0 }, gerak: { value: new T.Vector2() } };
    const akhir = bikin(`uniform sampler2D pendar; uniform float kuat, gelap; uniform vec3 bayang, terang; uniform vec4 setel; uniform vec2 gerak; // setel: pajanan, kontras, pekat. gerak: sejauh mana gambar bergeser selama satu bidikan
      vec3 ambil(){ vec3 c = texture2D(t, u).rgb; if (dot(gerak, gerak) > 4e-6) { vec2 a = (u - vec2(.5, .1)) * vec2(1.5, 1.); vec2 g = gerak * smoothstep(.18, .5, length(a)); c = vec3(0.); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; for (int i = 0; i < 9; i++) c += min(texture2D(t, u + g * ((float(i) + n) / 8. - .5)).rgb, vec3(6.)); c /= 9.; } return c; } // kabur gerak saat menoleh cepat; kartu di tangan ikut kamera, jadi tetap tajam
      void main(){ vec3 c = ambil(); if (kuat > 0.) c += texture2D(pendar, u).rgb * kuat; c *= setel.x; float l = dot(c, vec3(.2126, .7152, .0722)), k = smoothstep(0., .75, l); c *= mix(bayang, terang, k); // warna bayangan dan warna cahaya dibedakan
        l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, setel.z), 0.); c = pow(c / .22, vec3(setel.y)) * .22; c = mix(c, .82 + .18 * (1. - exp((.82 - c) / .18)), step(.82, c)); // bahu lembut: yang sangat terang tidak langsung putih rata
        vec2 q = u - .5; c *= 1. - gelap * smoothstep(.28, .85, length(q * vec2(1.05, 1.))); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`, warna);
    // Penghalus tepi untuk mutu 1 dan 0: satu tahap di akhir (FXAA). Di GPU bawaan jauh lebih murah daripada MSAA, yang memakan sepertiga waktu gambarnya.
    const datar = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), mulus = bikin(`
      float L(vec2 q){ return dot(texture2D(t, q).rgb, vec3(.299, .587, .114)); }
      void main(){ vec3 m = texture2D(t, u).rgb; float a = L(u - p), b = L(u + vec2(p.x, -p.y)), c = L(u + vec2(-p.x, p.y)), d = L(u + p), e = dot(m, vec3(.299, .587, .114)), lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
        if (hi - lo < max(.035, hi * .09)) { gl_FragColor = vec4(m, 1.); return; }
        vec2 g = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float r = 1. / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * .03125, .0078125)); g = clamp(g * r, -8., 8.) * p;
        vec3 x = .5 * (texture2D(t, u - g * .16667).rgb + texture2D(t, u + g * .16667).rgb), y = x * .5 + .25 * (texture2D(t, u - g * .5).rgb + texture2D(t, u + g * .5).rgb); float l = dot(y, vec3(.299, .587, .114)); gl_FragColor = vec4(l < lo || l > hi ? x : y, 1.); }`, {});
    const gambar = (m, dari, ke, sx, sy) => { m.uniforms.t.value = dari; m.uniforms.p.value.set(sx, sy); layar.material = m; R.setRenderTarget(ke); R.render(S, mata); };

    let mutu = 2, w = 1, h = 1; const kam = new T.PerspectiveCamera(), pos = new T.Vector3(), rot = new T.Matrix4(), lihat = new T.Vector3(), arah = new T.Vector3(); kam.matrixAutoUpdate = false;
    function ukur(cw, ch, dpr) { // hasilnya dpr yang benar-benar dipakai
      const d = Math.min(dpr, Math.sqrt(MAKS / (cw * ch))); w = Math.max(2, Math.round(cw * d)); h = Math.max(2, Math.round(ch * d)); utama.setSize(w, h); datar.setSize(w, h); const k = w * h > 1.4e6 ? .4 : .5; pantul.setSize(Math.round(w * k), Math.round(h * k)); let a = w, b = h; for (const x of tingkat) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); x.setSize(a, b); } return d;
    }
    function bercermin(adegan, cam, sembunyi) { // kamera yang sama, dibalik terhadap bidang lantai
      pos.setFromMatrixPosition(cam.matrixWorld); rot.extractRotation(cam.matrixWorld); arah.set(0, 0, -1).applyMatrix4(rot); lihat.copy(pos).add(arah); pos.y = 2 * FLOOR - pos.y; lihat.y = 2 * FLOOR - lihat.y; kam.up.set(0, 1, 0).applyMatrix4(rot); kam.up.y *= -1; kam.position.copy(pos); kam.lookAt(lihat); kam.updateMatrix(); kam.matrixWorld.copy(kam.matrix); kam.matrixWorldInverse.copy(kam.matrixWorld).invert();
      kam.projectionMatrix.copy(cam.projectionMatrix); kam.projectionMatrix.elements[8] *= -1; kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); P.cermin.uCerminM.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); // gambarnya terbalik kiri-kanan, jadi geseran tengahnya juga dibalik
      const v = sembunyi.map(o => o.visible); for (const o of sembunyi) o.visible = false; P.cermin.uCermin.value = null; R.setRenderTarget(pantul); R.render(adegan, kam); sembunyi.forEach((o, i) => { o.visible = v[i]; }); P.cermin.uCermin.value = pantul.texture;
    }
    const api = {
      hdr: setengah, get mutu() { return mutu; }, set mutu(x) { mutu = x; const n = x > 1 ? 4 : 0; if (utama.samples !== n) { utama.samples = n; utama.dispose(); } P.nuansa.uRinci.value = x > 0 ? 1 : 0; }, utama, ukur, kaca: null, // versi hemat: karakternya kembali polos
      suasana(t) { const g = t.nuansa; warna.bayang.value.set(...g.bayang); warna.terang.value.set(...g.terang); warna.setel.value.set(...g.setel, 0); api.terangnya = g.setel[0]; api.gelapnya = g.gelap; api.pendar = g.pendar; P.cermin.uLangit.value.set(t.kabut[1]); const [w, k, b] = t.tokoh; P.nuansa.uTepi.value.set(w); P.nuansa.uTepiK.value = k; P.nuansa.uBayang.value.set(...b); },
      gerak: { set(vy, vp) { const l = Math.hypot(vy, vp), k = mutu > 0 ? Math.min(1, Math.max(0, (l - 1.1) / 1.6)) * .0085 : 0; api.sapu = [vy * k, vp * k]; } }, tegang: 0, terangnya: 1, gelapnya: 0, sapu: [0, 0], padam: 0, // laju menoleh (radian per detik)
      render(adegan, cam, sembunyi, waktu, hemat) {
        P.cermin.uWaktu.value = waktu; if (mutu > 1 && setengah) { if (!hemat || !P.cermin.uCermin.value) bercermin(adegan, cam, sembunyi); P.cermin.uCerminK.value = 1; } else P.cermin.uCerminK.value = 0;
        R.setRenderTarget(utama); R.render(adegan, cam); const terang = mutu > 0 && setengah; warna.kuat.value = terang ? api.pendar : 0;
        if (terang) { gambar(ambil, utama.texture, tingkat[0], .5 / w, .5 / h); for (let i = 1; i < LAPIS; i++) gambar(turun, tingkat[i - 1].texture, tingkat[i], .5 / tingkat[i].width, .5 / tingkat[i].height); R.autoClear = false; for (let i = LAPIS - 1; i > 0; i--) gambar(naik, tingkat[i].texture, tingkat[i - 1], .5 / tingkat[i].width, .5 / tingkat[i].height); R.autoClear = true; }
        warna.setel.value.x = api.terangnya * (1 - .2 * api.tegang) * (1 - .86 * api.padam); warna.gelap.value = Math.min(.95, api.gelapnya + 1.1 * api.tegang + .5 * api.padam); // tegang: pinggir gambar meredup, meja tetap terang
        warna.pendar.value = tingkat[0].texture; { const v = 2 * Math.tan(cam.fov * Math.PI / 360), B = .06, g = warna.gerak.value; g.set(Math.max(-B, Math.min(B, api.sapu[0] / (v * cam.aspect))), Math.max(-B, Math.min(B, -api.sapu[1] / v))); } if (mutu > 1) gambar(akhir, utama.texture, null, 0, 0); else { gambar(akhir, utama.texture, datar, 0, 0); gambar(mulus, datar.texture, null, 1 / w, 1 / h); }
        if (api.kaca?.aktif) { R.autoClear = false; R.render(api.kaca.kaca, api.kaca.datar); R.autoClear = true; } // yang menempel di layar
      },
    };
    return api;
  }
  root.BK.efek = efek;
})(self);
