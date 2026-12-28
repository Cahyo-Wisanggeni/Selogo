// Suara SELOGO: efek dan musik latar, semuanya disintesis di browser (Web Audio), tanpa berkas audio.
// Jalur: efek -> bus efek, musik -> bus musik, keduanya -> limiter -> speaker. Slider dikuadratkan supaya terasa merata.
(function (root) {
  const BK = root.BK = root.BK || {};
  let ctx, out, last, fx, tune, redup, gema, hiss, vol = { fx: .75, music: .45 }, level = 0, want = false, timer = 0, next = 0, step = 0;
  const curve = v => v * v;
  const safe = f => (...a) => { try { return f(...a); } catch { /* suara yang gagal tidak boleh menghalangi permainan */ } };
  function rakit(c) { // semua jalur suara; dipakai juga oleh alat uji lewat OfflineAudioContext
    ctx = c; out = ctx.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 12; out.attack.value = .003; out.release.value = .2; last = ctx.createGain(); last.gain.value = .72; out.connect(last).connect(ctx.destination); // sisakan ruang supaya tidak pecah
    fx = ctx.createGain(); fx.gain.value = curve(vol.fx) * 1.1; fx.connect(out); tune = ctx.createGain(); tune.gain.value = curve(vol.music) * 1.6; redup = ctx.createGain(); tune.connect(redup).connect(out);
    const sr = ctx.sampleRate; hiss = ctx.createBuffer(1, sr, sr); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = Math.floor(sr * 1.9), ir = ctx.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += (Math.random() * 2 - 1 - y) * (.75 - .6 * u); x[i] = i < sr * .012 ? 0 : y * (1 - u) ** 2.6; } } // gaung ruang besar, makin lama makin gelap
    gema = ctx.createGain(); const ruang = ctx.createConvolver(), balik = ctx.createGain(); ruang.buffer = ir; balik.gain.value = .5; gema.connect(fx); gema.connect(ruang).connect(balik).connect(fx);
  }
  function wake() { // browser hanya mengizinkan suara setelah ada sentuhan
    if (!ctx) { const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; rakit(new AC()); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (want) roll();
  }
  /* ---------- alat ---------- */
  const env = (bus, t, peak, len, a = .006) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(bus); return g; };
  function note(bus, f, t, len, peak, type = 'triangle', f2) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len * .8); o.connect(env(bus, t, peak, len)); o.start(t); o.stop(t + len + .03); return o; }
  function noise(bus, f, t, len, peak, q = .8, type = 'bandpass', f2) { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = hiss; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; n.connect(b).connect(env(bus, t, peak, len)); n.start(t, Math.random() * .2, len + .05); }
  const wobble = () => .94 + Math.random() * .12; // sedikit beda tiap kali supaya tidak seperti mesin
  const wood = (t, f, p) => { note(fx, f * wobble(), t, .12, p, 'sine', f * .82); note(fx, f * 2.7, t, .05, p * .4, 'triangle'); noise(fx, f * 3, t, .025, p * .5, 1.5); }; // kentongan

  /* ---------- alat untuk momen besar; semuanya lewat gaung ---------- */
  function dentum(t, p = .8, f = 52) { note(gema, f * 3, t, .75, p, 'sine', f); note(gema, f * 4.4, t, .3, p * .5, 'triangle', f * 2); note(gema, f * 9.5, t, .2, p * .42, 'triangle', f * 5); noise(gema, 720, t, .16, p * .9, .7, 'bandpass', 320); noise(gema, 260, t, .3, p * .7, .6, 'lowpass', 90); noise(gema, 2400, t, .03, p * .35, .8); } // nada tengahnya supaya tetap terasa di speaker HP
  function taiko(t, p = .6, f = 92) { f *= .97 + Math.random() * .06; note(gema, f * 1.9, t, .34, p, 'sine', f); note(gema, f * 6.4, t, .13, p * .5, 'triangle', f * 3.6); noise(gema, 950, t, .07, p * 1.1, .8, 'bandpass', 480); }
  function desir(t, len, p, f, f2, a = .5) { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = hiss; n.loop = true; b.type = 'bandpass'; b.Q.value = .8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); n.connect(b).connect(env(gema, t, p, len, len * a)); n.start(t, Math.random() * .5); n.stop(t + len + .05); }
  function tiup(t, fs, len, p, buka = 2600, a = .025) { // akor tiup: gergaji berlapis yang tapisnya membuka lalu menutup
    const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .9; l.frequency.setValueAtTime(320, t); l.frequency.exponentialRampToValueAtTime(buka, t + Math.min(.12, len * .3) + a); l.frequency.exponentialRampToValueAtTime(420, t + len); l.connect(env(gema, t, p, len, a));
    for (const f of fs) for (const g of [-7, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = g; const v = ctx.createGain(); v.gain.value = .5 / Math.sqrt(fs.length); o.connect(v).connect(l); o.start(t); o.stop(t + len + .05); }
  }
  const genta = (t, f, p, len = 1.1) => [[1, 1], [2.01, .5], [2.76, .34], [5.4, .16]].forEach(([k, q]) => note(gema, f * k, t, len / Math.sqrt(k), p * q, 'sine')); // lonceng logam
  const simbal = (t, p, len = .9) => { noise(gema, 6500, t, Math.min(.95, len), p, .4, 'highpass'); noise(gema, 3800, t, .3, p * .6, .8); };
  const naik = (t, len, p) => { desir(t, len, p, 260, 6200, .94); const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(98, t); o.frequency.exponentialRampToValueAtTime(392, t + len); const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(300, t); l.frequency.exponentialRampToValueAtTime(2400, t + len); o.connect(l).connect(env(gema, t, p * .55, len, len * .94)); o.start(t); o.stop(t + len + .05); };
  const senyap = (t, len, ke = .25) => { if (!redup) return; const g = redup.gain; g.cancelScheduledValues(t); g.setTargetAtTime(ke, t, .04); g.setTargetAtTime(1, t + len, .35); }; // musik mengalah sebentar

  const KIT = { // x: tingkat atau urutan, hanya dipakai sebagian bunyi
    draw: t => { desir(t, .17, .6, 1300, 5600, .6); note(fx, 190, t + .1, .1, .22, 'sine', 120); }, deal: t => { noise(fx, 3400 * wobble(), t, .06, .4, 1.1); note(fx, 210 * wobble(), t + .012, .07, .24, 'sine', 110); },
    drop: t => { noise(fx, 1500 * wobble(), t, .06, .75, .8); note(gema, 210, t, .2, .62, 'sine', 62); noise(gema, 420, t, .12, .4, .7, 'lowpass'); },
    pick: t => { noise(fx, 4200, t, .035, .2, 1.4); note(fx, 520 * wobble(), t, .06, .1, 'sine', 620); }, tap: t => { note(fx, 330, t, .08, .24, 'sine', 170); noise(fx, 2200, t, .02, .17, 1); },
    tick: t => { wood(t, 980, .26); note(gema, 130, t, .1, .22, 'sine', 80); }, turn: t => { taiko(t, .6, 98); taiko(t + .15, .8, 82); genta(t + .3, 587, .15, .9); tiup(t + .3, [294, 440], .5, .2, 1900); },
    detik: (t, x = 3) => { const p = .5 + (5 - x) * .1; note(gema, 150, t, .16, p, 'sine', 52); note(gema, 150, t + .19, .2, p * .75, 'sine', 48); wood(t, 1200 + (5 - x) * 110, .3); }, habis: t => { senyap(t, .9); dentum(t, .7); tiup(t, [147, 156, 208], .9, .42, 1300); },
    skill: t => { senyap(t, 1); desir(t, .26, .5, 400, 5000, .8); dentum(t + .2, .8, 56); tiup(t + .2, [196, 294, 392, 494], .85, .5, 3000); [784, 988, 1175].forEach((f, i) => note(gema, f, t + .26 + i * .06, .35, .13)); },
    ace: t => { senyap(t, 1.7); desir(t, .34, .55, 300, 6200, .85); taiko(t, .55, 80); taiko(t + .15, .7, 86); dentum(t + .32, 1, 46); simbal(t + .32, .3); tiup(t + .32, [147, 220, 294, 349, 440], 1.5, .62, 3200); genta(t + .34, 1175, .16, 1.4); [587, 698, 880, 1175].forEach((f, i) => note(gema, f, t + .5 + i * .08, .5, .15)); },
    steal: t => { desir(t, .3, .7, 500, 5200, .7); note(gema, 240, t, .22, .34, 'triangle', 820); dentum(t + .24, .55, 62); note(gema, 760, t + .24, .3, .2, 'triangle', 330); },
    flip: t => { desir(t, .11, .55, 1200, 4800, .6); note(gema, 660, t + .05, .16, .17, 'sine', 990); note(fx, 180, t + .06, .09, .26, 'sine', 100); }, join: t => { taiko(t, .4, 120); [392, 587, 784].forEach((f, i) => note(gema, f, t + .04 + i * .08, .35, .2)); },
    tawa: t => { [620, 700, 620, 720, 600, 660].forEach((f, i) => note(gema, f * wobble(), t + i * .09, .08, .22, 'triangle', f * .8)); }, kaget: t => { note(gema, 420, t, .22, .3, 'triangle', 1150); dentum(t + .16, .45, 70); }, marah: t => { [0, .13, .26].forEach((d, i) => { note(gema, 170, t + d, .11, .32, 'sawtooth', 120); taiko(t + d, .4 + i * .12, 78); }); },
    tepuk: t => { for (let i = 0; i < 9; i++) noise(gema, 1700 * wobble(), t + i * .15, .06, .5, .9); }, lempar: t => desir(t, .36, .6, 500, 3200, .6), kena: t => { noise(gema, 520, t, .12, .8, .7); dentum(t, .65, 58); }, bunga: t => { [784, 988, 1319, 1568].forEach((f, i) => genta(t + i * .07, f, .14, .7)); }, kuah: t => { noise(gema, 700, t, .2, .85, .6); dentum(t, .6, 64); desir(t + .02, .32, .5, 900, 220, .8); [1180, 940].forEach((f, i) => note(gema, f, t + .05 + i * .11, .16, .16, 'triangle')); for (let i = 0; i < 4; i++) note(gema, 300 * wobble(), t + .2 + i * .09, .08, .2, 'sine', 150); }, basah: t => { desir(t, .42, .85, 5200, 700, .5); noise(gema, 3400, t + .02, .34, .7, .5); dentum(t + .03, .35, 80); for (let i = 0; i < 7; i++) note(gema, (700 + (i * 7 % 5) * 170) * wobble(), t + .22 + i * .075, .07, .18, 'sine', 1500); }, kata: t => { note(fx, 660, t, .07, .22, 'sine', 880); note(gema, 990, t + .06, .12, .16, 'sine'); },
    dadu: t => { senyap(t, 1.1, .4); [0, .09, .2, .3, .43, .55, .7, .84].forEach((d, i) => { wood(t + d, 1050 + (i % 3) * 170, .66 - i * .05); note(gema, 165 * wobble(), t + d, .1, .5 - i * .035, 'sine', 80); noise(fx, 2600 * wobble(), t + d, .03, .32 - i * .025, 1.2); }); desir(t, .95, .22, 300, 2600, .9); },
    cocok: t => { senyap(t, .8); dentum(t, .6, 62); tiup(t, [220, 330, 440], .6, .36, 2800); [880, 1109, 1319, 1760].forEach((f, i) => genta(t + .03 + i * .065, f, .13, .8)); }, tangkis: t => { dentum(t, .7, 66); [523, 1390, 2210].forEach((f, i) => note(gema, f, t, .7 - i * .15, .22 - i * .05, 'triangle')); noise(gema, 5200, t, .12, .5, 1.2); },
    colek: t => { [0, .16, .32].forEach((d, i) => { taiko(t + d, .5 + i * .13, 100 + i * 14); wood(t + d, 760 + i * 90, .4); }); genta(t + .46, 880, .2, .9); },
    undi: t => { senyap(t, 5.2, .18); desir(t, .5, .75, 250, 4200, .7); dentum(t + .1, .9, 48); tiup(t + .1, [110, 165, 220], 1.1, .42, 1500); }, tik: (t, x = 0) => { wood(t, 900 + x * 130, .2); }, genderang: (t, x = 0) => taiko(t, .26 + .42 * x, 80 + 34 * x), tegang: t => naik(t, .95, .42),
    henti: (t, x = 0) => { dentum(t, .72 + x * .1, 60 - x * 4); noise(gema, 3000, t, .06, .5, .8); const akor = [[147, 220, 294], [175, 262, 349], [196, 294, 392], [147, 220, 294, 370, 440, 587]][x] || [147, 220, 294]; tiup(t, akor, x === 3 ? 1.6 : .6, x === 3 ? .72 : .42, x === 3 ? 3800 : 2400); genta(t + .02, [587, 698, 784, 1175][x] || 587, .15, x === 3 ? 1.5 : .7); if (x === 3) { simbal(t, .34, .95); taiko(t + .14, .6, 70); taiko(t + .28, .75, 62); } },
    terbang: t => { desir(t, .5, .5, 600, 5200, .5); [0, .1, .2, .3].forEach((d, i) => note(gema, [440, 587, 740, 880][i], t + d, .25, .1, 'sine')); }, terpilih: t => { senyap(t, .8); dentum(t, .85, 52); tiup(t, [147, 220, 294], .8, .46, 2600); genta(t + .02, 880, .16, 1); },
    win: t => { senyap(t, 3.4, .12); for (let i = 0; i < 6; i++) taiko(t + i * .07, .3 + i * .09, 74 + i * 5); dentum(t + .44, 1, 44); simbal(t + .44, .38, .95); tiup(t + .44, [131, 196, 262, 330, 392], .5, .62, 3000); tiup(t + .92, [175, 262, 349, 440], .42, .58, 3000); dentum(t + 1.32, 1, 46); simbal(t + 1.32, .4, .95); tiup(t + 1.32, [131, 196, 262, 392, 523, 659], 1.9, .78, 4200, .04); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { note(gema, f, t + 1.36 + i * .09, .5, .2); genta(t + 1.36 + i * .09, f * 2, .05, .7); }); [1.6, 1.86, 2.0, 2.14].forEach((d, i) => taiko(t + d, .5 + i * .08, 78)); },
    end: t => { senyap(t, 2.2, .15); [0, .16, .32].forEach((d, i) => taiko(t + d, .4 + i * .12, 76)); dentum(t + .5, .9, 44); tiup(t + .5, [110, 165, 220, 262], .7, .5, 1700); tiup(t + 1.1, [98, 147, 196, 247], 1.3, .5, 1300, .06); genta(t + 1.1, 392, .2, 1.6); },
  };
  const JEDA = { deal: 24, tik: 40, tick: 30, draw: 40, drop: 40 }, akhir = {}; // bunyi yang sama tidak menumpuk pada saat yang sama

  /* ---------- musik: petikan ala keroncong, bas, suling, dan kendang yang masuk saat kartu menipis ---------- */
  const BEAT = 60 / 96 / 2, N = m => 440 * 2 ** ((m - 69) / 12);
  const CHORD = { C: [48, 60, 64, 67], A: [45, 60, 64, 69], F: [41, 60, 65, 69], G: [43, 59, 62, 67], D: [50, 57, 62, 65] };
  const BARS = ['C', 'A', 'F', 'G', 'C', 'A', 'D', 'C'], _ = 0;
  const SONG = [[76, _, 79, _, 81, 79, 76, _], [81, _, 79, 76, _, 72, _, _], [77, _, 81, _, 84, 81, 77, _], [79, _, _, 76, 74, _, _, _], [76, _, 79, _, 81, 79, 76, _], [84, _, 81, 79, _, 76, _, _], [74, _, 77, _, 81, _, 79, _], [76, 74, 72, _, _, _, _, _]];
  const pluck = (f, t, p, len = .34) => { note(tune, f, t, len, p, 'triangle'); note(tune, f * 2.01, t, len * .45, p * .32, 'sine'); };
  function flute(f, t, len, p) { const o = ctx.createOscillator(), h = ctx.createOscillator(), v = ctx.createOscillator(), d = ctx.createGain(), g = env(tune, t, p, len, .05); o.type = h.type = v.type = 'sine'; o.frequency.value = f; h.frequency.value = f * 2; v.frequency.value = 5.2; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * .009, t + .22); v.connect(d); d.connect(o.frequency); const k = ctx.createGain(); k.gain.value = .16; h.connect(k).connect(g); o.connect(g); for (const x of [o, h, v]) { x.start(t); x.stop(t + len + .05); } }
  function beat(i, t) {
    const bar = Math.floor(i / 8) % 8, k = i % 8, round = Math.floor(i / 64), c = CHORD[BARS[bar]], sw = k % 2 ? BEAT * .1 : 0; t += sw;
    if (k === 0 || k === 4 || (k === 7 && bar % 2)) { const m = k === 4 ? c[0] + 7 : k === 7 ? c[0] + 4 : c[0]; note(tune, N(m), t, .5, .5, 'sine'); note(tune, N(m) * 2, t, .16, .12, 'triangle'); }
    pluck(N(c[1 + [0, 2, 1, 2, 0, 2, 1, 2][k]] + (k % 2 ? 12 : 0)), t, k % 2 ? .15 : .11);
    const m = SONG[bar][k]; if (m && (level < 1 || round % 2 === 0)) { let len = 1; while (k + len < 8 && !SONG[bar][k + len]) len++; flute(N(m), t, Math.min(4, len) * BEAT * 1.05, level < 1 ? .17 : .11); }
    if (level >= 1) noise(tune, 7000, t, k % 2 ? .05 : .03, k % 2 ? .09 : .05, .8, 'highpass');
    if (level >= 2) { if (k === 0 || k === 3 || k === 6) note(tune, 150, t, .22, .5, 'sine', 68); if (k === 2 || k === 5 || k === 7) { noise(tune, 1900, t, .06, .3, 1.4); note(tune, 330, t, .07, .16, 'sine', 260); } }
  }
  function roll() {
    if (timer || !ctx || !want) return; next = ctx.currentTime + .08; step = 0;
    timer = setInterval(safe(() => { if (ctx.state !== 'running') { next = ctx.currentTime + .1; return; } if (next < ctx.currentTime - .5) next = ctx.currentTime + .05; while (next < ctx.currentTime + .2) { if (vol.music > 0) beat(step, next); step++; next += BEAT; } }), 60);
  }
  document.addEventListener('visibilitychange', safe(() => { if (tune) tune.gain.setTargetAtTime(document.hidden ? 0 : curve(vol.music) * 1.6, ctx.currentTime, .15); }));

  BK.sound = {
    wake: safe(wake), play: safe((k, x) => { if (ctx?.state !== 'running' || !(vol.fx > 0)) return; const kini = performance.now(); if (kini - (akhir[k] ?? -1e4) < (JEDA[k] ?? 60)) return; akhir[k] = kini; KIT[k]?.(ctx.currentTime + .005, x); }),
    volume: safe((f, m) => { vol = { fx: f / 100, music: m / 100 }; if (ctx) { fx.gain.setTargetAtTime(curve(vol.fx) * 1.1, ctx.currentTime, .02); tune.gain.setTargetAtTime(curve(vol.music) * 1.6, ctx.currentTime, .05); } }),
    music: safe((on, l = 0) => { want = on; level = l; if (on) roll(); else { clearInterval(timer); timer = 0; } }),
    _: { BEAT, beat: (c, bus, i, t, l) => { const o = [ctx, tune, hiss, level]; ctx = c; tune = bus; level = l; if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const d = hiss.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; } beat(i, t); [ctx, tune, hiss, level] = o; }, KIT, rakit, nodes: () => ctx && { ctx, out: last, fx, tune } },
  };
})(self);
