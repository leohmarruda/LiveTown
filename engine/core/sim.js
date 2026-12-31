/* LiveTown, the simulation itself: state, clock and the order in which things happen. State is plain JSON (sim.s). */
(root => {
  'use strict';
  const L = root.LG;

  const { clamp, SIZES, setSize, DAY, YEAR, NEEDS, SEASON, AIR, genderOf, isChild, OLD, lawSay, GOALS } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  class Sim {
    constructor(s) {
      this.s = s;
      this.P = L.settings(s.tune); // the town's own numbers, by theme
      if (!s.size) s.size = 26;
      if (s.size !== N) setSize(s.size);
      if (!s.sky) {
        const a = AIR[s.card.climate] || AIR.temperate;
        s.sky = { k: 'sunny', off: 0, until: 0, temp: a.temp[a.start], cover: a.start === 3 ? 0.8 : 0, wet: 0, said: a.start };
        s.sky.off =
          (((a.start * DAY * SEASON - Math.floor(s.t / DAY) * DAY) % (DAY * SEASON * 4)) + DAY * SEASON * 4) % (DAY * SEASON * 4);
      }
      this.reindex();
      if (s.cits.length && !s.rides) this.firstRides();
      if (s.cits.length && !s.pets) this.firstPets();
      for (const p of s.pets || [])
        if (p.b0 == null) {
          const F = s.pets.filter(q => q.kind === p.kind && q.sex);
          p.sex = F.filter(q => q.sex === 'f').length <= F.filter(q => q.sex === 'm').length ? 'f' : 'm';
          this.animate(p);
        }
      if (!s.wild) {
        s.wild = [];
        if (s.cits.length) {
          const L = this.wildLife();
          for (const k in L)
            for (let n = 0; n < L[k]; n++) {
              const p = this.wildPlace(k);
              if (p) this.addWild(k, p[0], p[1]);
            }
        }
      }
      if (s.yr !== 2 && s.yr !== 3) {
        if (s.yr !== undefined || s.cits.some(c => c.loss || c.tally?.care || c.retired || c.raised) || s.t > 200)
          for (const c of s.cits) if (c.b0 != null) c.b0 = s.t - (s.t - c.b0) * 2;
      } // towns saved when a year took one day
      if (s.yr !== 3) {
        for (const c of s.cits) if (c.b0 != null) this.setAge(c, (s.t - c.b0) / YEAR);
        s.yr = 3;
      } // towns saved when grown-ups aged as fast as children
      if (s.rides && s.cits.length && !s.kerb) {
        s.kerb = 1;
        for (const r of s.rides)
          if (!r.rider) {
            r.bay = null;
            const q = this.freeSpot(r.x, r.y, r);
            if (q) {
              r.x = q.x;
              r.y = q.y;
              r.face = q.f;
            }
          }
      }
      for (const c of s.cits)
        if (c.b0 === undefined && (!c.body || c.body === 'person')) {
          if (c.born != null) {
            c.b0 = c.born;
            c.raised = 1;
          } else if (isChild(c)) {
            this.setAge(c, 7);
            if (c.child) c.raised = 1;
          } else this.setAge(c, 20 + Math.floor(Math.pow((c.look * 997) % 1, 1.25) * 42));
        }
      for (const c of s.cits) if (!c.goal || !GOALS[c.goal.type]) this.setGoal(c);
      for (const c of s.cits) if (!c.gender) c.gender = genderOf(c.name, c.look);
      for (const r of s.rides || []) if (r.owner === undefined) r.owner = r.kind === 'car' ? (this.driver()?.id ?? null) : null;
    }
    driver() {
      const A = this.s.cits.filter(c => !isChild(c) && !['beast', 'bird'].includes(c.body));
      return A.find(c => c.job === 'trader') || A.sort((a, b) => b.money - a.money)[0];
    }
    static create(card, seed) {
      const size = SIZES[card.size] || 26;
      setSize(size);
      const s = {
        size,
        seed: seed >>> 0,
        rng: seed >>> 0,
        t: 84,
        card,
        res: {},
        treasury: 0,
        tiles: [],
        decor: [],
        spots: {},
        objs: [],
        cits: [],
        laws: [],
        proposal: null,
        log: [],
        mods: [],
        nid: 1,
        stats: {
          attempts: 0,
          first: 0,
          repaired: 0,
          simplified: 0,
          failed: 0,
          waits: [],
          byAI: 0,
          byRules: 0,
          aiCalls: 0,
          crimes: 0,
          fines: 0,
          unexpressed: [],
          hist: []
        }
      };
      const sim = new Sim(s);
      sim.build();
      return sim;
    }
    static setSize(n) {
      setSize(n);
    }
    /* Changes one of the town's own numbers */
    setNumber(theme, key, v) {
      // changing how fast grown-ups age must not change how old anyone is now
      const aged = theme === 'life' && key === 'adultYear' ? this.s.cits.filter(c => c.b0 != null).map(c => [c, this.yearsOld(c)]) : [];
      const T = this.s.tune || (this.s.tune = {});
      (T[theme] = T[theme] || {})[key] = v;
      L.checkTune(this.s);
      this.P = L.settings(this.s.tune);
      for (const [c, a] of aged) this.setAge(c, a);
    }
    clone() {
      return new Sim(JSON.parse(JSON.stringify(this.s)));
    }
    rnd() {
      let t = (this.s.rng = (this.s.rng + 0x6d2b79f5) | 0);
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    ri(n) {
      return Math.floor(this.rnd() * n);
    }
    one(a) {
      return a[this.ri(a.length)];
    }
    get day() {
      return Math.floor(this.s.t / DAY) + 1;
    }
    get hour() {
      return (this.s.t % DAY) / 12;
    }
    get night() {
      return this.hour >= 21 || this.hour < 6;
    }
    log(k, text, ids = []) {
      this.s.log.push({ t: this.s.t, k, text, ids });
      if (this.s.log.length > 400) this.s.log.shift();
    }
    c(id) {
      return this.s.cits.find(c => c.id === id);
    }
    o(id) {
      if (id < 0) {
        const i = -id - 1,
          d = this.s.decor.find(d => d.k === 'tree' && d.x === i % N && d.y === ((i / N) | 0));
        return d && this.treeFire(d);
      }
      return this.s.objs.find(o => o.id === id);
    }
    mod(k) {
      return this.s.mods.some(m => m.k === k && m.until > this.s.t);
    }

    step() {
      const s = this.s;
      s.t++;
      for (const f of L.STEP) this[f](); // the order is in modules.js
      const cold = this.temp < 3;
      for (const c of s.cits) this.feelings(c);
      for (const c of s.cits) if (!c.dead && !c.gone && !c.baby) this.tick(c, cold);
      if (s.cits.some(c => c.gone)) for (const c of s.cits.filter(c => c.gone)) this.leave(c);
      if (s.fallen?.length) s.fallen = s.fallen.filter(f => f.until > s.t);
      this.spread();
      for (const o of s.objs) this.tickObj(o);
      if (s.objs.some(o => o.gone)) {
        s.objs = s.objs.filter(o => !o.gone);
        this.reindex();
      }
      if (s.auto) this.inspire();
      if (s.t % DAY === 0) this.newDay();
      if (s.t % DAY === 216) this.politics();
      for (const w of s.wakes || [])
        if (s.t === w.t + 4) {
          const g = s.objs.find(o => o.card.grave && o.card.name.endsWith(' ' + w.name)),
            n = g ? s.cits.filter(c => Math.abs(c.x - g.x) + Math.abs(c.y - g.y) < 4).length : 0;
          if (n) {
            this.log('love', `${n} ${n === 1 ? 'person stands' : 'people stand'} at ${w.name}’s grave to say goodbye.`);
            s.stats.wakes = (s.stats.wakes || 0) + 1;
            s.stats.mourners = (s.stats.mourners || 0) + n;
          }
        }
      if (s.t % 24 === 0) {
        s.stats.hist.push([s.t, Math.round(this.avgMood()), Math.round(this.feud())]);
        if (s.stats.hist.length > 240) s.stats.hist.shift();
      }
      s.mods = s.mods.filter(m => m.until > s.t);
    }
    starving(c) {
      return (c.empty || 0) >= 96;
    } // eight hours on an empty stomach; ordinary hunger is never news
    foodWhy(c) {
      return this.starving(c) ? 'They are starving' : 'It is time to eat';
    }
    tick(c, cold) {
      const s = this.s,
        n = c.needs,
        slp = c.act?.aff === 'sleep' && c.act.phase === 'do';
      c.px = c.x;
      c.py = c.y;
      const P = this.P.life;
      n.food = clamp(n.food - (slp ? 0.1 : 0.27) * P.hunger);
      n.rest = clamp(n.rest + (slp ? 0.8 : -0.24 * P.tiredness));
      n.belonging = clamp(n.belonging - (slp ? 0.06 : 0.17) * P.loneliness);
      n.meaning = clamp(n.meaning - (slp ? 0.04 : 0.12) * P.restlessness);
      if (s.t % 12 === c.id % 12) {
        this.drift(c);
        this.mindHour(c);
      }
      if (c.loss && s.t % 12 === c.id % 12) this.sorrowing(c);
      if (c.child && s.t % 24 === c.id % 24 && s.t - (c.cared ?? c.b0 ?? 0) > DAY * 1.6) {
        this.feel(c, 'sad', 9);
        n.belonging = clamp(n.belonging - 3);
        if (s.t % 96 < 24) this.remember(c, 'Nobody has had time for me.', 3);
      }
      if (s.t % 24 === c.id % 24 || !c.wear) this.dress(c);
      const k0 = this.sky,
        harsh = k0 === 'storm' ? 0.1 : k0 === 'heat' && !this.night ? 0.05 : this.temp < -8 ? 0.04 : k0 === 'rain' ? 0.02 : 0;
      if (harsh && !slp && !this.indoors(c)) {
        n.rest = clamp(n.rest - harsh);
        if (k0 === 'storm') n.safety = clamp(n.safety - 0.12);
      }
      if (c.undressed && this.temp < 6) n.rest = clamp(n.rest - 0.15);
      if (s.t % 24 === c.id % 24 || c.regard == null) {
        let v = 0,
          w = 0;
        for (const q of s.cits)
          if (q !== c && !q.baby) {
            v += q.rel[c.id] || 0;
            w++;
          }
        c.regard = w ? v / w : 0;
        this.goalCheck(c);
      }
      const calm =
          46 +
          (this.o(c.home) ? 14 : -14) +
          Math.min(12, c.money * 0.5) +
          (this.night && !this.sheltered(c) ? (cold ? -26 : -16) : 0),
        esteem = clamp(38 + c.regard * 0.5 + Math.min(12, c.money * 0.3) + (c.reached?.length ? 8 : 0), 8, 85);
      n.safety = clamp(n.safety + (calm - n.safety) * 0.011);
      n.status = clamp(n.status + (esteem - n.status) * 0.009); // safety and esteem settle where a person's circumstances put them
      const m = NEEDS.reduce((a, k) => a + Math.min(n[k], 75), 0) / 4.5;
      c.mood += (clamp(m - (c.sorrow || 0) * 22) - c.mood) * 0.03;
      c.empty = n.food < 1 ? (c.empty || 0) + 1 : 0;
      if (n.food < 1 && s.t % 40 === 0) {
        n.rest = clamp(n.rest - 10);
        if (this.starving(c) && c.starve !== this.day) {
          c.starve = this.day;
          this.log('event', `${c.name} is starving.`, [c.id]);
          this.remember(c, 'I had nothing to eat for hours.', 4);
          c.grief.food = (c.grief.food || 0) + 1;
        }
      }
      if (c.carry) {
        if (c.ride) this.park(c);
        const e = s.events?.find(e => e.id === c.carry.e);
        if (e && s.t < c.carry.until) {
          c.carry.a += 0.8;
          c.x = clamp(e.x + Math.cos(c.carry.a) * 1.1, 0, N - 1);
          c.y = clamp(e.y + Math.sin(c.carry.a) * 1.1, 0, N - 1);
          return;
        }
        c.carry = null;
        const f = this.freeNear(Math.round(clamp(c.y, 0, N - 1)) * N + Math.round(clamp(c.x, 0, N - 1)));
        c.x = f % N;
        c.y = (f / N) | 0;
        c.act = null;
        return;
      }
      if (c.hold > 0) {
        c.hold--;
        return;
      }
      if (!c.act) {
        this.decide(c);
        return;
      }
      const a = c.act;
      if (c.health < 100) c.health = Math.min(100, c.health + (slp ? 0.16 : 0.05));
      if (a.foe) {
        const h = this.c(a.to);
        if (!h || h.act?.act !== 'fight' || h.act.to !== c.id || --a.left <= 0) c.act = null;
        return;
      }
      if (a.phase === 'go') {
        if (a.with === 'gun' && a.to && ['fight', 'kill'].includes(a.act)) {
          const k = this.c(a.to);
          if (k && Math.hypot(k.x - c.x, k.y - c.y) < 5.5) {
            c.path = [];
            a.phase = 'do';
            return;
          }
        }
        if (a.act === 'runover' && c.ride) {
          const k = this.c(a.to),
            r = s.rides.find(r => r.id === c.ride);
          if (k && Math.hypot(k.x - c.x, k.y - c.y) < 1.15) {
            a.rammed = 1;
            this.ram(c, k, r);
            if (c.act !== a) return;
            a.phase = 'do';
            a.left = 1;
            return;
          }
        }
        if (a.to && !a.mount && !a.park && s.t % (a.act === 'runover' ? 4 : 12) === 0) {
          const k = this.c(a.to);
          if (k) {
            const d = Math.abs(k.x - c.x) + Math.abs(k.y - c.y);
            if (d > 1.6) {
              const g = this.near(k, c),
                p = g != null && this.path(Math.round(c.y) * N + Math.round(c.x), g);
              if (p) c.path = p;
            }
          }
          a.tries = (a.tries || 0) + 1;
          if (a.tries > 14) {
            c.act = null;
            return;
          }
        }
        if (!c.path) {
          const h = Math.round(c.y) * N + Math.round(c.x);
          if (!this.walk(h)) {
            const f = this.freeNear(h);
            c.x = f % N;
            c.y = (f / N) | 0;
          }
          c.act = null;
          return;
        }
        if (c.path.length) {
          let v =
            (c.ride ? 0.74 : (c.health ?? 100) < 40 ? 0.4 : 0.8) *
            this.pace(c) *
            (a.act === 'jog' ? 1.3 : a.flee ? 1.35 : 1) *
            ({ storm: 0.82, snow: 0.9, heat: 0.92, wind: 0.95, fog: c.ride ? 0.8 : 1 }[this.sky] || 1) *
            (c.expecting ? 0.8 : 1) *
            (c.ride || c.b0 == null
              ? 1
              : (ag => (ag > OLD ? Math.max(0.62, 1 - (ag - OLD) * 0.02) : ag < 8 ? 0.85 : 1))(this.age(c))) *
            (c.ride ? 1 : { sad: 0.8, fearful: 1.2, angry: 1.1 }[this.feeling(c, 50)] || 1); // leftover movement carries into the next tile, so faster really is faster
          if (c.ride) this.driveAlong(c, a, v);
          else this.stepAlong(c, a, v);
          if (!c.path) return;
          if (s.t % 6 === 0)
            for (const o of s.objs)
              if (
                o.status === 'open' &&
                !o.known.includes('*') &&
                !o.known.includes(c.id) &&
                Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 5
              )
                o.known.push(c.id);
          return;
        }
        if (a.to) {
          const k = this.c(a.to);
          if (!k || Math.abs(k.x - c.x) + Math.abs(k.y - c.y) > 2.6) {
            c.path = null;
            const g = k && this.near(k, c);
            c.path = g != null ? this.path(Math.round(c.y) * N + Math.round(c.x), g) : null;
            a.tries = (a.tries || 0) + 1;
            if (!c.path || a.tries > 14) c.act = null;
            else if (!c.path.length) a.phase = 'do';
            return;
          }
          if (a.act === 'follow') {
            a.phase = 'do';
            return;
          }
          if (
            a.act !== 'runover' &&
            !k.order?.steps.some(x => x.state === 'waiting' || x.state === 'doing') &&
            (k.act?.phase !== 'do' || !k.act.aff)
          )
            k.hold = a.left;
        }
        a.phase = 'do';
        return;
      }
      if (a.act === 'runover' && !a.rammed) {
        const k = this.c(a.to),
          r = s.rides?.find(r => r.id === c.ride);
        a.rammed = 1;
        if (k && r && Math.hypot(k.x - c.x, k.y - c.y) < 2.7) {
          this.ram(c, k, r);
          if (!c.act) return;
        } else if (k) {
          c.act = null;
          return;
        }
      }
      if (c.ride) this.park(c);
      if (a.act === 'skate') {
        // long glides out over the ice and back, twice
        if (!s.sky.iced) {
          c.act = null;
          return;
        }
        if (!a.lap) {
          const h = Math.round(c.y) * N + Math.round(c.x),
            i = this.dry(h) ? this.shore(c) : null,
            from = i != null && Math.hypot((i % N) - c.x, ((i / N) | 0) - c.y) < 3 ? i : h,
            l = this.laps(from);
          if (!l) {
            c.act = null;
            return;
          }
          a.lap = [...l, ...(this.laps(from) || [])];
        }
        let v = 0.34;
        while (v > 0.001 && a.lap.length) {
          const i = a.lap[0],
            X = i % N,
            Y = (i / N) | 0,
            d = Math.hypot(X - c.x, Y - c.y);
          if (d <= v || (d < 0.45 && a.lap.length > 1)) {
            if (a.lap.length === 1) {
              c.x = X;
              c.y = Y;
            }
            v -= Math.min(v, d) * (a.lap.length === 1 ? 1 : 0);
            a.lap.shift();
          } else {
            c.x += ((X - c.x) / d) * v;
            c.y += ((Y - c.y) / d) * v;
            v = 0;
          }
        }
        a.left = a.lap.length ? 2 : 1;
        if (a.left > 1) return;
      }
      if (a.act === 'swim') {
        if (!a.lap && s.sky.iced) {
          const i = this.shore(c),
            w = i != null && [i + 1, i - 1, i + N, i - N].find(j => this.wet(j) && Math.abs((j % N) - (i % N)) < 2);
          if (w != null && w !== false && Math.hypot((i % N) - c.x, ((i / N) | 0) - c.y) < 3) {
            a.hole = w;
            a.lap = [i, w, i, w, i];
          }
        }
        if (!a.lap) {
          {
            const h = Math.round(c.y) * N + Math.round(c.x),
              i = this.shore(c);
            a.lap = this.laps(h) || (i != null && Math.hypot((i % N) - c.x, ((i / N) | 0) - c.y) < 3 ? this.laps(i) : null);
          }
          if (!a.lap) {
            c.act = null;
            return;
          }
        }
        const i = a.lap[0],
          X = i % N,
          Y = (i / N) | 0,
          d = Math.hypot(X - c.x, Y - c.y);
        a.wet = s.tiles[Math.round(c.y) * N + Math.round(c.x)] === 2;
        if (d < 0.15) {
          c.x = X;
          c.y = Y;
          a.lap.shift();
          if (!a.lap.length) {
            a.wet = false;
            a.left = 1;
          }
        } else {
          c.x += ((X - c.x) / d) * 0.15;
          c.y += ((Y - c.y) / d) * 0.15;
        }
        if (a.left > 1) {
          a.left = 2;
          return;
        }
      }
      if (a.act === 'douse' && this.o(a.obj)?.line) {
        this.bucket(c, a);
        return;
      }
      if (a.act === 'fight') {
        this.round(c, a);
        if (c.dead) return;
      }
      if (a.act === 'follow') {
        const k = this.c(a.to);
        if (k && !k.carry && Math.abs(k.x - c.x) + Math.abs(k.y - c.y) > 2.4 && a.left > 1) {
          a.left--;
          const g = this.near(k, c),
            p = g != null && this.path(Math.round(c.y) * N + Math.round(c.x), g);
          if (p && p.length) {
            c.path = p;
            a.phase = 'go';
            a.tries = 0;
            return;
          }
        }
      }
      if (--a.left <= 0) {
        this.finish(c);
        if (c.act === a) c.act = null;
      }
    }
    newDay() {
      const s = this.s;
      {
        const sh = s.objs.find(o => o.status === 'open' && o.card.aff.includes('worship') && o.card.aff.includes('mourn')),
          old = s.objs.filter(o => o.card.grave && s.t - o.born > YEAR * 3);
        if (sh && old.length) {
          for (const o of old) {
            const n = o.card.name.replace(/^Grave of /, '');
            sh.names = [...(sh.names || []), n].slice(-60);
            o.gone = 1;
            this.log('love', `${n}’s grave is moved to ${sh.card.name}.`);
          }
          s.objs = s.objs.filter(o => !o.gone);
          this.reindex();
        }
      }
      for (const w of s.wakes || []) if (w.t < s.t) w.done = 1;
      s.wakes = (s.wakes || []).filter(w => !w.done);
      if (s.res.food > 200) s.res.food = Math.round(200 + (s.res.food - 200) * 0.8);
      /* what cannot be eaten in time goes off */ this.birthdays();
      this.civicDay();
      this.powerDay();
      this.marketDay();
      for (const c of s.cits)
        if (c.married) {
          const p = this.c(c.partner);
          if (p && p.id > c.id) {
            const T = c.money + p.money;
            c.money = T >> 1;
            p.money = T - c.money;
          }
        }
      this.rebuild();
      this.petDay();
      for (const c of s.cits) {
        const tax = Math.max(
          0,
          Math.floor((c.money - this.P.economy.taxFree) * (s.treasury > s.cits.length * 7 ? 0 : this.P.economy.tax))
        );
        c.money -= tax;
        s.treasury += tax;
        this.book('taxes', tax);
      } // taxes keep coins moving
      if (!s.objs.some(o => o.status === 'open' && o.card.props.includes('cold'))) s.res.food = Math.round(s.res.food * 94) / 100; // something cold in town keeps the common food from going off
      for (const c of s.cits) {
        for (const l of s.laws)
          if (
            l.modal === 'must' &&
            this.applies({ ...l, cond: 'at any time' }, c) &&
            !c.did[l.act] &&
            c.confined <= s.t &&
            this.rnd() < 0.7
          )
            this.skipped(c, l, `did not ${lawSay(l)} yesterday`);
        c.did = {};
        for (const g in c.grief) c.grief[g] *= 0.8;
      }
      for (const o of s.objs)
        if (o.card.props.includes('mobile') && o.status === 'open') {
          for (let y = o.y; y < o.y + o.card.size; y++) for (let x = o.x; x < o.x + o.card.size; x++) this.occ[y * N + x] = 0;
          const sp = this.findSpot(o.card, [6 + this.ri(N - 12), 6 + this.ri(N - 12)]);
          if (sp) {
            o.x = sp[0];
            o.y = sp[1];
          }
          this.reindex();
        }
      {
        const base = 30 - s.card.hostility * 0.8 * (1 - (s.thaw || 0));
        s.thaw = Math.max(0, Math.min(1, (s.thaw || 0) + (this.feud() - base) / 900));
      }
      const f = this.feud();
      if (f > 8 && s.wasFeud) {
        s.wasFeud = 0;
        this.log('love', `The feud between the ${s.card.groups[0]}s and the ${s.card.groups[1]}s is over.`);
      }
      if (f < -5) s.wasFeud = 1;
      this.closeBooks();
    }
    avgMood() {
      if (!this.s.cits.length) return 0;
      return this.s.cits.reduce((a, c) => a + c.mood, 0) / this.s.cits.length;
    }
    feud() {
      let n = 0,
        v = 0;
      for (const a of this.s.cits)
        for (const b of this.s.cits)
          if (a.group !== b.group) {
            n++;
            v += a.rel[b.id] || 0;
          }
      return n ? v / n : 0;
    }
    coins() {
      return this.s.treasury + this.s.cits.reduce((a, c) => a + c.money, 0);
    }
    known(o) {
      return o.known.includes('*') ? this.s.cits.length : o.known.length;
    }
  }
  Object.assign(L, { Sim });
  /* Other files add methods to Sim. Getters are copied as getters. */
  L.mixin = C => {
    for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(C.prototype)))
      if (k !== 'constructor') {
        if (Object.hasOwn(Sim.prototype, k)) throw new Error(`two themes define ${k}`);
        Object.defineProperty(Sim.prototype, k, d);
      }
  };
})(typeof window !== 'undefined' ? window : globalThis);
