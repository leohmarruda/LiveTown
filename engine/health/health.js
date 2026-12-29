/* LiveTown, sickness of the body: who falls ill, how it runs its course, and what doctors, bed rest and family can do.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, isChild, clamp } = L,
    HOUR = 12,
    first = c => c.name.split(' ')[0];
  // grow = how hard it hits, spread = how easily others catch it, deadly = how dangerous it is at its worst
  const SICK = {
    cold: { name: 'a cold', is: 'a cold', grow: 2.5, spread: 0.05, deadly: 0, odds: 4 },
    flu: { name: 'the flu', is: 'the flu', grow: 3.9, spread: 0.06, deadly: 0.5, odds: 1.6 },
    stomach: { name: 'a stomach illness', is: 'a stomach illness', grow: 3.6, spread: 0.03, deadly: 0.3, odds: 1.4 },
    infection: { name: 'an infected wound', is: 'an infected wound', grow: 4.3, spread: 0, deadly: 0.8, odds: 0 },
    pneumonia: { name: 'pneumonia', is: 'pneumonia', grow: 4.6, spread: 0.01, deadly: 1, odds: 0 }
  };
  const body = c => !['spirit', 'robot'].includes(c.body),
    medic = c => ['healer', 'doctor'].includes(c.job) && !isChild(c);
  Object.assign(Sim.prototype, {
    fitness(c) {
      // 0 to 1: food, rest, wounds, stress and age decide how well a body copes
      const n = c.needs,
        a = this.age(c),
        f =
          0.1 +
          (0.35 * (c.health ?? 100)) / 100 +
          0.2 * Math.min(1, n.food / 50) +
          0.2 * Math.min(1, n.rest / 50) +
          0.15 * (1 - (c.stress || 0) / 100);
      return (
        clamp(
          f * (a > 60 ? Math.max(0.45, 1 - (a - 60) * 0.022) : a != null && a < 4 ? 0.85 : 1) * 100 +
            Math.min(14, (c.fit || 0) * 0.8)
        ) / 100
      );
    },
    medics() {
      return this.s.cits.filter(c => medic(c) && !c.gone);
    },
    sickName(c) {
      return c.sick ? SICK[c.sick.k].is : '';
    },
    fallSick(c, k, v, why) {
      if (c.sick || !body(c) || !SICK[k] || (c.immune?.[k] || 0) > this.s.t) return false;
      c.sick = {
        k,
        v: v || 16 + this.ri(10),
        t0: this.s.t,
        top: 0,
        s: Math.round((0.8 + Math.pow(this.rnd(), 3) * 1.5) * 100) / 100
      };
      const n = this.s.stats;
      n.sick = (n.sick || 0) + 1;
      if (!c.baby)
        this.remember(c, why ? `I caught ${SICK[k].name} from ${why.name}.` : `I am coming down with ${SICK[k].name}.`, 3);
      return true;
    },
    getWell(c) {
      const q = c.sick;
      c.sick = null;
      (c.immune = c.immune || {})[q.k] = this.s.t + DAY * 14;
      this.s.stats.healed = (this.s.stats.healed || 0) + 1;
      if (q.top > 45) {
        this.log('love', `${c.name} is well again after ${SICK[q.k].name}.`, [c.id]);
        if (!c.baby) this.remember(c, `I got over ${SICK[q.k].name}.`, 3);
      }
    },
    stepHealth() {
      const s = this.s;
      for (const c of [...s.cits]) {
        if (s.t % HOUR !== c.id % HOUR || c.dead || !body(c)) continue;
        const fit = this.fitness(c),
          q = c.sick,
          out = !this.indoors(c),
          h = this.o(c.home);
        if (!q) {
          const p =
            0.0009 *
            (isChild(c) || c.baby ? 1.7 : 1) *
            (1.75 - fit * 1.35) *
            (this.season === 3 ? 1.7 : 1) *
            (out && this.temp < 2 && c.wear !== 'winter' ? 2.2 : 1) *
            (out && ['rain', 'storm'].includes(this.sky) ? 1.6 : 1) *
            (h?.pw && !h.pw.on && this.temp < 4 ? 1.5 : 1) *
            (h?.cold ? 1.35 : 1) *
            this.P.health.sickness;
          if ((c.health ?? 100) < 55 && this.rnd() < 0.006 * (1.3 - fit)) this.fallSick(c, 'infection');
          else if (this.rnd() < p) {
            let r = this.rnd() * 7;
            for (const k in SICK)
              if ((r -= SICK[k].odds) < 0) {
                this.fallSick(c, k);
                break;
              }
          }
          continue;
        }
        const K = SICK[q.k],
          hrs = (s.t - q.t0) / HOUR,
          bed = this.sheltered(c) || c.act?.act === 'recline',
          doc = q.doc != null && s.t - q.doc < 60,
          nur = q.nurse != null && s.t - q.nurse < 48;
        q.v +=
          K.grow * (q.s || 1) * Math.exp(-hrs / 30) * (2 - fit * 1.35) -
          (0.35 + fit * 0.6 + (bed ? 0.5 : 0) + (doc ? 2 : 0) + (nur ? 0.35 : 0) + (h?.pw?.on && bed ? 0.08 : 0));
        q.top = Math.max(q.top, q.v);
        if (q.v <= 0) {
          this.getWell(c);
          continue;
        }
        q.v = Math.min(100, q.v);
        c.needs.rest = clamp(c.needs.rest - q.v * 0.018 + (bed ? 1.2 : 0));
        if (q.k === 'stomach') c.needs.food = clamp(c.needs.food - q.v * 0.02);
        if (q.v > 45) {
          c.health = Math.max(5, (c.health ?? 100) - q.v * 0.016);
          if (c.load != null) c.stress = clamp((c.stress || 0) + 0.3);
        }
        if (q.v > 55 && !q.said) {
          q.said = 1;
          this.log('event', `${c.name} is very ill with ${K.name}.`, [c.id]);
          for (const k of s.cits)
            if (k !== c && !k.baby && ((k.rel[c.id] || 0) > 45 || this.tie(k, c))) {
              this.remember(k, `${first(c)} is very ill.`, 4);
              if (this.emote) this.emote(k, 'compassion', c, 40);
            }
        }
        if (['cold', 'flu'].includes(q.k) && q.v > 58 && this.rnd() < 0.035 * (1.25 - fit)) {
          q.k = 'pneumonia';
          q.t0 = s.t - 8 * HOUR;
          q.doc = null;
          this.log('event', `${c.name}’s illness has turned into pneumonia.`, [c.id]);
        }
        if (K.spread)
          for (const k of s.cits)
            if (
              k !== c &&
              !k.sick &&
              body(k) &&
              Math.hypot(k.x - c.x, k.y - c.y) < 1.8 &&
              this.rnd() < K.spread * Math.min(1.4, q.v / 40) * (1.7 - this.fitness(k) * 1.1) * this.P.health.contagion
            )
              this.fallSick(k, q.k === 'pneumonia' ? 'cold' : q.k, 0, c);
        if (
          q.v > 80 &&
          !isChild(c) &&
          s.cits.length > 4 &&
          this.rnd() < K.deadly * 0.05 * (1.5 - fit * 1.25) * this.P.health.deadliness
        ) {
          const n = K.name;
          s.stats.sickDead = (s.stats.sickDead || 0) + 1;
          this.die(c, null, false, n);
          this.log(
            'love',
            `${c.name} dies of ${n}${this.age(c) != null ? `, ${this.age(c)} years old` : ''}. ${doc ? 'The doctor could not save them.' : this.medics().length ? 'The doctor came too late.' : 'There was no doctor in town.'}`
          );
        }
      }
    },
    treat(d, k) {
      // d = doctor, k = patient
      const s = this.s,
        q = k.sick;
      if (!q) return;
      q.doc = s.t;
      q.v = Math.max(1, q.v - 13);
      const P = this.purse(k);
      if (P >= 5 && d !== k) {
        this.draw(k, 2);
        const v = Math.min(2, k.money);
        k.money -= v;
        d.money += v;
      }
      s.stats.treated = (s.stats.treated || 0) + 1;
      if (d !== k) {
        this.relate(k, d, 6);
        this.trusting(k, d, 6);
        this.mark(k, 'helped', d.id);
        this.remember(k, `${d.name} treated me for ${SICK[q.k].name}.`, 3);
      }
      d.needs.meaning = clamp(d.needs.meaning + 12);
      d.needs.status = clamp(d.needs.status + 8);
      if (q.v > 40) this.log('love', `${d.name} treats ${k.name} for ${SICK[q.k].name}.`, [d.id, k.id]);
    },
    sickBias(c, o) {
      const v = c.sick?.v || 0;
      if (
        v < 28 ||
        o.forced ||
        ['shelter', 'sleep', 'eat', 'lunch', 'heal', 'seedoc', 'treat', 'care', 'stay', 'recline', 'douse'].includes(o.act)
      )
        return 0;
      return -(v - 18) * 0.5;
    },
    healthOptions(c, push, ph) {
      const s = this.s,
        t = s.t,
        ill = c.sick,
        D = k => Math.abs(k.x - c.x) + Math.abs(k.y - c.y),
        busy = (a, k) => s.cits.some(q => q !== c && q.act?.act === a && q.act.to === k.id);
      if (ill && ill.v > 22) {
        const h = this.o(c.home),
          docs = this.medics()
            .filter(d => d !== c && d.act?.aff !== 'sleep' && !this.sheltered(d) && !(d.sick?.v > 50))
            .sort((a, b) => D(a) - D(b))[0];
        if (h && h.status === 'open' && !h.fire && ill.v > 30)
          push({
            act: 'shelter',
            obj: h.id,
            x: h.x,
            y: h.y,
            score: 15 + ill.v * 0.38,
            label: 'Rest in bed',
            why: `They have ${SICK[ill.k].name}`
          });
        if (docs && ill.v < 72 && !(ill.doc > t - 60) && ph !== 'night')
          push({
            act: 'seedoc',
            to: docs.id,
            x: docs.x,
            y: docs.y,
            score: 21 + ill.v * 0.3 - D(docs) * 0.3,
            label: `See ${docs.name}, the ${docs.job}`,
            why: `They have ${SICK[ill.k].name}`
          });
      }
      if (isChild(c) || ill?.v > 45 || (c.body && c.body !== 'person')) return;
      const doc = medic(c);
      for (const k of s.cits) {
        const q = k.sick;
        if (!q || q.v < 24 || (k === c && !doc)) continue;
        if (doc && !(q.doc > t - 60) && !busy('treat', k) && (ph !== 'night' || q.v > 70))
          push(
            k === c
              ? {
                  act: 'treat',
                  x: Math.round(c.x),
                  y: Math.round(c.y),
                  score: 24,
                  label: 'Take their own medicine',
                  why: 'Doctors get sick too'
                }
              : {
                  act: 'treat',
                  to: k.id,
                  x: k.x,
                  y: k.y,
                  score: 26 + q.v * 0.22 - D(k) * 0.25,
                  label: `Treat ${k.name}`,
                  why: `${first(k)} has ${SICK[q.k].name}`
                }
          );
        else if (
          k !== c &&
          !(q.nurse > t - 48) &&
          ph !== 'night' &&
          !busy('nurse', k) &&
          ((c.rel[k.id] || 0) > 40 || ['partner', 'child', 'parent', 'sibling'].includes(this.tie(c, k)))
        )
          push({
            act: 'nurse',
            to: k.id,
            x: k.x,
            y: k.y,
            score: 12 + q.v * 0.22 + (c.traits.includes('kind') ? 5 : 0) + (this.tie(c, k) ? 6 : 0) - D(k) * 0.35,
            label: `Bring ${k.name} soup and tea`,
            why: `${first(k)} has ${SICK[q.k].name}`
          });
      }
    },
    healthFinish(c, a, k) {
      if (a.aff === 'heal' && c.sick) {
        c.sick.v = Math.max(1, c.sick.v - 14);
        c.sick.doc = this.s.t;
      }
      if (a.act === 'treat') {
        this.treat(c, k || c);
        return true;
      }
      if (a.act === 'seedoc') {
        if (k && medic(k)) this.treat(k, c);
        return true;
      }
      if (a.act === 'nurse') {
        if (k?.sick) {
          k.sick.nurse = this.s.t;
          k.sick.v = Math.max(1, k.sick.v - 3);
          if (!this.bite(c)) return true;
          k.needs.food = clamp(k.needs.food + 25);
          k.needs.belonging = clamp(k.needs.belonging + 12);
          this.relate(k, c, 7);
          this.trusting(k, c, 4);
          this.remember(k, `${c.name} looked after me when I was ill.`, 3);
          c.needs.meaning = clamp(c.needs.meaning + 7);
        }
        return true;
      }
      return false;
    }
  });
  L.checkHealth = s => {
    const n = v => typeof v === 'number';
    for (const c of s.cits) {
      if (
        c.sick &&
        !(
          SICK[c.sick.k] &&
          Object.prototype.hasOwnProperty.call(SICK, c.sick.k) &&
          n(c.sick.v) &&
          n(c.sick.t0) &&
          n(c.sick.top) &&
          (c.sick.s == null || n(c.sick.s))
        )
      )
        delete c.sick;
      if (c.immune && (typeof c.immune !== 'object' || !Object.values(c.immune).every(n))) delete c.immune;
    }
  };
  Object.assign(L, { SICK, medic });
})(typeof window !== 'undefined' ? window : globalThis);
