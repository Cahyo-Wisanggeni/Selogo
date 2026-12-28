// Bahan PBR SELOGO: arah permukaan, tingkat kasar, dan nada warna untuk kayu, kain, anyaman, batu, pasir, tanah, dan aspal.
// Teksturnya tidak diunduh: sekali di awal, GPU menggambarnya dari rumus di bawah ini, lalu disimpan sebagai tekstur biasa.
// Isi satu tekstur: R dan G = kemiringan permukaan, B = kasar (0 licin, 1 kasar), A = nada (0,5 netral).
(function (root) {
  'use strict';
  const W = root.BK && root.BK.world; if (!W) return; const { T } = W;
  const JENIS = ['papan', 'anyam', 'kain', 'batu', 'pasir', 'tanah', 'aspal', 'kayu', 'liat', 'rajut', 'rambut'];
  const DERAU = `
    float acak(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float halus(vec2 p, vec2 n){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acak(mod(i, n)), acak(mod(i + vec2(1, 0), n)), f.x), mix(acak(mod(i + vec2(0, 1), n)), acak(mod(i + vec2(1, 1), n)), f.x), f.y); }
    float lapis(vec2 p, vec2 n){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * halus(p, n); p *= 2.; n *= 2.; a *= .5; } return s; }`;
  // xyz = tinggi, kasar, nada. Semua polanya bersambung di tepi 0..1.
  const POLA = {
    papan: `float k = u.x * 5., j = floor(k), g = fract(k), s = acak(vec2(j, 3.)), y = u.y + s; float sam = fract(y * 1. + s), sela = smoothstep(0., .035, min(g, 1. - g)) * smoothstep(0., .006, min(sam, 1. - sam));
      float t = lapis(vec2(u.x * 60. + s * 40., u.y * 3.), vec2(60., 3.)), b = lapis(vec2(u.x * 15. + t * .6, u.y * 2.), vec2(15., 2.)), r = abs(sin((b * 5. + g * 1.2) * 6.283)); return vec3(sela * (.75 + .16 * t + .07 * r) + .04 * g, mix(.95, .3 + .35 * t, sela), .5 + (s - .5) * .5 + (t - .5) * .5 - (1. - r) * .1 - (1. - sela) * .45);`,
    kayu: `float t = lapis(vec2(u.x * 48., u.y * 3.), vec2(48., 3.)), b = lapis(vec2(u.x * 6. + t * .5, u.y * 1.), vec2(6., 1.)), r = abs(sin(b * 26.)); return vec3(.5 + .28 * t + .08 * r, .32 + .4 * t, .5 + (t - .5) * .6 - (1. - r) * .16);`,
    anyam: `vec2 p = u * 32.; vec2 i = floor(p), f = fract(p) - .5; float gan = step(mod(i.x + i.y, 4.), 1.5), k = mod(i.x + i.y, 2.), a = (gan > .5 ? f.x : f.y) + (k - .5), m = gan > .5 ? f.y : f.x; float h = cos(m * 2.7) * (1. - .28 * a * a), serat = halus(vec2(gan > .5 ? u.y * 256. : u.x * 256., (gan > .5 ? u.x : u.y) * 24.), vec2(256., 24.)), l = lapis(u * 5., vec2(5.)); float bilah = acak(gan > .5 ? vec2(i.y, 1.) : vec2(i.x, 2.)); return vec3(h * .55 + serat * .12, .6 + .3 * serat, .5 + (bilah - .5) * .2 + (h - .8) * .35 + (serat - .5) * .2 + (l - .5) * .22);`, // anyaman pandan: bilah menyilang dua-dua
    kain: `vec2 p = u * 40.; vec2 i = floor(p), f = fract(p) - .5; float gan = mod(i.x + i.y, 2.), h = gan > .5 ? cos(f.x * 3.1416) : cos(f.y * 3.1416); float l = lapis(u * 6., vec2(6.)); return vec3(h * .5 + l * .3, .78 + .2 * (1. - h), .5 + (h - .6) * .22 + (l - .5) * .26);`,
    batu: `vec2 p = u * vec2(5., 10.); float j = floor(p.y); p.x += mod(j, 2.) * .5; vec2 i = vec2(mod(floor(p.x), 5.), j), f = fract(p); vec2 q = min(f, 1. - f) * vec2(2., 1.); float n = lapis(u * 24., vec2(24.)), sela = smoothstep(.02, .13 + n * .05, min(q.x, q.y)); float s = acak(i); return vec3(sela * (.7 + s * .14 + n * .2), mix(.95, .35 + n * .5, sela), .5 + (s - .5) * .5 + (n - .5) * .5 - (1. - sela) * .4);`,
    pasir: `float w = lapis(u * 4., vec2(4.)), g = lapis(u * 90., vec2(90.)), r = .5 + .5 * sin((u.y * 11. + w * 2.2) * 6.283); r = pow(r, .7); return vec3(r * .5 + g * .22 + w * .3, .8 + g * .2, .5 + (r - .5) * .22 + (g - .5) * .4 + (w - .5) * .3);`,
    tanah: `float w = lapis(u * 7., vec2(7.)), g = lapis(u * vec2(110., 46.) + w, vec2(110., 46.)), b = lapis(u * 28., vec2(28.)); return vec3(w * .4 + g * .5 + b * .2, .82 + g * .18, .5 + (g - .5) * .85 + (w - .5) * .5);`,
    aspal: `float g = lapis(u * 120., vec2(120.)), w = lapis(u * 5., vec2(5.)), b = smoothstep(.62, .75, halus(u * 90., vec2(90.))); return vec3(g * .5 + b * .3 + w * .2, .55 + g * .4, .5 + (g - .5) * .6 + b * .16 + (w - .5) * .3);`,
    liat: `float g = lapis(u * 40., vec2(40.)), w = lapis(u * 6., vec2(6.)); return vec3(g * .35 + w * .5, .5 + g * .35, .5 + (w - .5) * .22 + (g - .5) * .14);`,
  };
  // rajutan: kolom tusukan berbentuk V. rambut: helai halus dalam gumpalan yang memanjang.
  POLA.rajut = `vec2 p = u * vec2(9., 11.); float x = abs(fract(p.x) - .5) * 2., t = fract(p.y + x * .5), h = pow(sin(3.1416 * t), .55) * smoothstep(0., .24, x) * smoothstep(1., .74, x), s = lapis(u * vec2(70., 90.), vec2(70., 90.)), b = lapis(u * 5., vec2(5.)); return vec3(h * .8 + s * .2, .72 + .28 * (1. - h), .5 + (h - .62) * .34 + (s - .5) * .28 + (b - .5) * .16);`;
  POLA.rambut = `float n = lapis(vec2(u.x * 12., u.y * 2.), vec2(12., 2.)), g = abs(fract(u.x * 14. + n * .9) - .5) * 2., s = lapis(vec2(u.x * 120. + n * 4., u.y * 3.), vec2(120., 3.)), k = lapis(vec2(u.x * 46., u.y * 2.), vec2(46., 2.)); return vec3(pow(g, .6) * .55 + s * .3 + k * .3, .2 + .4 * s + .22 * (1. - g), .5 + (g - .6) * .22 + (s - .5) * .5 + (k - .5) * .34);`;
  let R = null; const jadi = {};
  function siapkan(renderer) { R = renderer; }
  function tekstur(nama) { // dibuat saat pertama dipakai, lalu dipakai bersama
    if (jadi[nama]) return jadi[nama]; const px = Math.min(root.innerWidth, root.innerHeight) < 600 ? 512 : 1024;
    const rt = new T.WebGLRenderTarget(px, px, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min(8, R.capabilities.getMaxAnisotropy()) });
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `precision highp float; varying vec2 vU; ${DERAU} vec3 pola(vec2 u){ ${POLA[nama]} } void main(){ float e = 1. / ${px.toFixed(1)}; vec3 c = pola(vU); float x = pola(vU + vec2(e, 0.)).x, y = pola(vU + vec2(0., e)).x; vec2 n = clamp((c.x - vec2(x, y)) * ${(px / 40).toFixed(1)}, -1., 1.); gl_FragColor = vec4(n * .5 + .5, clamp(c.y, 0., 1.), clamp(c.z, 0., 1.)); }` });
    const g = new T.PlaneGeometry(2, 2), s = new T.Scene(), q = new T.Mesh(g, m); q.frustumCulled = false; s.add(q); const dulu = R.getRenderTarget(); R.setRenderTarget(rt); R.render(s, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); R.setRenderTarget(dulu); g.dispose(); m.dispose();
    return jadi[nama] = rt.texture;
  }
  // Pantulan lantai: diisi efek.js tiap bingkai. kuat 0 = tidak ada gambar cermin, lantainya memantulkan warna langit saja.
  const cermin = { uCermin: { value: null }, uCerminM: { value: new T.Matrix4() }, uCerminK: { value: 0 }, uLangit: { value: new T.Color() }, uWaktu: { value: 0 } };
  /* jenis: pola permukaannya; skala: ulangan per satuan; kuat: dalamnya relief; nada: beda warna; kasar: [licin, kasar]
     tiga: benda bersisi banyak, polanya ditempel dari tiga arah. lantai: { basah, kilap, riak } = genangan, pantulan dasar, dan air yang beriak */
  function pbr({ jenis = 'liat', skala = 1, kuat = 1, nada = 1, kasar = [.4, .95], tiga = false, lantai = null, putar = false, ...o }) {
    const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .8, ...o }), u = { uPola: { value: tekstur(jenis) }, uP: { value: new T.Vector4(skala, kuat, nada, 0) }, uKasar: { value: new T.Vector2(...kasar) }, uLantai: { value: new T.Vector4(lantai?.basah || 0, lantai?.kilap || 0, lantai?.riak || 0, 0) }, ...(lantai ? cermin : {}) };
    m.userData.pbr = u; const uv = putar ? 'vP.zx' : 'vP.xz';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vN0;' + (lantai ? ' varying vec3 vDunia;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = transformed; vN0 = objectNormal;' + (lantai ? ' vDunia = (modelMatrix * vec4(transformed, 1.)).xyz;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP, vN0; uniform sampler2D uPola; uniform vec4 uP, uLantai; uniform vec2 uKasar; uniform mat3 normalMatrix;
        ${lantai ? `varying vec3 vDunia; uniform sampler2D uCermin; uniform mat4 uCerminM; uniform float uCerminK, uWaktu; uniform vec3 uLangit; ${DERAU}` : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 pl; vec3 miring; ${tiga ? `{ vec3 w = pow(abs(normalize(vN0)), vec3(5.)); w /= w.x + w.y + w.z; vec4 a = texture2D(uPola, vP.zy * uP.x), b = texture2D(uPola, vP.xz * uP.x), c = texture2D(uPola, vP.xy * uP.x); pl = a * w.x + b * w.y + c * w.z; miring = vec3(0., a.g - .5, a.r - .5) * w.x + vec3(b.r - .5, 0., b.g - .5) * w.y + vec3(c.r - .5, c.g - .5, 0.) * w.z; }` : `pl = texture2D(uPola, ${uv} * uP.x); miring = ${putar ? 'vec3(pl.g - .5, 0., pl.r - .5)' : 'vec3(pl.r - .5, 0., pl.g - .5)'};`}
        ${lantai ? `float noda = halus(vP.xz * .55, vec2(97.)) * .65 + halus(vP.xz * 1.9 + 7., vec2(91.)) * .35, basah = smoothstep(1. - uLantai.x, 1.08 - uLantai.x, noda + (.5 - pl.a) * .12); miring *= 1. - basah * .94; if (uLantai.z > 0.) { vec2 a = vP.xz * 2.3; miring.xz += (vec2(halus(a + uWaktu * .35, vec2(89.)), halus(a.yx * 1.3 - uWaktu * .3, vec2(83.))) - .5) * uLantai.z; }` : ''}
        diffuseColor.rgb *= 1. + (pl.a - .5) * 1.5 * uP.z; ${lantai ? 'diffuseColor.rgb *= 1. - basah * .42;' : ''}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(uKasar.x, uKasar.y, pl.b); ${lantai ? 'roughnessFactor = mix(roughnessFactor, .06, basah);' : ''}`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + normalMatrix * miring * uP.y * 1.6);')
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>${lantai ? `
        { vec3 arah = normalize(cameraPosition - vDunia); float f = pow(1. - clamp(arah.y, 0., 1.), 3.), licin = mix(uLantai.y * (1. - roughnessFactor * .7), .62, basah), k = clamp(licin * (.34 + .9 * f), 0., .92); vec3 langit = uLangit * (.55 + .6 * f), r = langit;
          if (uCerminK > 0.) { vec4 q = uCerminM * vec4(vDunia, 1.); vec2 c = q.xy / q.w * .5 + .5 + miring.xz * .075 * uP.y; r = mix(langit, textureLod(uCermin, c, roughnessFactor * 5.).rgb, uCerminK * smoothstep(0., .04, min(min(c.x, 1. - c.x), min(c.y, 1. - c.y)))); }
          gl_FragColor.rgb = mix(gl_FragColor.rgb, r, k); }` : ''}`);
    };
    m.customProgramCacheKey = () => ['pbr', tiga, !!lantai, putar].join(); return m;
  }
  /* Tokoh: satu bahan untuk seluruh badan. Jenis permukaannya dititipkan di warna titik (merah + 2 x jenis):
     0 kulit, 1 rambut, 2 rajut, 3 kain celana, 4 kulit sepatu, 5 licin, 6 tepian rajut bergaris, 7 rambut keriting. */
  const nuansa = { uTepi: { value: new T.Color('#fff') }, uTepiK: { value: .2 }, uBayang: { value: new T.Vector3(1, 1, 1) }, uRinci: { value: 1 } };
  function tokoh() {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.5 }), u = { ...nuansa, uKulit: { value: tekstur('liat') }, uRambut: { value: tekstur('rambut') }, uRajut: { value: tekstur('rajut') }, uKain: { value: tekstur('kain') } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vN0; varying float vJ;').replace('#include <color_vertex>', '#include <color_vertex>\nvJ = floor(color.r * .5 + .001); vColor.r -= vJ * 2.;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = transformed; vP.y *= length(modelMatrix[1].xyz) / max(length(modelMatrix[0].xyz), 1e-5); vN0 = objectNormal;'); // lengan diregangkan, polanya tidak
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP, vN0; varying float vJ; uniform sampler2D uKulit, uRambut, uRajut, uKain; uniform vec3 uTepi, uBayang; uniform float uTepiK, uRinci; uniform mat3 normalMatrix;
        vec4 tiga(sampler2D t, float k, vec3 n, vec3 px, vec3 py, out vec3 g){ vec3 w = pow(abs(n), vec3(5.)); w /= w.x + w.y + w.z; vec3 q = vP * k; px *= k; py *= k; vec4 a = textureGrad(t, q.zy, px.zy, py.zy), b = textureGrad(t, q.xz, px.xz, py.xz), c = textureGrad(t, q.xy, px.xy, py.xy); g = vec3(0., a.g - .5, a.r - .5) * w.x + vec3(b.r - .5, 0., b.g - .5) * w.y + vec3(c.r - .5, c.g - .5, 0.) * w.z; return a * w.x + b * w.y + c * w.z; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 n0 = normalize(vN0), miring = vec3(0.), px = dFdx(vP), py = dFdy(vP); vec4 pl = vec4(.5); int jn = int(vJ + .5); float kasar = jn == 5 ? .22 : jn == 4 ? .42 : jn == 1 || jn == 7 ? .5 : jn == 0 ? .5 : .9, nada = 0.;
        if (uRinci > .5) {
          if (jn == 0) { pl = tiga(uKulit, 3.6, n0, px, py, miring); miring *= .26; nada = .32; kasar = mix(.4, .62, pl.b); }
          else if (jn == 1) { float K = 3., a = atan(vP.x, vP.z - .015) / 6.2832; vec2 c = vec2(a * K, vP.y * .9 + length(vP.xz) * .5), gx = dFdx(c), gy = dFdy(c); gx.x -= K * floor(gx.x / K + .5); gy.x -= K * floor(gy.x / K + .5); pl = textureGrad(uRambut, c, gx, gy); float r = length(vP.xz) + 1e-4; vec3 sisi = vec3(vP.z, 0., -vP.x) / r; miring = sisi * (pl.r - .5) * 1.5 * smoothstep(.02, .1, r); nada = 1.05; kasar = mix(.24, .72, pl.b); }
          else if (jn == 2) { pl = tiga(uRajut, 2.25, n0, px, py, miring); miring *= 1.15; nada = 1.; kasar = .8 + .2 * pl.b; }
          else if (jn == 3) { pl = tiga(uKain, 1.5, n0, px, py, miring); miring *= .9; nada = .9; kasar = .75 + .25 * pl.b; }
          else if (jn == 4) { pl = tiga(uKulit, 5., n0, px, py, miring); miring *= .7; nada = .7; kasar = mix(.3, .55, pl.b); }
          else if (jn == 6) { float r = length(vP.xz) + 1e-4, a = atan(vP.x, vP.z), f = a * floor(r * 150.), b = sin(f), w = clamp(1.6 - r * 150. * (length(px) + length(py)), 0., 1.); pl = tiga(uRajut, 2.4, n0, px, py, miring); miring = miring * .4 + vec3(vP.z, 0., -vP.x) / r * cos(f) * -.32 * w; pl.a += b * .12 * w; nada = 1.1; }
          else if (jn == 7) { vec3 g2; pl = tiga(uKulit, 5.5, n0, px, py, miring); vec4 q = tiga(uKulit, 1.9, n0.yzx, px, py, g2); miring = miring * 3.2 + g2 * 1.4; pl.a = (pl.a + q.a) * .5; nada = 1.7; kasar = .62; }
        }
        diffuseColor.rgb *= 1. + (pl.a - .5) * 1.5 * nada;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = kasar;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 halusN = normal; normal = normalize(normal + normalMatrix * miring * 1.6);')
        .replace('#include <opaque_fragment>', `
        { float nv = clamp(dot(halusN, normalize(vViewPosition)), 0., 1.), atas = .55 + .45 * (inverseTransformDirection(halusN, viewMatrix)).y, t = pow(1. - nv, 3.), l = dot(outgoingLight, vec3(.2126, .7152, .0722)); // warna bayangan dan cahaya tepinya mengikuti latar
          outgoingLight *= mix(uBayang, vec3(1.), smoothstep(.02, .42, l)); if (jn == 0) outgoingLight += diffuseColor.rgb * vec3(1., .34, .24) * (.09 * pow(1. - nv, 2.) + .025); // kulit: cahaya merembes hangat di tepinya
          outgoingLight += uTepi * uTepiK * t * atas * (jn == 2 || jn == 3 || jn == 6 ? .7 : 1.) * (.25 + diffuseColor.rgb); }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'tokoh'; return m;
  }
  root.BK.bahan = { tokoh, nuansa, siapkan, tekstur, pbr, cermin, JENIS };
})(self);
