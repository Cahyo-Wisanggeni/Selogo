// Suara SELOGO: efek dan musik latar, semuanya disintesis di browser (Web Audio), tanpa berkas audio.
// Jalur: efek -> bus efek, musik -> bus musik, keduanya -> limiter -> speaker. Slider dikuadratkan supaya terasa merata.
(function (root) {
  const BK = root.BK = root.BK || {};
  let ctx, out, last, fx, tune, hiss, vol = { fx: .75, music: .45 }, level = 0, want = false, timer = 0, next = 0, step = 0;
  const curve = v => v * v;
  const safe = f => (...a) => { try { return f(...a); } catch { /* suara yang gagal tidak boleh menghalangi permainan */ } };
  function wake() { // browser hanya mengizinkan suara setelah ada sentuhan
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      ctx = new AC(); out = ctx.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 12; out.attack.value = .003; out.release.value = .2; last = ctx.createGain(); last.gain.value = .72; out.connect(last).connect(ctx.destination); // sisakan ruang supaya tidak pecah
      fx = ctx.createGain(); fx.gain.value = curve(vol.fx) * 1.1; fx.connect(out); tune = ctx.createGain(); tune.gain.value = curve(vol.music) * 1.6; tune.connect(out);
      hiss = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (want) roll();
  }
  /* ---------- alat ---------- */
  const env = (bus, t, peak, len, a = .006) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(bus); return g; };
  function note(bus, f, t, len, peak, type = 'triangle', f2) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len * .8); o.connect(env(bus, t, peak, len)); o.start(t); o.stop(t + len + .03); return o; }
  function noise(bus, f, t, len, peak, q = .8, type = 'bandpass', f2) { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = hiss; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; n.connect(b).connect(env(bus, t, peak, len)); n.start(t, Math.random() * .2, len + .05); }
  const wobble = () => .94 + Math.random() * .12; // sedikit beda tiap kali supaya tidak seperti mesin
  const wood = (t, f, p) => { note(fx, f * wobble(), t, .12, p, 'sine', f * .82); note(fx, f * 2.7, t, .05, p * .4, 'triangle'); noise(fx, f * 3, t, .025, p * .5, 1.5); }; // kentongan

  const KIT = {
    draw: t => noise(fx, 2600 * wobble(), t, .13, .55, .9, 'bandpass', 5200), deal: t => noise(fx, 3600 * wobble(), t, .06, .34, 1.1),
    drop: t => { noise(fx, 1300 * wobble(), t, .07, .65, .8); note(fx, 170, t, .09, .45, 'sine', 80); },
    pick: t => { noise(fx, 4200, t, .035, .18, 1.4); note(fx, 520 * wobble(), t, .05, .07, 'sine'); }, tap: t => { note(fx, 420, t, .06, .16, 'sine', 300); noise(fx, 2200, t, .02, .15, 1); },
    tick: t => wood(t, 980, .2), turn: t => { wood(t, 620, .5); wood(t + .13, 620, .5); wood(t + .3, 820, .55); },
    skill: t => { [392, 494, 587, 784].forEach((f, i) => note(fx, f, t + i * .055, .2, .26)); noise(fx, 900, t, .3, .16, .7, 'bandpass', 5000); },
    ace: t => { [330, 415, 494, 659, 831].forEach((f, i) => { note(fx, f, t + i * .06, .3, .24); note(fx, f * 2, t + i * .06, .2, .07, 'sine'); }); noise(fx, 700, t, .45, .2, .6, 'bandpass', 7000); },
    steal: t => { note(fx, 300, t, .16, .3, 'triangle', 760); note(fx, 760, t + .15, .2, .26, 'triangle', 380); noise(fx, 1500, t, .2, .3, .7, 'bandpass', 4200); },
    flip: t => { noise(fx, 3000, t, .05, .5, 1); note(fx, 700, t + .03, .1, .14, 'sine', 940); }, join: t => { note(fx, 523, t, .12, .22); note(fx, 784, t + .09, .2, .24); },
    tawa: t => { [620, 700, 620, 720, 600, 660].forEach((f, i) => note(fx, f * wobble(), t + i * .09, .08, .2, 'triangle', f * .8)); }, kaget: t => { note(fx, 420, t, .22, .28, 'triangle', 1150); }, marah: t => { [0, .13, .26].forEach(d => note(fx, 170, t + d, .11, .3, 'sawtooth', 120)); },
    tepuk: t => { for (let i = 0; i < 9; i++) noise(fx, 1700 * wobble(), t + i * .15, .06, .5, .9); }, lempar: t => { noise(fx, 700, t, .34, .3, .9, 'bandpass', 2600); }, kena: t => { noise(fx, 500, t, .1, .6, .7); note(fx, 210, t, .14, .4, 'sine', 90); }, bunga: t => { [784, 988, 1319].forEach((f, i) => note(fx, f, t + i * .07, .22, .2)); }, kata: t => { note(fx, 660, t, .07, .2, 'sine', 880); note(fx, 990, t + .06, .1, .14, 'sine'); },
    dadu: t => { [0, .09, .2, .3, .43, .55, .7, .84].forEach((d, i) => { wood(t + d, 1100 + (i % 3) * 170, .62 - i * .055); noise(fx, 2600 * wobble(), t + d, .03, .3 - i * .025, 1.2); }); }, cocok: t => { [659, 880, 1175].forEach((f, i) => note(fx, f, t + i * .07, .22, .24)); },
    colek: t => { [0, .16, .32].forEach((d, i) => { wood(t + d, 760 + i * 90, .6); }); note(fx, 1175, t + .46, .25, .2); },
    win: t => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { note(fx, f, t + i * .11, i === 6 ? .8 : .22, .3); note(fx, f / 2, t + i * .11, .24, .14, 'sine'); }); [0, .22, .44, .55, .66].forEach(d => wood(t + d, 700, .32)); noise(fx, 5000, t + .66, .8, .16, .5, 'highpass'); },
    end: t => { [587, 523, 440, 392].forEach((f, i) => note(fx, f, t + i * .15, i === 3 ? .6 : .26, .26)); },
  };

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
    wake: safe(wake), play: safe(k => { if (ctx?.state === 'running' && vol.fx > 0) KIT[k]?.(ctx.currentTime + .005); }),
    volume: safe((f, m) => { vol = { fx: f / 100, music: m / 100 }; if (ctx) { fx.gain.setTargetAtTime(curve(vol.fx) * 1.1, ctx.currentTime, .02); tune.gain.setTargetAtTime(curve(vol.music) * 1.6, ctx.currentTime, .05); } }),
    music: safe((on, l = 0) => { want = on; level = l; if (on) roll(); else { clearInterval(timer); timer = 0; } }),
    _: { BEAT, beat: (c, bus, i, t, l) => { const o = [ctx, tune, hiss, level]; ctx = c; tune = bus; level = l; if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const d = hiss.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; } beat(i, t); [ctx, tune, hiss, level] = o; }, KIT, nodes: () => ctx && { ctx, out: last, fx, tune } },
  };
})(self);
