/* LiveTown, fire brigade: a line of people passes buckets from the nearest water to the fire.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { Sim, isChild, clamp } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });
  const MAXCREW = 7,
    fit = c => !isChild(c) && !c.baby && !['beast', 'bird'].includes(c.body);
  Object.assign(Sim.prototype, {
    waterFor(o) {
      // the closest place to fill a bucket, counted by walking distance from the fire
      const from = this.door(o, { x: o.x, y: o.y });
      if (from == null) return null;
      let best = null;
      const to = i => {
        const p = i != null && this.path(from, i);
        if (p && (!best || p.length < best.length)) best = [from, ...p.filter((q, j) => j || q !== from)];
      };
      for (const q of this.s.objs)
        if (q !== o && q.status === 'open' && !q.fire && q.card.parts.some(p => p.p === 'basin'))
          to(this.door(q, { x: o.x, y: o.y }));
      if (!this.s.sky.iced && this.s.tiles.includes(2)) to(this.shore(o));
      return best && best.length > 1 ? best.reverse() : null; // water first, fire last
    },
    hose(o) {
      const v = this.version;
      if (!o.line || o.line.v !== v || !o.line.P.every(i => this.walk(i))) {
        const P = this.waterFor(o);
        o.line = P ? { v, P, k: 0, H: 10, n: 0, warm: 0, thrown: -99, by: 0 } : null;
      }
      return o.line;
    },
    crew(o) {
      return this.s.cits
        .filter(c => c.act?.act === 'douse' && c.act.obj === o.id && c.act.phase === 'do')
        .sort((a, b) => a.act.rank - b.act.rank || a.id - b.id);
    },
    /* Fire travels: with the wind, faster in heat and wind, slowly over snow and rain. Trees burn, turn to stumps, and grow back. */
    burnable(o) {
      return (
        o.status === 'open' &&
        !o.fire &&
        !o.gone &&
        o.card.props.includes('flammable') &&
        !o.card.props.includes('wet') &&
        !o.card.grave &&
        !(o.soaked > this.s.t - 80)
      );
    },
    catches(d) {
      return d.k === 'tree' && !d.fire && !d.ash && !(d.soaked > this.s.t - 110);
    },
    threat(d) {
      return this.s.objs.some(
        o =>
          o.status === 'open' &&
          !o.card.grave &&
          Math.max(o.x - d.x - 1, d.x - o.x - o.card.size, 0) + Math.max(o.y - d.y - 1, d.y - o.y - o.card.size, 0) < 4
      );
    }, // would this tree fire reach a building?
    treeFire(d) {
      // a burning tree, in the same shape as a burning building, so the bucket line works for both
      const T = this._trees || (this._trees = new Map()),
        id = -(d.y * N + d.x + 1);
      let o = T.get(id);
      if (o && o.d === d) return o;
      o = {
        id,
        d,
        x: d.x,
        y: d.y,
        tree: 1,
        card: { size: 1, name: 'the trees', props: [], parts: [] },
        get fire() {
          return d.fire || 0;
        },
        set fire(v) {
          if (v > 0) d.fire = v;
          else delete d.fire;
        },
        get status() {
          return d.fire ? 'open' : 'ruin';
        },
        get line() {
          return d.line;
        },
        set line(v) {
          if (v) d.line = v;
          else delete d.line;
        }
      };
      T.set(id, o);
      return o;
    },
    windDir() {
      return ((this.s.seed % 63) / 10 + Math.floor(this.s.t / 72) * 1.7) % 6.283;
    }, // turns a few times a day
    fireRate() {
      const s = this.s,
        k = this.sky;
      return (
        ({ heat: 1.7, wind: 1.7, sunny: 1, cloudy: 0.85, fog: 0.5, snow: 0.25, rain: 0.12, storm: 0.1 }[k] ?? 0.8) *
        (1 - 0.5 * Math.min(1, s.sky.cover || 0))
      );
    },
    spreadFrom(x, y, size, heat) {
      // one chance to jump from a burning thing at x, y
      const s = this.s,
        w = this.windDir(),
        wx = Math.cos(w),
        wy = Math.sin(w),
        blow = { wind: 0.75, storm: 0.6, heat: 0.25 }[this.sky] ?? 0.35,
        C = [];
      const odds = (dx, dy, gap) => {
        const d = Math.hypot(dx, dy) || 1,
          R = 2.1 + blow * 1.3 * Math.max(-0.6, (dx * wx + dy * wy) / d);
        return gap < R ? (1 - gap / R) * (1 + (blow * (dx * wx + dy * wy)) / d) : 0;
      };
      for (const o of s.objs)
        if (this.burnable(o)) {
          const cx = o.x + o.card.size / 2,
            cy = o.y + o.card.size / 2,
            p = odds(cx - x, cy - y, Math.max(0, Math.hypot(cx - x, cy - y) - size / 2 - o.card.size / 2));
          if (p > 0) C.push([p, o]);
        }
      for (const d of s.decor)
        if (this.catches(d)) {
          const p = odds(d.x + 0.5 - x, d.y + 0.5 - y, Math.max(0, Math.hypot(d.x + 0.5 - x, d.y + 0.5 - y) - size / 2 - 0.4));
          if (p > 0) C.push([p * 0.8, null, d]);
        }
      for (const [p, o, d] of C)
        if (this.rnd() < p * heat * this.fireRate() * this.P.environment.fireSpread) {
          if (d) this.lightTree(d);
          else if (this.ignite(o)) s.stats.jumps = (s.stats.jumps || 0) + 1;
        }
    },
    lightTree(d) {
      const s = this.s;
      if (!this.catches(d)) return false;
      if (!s.decor.some(q => q.fire)) this.log('fire', 'The trees are on fire!');
      d.fire = 70 + this.ri(50);
      s.stats.trees = (s.stats.trees || 0) + 1;
      s.woods = (s.woods || 0) + 1;
      return true;
    },
    stepWoods() {
      const s = this.s,
        wet = this.sky === 'rain' || this.sky === 'storm';
      let any = 0,
        end = 0;
      for (const d of s.decor) {
        if (d.fire) {
          any++;
          d.fire -= wet ? 3 : 1;
          if (s.t % 8 === d.x % 8) this.spreadFrom(d.x + 0.5, d.y + 0.5, 0.8, 0.16);
          if (d.fire <= 0) {
            delete d.fire;
            d.ash = s.t;
            end++;
            s.woods = (s.woods || 0) + 1;
          }
        } else if (d.ash && s.t - d.ash > L.DAY * 6 && s.t % 24 === 0 && this.season !== 3 && this.rnd() < 0.05) {
          delete d.ash;
          d.b = s.t;
          s.woods = (s.woods || 0) + 1;
        }
      }
      if (any && any === end) {
        const n = s.decor.filter(d => d.ash && s.t - d.ash < 300).length;
        this.log('fire', `The fire in the trees dies down. ${n} ${n === 1 ? 'tree is' : 'trees are'} burnt.`);
        for (const c of s.cits) if (!c.baby) c.needs.safety = clamp(c.needs.safety - 5);
      }
    },
    stepFire() {
      this.stepWoods();
      for (const c of this.s.cits)
        if (c.act?.act === 'douse' && !(this.o(c.act.obj)?.fire > 0)) {
          c.act = null;
          c.path = null;
        } // the fire is out: nobody walks on with a bucket
      const s = this.s,
        hot = s.decor.filter(d => {
          if (!d.fire && d.line) delete d.line;
          return d.fire > 8 && this.threat(d);
        }),
        H = s.objs.filter(o => o.fire),
        calm = H.every(o => s.cits.filter(c => c.act?.act === 'douse' && c.act.obj === o.id).length > 3);
      let trees = [];
      if (hot.length && calm) {
        const busy = hot.filter(d => d.line?.n);
        trees = (busy.length ? busy.slice(0, 2) : hot.slice(0, 1)).map(d => this.treeFire(d));
      }
      for (const o of [...s.objs, ...trees]) {
        if (!o.fire) {
          if (o.line) delete o.line;
          continue;
        }
        if (o.status !== 'open') continue;
        if (s.t % 3 === 0) this.alarm(o);
        if (!o.tree && s.t % 10 === o.id % 10 && !(o.lit > s.t - 24))
          this.spreadFrom(o.x + o.card.size / 2, o.y + o.card.size / 2, o.card.size, 0.13 + o.fire * 0.0012);
        const W = this.hose(o);
        if (!W) continue;
        const C = this.crew(o);
        if (!C.length) {
          W.n = 0;
          W.k = 0;
          W.warm = 0;
          continue;
        }
        if (C.length !== W.n) {
          W.warm = Math.min(W.warm, C.length);
          W.n = C.length;
          const l = (W.P.length - 1) / W.n;
          W.H = Math.max(4, Math.ceil(l / 0.6));
          W.k = Math.min(W.k, W.H);
        }
        W.k++;
        if (W.k === W.H || W.k >= W.H * 2) {
          const back = W.k >= W.H * 2;
          if (((C.length - 1) % 2 === 1) === back) {
            if (W.warm >= C.length - 1) this.throwWater(o, W, C);
          }
          W.warm++;
          if (back) W.k = 0;
        }
      }
    },
    throwWater(o, W, C) {
      const s = this.s,
        last = C[C.length - 1];
      W.thrown = s.t;
      W.by = last.id;
      o.fire = Math.max(0, o.fire - (o.tree ? 34 : 15));
      s.stats.buckets = (s.stats.buckets || 0) + 1;
      if (o.fire) return;
      if (o.tree) {
        const d = o.d,
          next = s.decor
            .filter(q => q.fire > 8 && this.threat(q))
            .sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
        d.soaked = s.t;
        delete d.line;
        for (const q of s.decor) if (q !== d && Math.hypot(q.x - d.x, q.y - d.y) < 1.6) q.soaked = s.t;
        s.woods = (s.woods || 0) + 1;
        s.stats.treesSaved = (s.stats.treesSaved || 0) + 1;
        for (const c of C) {
          c.act = null;
          c.did.douse = 1;
          c.needs.status = clamp(c.needs.status + 5);
          if (next && this.hose(this.treeFire(next)))
            this.start(c, {
              act: 'douse',
              obj: this.treeFire(next).id,
              x: next.x,
              y: next.y,
              label: 'Carry water to the burning trees',
              why: 'The fire is close to the houses'
            });
        }
        if (!next && !(s.treeLog > s.t - 200)) {
          s.treeLog = s.t;
          this.log(
            'fire',
            `${C.length === 1 ? C[0].name : `${C[0].name} and ${C.length - 1} other${C.length > 2 ? 's' : ''}`} keep${C.length === 1 ? 's' : ''} the burning trees from reaching the houses.`,
            C.map(c => c.id)
          );
        }
        return;
      }
      o.soaked = s.t;
      const n = C.length,
        near = C.slice(0, 3).map(c => c.name);
      this.log(
        'fire',
        n === 1
          ? `${near[0]} puts out the fire at ${o.card.name}.`
          : `${
              n <= 3
                ? near
                    .slice(0, n)
                    .join(', ')
                    .replace(/, ([^,]*)$/, ' and $1')
                : `${near[0]}, ${near[1]} and ${n - 2} others`
            } put out the fire at ${o.card.name}${n > 2 ? ' with a line of buckets' : ''}.`,
        C.map(c => c.id)
      );
      this.version++;
      for (const c of C) {
        c.needs.status = clamp(c.needs.status + 18);
        c.needs.meaning = clamp(c.needs.meaning + 12);
        this.remember(c, n > 1 ? `We put out the fire at ${o.card.name} together.` : `I put out the fire at ${o.card.name}.`, 5);
        for (const q of C) if (q !== c) this.relate(c, q, 4);
        for (const q of s.cits) if (!C.includes(q) && !q.baby) this.relate(q, c, 5);
        if (this.goalDid) this.goalDid(c, c.act);
        c.did.douse = (c.did.douse || 0) + 1;
        c.act = null;
      }
    },
    alarm(o) {
      // whoever is close enough drops what they are doing; at night the bell wakes them
      const s = this.s,
        crew = s.cits.filter(c => c.act?.act === 'douse' && c.act.obj === o.id);
      if (crew.length >= (o.tree ? 5 : MAXCREW)) return;
      const ox = o.x + o.card.size / 2,
        oy = o.y + o.card.size / 2,
        best = s.cits
          .filter(
            c =>
              fit(c) &&
              !c.ride &&
              !c.carry &&
              !c.gone &&
              !c.dead &&
              c.confined <= s.t &&
              (c.health ?? 100) > 45 &&
              !c.expecting &&
              !['douse', 'fight', 'kill', 'swim', 'skate', 'enforce'].includes(c.act?.act) &&
              !c.order?.steps.some(x => x.state === 'waiting' || x.state === 'doing') &&
              !(c.noFire > s.t) &&
              !(c.dread > 55) &&
              (!c.traits.includes('timid') || c.home === o.id || o.owner === c.id)
          )
          .map(c => [
            Math.hypot(c.x - ox, c.y - oy) -
              (c.home === o.id || o.owner === c.id ? 6 : 0) -
              (c.traits.includes('brave') ? 3 : 0) +
              (c.traits.includes('lazy') ? 4 : 0) +
              (c.act?.aff === 'sleep' ? 3 : 0),
            c
          ])
          .filter(q => q[0] < 15)
          .sort((a, b) => a[0] - b[0])[0];
      if (!best || !this.hose(o)) return;
      const c = best[1];
      if (c.undressed) c.undressed = 0;
      c.hold = 0;
      c.path = null;
      if (
        !this.start(c, {
          act: 'douse',
          obj: o.id,
          x: o.x,
          y: o.y,
          label: `Carry water to ${o.tree ? 'the burning trees' : o.card.name}`,
          why: o.tree ? 'The fire is close to the houses' : 'It is burning'
        })
      ) {
        c.act = null;
        c.noFire = s.t + 40;
      }
    },
    bucket(c, a) {
      // where this person stands in the line now, and whether the bucket is full
      const o = this.o(a.obj),
        W = o && o.fire && o.line;
      if (!W) {
        c.act = null;
        return;
      }
      const C = this.crew(o),
        i = C.indexOf(c),
        n = C.length;
      if (i < 0) return;
      const len = W.P.length - 1,
        l = len / n,
        first = W.k < W.H,
        u = (first ? W.k : W.k - W.H) / W.H,
        forth = first === (i % 2 === 0),
        p = forth ? u : 1 - u,
        gap = Math.min(0.22, l * 0.2),
        at = clamp(i * l + (i ? gap : 0) + (l - (i ? gap : 0) - (i < n - 1 ? gap : 0)) * p, 0, len);
      if (a.line !== W.P[0] + W.P.length * 1000 || a.pos == null) {
        let b = 0,
          bd = 1e9;
        for (let q = 0; q <= len; q++) {
          const e = Math.hypot((W.P[q] % N) - c.x, ((W.P[q] / N) | 0) - c.y);
          if (e < bd) {
            bd = e;
            b = q;
          }
        }
        a.pos = b;
        a.line = W.P[0] + W.P.length * 1000;
      }
      a.pos += clamp(at - a.pos, -0.85, 0.85); // walk along the line, never across a corner
      const j = Math.min(len - 1, Math.floor(a.pos)),
        f = a.pos - j,
        A = W.P[j],
        B = W.P[j + 1],
        X = (A % N) + ((B % N) - (A % N)) * f,
        Y = ((A / N) | 0) + (((B / N) | 0) - ((A / N) | 0)) * f,
        d = Math.hypot(X - c.x, Y - c.y),
        v = Math.min(d, 0.85);
      if (d > 3) {
        a.phase = 'go';
        c.path = this.path(Math.round(c.y) * N + Math.round(c.x), A);
        if (!c.path) c.act = null;
        return;
      }
      if (d > 0.001) {
        c.x += ((X - c.x) / d) * v;
        c.y += ((Y - c.y) / d) * v;
      }
      a.full = forth && W.warm >= i ? 1 : 0;
      a.dir = forth ? W.P[Math.min(len, j + 1)] : W.P[j];
      a.left = 4;
      c.needs.rest = clamp(c.needs.rest - 0.06);
    }
  });
  L.mixin(
    class {
      /* Putting out a fire */
      fireChoices(c, push, X) {
        const s = this.s;
        const { trait } = X;
        if (!isChild(c))
          for (const o of s.objs)
            if (o.fire && s.cits.filter(q => q !== c && q.act?.act === 'douse' && q.act.obj === o.id).length < 7)
              push({
                act: 'douse',
                obj: o.id,
                x: o.x,
                y: o.y,
                score:
                  18 +
                  (trait('brave') ? 14 : 0) -
                  (trait('timid') ? 14 : 0) +
                  (o.owner === c.id ? 20 : 0) -
                  Math.abs(o.x - c.x) * 0.4,
                label: `Fight the fire at ${o.card.name}`,
                why: 'It is burning'
              });
      }
      doused(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const o = this.o(a.obj);
        if (o && o.fire) {
          o.fire = Math.max(0, o.fire - 45);
          add('status', 18);
          add('meaning', 12);
          if (!o.fire) {
            this.log('fire', `${c.name} puts out the fire at ${o.card.name}.`, [c.id]);
            this.remember(c, `I put out the fire at ${o.card.name}.`, 5);
            for (const q of s.cits) this.relate(q, c, 5);
            this.version++;
          }
        }
      }
      /* Setting something on fire */
      burned(c, a, k) {
        const s = this.s;

        const o = this.o(a.obj),
          w = this.witness(c);
        if (o && this.ignite(o)) {
          s.stats.crimes++;
          this.remember(c, `I set fire to ${o.card.name}.`, 5);
          for (const q of s.cits)
            if (q === w || q.id === o.owner || q.home === o.id) {
              if (w) {
                this.relate(q, c, -45);
                this.remember(q, `${c.name} set fire to ${o.card.name}.`, 5);
              }
            }
          this.log(
            'crime',
            w ? `${w.name} sees ${c.name} set fire to ${o.card.name}.` : `Nobody saw who set fire to ${o.card.name}.`,
            w ? [c.id, w.id] : []
          );
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
