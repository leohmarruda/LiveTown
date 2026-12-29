/* LiveTown sound: every sound is made in the browser from simple waves and noise, no audio files.
   Reads the simulation and never changes it. */
(() => {
  const DAY = window.LG.DAY,
    KEY = 'livegen-sound',
    rnd = Math.random,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let ctx = null,
    out = null,
    bus = null,
    noiseB = null,
    on = true,
    loops = {},
    lastT = -1,
    sim0 = null,
    logN = 0,
    due = {},
    voices = 0,
    V = null;
  try {
    on = localStorage.getItem(KEY) !== 'off';
  } catch {}
  function start() {
    if (ctx || !on) {
      if (ctx && on && ctx.state === 'suspended' && !document.hidden) ctx.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      ctx = new A();
    } catch {
      return;
    }
    out = ctx.createGain();
    out.gain.value = 0;
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = -16;
    c.ratio.value = 6;
    out.connect(c);
    c.connect(ctx.destination);
    bus = ctx.createGain();
    bus.connect(out);
    noiseB = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noiseB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    const loop = (type, f, q) => {
      const s = ctx.createBufferSource(),
        b = ctx.createBiquadFilter(),
        g = ctx.createGain();
      s.buffer = noiseB;
      s.loop = true;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = 0;
      s.connect(b);
      b.connect(g);
      g.connect(out);
      s.start(0, rnd() * 2);
      return { g: g.gain, f: b.frequency };
    };
    loops = {
      wind: loop('bandpass', 320, 0.8),
      rain: loop('highpass', 2600, 0.2),
      patter: loop('bandpass', 900, 0.6),
      fire: loop('bandpass', 700, 0.5),
      roar: loop('lowpass', 160, 0.5)
    };
    const o = ctx.createOscillator(),
      o2 = ctx.createOscillator(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.value = 52;
    o2.frequency.value = 26;
    f.type = 'lowpass';
    f.frequency.value = 260;
    g.gain.value = 0;
    o.connect(f);
    o2.connect(f);
    f.connect(g);
    g.connect(out);
    o.start();
    o2.start();
    loops.car = { g: g.gain, f: f.frequency, o: o.frequency, o2: o2.frequency };
    out.gain.setTargetAtTime(0.8, ctx.currentTime, 0.4);
  }
  const ease = (p, v, t = 0.25) => p.setTargetAtTime(v, ctx.currentTime, t);
  function chain(vol, pan, t, dur, a = 0.008) {
    const g = ctx.createGain(),
      T = ctx.currentTime + t;
    g.gain.setValueAtTime(0, T);
    g.gain.linearRampToValueAtTime(vol, T + a);
    g.gain.exponentialRampToValueAtTime(0.0008, T + dur);
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      p.connect(bus);
    } else g.connect(bus);
    return g;
  }
  function tone(P, f0, f1, dur, vol, o = {}) {
    // a note that slides from f0 to f1
    if (voices > 26) return;
    const T = ctx.currentTime + (o.at || 0),
      g = chain(vol * P.v, P.p, o.at || 0, dur, o.a),
      s = ctx.createOscillator();
    s.type = o.type || 'sine';
    s.frequency.setValueAtTime(f0, T);
    if (o.mid) {
      s.frequency.exponentialRampToValueAtTime(o.mid, T + dur * 0.4);
    }
    s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dur);
    let n = s;
    if (o.lp) {
      const b = ctx.createBiquadFilter();
      b.type = o.bp ? 'bandpass' : 'lowpass';
      b.frequency.value = o.lp;
      b.Q.value = o.q || 1;
      s.connect(b);
      n = b;
    }
    if (o.vib) {
      const l = ctx.createOscillator(),
        lg = ctx.createGain();
      l.frequency.value = o.vib;
      lg.gain.value = f0 * (o.depth || 0.04);
      l.connect(lg);
      lg.connect(s.frequency);
      l.start(T);
      l.stop(T + dur);
    }
    n.connect(g);
    voices++;
    s.onended = () => voices--;
    s.start(T);
    s.stop(T + dur + 0.03);
  }
  function hiss(P, f, q, dur, vol, o = {}) {
    if (voices > 26) return;
    const T = ctx.currentTime + (o.at || 0),
      g = chain(vol * 2.4 * P.v, P.p, o.at || 0, dur, o.a),
      s = ctx.createBufferSource(),
      b = ctx.createBiquadFilter();
    s.buffer = noiseB;
    b.type = o.type || 'bandpass';
    b.frequency.setValueAtTime(f, T);
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, T + dur);
    b.Q.value = q;
    s.connect(b);
    b.connect(g);
    voices++;
    s.onended = () => voices--;
    s.start(T, rnd() * 2);
    s.stop(T + dur + 0.03);
  }
  const bell = (P, f, vol, at = 0) => {
    for (const [k, v, d] of [
      [1, 1, 2.2],
      [2.01, 0.5, 1.4],
      [2.76, 0.3, 0.9],
      [5.4, 0.12, 0.4]
    ])
      tone(P, f * k, f * k, d, vol * v, { at });
  };
  /* What things sound like */
  const FX = {
    bark(P, big) {
      const f = big ? 330 : 470;
      for (let i = 0; i < 1 + Math.floor(rnd() * 2.4); i++) {
        tone(P, f * (1 + rnd() * 0.15), f * 0.55, 0.13, 0.34, { type: 'sawtooth', lp: 1300, q: 3, at: i * 0.24, mid: f * 1.5 });
        hiss(P, 1100, 1.2, 0.09, 0.16, { at: i * 0.24 });
      }
    },
    meow(P) {
      const f = 520 + rnd() * 160;
      tone(P, f, f * 0.8, 0.5, 0.13, { type: 'sawtooth', lp: 1500, q: 4, mid: f * 1.45, a: 0.06 });
    },
    hiss(P) {
      hiss(P, 4200, 0.6, 0.5, 0.2, { a: 0.05 });
      tone(P, 620, 300, 0.4, 0.12, { type: 'sawtooth', lp: 1800, vib: 26, depth: 0.2 });
    },
    cluck(P) {
      for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++)
        tone(P, 760 + rnd() * 160, 430, 0.06, 0.1, { type: 'square', lp: 1500, at: i * 0.15 });
    },
    peep(P) {
      for (let i = 0; i < 3; i++) tone(P, 2700, 3300, 0.06, 0.05, { at: i * 0.13 });
    },
    crow(P) {
      for (const [f, m, d, at] of [
        [520, 760, 0.17, 0],
        [640, 900, 0.15, 0.2],
        [700, 1080, 0.75, 0.38]
      ])
        tone(P, f, f * 0.8, d, 0.15, { type: 'sawtooth', lp: 2200, q: 2, mid: m, at, vib: 9, depth: 0.02 });
    },
    moo(P, calf) {
      const f = calf ? 210 : 125;
      tone(P, f, f * 0.82, 1.1, 0.3, { type: 'sawtooth', lp: 520, q: 3, mid: f * 1.18, a: 0.12 });
    },
    howl(P) {
      tone(P, 270, 250, 2.9, 0.3, { mid: 560, a: 0.4, vib: 5, depth: 0.015 });
      tone(P, 272, 240, 2.9, 0.09, { type: 'triangle', mid: 1110, a: 0.5 });
    },
    growl(P) {
      tone(P, 74, 56, 1.1, 0.5, { type: 'sawtooth', lp: 420, vib: 23, depth: 0.3, a: 0.1 });
      hiss(P, 300, 1, 0.9, 0.2, { a: 0.1 });
    },
    yip(P) {
      for (let i = 0; i < 3; i++) tone(P, 820, 560, 0.11, 0.13, { type: 'triangle', mid: 1250, at: i * 0.19 });
    },
    chirp(P, k) {
      const f = 2300 + (k % 7) * 260,
        n = 2 + (k % 4);
      for (let i = 0; i < n; i++)
        tone(P, f * (1 + (i % 2) * 0.12), f * (k % 2 ? 1.35 : 0.8), 0.07 + (k % 3) * 0.02, 0.045, {
          at: i * (0.1 + (k % 3) * 0.03)
        });
    },
    flap(P) {
      for (let i = 0; i < 4; i++) hiss(P, 1400, 0.8, 0.05, 0.11, { at: i * 0.06 });
    },
    splash(P, v = 1) {
      hiss(P, 1600, 0.5, 0.35, 0.2 * v, { to: 500 });
      tone(P, 420, 900, 0.09, 0.07 * v, { at: 0.04 });
    },
    chop(P) {
      hiss(P, 420, 1.2, 0.1, 0.34);
      tone(P, 190, 85, 0.11, 0.3, { type: 'triangle' });
    },
    clink(P) {
      tone(P, 2100 + rnd() * 500, 1900, 0.16, 0.08, { type: 'triangle' });
      hiss(P, 3400, 2, 0.05, 0.12);
    },
    hammer(P) {
      hiss(P, 900, 1.5, 0.06, 0.24);
      tone(P, 260, 150, 0.07, 0.18, { type: 'square', lp: 900 });
    },
    voice(P, f, mad) {
      const n = 2 + Math.floor(rnd() * 4);
      for (let i = 0; i < n; i++) {
        const p = f * (0.88 + rnd() * 0.3) * (mad ? 1.25 : 1);
        tone(P, p, p * (i === n - 1 ? 0.82 : 1.02), 0.1 + rnd() * 0.06, mad ? 0.3 : 0.17, {
          type: 'sawtooth',
          lp: 500 + rnd() * 1100,
          bp: 1,
          q: 3,
          at: i * (mad ? 0.1 : 0.135),
          a: 0.02
        });
      }
    },
    cry(P) {
      for (let i = 0; i < 2; i++)
        tone(P, 520, 400, 0.5, 0.15, { type: 'sawtooth', lp: 1500, q: 2, mid: 690, at: i * 0.62, a: 0.06, vib: 7, depth: 0.03 });
    },
    sob(P, f) {
      for (let i = 0; i < 3; i++) tone(P, f * 1.5, f * 1.15, 0.2, 0.06, { type: 'triangle', at: i * 0.26, a: 0.04 });
    },
    punch(P) {
      hiss(P, 260, 0.8, 0.1, 0.5);
      tone(P, 130, 55, 0.12, 0.45);
    },
    shot(P) {
      hiss(P, 1800, 0.3, 0.32, 0.8, { to: 250 });
      tone(P, 160, 40, 0.2, 0.6);
    },
    thunder(P) {
      hiss(P, 130, 0.4, 2.6, 1, { type: 'lowpass', to: 45, a: 0.05 });
      hiss(P, 600, 0.4, 0.4, 0.3, { to: 120 });
    },
    crack(P) {
      hiss(P, 1500 + rnd() * 2500, 3, 0.03, 0.22);
    },
    lute(P, i, long) {
      if (voices > 26) return;
      const f = 174.6 * Math.pow(2, [0, 2, 3, 5, 7, 9, 10, 12, 14, 15][i] / 12),
        b = string(f),
        s = ctx.createBufferSource(),
        g = chain(0.095 * P.v, P.p, 0, long ? 1.6 : 0.8, 0.004);
      s.buffer = b;
      s.connect(g);
      voices++;
      s.onended = () => voices--;
      s.start();
      s.stop(ctx.currentTime + (long ? 1.7 : 0.9));
    }, // a plucked string
    piano(P, i, long) {
      const f = 261.6 * Math.pow(2, [0, 2, 3, 5, 7, 9, 10, 12, 14, 15][i] / 12),
        d = long ? 2 : 1.1;
      tone(P, f, f, d, 0.032, { a: 0.006 });
      tone(P, f * 2.003, f * 2, d * 0.6, 0.012, { a: 0.004 });
      tone(P, f * 3.01, f * 3, d * 0.35, 0.005);
      hiss(P, 1500, 1, 0.02, 0.005);
      if (long) tone(P, f / 2, f / 2, d, 0.022, { a: 0.01 });
    }, // soft hammers on strings
    chisel(P) {
      hiss(P, 3600, 3, 0.035, 0.09);
      tone(P, 1500 + rnd() * 500, 1300, 0.05, 0.03, { type: 'triangle' });
    },
    cough(P, f) {
      for (let i = 0; i < 1 + rnd() * 2; i++) {
        hiss(P, 900, 1.1, 0.11, 0.16, { at: i * 0.24, to: 420 });
        tone(P, f * 1.5, f * 0.8, 0.1, 0.07, { type: 'sawtooth', lp: 900, at: i * 0.24 });
      }
    },
    drip(P) {
      const f = 900 + rnd() * rnd() * 2600;
      tone(P, f, f * (1.25 + rnd() * 0.5), 0.025 + rnd() * 0.05, 0.02 + rnd() * 0.035);
      if (rnd() < 0.3) hiss(P, 2500 + rnd() * 3500, 2, 0.02, 0.05);
    },
    gutter(P) {
      for (let i = 0, t = 0; i < 2 + rnd() * 5; i++, t += 0.05 + rnd() * 0.16)
        tone(P, 420 + rnd() * 500, 800 + rnd() * 700, 0.05, 0.035, { at: t });
    },
    whoosh(P) {
      hiss(P, 300, 0.5, 0.5, 0.3, { to: 900, a: 0.15 });
    },
    douse(P) {
      FX.splash(P, 1.5);
      hiss(P, 3800, 0.4, 1.1, 0.3, { to: 1800, a: 0.05, at: 0.18 });
    },
    hoof(P) {
      hiss(P, 850, 3, 0.045, 0.2);
      tone(P, 420, 260, 0.05, 0.1, { type: 'triangle' });
    },
    honk(P) {
      tone(P, 350, 345, 0.28, 0.2, { type: 'square', lp: 1300 });
      tone(P, 440, 436, 0.28, 0.16, { type: 'square', lp: 1300 });
    },
    scrape(P) {
      hiss(P, 3000, 1.4, 0.3, 0.05, { to: 2000, a: 0.1 });
    },
    drum(P, hi) {
      tone(P, hi ? 190 : 105, 55, 0.16, 0.3);
    },
    cricket(P) {
      for (let i = 0; i < 3; i++) tone(P, 4350, 4350, 0.035, 0.016, { at: i * 0.055 });
    },
    good(P) {
      [5, 7, 9].forEach((i, n) => setTimeout(() => ctx && on && ctx.state === 'running' && FX.piano(P, i, n === 2), n * 130));
    },
    crash(P) {
      hiss(P, 500, 0.5, 0.7, 0.5, { to: 160, a: 0.12 });
      hiss(P, 1800, 0.8, 0.45, 0.16, { at: 0.25 });
      tone(P, 95, 45, 0.3, 0.35, { at: 0.42 });
    },
    puffs(P) {
      hiss(P, 1300, 0.9, 0.14, 0.05);
    }
  };
  const strings = new Map();
  function string(f) {
    // noise in a short loop that loses its brightness, as a plucked string does
    if (strings.has(f)) return strings.get(f);
    const R = ctx.sampleRate,
      n = Math.round(R / f),
      len = Math.floor(R * 1.7),
      b = ctx.createBuffer(1, len, R),
      d = b.getChannelData(0);
    let q = 0;
    for (let i = 0; i < n; i++) {
      q = q * 0.45 + (rnd() * 2 - 1) * 0.55;
      d[i] = q;
    }
    for (let i = n; i < len; i++) d[i] = (d[i - n] + (i > n ? d[i - n - 1] : 0)) * 0.4982;
    strings.set(f, b);
    return b;
  }
  const tunes = {},
    player = c => (tunes[c.id] = tunes[c.id] || { i: 3 + (c.id % 4), next: 0, beat: 0.24 + (c.look || 0.5) * 0.16, n: 0 });
  function music(c, now, inst) {
    // each player has a tempo and walks up and down the scale, with rests and longer notes at the end of a phrase
    const m = player(c);
    if (now < m.next) return;
    if (now - m.next > 3) m.n = 0;
    m.n++;
    const end = m.n % 8 === 0;
    m.i = end
      ? [0, 4, 7][Math.floor(rnd() * 3)]
      : Math.max(0, Math.min(9, m.i + [-2, -1, -1, 0, 1, 1, 2, 3][Math.floor(rnd() * 8)]));
    if (rnd() > 0.12 || end) {
      const P = place(c.x, c.y);
      if (P && Math.abs(P.dx) < 1 && Math.abs(P.dy) < 1) {
        FX[inst](P, m.i, end);
        if (inst === 'piano' && rnd() < 0.3) FX.piano(P, Math.max(0, m.i - 2), 0);
      }
    } // only heard while the player is in view
    m.next = now + m.beat * (end ? 3 : rnd() < 0.25 ? 2 : rnd() < 0.2 ? 0.5 : 1);
  }
  let gust = 1,
    gustTo = 1,
    gustT = 0,
    damp = 0;
  const place = (x, y, far = 1) => {
    // louder near the middle of the view and when zoomed in; left and right follow the screen
    if (!V || !V.w) return null;
    const p = V.screen(x, y, 0.4),
      dx = (p[0] / V.w) * 2 - 1,
      dy = (p[1] / V.h) * 2 - 1,
      d = Math.hypot(dx, dy),
      v = clamp(1.35 - d * 0.75, 0, 1) * clamp(Math.sqrt(10 / V.zoom), 0.4, 1.15) * far;
    return v > 0.05 ? { v, p: clamp(dx, -1, 1) * 0.7, dx, dy } : null;
  };
  const all = { v: 1, p: 0 },
    every = (k, sec) => {
      const n = performance.now() / 1000;
      if ((due[k] || 0) > n) return false;
      due[k] = n + sec * (0.7 + rnd() * 0.6);
      return true;
    },
    at = (q, f, ...a) => {
      const P = place(q.x, q.y);
      if (P) f(P, ...a);
    };
  function frame(sim, view, speed, paused) {
    if (!ctx || !on || ctx.state !== 'running') return;
    V = view;
    const s = sim.s,
      now = performance.now() / 1000;
    if (sim !== sim0) {
      sim0 = sim;
      lastT = s.t;
      logN = s.log.length ? s.log[s.log.length - 1].t : 0;
    }
    const k = sim.sky,
      live = paused ? 0.35 : 1,
      ev = l => (s.events || []).some(e => e.card.look === l);
    ease(bus.gain, paused ? 0 : 1.9, 0.1);
    ease(
      loops.wind.g,
      ({ storm: 0.16, wind: 0.15, snow: 0.05, rain: 0.04 }[k] || 0.022) *
        live *
        (1 + Math.sin(now * 0.7) * 0.35 + Math.sin(now * 0.23) * 0.3),
      0.4
    );
    ease(loops.wind.f, 300 + Math.sin(now * 0.4) * 120 + (k === 'storm' || k === 'wind' ? 160 : 0), 0.5);
    const wet = sim.temp >= 1 && (k === 'rain' ? 1 : k === 'storm' ? 1.7 : 0);
    if (now > gustT) {
      gustT = now + 1.2 + rnd() * rnd() * 9;
      gustTo = rnd() < 0.16 ? 1.7 + rnd() * 0.7 : rnd() < 0.3 ? 0.25 + rnd() * 0.3 : 0.6 + rnd() * 0.7;
    }
    gust += (gustTo - gust) * 0.012;
    damp += ((wet ? 1 : 0) - damp) * (wet ? 0.004 : 0.0006); // showers swell and thin out, never on a beat
    ease(loops.rain.g, wet * 0.034 * gust * live, 0.35);
    ease(loops.rain.f, 1900 + gust * 900 + Math.sin(now * 0.31) * 300, 0.6);
    ease(loops.patter.g, wet * 0.03 * (1.5 - gust * 0.45) * live, 0.5);
    ease(loops.patter.f, 620 + gust * 330 + Math.sin(now * 0.53 + 2) * 160, 0.6);
    if (!paused && wet && rnd() < 0.1 + gust * 0.16) FX.drip({ v: 0.5 + rnd() * 0.7, p: rnd() * 1.8 - 0.9 });
    else if (!paused && damp > 0.15 && sim.temp >= 1 && rnd() < 0.02) FX.drip({ v: 0.5 + rnd() * 0.5, p: rnd() * 1.8 - 0.9 });
    if (!paused && wet && rnd() < 0.004) FX.gutter({ v: 0.8, p: rnd() * 1.6 - 0.8 });
    ease(loops.roar.g, (ev('tornado') ? 0.7 : ev('quake') ? 0.8 : ev('flood') ? 0.35 : k === 'storm' ? 0.08 : 0) * live, 0.5);
    let fire = 0;
    for (const o of s.objs)
      if (o.fire) {
        const P = place(o.x, o.y);
        if (P) fire = Math.max(fire, P.v);
      }
    for (const d of s.decor)
      if (d.fire) {
        const P = place(d.x, d.y);
        if (P) fire = Math.max(fire, P.v * 0.8);
      }
    ease(loops.fire.g, fire * 0.09 * live, 0.3);
    if (fire && !paused) {
      if (every('crack', 0.09)) FX.crack({ v: fire * (0.4 + rnd() * 0.9), p: rnd() - 0.5 });
      if (every('whoosh', 2.6)) FX.whoosh({ v: fire, p: rnd() - 0.5 });
    }
    let car = 0,
      spd = 0;
    for (const r of s.rides || [])
      if (r.rider && r.kind === 'car') {
        const P = place(r.x, r.y);
        if (P && P.v > car) {
          car = P.v;
          spd = r.spd || 0;
        }
      }
    ease(loops.car.g, paused ? 0 : car * 0.085, 0.15);
    ease(loops.car.o, 44 + spd * 26, 0.15);
    ease(loops.car.o2, 22 + spd * 13, 0.15);
    ease(loops.car.f, 190 + spd * 170, 0.15);
    if (paused) return;
    const T0 = lastT;
    lastT = s.t;
    const fresh = t => t != null && t > T0 && t <= s.t,
      night = sim.night;
    if (view.bolt != null && view.bolt < 0.35 && view.bolt > 0 && k === 'storm' && every('thunder', 5))
      setTimeout(() => ctx && on && FX.thunder({ v: 0.75, p: rnd() - 0.5 }), 350 + rnd() * 900);
    for (const c of s.cits) {
      const a = c.act,
        doing = a?.phase === 'do',
        f = (c.child ? 330 : c.gender === 'woman' ? 215 : c.gender === 'man' ? 125 : 165) * (0.9 + c.look * 0.2);
      if (fresh(c.hurt)) at(c, FX.punch);
      if (doing && fresh(a.shot) && a.with === 'gun') at(c, FX.shot);
      if (c.baby) {
        if (c.cry && every('cry' + c.id, 3.4)) at(c, FX.cry);
        continue;
      }
      if (!doing) continue;
      if (a.act === 'work' && every('w' + c.id, a.res === 'food' ? 7 : 1.1))
        at(
          c,
          a.res === 'wood'
            ? FX.chop
            : a.res === 'stone' || a.res === 'metal'
              ? FX.clink
              : a.res === 'food'
                ? P => FX.splash(P, 0.35)
                : FX.hammer
        );
      else if ((a.act === 'chat' || a.act === 'care' || a.act === 'learn') && every('c' + c.id, 2)) at(c, FX.voice, f);
      else if (['argue', 'fight'].includes(a.act) && every('c' + c.id, 1.4)) at(c, FX.voice, f, 1);
      else if (a.wet && every('s' + c.id, 1)) at(c, FX.splash, 0.5);
      else if (a.act === 'skate' && every('s' + c.id, 0.7)) at(c, FX.scrape);
      else if (sim.artOf(c, a) === 'music') music(c, now, sim.plays(c, a));
      else if (sim.artOf(c, a) === 'sculpt') {
        if (every('w' + c.id, 0.9)) at(c, FX.chisel);
      } else if (c.sick?.v > 28 && ['cold', 'flu', 'pneumonia'].includes(c.sick.k) && every('cough' + c.id, 11))
        at(c, FX.cough, f);
      else if (['repair', 'discard', 'fixline', 'solar', 'turbine'].includes(a.act)) {
        if (every('w' + c.id, 0.8)) at(c, FX.hammer);
      } else if (a.act === 'chop') {
        if (every('w' + c.id, 1.3)) at(c, FX.chop);
      } else if (a.act === 'exercise') {
        if (every('w' + c.id, 1.4)) at(c, FX.puffs);
      } else if (a.act === 'blame') {
        if (every('c' + c.id, 1.4)) at(c, FX.voice, f, 1);
      } else if (a.aff !== 'sleep' && sim.feeling(c, 45) === 'sad' && every('sob' + c.id, 7)) at(c, FX.sob, f);
    }
    if (s.fell && fresh(s.fell.t)) at(s.fell, FX.crash);
    for (const o of s.objs) if (o.line && fresh(o.line.thrown)) at(o, FX.douse);
    for (const o of s.objs) if (o.status === 'site' && o.paid && every('b' + o.id, 0.55)) at(o, FX.hammer);
    for (const r of s.rides || []) {
      if (fresh(r.honk)) at(r, FX.honk);
      if (r.rider && (r.kind === 'horse' || r.kind === 'wagon') && (r.spd || 0) > 0.1 && every('h' + r.id, 0.2)) at(r, FX.hoof);
    }
    for (const p of s.pets || []) {
      if (fresh(p.bark)) at(p, FX.bark, p.look > 0.5);
      if (p.st === 'fight' && p.kind === 'cat' && every('f' + p.id, 1)) at(p, FX.hiss);
      if (p.st === 'sleep') continue;
      const young = !sim.grownPet(p);
      if (p.kind === 'cow' && every('p' + p.id, 24)) at(p, FX.moo, young);
      if (p.kind === 'cat' && (fresh(p.love) || every('p' + p.id, 38))) at(p, FX.meow);
      if (p.kind === 'chicken' && every('p' + p.id, 11)) at(p, young ? FX.peep : FX.cluck);
      if (p.kind === 'chicken' && p.sex === 'm' && !young && sim.hour > 5.4 && sim.hour < 7 && every('crow', 9)) at(p, FX.crow);
    }
    for (const w of s.wild || []) {
      if (w.kind === 'bird' && !night) {
        if (w.st === 'flee' && every('fl' + w.id, 2)) at(w, FX.flap);
        else if (k !== 'storm' && every('w' + w.id, 6)) at(w, FX.chirp, w.id);
      }
      if (w.kind === 'fish' && fresh(w.jump)) at(w, FX.splash, 0.6);
      if (w.kind === 'wolf' && fresh(w.howl)) FX.howl({ v: 0.7, p: (place(w.x, w.y) || all).p });
      if (w.kind === 'bear' && every('bear', 6)) at(w, FX.growl);
      if (w.kind === 'fox' && w.st === 'home' && every('fox', 5)) at(w, FX.yip);
    }
    if (night && sim.temp > 9 && !wet && every('cricket', 0.5)) FX.cricket({ v: 1, p: rnd() * 1.6 - 0.8 });
    if (sim.mod('festival') && every('drum', 0.26)) FX.drum({ v: 0.22, p: 0 }, rnd() < 0.4);
    for (const l of s.log.slice(-6))
      if (l.t > logN) {
        if (/ is on fire!$/.test(l.text)) for (let i = 0; i < 7; i++) bell(all, i % 2 ? 620 : 740, 0.1, i * 0.21);
        else if (/get married/.test(l.text)) [0, 0.5, 1, 1.5].forEach((t, i) => bell(all, [523, 659, 784, 1047][i], 0.11, t));
        else if (/ is dead| kills | dies in their sleep|goodbye\.$/.test(l.text)) bell(all, 196, 0.2);
        else if (/ is born|comes of age|life goal/.test(l.text)) FX.good(all);
        else if (/^The town votes/.test(l.text)) {
          FX.hammer(all);
          setTimeout(() => ctx && FX.hammer(all), 220);
        } else if (/ opens(,|\.)/.test(l.text)) FX.good({ v: 0.7, p: 0 });
      }
    if (s.log.length) logN = Math.max(logN, s.log[s.log.length - 1].t);
  }
  function mute(v) {
    on = !v;
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {}
    if (on) {
      start();
      ctx && ease(out.gain, 0.8, 0.1);
    } else if (ctx) {
      ease(out.gain, 0, 0.04);
      setTimeout(() => !on && ctx && ctx.suspend(), 250);
    }
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, start, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    document.hidden ? ctx.suspend() : on && ctx.resume();
  });
  window.LGSound = {
    frame,
    mute,
    get muted() {
      return !on;
    },
    FX,
    get ctx() {
      return ctx;
    },
    get out() {
      return out;
    }
  };
})();
