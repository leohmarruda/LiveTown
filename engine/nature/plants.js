/* LiveTown, soil and plants: what grows where, how plants and trees grow, seed and die, and cutting them for wood.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, clamp } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });
  const SOIL = ['grass', 'meadow', 'dry earth', 'sand', 'moss', 'gravel', 'mud'];
  // on = where it likes to grow, life and grow in days, seeds = how readily it spreads, wood = what cutting it gives
  const PLANT = {
    grass: { on: [0, 1, 2], life: 12, grow: 2, seeds: 0.3 },
    daisy: { on: [1, 0], life: 7, grow: 1.5, seeds: 0.26 },
    poppy: { on: [1, 2], life: 6, grow: 1.5, seeds: 0.22 },
    fern: { on: [4], life: 14, grow: 3, seeds: 0.2 },
    mushroom: { on: [4], life: 3, grow: 0.6, seeds: 0.4 },
    reed: { on: [6, 3], life: 12, grow: 2.5, seeds: 0.24 },
    bush: { on: [0, 1, 4], life: 26, grow: 5, seeds: 0.1, wood: 1 },
    heather: { on: [2, 5], life: 14, grow: 3, seeds: 0.2 },
    agave: { on: [3, 2, 5], life: 22, grow: 4, seeds: 0.12 }
  };
  const HOME = {
    temperate: ['grass', 'daisy', 'poppy', 'fern', 'mushroom', 'reed', 'bush', 'heather'],
    frozen: ['grass', 'heather', 'bush', 'reed', 'fern', 'daisy'],
    desert: ['agave', 'heather', 'grass', 'reed', 'bush'],
    tropical: ['fern', 'grass', 'poppy', 'bush', 'reed', 'mushroom', 'agave'],
    volcanic: ['heather', 'agave', 'fern', 'grass', 'bush'],
    space: ['grass', 'daisy', 'fern', 'bush', 'mushroom']
  };
  Object.assign(Sim.prototype, {
    soil() {
      // the kind of ground on every tile: the same for the whole life of a town
      const s = this.s;
      if (this._soil && this._soilK === s.seed + ':' + N) return this._soil;
      const h = (x, y, k) => {
          const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7 + (s.seed % 997)) * 43758.5453;
          return v - Math.floor(v);
        },
        sm = t => t * t * (3 - 2 * t),
        no = (u, v, k) => {
          const x = Math.floor(u),
            y = Math.floor(v),
            a = sm(u - x),
            b = sm(v - y);
          return (h(x, y, k) * (1 - a) + h(x + 1, y, k) * a) * (1 - b) + (h(x, y + 1, k) * (1 - a) + h(x + 1, y + 1, k) * a) * b;
        },
        out = new Uint8Array(N * N);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          let wet = 9;
          for (let b = -2; b < 3; b++)
            for (let a = -2; a < 3; a++)
              if (x + a >= 0 && y + b >= 0 && x + a < N && y + b < N && s.tiles[(y + b) * N + x + a] === 2)
                wet = Math.min(wet, Math.hypot(a, b));
          const a = no(x / 4.2, y / 4.2, 1),
            b = no(x / 3.4, y / 3.4, 2);
          out[y * N + x] = wet < 1.6 ? (a > 0.5 ? 6 : 3) : a > 0.66 ? 1 : a < 0.28 ? 2 : b > 0.68 ? 4 : b < 0.26 ? 5 : 0;
        }
      this._soilK = s.seed + ':' + N;
      return (this._soil = out);
    },
    roots(x, y) {
      const i = Math.round(y) * N + Math.round(x);
      return x > 0.5 && y > 0.5 && x < N - 1.5 && y < N - 1.5 && this.s.tiles[i] === 0 && !this.occ[i] ? i : -1;
    }, // can something take root here?
    plantAge(p) {
      return (this.s.t - p.b) / DAY;
    },
    sow() {
      // the first plants of a town, already of every age
      const s = this.s,
        K = HOME[s.card.climate] || HOME.temperate,
        G = this.soil(),
        F = (s.flora = []),
        n = Math.round(N * N * 0.17);
      let q = (s.seed % 2147483646) + 1;
      const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < n * 4 && F.length < n; i++) {
        const x = r() * N,
          y = r() * N,
          j = this.roots(x, y);
        if (j < 0) continue;
        const C = K.filter(k => PLANT[k].on.includes(G[j]));
        if (!C.length) continue;
        const k = C[Math.floor(r() * C.length)];
        F.push({
          k,
          x: +x.toFixed(2),
          y: +y.toFixed(2),
          r: +r().toFixed(3),
          b: s.t - Math.round(r() * PLANT[k].life * 0.8 * DAY)
        });
      }
      s.trees0 = s.decor.filter(d => d.k === 'tree').length;
      s.floraV = 1;
    },
    room(i) {
      // could a tree stand on this tile without closing a way, crowding a house or a road?
      const s = this.s,
        x = i % N,
        y = (i / N) | 0;
      for (let b = -1; b < 2; b++)
        for (let a = -1; a < 2; a++) {
          const X = x + a,
            Y = y + b,
            j = Y * N + X;
          if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
          if (this.occ[j] || s.tiles[j] === 1) return false;
        }
      if (
        this.spots().some(q => Math.abs(q.x - x) + Math.abs(q.y - y) < 2) ||
        Object.values(s.spots || {}).some(q => q && Math.abs(q[0] - x) + Math.abs(q[1] - y) < 2)
      )
        return false;
      if (s.cits.some(c => Math.hypot(c.x - x, c.y - y) < 1.2) || (s.rides || []).some(c => Math.hypot(c.x - x, c.y - y) < 1.6))
        return false;
      const was = this.reach().reduce((a, v) => a + v, 0),
        t = s.tiles[i];
      s.tiles[i] = 3;
      const now = this.reach().reduce((a, v) => a + v, 0);
      s.tiles[i] = t;
      return now >= was - 1;
    },
    stepNature() {
      const s = this.s;
      if (!s.flora) this.sow();
      if (s.t % 24 !== 5) return;
      const F = s.flora,
        G = this.soil(),
        cold = this.season === 3 && !['tropical', 'desert', 'space', 'volcanic'].includes(s.card.climate),
        cap = Math.round(N * N * 0.24);
      let ch = 0;
      s.flora = F.filter(p => {
        const i = this.roots(p.x, p.y),
          old = this.plantAge(p) > PLANT[p.k].life * (0.75 + p.r * 0.5);
        if (i < 0 || old || (cold && ['daisy', 'poppy', 'mushroom'].includes(p.k) && this.rnd() < 0.04)) {
          ch = 1;
          return false;
        }
        return true;
      });
      if (!cold)
        for (const p of [...s.flora]) {
          const K = PLANT[p.k];
          if (
            s.flora.length >= cap ||
            this.plantAge(p) < K.grow ||
            this.rnd() > (K.seeds / 4.2) * (['rain', 'cloudy'].includes(this.sky) ? 1.5 : 1) * this.P.nature.growth
          )
            continue;
          const a = this.rnd() * 6.283,
            d = 0.5 + this.rnd() * 2.2,
            x = p.x + Math.cos(a) * d,
            y = p.y + Math.sin(a) * d,
            i = this.roots(x, y);
          if (i < 0 || !K.on.includes(G[i]) || s.flora.filter(q => Math.hypot(q.x - x, q.y - y) < 0.55).length) continue;
          s.flora.push({ k: p.k, x: +x.toFixed(2), y: +y.toFixed(2), r: +this.rnd().toFixed(3), b: s.t });
          s.stats.sprouts = (s.stats.sprouts || 0) + 1;
          ch = 1;
        }
      if (s.flora.length < N * N * 0.05 && !cold) {
        const K = HOME[s.card.climate] || HOME.temperate,
          x = this.rnd() * N,
          y = this.rnd() * N,
          i = this.roots(x, y),
          k = i >= 0 && K.find(k => PLANT[k].on.includes(G[i]));
        if (k) {
          s.flora.push({ k, x: +x.toFixed(2), y: +y.toFixed(2), r: +this.rnd().toFixed(3), b: s.t });
          ch = 1;
        }
      } // seeds on the wind, so the ground is never bare for good
      if (ch) s.floraV = (s.floraV || 0) + 1;
      // trees: saplings grow for four days before they block the way
      let re = 0;
      s.decor = s.decor.filter(d => {
        const i = d.y * N + d.x;
        if (d.k === 'stump' && s.t - d.t > DAY * 8) {
          re = 1;
          return false;
        }
        if (!d.sap) return true;
        if (this.occ[i] || s.tiles[i] !== 0) {
          re = 1;
          return false;
        }
        if (s.t - d.b > DAY * 4) {
          re = 1;
          if (!this.room(i)) return false;
          delete d.sap;
          s.tiles[i] = 3;
          s.stats.grown = (s.stats.grown || 0) + 1;
        }
        return true;
      });
      if (!cold) {
        const T = s.decor.filter(d => d.k === 'tree' && !d.sap && !d.ash && !d.fire && !(d.b && s.t - d.b < DAY * 6)),
          all = s.decor.filter(d => d.k === 'tree').length,
          top = Math.max(12, s.trees0 || 60) * 1.12;
        for (const d of T)
          if (all < top && this.rnd() < 0.011 * (all < (s.trees0 || 60) * 0.7 ? 2.4 : 1) * this.P.nature.trees) {
            const x = d.x - 2 + this.ri(5),
              y = d.y - 2 + this.ri(5),
              i = y * N + x;
            if (
              x < 0 ||
              y < 0 ||
              x >= N ||
              y >= N ||
              s.tiles[i] !== 0 ||
              this.occ[i] ||
              s.decor.some(q => q.x === x && q.y === y) ||
              !this.room(i)
            )
              continue;
            s.decor.push({
              k: 'tree',
              x,
              y,
              h: +(0.75 + this.rnd() * 0.75).toFixed(2),
              r: +this.rnd().toFixed(3),
              b: s.t,
              sap: 1
            });
            re = 1;
            break;
          }
      }
      if (re) {
        s.woods = (s.woods || 0) + 1;
        this.reindex();
      }
    },
    /* Cutting. A tree takes three rounds of work; bushes one. */
    ripe(d) {
      return d.k === 'tree' && !d.sap && !d.fire && !d.ash && !(d.b && this.s.t - d.b < DAY * 5);
    },
    treeNear(x, y, r) {
      return this.s.decor
        .filter(d => this.ripe(d) && Math.hypot(d.x - x, d.y - y) <= r)
        .sort((a, b) => (b.cut || 0) - (a.cut || 0) || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    },
    thin() {
      return this.s.decor.filter(d => this.ripe(d)).length < Math.max(8, (this.s.trees0 || 60) * 0.5);
    }, // too few trees left to cut more
    axe(c, d) {
      const s = this.s;
      d.cut = (d.cut || 0) + 1;
      s.woods = (s.woods || 0) + 1;
      if (d.cut < 3) return false;
      const v = Math.round(2 + d.h * 2);
      if (c.act?.act === 'work' || c.act?.what === 'own') this.yieldTo(c, 'wood', v);
      else s.res.wood += v;
      s.decor = s.decor.filter(q => q !== d);
      s.decor.push({ k: 'stump', x: d.x, y: d.y, h: d.h, r: d.r, t: s.t });
      s.tiles[d.y * N + d.x] = 0;
      s.fell = { x: d.x, y: d.y, h: d.h, r: d.r, t: s.t, a: Math.atan2(d.y - c.y, d.x - c.x) };
      s.stats.felled = (s.stats.felled || 0) + 1;
      this.reindex();
      this.findSpots();
      this.log(
        'event',
        `${c.name} fells a tree: ${v} wood${c.act?.act === 'work' || c.act?.what === 'own' ? '' : ' for the town'}.`,
        [c.id]
      );
      return true;
    },
    chopSpot(c, r = 99) {
      const T = this.s.decor
        .filter(d => this.ripe(d))
        .map(d => {
          let b = null,
            bd = 1e9;
          for (const [a, e] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const X = d.x + a,
              Y = d.y + e,
              i = Y * N + X;
            if (X < 0 || Y < 0 || X >= N || Y >= N || !this.open(i)) continue;
            const q = Math.abs(X - c.x) + Math.abs(Y - c.y);
            if (q < bd) {
              bd = q;
              b = [X, Y];
            }
          }
          return b && bd < r ? { d, x: b[0], y: b[1], s: bd - (d.cut || 0) * 6 } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.s - b.s);
      return T[0] || null;
    },
    natureOptions(c, push, ph) {
      const s = this.s;
      if (L.isChild(c) || c.retired || ph === 'night' || ['beast', 'bird'].includes(c.body) || ['storm'].includes(this.sky))
        return;
      if (s.res.wood < 16 && !this.thin() && !(c.did.chop > 1)) {
        const p = this.chopSpot(c, 14);
        if (p)
          push({
            act: 'chop',
            x: p.x,
            y: p.y,
            score: 12 + (16 - s.res.wood) * 0.7 + (['woodcutter', 'carpenter'].includes(c.job) ? 8 : 0),
            label: 'Cut down a tree',
            why: 'The town is short of wood'
          });
      }
    },
    natureFinish(c, a) {
      const s = this.s;
      if (a.act === 'chop') {
        const d = this.treeNear(c.x, c.y, 1.7);
        if (d) {
          this.axe(c, d);
          c.needs.status = clamp(c.needs.status + 4);
          c.needs.rest = clamp(c.needs.rest - 6);
          if (a.what !== 'own') this.wage(c, 2);
          if (d.cut < 3) {
            this.start(
              c,
              { act: 'chop', what: a.what, x: Math.round(c.x), y: Math.round(c.y), label: 'Cut down a tree', why: a.why },
              a.forced
            );
          }
        }
        return true;
      }
      if (a.act === 'work' && a.res === 'wood' && !this.thin()) {
        const d = this.treeNear(c.x, c.y, 2.3);
        if (d && this.rnd() < 0.6) this.axe(c, d);
        const b = s.flora?.find(p => p.k === 'bush' && this.plantAge(p) > 5 && Math.hypot(p.x - c.x, p.y - c.y) < 3);
        if (b && this.rnd() < 0.4) {
          s.flora = s.flora.filter(p => p !== b);
          s.floraV++;
          this.yieldTo(c, 'wood', 1);
        }
      }
      return false;
    }
  });
  const WORD = /\b(cut|chop|fell|corte|cortar|derrube)\b.*\b(tree|trees|wood|bush|árvore|lenha|madeira)\b/i;
  L.ORDERS.push('chop');
  const rule = L.ruleOrder;
  L.ruleOrder = (sim, c, text) => {
    const P = String(text)
      .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
      .filter(x => x.trim())
      .slice(0, 4);
    return P.some(t => WORD.test(t))
      ? P.flatMap(t => (WORD.test(t) ? [{ act: 'chop', target: '' }] : rule(sim, c, t)))
      : rule(sim, c, text);
  };
  const resolve = Sim.prototype.resolve;
  Sim.prototype.resolve = function (c, st) {
    if (st.act !== 'chop') return resolve.call(this, c, st);
    if (L.isChild(c)) return { error: `${c.name} is too young to use an axe.` };
    const p = this.chopSpot(c);
    return p
      ? { act: 'chop', x: p.x, y: p.y, label: 'Cut down a tree', why: 'You asked for it' }
      : { error: 'There is no grown tree they can reach.' };
  };
  L.checkNature = s => {
    const n = v => typeof v === 'number';
    if (
      s.flora &&
      !(
        Array.isArray(s.flora) &&
        s.flora.length < 900 &&
        s.flora.every(p => p && Object.prototype.hasOwnProperty.call(PLANT, p.k) && [p.x, p.y, p.r, p.b].every(n))
      )
    )
      delete s.flora;
    if (s.fell && !['x', 'y', 'h', 'r', 't', 'a'].every(k => n(s.fell[k]))) delete s.fell;
    s.decor = s.decor.filter(
      d =>
        ['tree', 'rock', 'stump'].includes(d.k) &&
        Number.isInteger(d.x) &&
        Number.isInteger(d.y) &&
        n(d.h) &&
        n(d.r) &&
        (d.k !== 'stump' || n(d.t))
    );
  };
  L.stumpSize = d => ({ h: 0.13 + d.r * 0.09, w: 0.17 + d.h * 0.09 }); // how high it stands and how wide the cut is
  L.rockSize = d => (d.r < 0.5 ? 0.34 + d.r * 0.5 : 0.62 + (d.r - 0.5) * 0.8); // most rocks are small, a few are big
  Object.assign(L, { SOIL, PLANT });
})(typeof window !== 'undefined' ? window : globalThis);
