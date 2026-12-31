/* LiveTown, the ground, buildings, paths, and new things being built. */
import { L } from '../core/ns.js';

const { AFF, cap } = L;

const { clamp, DAY, MATS, JOBS, isChild, checkCard, card_size, Builtins } = L;
let N = L.N,
  M = L.mid(),
  H = L.N / 2 - 0.5;
L.sizers.push(n => {
  N = n;
  M = n / 2 - 1;
  H = n / 2 - 0.5;
});

/* A centre and the eight squares around it, repeated inside each down to the given depth; the centre comes first. */
const AROUND = [
  [0, 0, ''],
  [1, 0, 'East'],
  [1, 1, 'South-east'],
  [0, 1, 'South'],
  [-1, 1, 'South-west'],
  [-1, 0, 'West'],
  [-1, -1, 'North-west'],
  [0, -1, 'North'],
  [1, -1, 'North-east']
];
const suburbs = (x, y, step, depth, side = '') =>
  depth < 1
    ? [[x, y, side]]
    : AROUND.flatMap(([dx, dy, name]) => suburbs(x + dx * step, y + dy * step, step / 3, depth - 1, name || side));

L.mixin(
  class {
    reindex() {
      this.occ = new Int32Array(N * N);
      for (const o of this.s.objs)
        if (o.status !== 'ruin')
          for (let y = o.y; y < o.y + o.card.size; y++)
            for (let x = o.x; x < o.x + o.card.size; x++) this.occ[y * N + x] = o.id;
      this.version = (this.version || 0) + 1;
      this._spots = null;
      this.R = this.s.tiles.length ? this.reach() : null; // tiles with a route to the square
      if (
        this.R &&
        this.s.spots?.food &&
        ['food', 'wood', 'stone'].some(k => this.s.spots[k] && !this.open(this.s.spots[k][1] * N + this.s.spots[k][0]))
      )
        this.findSpots(); // something was built where people used to work
    }
    open(i) {
      return this.dry(i) && (!this.R || !!this.R[i]);
    }
    dry(i) {
      return i >= 0 && this.s.tiles[i] < 2 && !this.occ[i];
    }
    iced(i) {
      return !!this.s.sky?.iced && i >= 0 && this.s.tiles[i] === 2 && !this.occ[i];
    }
    walk(i) {
      return this.dry(i) || this.iced(i);
    } // when the water is frozen people can cross it, but everything they need stays on land

    /* world building */
    build() {
      const s = this.s,
        w = s.card,
        T = (s.tiles = new Array(N * N).fill(0)),
        mid = N / 2 - 1;
      for (let i = 0; i < N; i++)
        for (const k of [mid, mid + 1]) {
          if (i > 1 && i < N - 2) {
            T[k * N + i] = 1;
            T[i * N + k] = 1;
          }
        }
      for (let y = mid - 2; y < mid + 4; y++) for (let x = mid - 2; x < mid + 4; x++) T[y * N + x] = 1;
      const wat = (x, y) => {
        if (x >= 0 && y >= 0 && x < N && y < N && !T[y * N + x]) T[y * N + x] = 2;
      };
      if (w.water === 'pond')
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            const d = Math.hypot((x - N * 0.75) / 1.25, y - N * 0.75);
            if (d < (3.7 * N) / 26 + Math.sin(x * 1.7 + y) * 0.5) wat(x, y);
          }
      if (w.water === 'river')
        for (let x = 0; x < N; x++) {
          const c = Math.round(N * 0.73) + Math.sin(x / 4) * 1.6;
          for (let y = 0; y < N; y++) if (Math.abs(y - c) < 1.7) wat(x, y);
        }
      if (w.water === 'coast')
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x + y > N * 1.54 + Math.sin(x * 0.9) * 1.2) wat(x, y);
      // edge scenery follows resources
      const wood = w.res.wood / 100,
        stone = w.res.stone / 100;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const e = Math.min(x, y, N - 1 - x, N - 1 - y),
            i = y * N + x;
          if (T[i] || e > 3) continue;
          const q = this.rnd();
          if (q < (0.12 + wood * 0.6) * (1 - e / 5)) {
            T[i] = 3;
            s.decor.push({ k: 'tree', x, y, h: 0.8 + this.rnd() * 0.7, r: this.rnd() });
          } else if (q > 1 - (0.05 + stone * 0.3) * (1 - e / 5)) {
            T[i] = 4;
            s.decor.push({ k: 'rock', x, y, h: 0.3 + this.rnd() * 0.6, r: this.rnd() });
          }
        }
      for (const [k, v] of [
        ['tree', [4, 5]],
        ['rock', [N - 5, 4]]
      ])
        if (!s.decor.some(d => d.k === k)) {
          T[v[1] * N + v[0]] = k === 'tree' ? 3 : 4;
          s.decor.push({ k, x: v[0], y: v[1], h: 1, r: 0.5 });
        }
      for (const k of ['food', ...MATS])
        s.res[k] = Math.round((k === 'food' ? 30 : 10) + w.res[k] * (k === 'food' ? 0.9 : 0.6));
      // starting buildings are made of the same cards as inventions
      const pop = card_size(w) === 'small' ? w.pop : Math.max(w.pop, w.citizens.length);
      s.pop0 = pop;
      /* A crowd (over 48) is laid out as a centre with eight suburbs around it, and each suburb the same way again when
         the town is big enough, so that water, food and work are near every home. Smaller towns ring one centre. */
      const centres = pop > 48 ? suburbs(H, H, N * 0.3, Math.max(1, Math.round(Math.log(pop / 11) / Math.log(9)))) : [];
      if (centres.length) {
        // each neighbourhood has its own pond, grove and rocks, laid before anything is built
        const lay = (t, x, y) => {
          if (x < 1 || y < 1 || x > N - 2 || y > N - 2 || T[y * N + x]) return;
          T[y * N + x] = t;
          if (t > 2) s.decor.push({ k: t === 3 ? 'tree' : 'rock', x, y, h: t === 3 ? 1.1 : 0.6, r: this.rnd() });
        };
        for (const [cx, cy] of centres.slice(1)) {
          const x = Math.round(cx),
            y = Math.round(cy);
          for (const [dx, dy] of [[0, 4], [1, 4], [0, 5], [1, 5]]) lay(2, x + dx, y + dy);
          for (const [dx, dy] of [[-4, 0], [-4, 1], [-5, 1]]) lay(3, x + dx, y + dy);
          for (const [dx, dy] of [[5, 0], [5, 1]]) lay(4, x + dx, y + dy);
        }
        s.sites = centres.map(([x, y]) => ({ cx: Math.round(x), cy: Math.round(y) }));
      }
      const homes = Math.ceil(pop / 3);
      const B = Builtins(w),
        put = (raw, near) => {
          const c = checkCard(raw, null, { builtin: 1 }).card,
            sp = this.findSpot(c, near);
          if (sp) this.place(c, sp, null, 'founding', true);
        };
      put(B.kitchen, [M - 3, M - 3]);
      put(B.market, [M + 3, M - 3]);
      put(B.shrine, [M + 4, M + 4]);
      put(B.well, [M - 3, M + 3]);
      put(B.workshop, [M - 6, M]);
      centres.slice(1).forEach(([cx, cy, side]) => {
        const at = (dx, dy) => [Math.round(cx) + dx, Math.round(cy) + dy],
          named = card => ({ ...card, name: `${side} ${card.name.toLowerCase()}` });
        put(named(B.kitchen), at(-2, -2));
        put(named(B.market), at(2, -2));
        put(named(B.well), at(-2, 2));
        put(named(B.workshop), at(2, 2));
      });
      for (let i = 0; i < homes; i++) {
        if (centres.length) {
          // homes take turns among the neighbourhoods and circle their own centre
          const [cx, cy] = centres[i % centres.length],
            a = (Math.floor(i / centres.length) / Math.ceil(homes / centres.length)) * 6.28 + 0.5;
          put(B.home(i), [cx + Math.cos(a) * N * 0.1, cy + Math.sin(a) * N * 0.1]);
        } else {
          const a = (i / homes) * 6.28 + 0.5;
          put(B.home(i), [H + Math.cos(a) * N * 0.308, H + Math.sin(a) * N * 0.308]);
        }
      }
      this.powerUp(true);
      this.findSpots();
      const homesO = s.objs.filter(o => o.card.aff.includes('sleep'));
      const used = new Set(w.citizens.map(c => c.name)),
        extra = [
          ...w.extra,
          ...'Ada Bram Cleo Dov Esme Finn Greta Hale Ines Joss Kaya Lio Mara Nils Orla Pim Rosa Sten Tova Uri Vera Wim Yara Zeno'.split(
            ' '
          )
        ].filter(n => !used.has(n));
      for (let i = 0; i < pop; i++)
        this.addCitizen(
          w.citizens[i] || {
            name: extra[(i - w.citizens.length) % extra.length],
            group: i % w.groups.length,
            job: this.one(['farmer', 'farmer', 'woodcutter', 'mason', 'weaver', 'trader', 'cook', 'guard']),
            traits: [],
            ambition: ''
          },
          homesO[i % homesO.length]
        );
      const food = s.cits.filter(c => JOBS[c.job] === 'food').length; // a town needs enough people producing food
      s.cits
        .slice()
        .reverse()
        .slice(0, Math.max(0, Math.ceil(pop / 4) - food))
        .forEach(c => {
          if (!w.citizens.some(x => x.name === c.name)) c.job = 'farmer';
        });
      if (pop > 24) {
        // illness spreads in a crowd: about one healer for every 20 people, taken from those who make no food
        const medic = c => ['healer', 'doctor'].includes(c.job),
          free = s.cits.filter(c => JOBS[c.job] !== 'food' && !medic(c) && !w.citizens.some(x => x.name === c.name));
        for (let n = s.cits.filter(medic).length; n < Math.ceil(pop / 20) && free.length; n++) free.pop().job = 'healer';
      }
      for (const a of s.cits)
        for (const b of s.cits)
          if (a.id < b.id) {
            const v = a.group === b.group ? 25 + this.rnd() * 30 : 15 - w.hostility * 0.8 + this.rnd() * 30;
            a.rel[b.id] = Math.round(v);
            b.rel[a.id] = Math.round(v + this.rnd() * 10 - 5);
          }
      s.treasury = 40 + Math.round(w.wealth * 2);
      s.laws = w.laws.map(l => ({ ...l, id: s.nid++, by: null, day: 0, broken: 0 }));
      this.firstRides();
      this.firstPets();
      this.log('event', `${w.name} is founded. ${s.cits.length} people live here.`);
    }
    findSpots() {
      const s = this.s,
        near = (test, ox = H, oy = H) => {
          let best = null,
            bd = 1e9;
          for (let i = 0; i < N * N; i++) {
            if (!this.open(i)) continue;
            const x = i % N,
              y = (i / N) | 0;
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1]
            ]) {
              const X = x + dx,
                Y = y + dy;
              if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
              if (test(s.tiles[Y * N + X], X, Y)) {
                const d = Math.abs(x - ox) + Math.abs(y - oy);
                if (d < bd && (this.R || this.path(M * N + M, i))) {
                  // open() has already checked that there is a way from the square
                  bd = d;
                  best = [x, y];
                }
              }
            }
          }
          return best;
        };
      s.spots.wood = near(t => t === 3);
      s.spots.stone = near(t => t === 4);
      s.spots.food =
        near(t => t === 2) ||
        (i => [i % N, (i / N) | 0])(this.open((N - 7) * N + 5) ? (N - 7) * N + 5 : this.freeNear((N - 7) * N + 5));
      s.spots.metal = s.spots.stone;
      s.spots.cloth = null;
      for (const q of s.sites || []) {
        q.food = near(t => t === 2, q.cx, q.cy);
        q.wood = near(t => t === 3, q.cx, q.cy);
        q.stone = near(t => t === 4, q.cx, q.cy);
      }
    }
    /* Where this person goes for food, wood or stone: the place nearest their home. */
    spot(c, r) {
      const s = this.s;
      if (!s.sites || !r) return s.spots[r];
      const h = this.o(c.home) || c,
        key = r === 'metal' ? 'stone' : r,
        far = p => Math.abs(p[0] - h.x) + Math.abs(p[1] - h.y);
      let best = s.spots[r];
      for (const q of s.sites) if (q[key] && (!best || far(q[key]) < far(best))) best = q[key];
      return best;
    }
    reach() {
      // tiles connected to the square
      const R = new Uint8Array(N * N),
        q = [M * N + M];
      if (!this.dry(q[0])) q[0] = this.freeNear(q[0], 1);
      R[q[0]] = 1;
      while (q.length) {
        const i = q.pop(),
          x = i % N;
        for (const j of [x < N - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1, i + N < N * N ? i + N : -1, i - N])
          if (j >= 0 && !R[j] && this.dry(j)) {
            R[j] = 1;
            q.push(j);
          }
      }
      return R;
    }
    findSpot(card, near) {
      const n = card.size,
        s = this.s,
        [nx, ny] = near || [H, H],
        R = this.reach();
      let best = null,
        bs = 1e9;
      for (let y = 1; y < N - n - 1; y++)
        for (let x = 1; x < N - n - 1; x++) {
          let ok = true,
            access = false,
            land = 0;
          for (let b = -1; b <= n && ok; b++)
            for (let a = -1; a <= n; a++) {
              const i = (y + b) * N + x + a,
                inside = a >= 0 && b >= 0 && a < n && b < n;
              if (inside) {
                if (
                  this.occ[i] ||
                  (!card.water && this.spots().some(q => q.x === x + a && q.y === y + b)) ||
                  s.tiles[i] !== (card.water ? 2 : 0)
                ) {
                  ok = false;
                  break;
                }
              } else {
                if (this.occ[i] && !card.water) {
                  ok = false;
                  break;
                }
                if (R[i] && (a < 0 || a >= n) !== (b < 0 || b >= n)) {
                  access = true;
                  land++;
                }
              }
            }
          if (!ok || !access || (!card.water && land < 2)) continue;
          const d =
            Math.hypot(x + n / 2 - nx, y + n / 2 - ny) +
            Math.hypot(x + n / 2 - H - 0.5, y + n / 2 - H - 0.5) * 0.35 +
            this.rnd() * 0.5;
          if (d < bs) {
            bs = d;
            best = [x, y];
          }
        }
      return best;
    }
    place(card, spot, owner, source, instant) {
      const s = this.s,
        o = {
          id: s.nid++,
          card,
          x: spot[0],
          y: spot[1],
          owner: owner?.id ?? null,
          source,
          status: instant ? 'open' : 'site',
          prog: instant ? 1 : 0,
          paid: instant,
          hp: 100,
          fire: 0,
          uses: {},
          n: 0,
          earned: 0,
          known: instant ? ['*'] : [],
          born: s.t,
          last: s.t
        };
      s.objs.push(o);
      this.reindex();
      const R = this.reach();
      for (const c of s.cits) {
        const h = Math.round(c.y) * N + Math.round(c.x);
        if (this.dry(h) && !R[h]) {
          let b = 0,
            bd = 1e9;
          for (let i = 0; i < N * N; i++)
            if (R[i]) {
              const d = Math.abs((i % N) - c.x) + Math.abs(((i / N) | 0) - c.y);
              if (d < bd) {
                bd = d;
                b = i;
              }
            }
          c.x = b % N;
          c.y = (b / N) | 0;
          c.path = null;
        }
      }
      return o;
    }
    rebuild() {
      // the town replaces what nobody can live without
      const s = this.s,
        B = Builtins(s.card),
        put = raw => {
          const card = checkCard(raw, null, { builtin: 1 }).card,
            sp = this.findSpot(card);
          if (sp) {
            const o = this.place(card, sp, null, 'founding');
            this.log('event', `The town starts to rebuild: ${card.name}.`);
            return o;
          }
        };
      const site = t => s.objs.some(o => o.status !== 'ruin' && t(o));
      if (!site(o => o.card.aff.includes('eat') && o.source === 'founding')) put(B.kitchen);
      if (!site(o => o.card.aff.includes('trade') && o.source === 'founding') && s.res.wood > 12) put(B.market);
      const out = s.cits.filter(c => !this.o(c.home)),
        H = s.objs.filter(o => o.card.home);
      if (
        (out.length ||
          (H.length < 11 &&
            s.res.wood > 20 &&
            H.some(o => s.cits.filter(c => c.home === o.id).length > 5) &&
            !H.some(o => !s.cits.some(c => c.home === o.id)))) &&
        !s.objs.some(o => o.status === 'site' && o.card.home)
      )
        put(B.home(this.ri(8)));
    }
    aura(c) {
      const P = c.props;
      if (!P?.length) return;
      const s = this.s;
      for (const q of s.cits)
        if (q !== c && Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 5) {
          const n = q.needs,
            up = (k, v) => (n[k] = clamp(n[k] + v));
          if (P.includes('warm')) up('safety', 3);
          if (P.includes('bright') && this.night) up('safety', 4);
          if (P.includes('loud')) up('rest', -2);
          if (P.includes('quiet')) up('meaning', 1);
          if (P.includes('sacred')) up('meaning', 2);
        }
      if (P.includes('hot') && this.rnd() < 0.02) {
        const o = s.objs.find(
          o =>
            Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 4 &&
            o.status === 'open' &&
            !o.fire &&
            o.card.props.includes('flammable')
        );
        if (o && this.ignite(o)) {
          this.log('fire', `${c.name} came too close to ${o.card.name}.`, [c.id]);
          const w = this.c(o.owner);
          if (w && w !== c) this.relate(w, c, -30);
        }
      }
    }

    /* paths */
    path(from, to) {
      if (from === to) return [];
      // on foot people keep to the roadside and cross where they must: a road tile costs 4, any other 3
      const T = this.s.tiles,
        prev = this._p || (this._p = new Int32Array(N * N)),
        D = this._d || (this._d = new Int32Array(N * N)),
        B = this._b || (this._b = [[], [], [], [], []]);
      prev.fill(-1);
      D.fill(1e9);
      for (const b of B) b.length = 0;
      prev[from] = from;
      D[from] = 0;
      B[0].push(from);
      for (let c = 0, left = 1, dry = 0; left && dry < 6; c++) {
        const b = B[c % 5];
        dry = b.length ? 0 : dry + 1;
        for (let h = 0; h < b.length; h++) {
          const i = b[h];
          left--;
          if (D[i] !== c) continue;
          if (i === to) {
            left = 0;
            break;
          }
          const x = i % N;
          for (let k = 0; k < 4; k++) {
            const j =
              k === 0
                ? x < N - 1
                  ? i + 1
                  : -1
                : k === 1
                  ? x > 0
                    ? i - 1
                    : -1
                  : k === 2
                    ? i + N < N * N
                      ? i + N
                      : -1
                    : i - N;
            if (j < 0 || !this.walk(j)) continue;
            const X = j % N,
              Y = (j / N) | 0,
              d = c + ((T[j] === 1 && (X < M - 2 || X > M + 3 || Y < M - 2 || Y > M + 3)) || T[j] === 2 ? 4 : 3);
            if (d < D[j]) {
              D[j] = d;
              prev[j] = i;
              B[d % 5].push(j);
              left++;
            }
          }
        }
        b.length = 0;
      }
      if (prev[to] < 0) return null;
      const out = [];
      for (let i = to; i !== from; i = prev[i]) out.push(i);
      return out.reverse();
    }
    door(o, c) {
      const n = o.card.size;
      let best = null,
        bd = 1e9;
      for (let k = -1; k <= n; k++)
        for (const [x, y] of [
          [o.x + k, o.y - 1],
          [o.x + k, o.y + n],
          [o.x - 1, o.y + k],
          [o.x + n, o.y + k]
        ]) {
          if ((x < o.x || x >= o.x + n) && (y < o.y || y >= o.y + n)) continue;
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          const i = y * N + x;
          if (!this.open(i)) continue;
          const d = c ? Math.abs(c.x - x) + Math.abs(c.y - y) : -y - x;
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
      return best;
    }
    freeNear(i, any) {
      for (let r = 1; r < 12; r++)
        for (let b = -r; b <= r; b++)
          for (let a = -r; a <= r; a++) {
            const x = (i % N) + a,
              y = ((i / N) | 0) + b;
            if (x >= 0 && y >= 0 && x < N && y < N && (any ? this.dry(y * N + x) : this.open(y * N + x))) return y * N + x;
          }
      return i;
    }
    tickObj(o) {
      const s = this.s,
        P = o.card.props;
      if (o.gone) return;
      if (o.status === 'site') {
        if (!o.paid) {
          const miss = MATS.filter(m => s.res[m] < o.card.cost[m]);
          if (miss.length) {
            o.wait = miss;
            if (s.t - o.born > DAY * 2) {
              o.status = 'ruin';
              o.gone = 1;
              s.stats.failed++;
              this.log('invent', `${o.card.name} is abandoned: the town never found enough ${miss.join(' or ')}.`);
            }
            return;
          }
          for (const m of MATS) s.res[m] -= o.card.cost[m];
          o.paid = true;
          o.wait = null;
        }
        o.prog = Math.min(1, o.prog + 1 / 44);
        if (o.prog >= 1) {
          o.status = 'open';
          o.last = s.t;
          const w = this.c(o.owner);
          if (o.card.home)
            s.cits
              .filter(c => !this.o(c.home))
              .slice(0, 4)
              .forEach(c => {
                c.home = o.id;
              });
          o.known = P.includes('tall') ? ['*'] : w ? [w.id] : ['*'];
          if (w) {
            this.remember(w, `I built ${o.card.name}.`, 6);
            w.needs.status = w.needs.meaning = 100;
          }
          this.log('invent', `${o.card.name} opens${w ? `, built by ${w.name}` : ''}.`, w ? [w.id] : []);
          this.version++;
        }
        return;
      }
      if (o.fire) {
        if (this.s.sky.wet > 0.4 && ['rain', 'storm'].includes(this.sky) && s.t % 10 === 0 && this.rnd() < 0.12) {
          o.fire = 0;
          this.log('fire', `The rain puts out the fire at ${o.card.name}.`);
          return;
        }
        o.burnt = 1;
        o.fire = Math.min(100, o.fire + 0.12);
        o.hp -= 0.28;
        if (o.hp <= 0) {
          o.status = 'ruin';
          o.gone = 1;
          this.log('fire', `${o.card.name} burns down.`);
          this.woe(`the fire at ${o.card.name}`);
          for (const c of s.cits) {
            c.needs.safety = clamp(c.needs.safety - 15);
            if (P.includes('sacred')) c.needs.meaning = clamp(c.needs.meaning - 30);
            if (c.home === o.id) {
              const h = s.objs.find(q => q.card.home && q !== o && q.status === 'open');
              c.home = h ? h.id : null;
              this.remember(c, 'My home burned down.', 6);
            }
            if (o.owner === c.id) this.remember(c, `${o.card.name}, my own invention, burned down.`, 6);
          }
        }
        return;
      }
      if (P.includes('living') && o.hp < 100) o.hp += 0.02;
      if (o.hp <= 0) {
        o.gone = 1;
        this.log('invent', `${o.card.name} falls apart from use.`);
        return;
      }
      if (P.includes('hot') && P.includes('flammable') && this.rnd() < 0.00012 * this.ease()) this.ignite(o);
      if (o.source !== 'founding' && s.t - o.last > DAY * 6 && !this.ruled(o)) {
        o.gone = 1;
        this.log('invent', `Nobody uses ${o.card.name} any more. It is taken down and forgotten.`);
      }
    }
  }
);
L.mixin(
  class {
    /* Repairing what is damaged */
    repairChoices(c, push, X) {
      const s = this.s;
      const { trait } = X;
      for (const o of s.objs)
        if (o.status === 'open' && !o.fire && o.hp < 92 && !this.night && this.sky !== 'storm')
          push({
            act: 'repair',
            obj: o.id,
            x: o.x,
            y: o.y,
            score:
              7 +
              (92 - o.hp) * 0.16 +
              (o.owner === c.id || c.home === o.id ? 9 : 0) +
              (['carpenter', 'mason', 'smith'].includes(c.job) ? 6 : 0) +
              (trait('kind') ? 3 : 0) -
              Math.abs(o.x - c.x) * 0.3 -
              Math.abs(o.y - c.y) * 0.3,
            label: `Repair ${o.card.name}`,
            why: 'It is damaged'
          });
    }
    /* Using what stands in town: buildings and inventions */
    thingChoices(c, push, X) {
      const s = this.s;
      const { gain, trait, M, W } = X;
      for (const o of s.objs) {
        if (o.status !== 'open' || o.fire || !(o.known.includes('*') || o.known.includes(c.id))) continue;
        const d = Math.abs(o.x - c.x) + Math.abs(o.y - c.y),
          P = o.card.props;
        for (const a of o.card.aff) {
          if (
            a === 'sleep' &&
            o.card.home &&
            c.home !== o.id &&
            this.o(c.home) &&
            !(c.partner && this.c(c.partner)?.home === o.id)
          )
            continue;
          if (isChild(c) && ['work', 'wager', 'guard', 'vote'].includes(a)) continue;
          if (a === 'eat' && s.res.food < 1 && !P.includes('edible')) continue;
          const pr = o.owner === c.id || isChild(c) || (c.body && c.body !== 'person') ? 0 : a === 'work' ? 0 : o.card.price;
          if (pr > this.purse(c)) continue;
          let v = gain(AFF[a].g) - d * 0.6 - pr * (trait('greedy') ? 1.6 : 0.7);
          if (a === 'heal') v += (100 - (c.health ?? 100)) * 0.3;
          if (o.card.grave && !M.some(q => q.m.k === 'lost' && o.card.name.includes(q.m.name))) v -= 9;
          if (a === 'work') {
            if (this.night) continue;
            v += 3 + Math.max(0, 14 - c.money) * 0.5;
          }
          if (P.includes('fragrant')) v += 3;
          if (P.includes('sacred') && a === 'worship') v += 3;
          const mine = o.uses[c.id] || 0;
          if (o.source !== 'founding') v += mine ? (mine < 4 ? 3 : 0) : trait('curious') ? 12 : 6;
          if (c.lastUse === o.id + a) v -= 9;
          v += this.curiosity(c, o);
          const need = Object.keys(AFF[a].g).reduce((x, y) => (W[x] * AFF[a].g[x] > W[y] * AFF[a].g[y] ? x : y));
          push({
            act: a,
            obj: o.id,
            x: o.x,
            y: o.y,
            price: pr,
            score: v,
            label: `${cap(a)} at ${o.card.name}` + (pr ? ` for ${pr}` : ''),
            why: need === 'food' ? this.foodWhy(c) : `${cap(need)} is at ${Math.round(c.needs[need])}`
          });
        }
      }
    }
    repaired(c, a, k, X) {
      const s = this.s;
      const { add } = X;

      const o = this.o(a.obj);
      if (o && o.status === 'open') {
        o.hp = Math.min(100, o.hp + 35);
        if (s.res.wood >= 1) s.res.wood--;
        add('meaning', 12);
        add('status', 8);
        const w = this.c(o.owner);
        if (w && w !== c) {
          this.relate(w, c, 8);
          this.mark(w, 'helped', c.id);
        }
        if (o.hp >= 75) delete o.burnt;
        if (o.hp >= 92 || (o.hp - 35 < 75 && o.hp >= 75)) this.log('event', `${c.name} repairs ${o.card.name}.`, [c.id]);
      }
    }
    /* What using a building or an invention does */
    usedThing(c, a, k, X) {
      const s = this.s;
      const { add } = X;

      const o = this.o(a.obj);
      if (!o || o.status !== 'open' || o.fire) return;
      if (a.aff === 'eat' && o.card.home && this.larder(c).food < 1) return;
      if (a.price) this.draw(c, a.price);
      const P = o.card.props,
        own = this.c(o.owner);
      if (a.price && c.money >= a.price) {
        c.money -= a.price;
        if (own) {
          own.money += a.price;
          o.earned += a.price;
        } else {
          s.treasury += a.price;
          this.book(a.aff === 'eat' ? 'kitchen meals' : 'fees', a.price);
        }
      }
      if (a.aff === 'eat') {
        if (o.card.home) {
          if (!this.bite(c)) return;
        } else if (o.owner != null && this.mk.food.stock >= 1) {
          this.mk.food.stock -= 1;
          const w = this.c(o.owner),
            v = w ? Math.min(w.money, Math.max(0, -this.settle2(w, -this.mk.food.p))) : 0;
          if (w) {
            w.money -= v;
            this.mk.purse += v;
          }
        } else if (s.res.food >= 1) s.res.food--;
        else if (P.includes('edible')) o.hp -= 8;
        else return;
      }
      const g = AFF[a.aff].g;
      for (const n in g) {
        let v = g[n];
        if (n === 'rest' && P.includes('shelter')) v *= 1.25;
        if (n === 'meaning' && P.includes('sacred')) v *= 1.4;
        add(n, v);
      }
      if (P.includes('warm') && this.temp < 4) add('safety', 8);
      if (P.includes('bright') && this.night) add('safety', 6);
      if (P.includes('quiet')) add('meaning', 4);
      if (P.includes('valuable')) add('status', 5);
      if (P.includes('fragile')) o.hp -= 1.5;
      if (P.includes('loud'))
        for (const q of s.cits)
          if (q !== c && Math.abs(q.x - o.x) + Math.abs(q.y - o.y) < 6) {
            q.needs.rest = clamp(q.needs.rest - 3);
            if (q.act?.aff === 'sleep') {
              q.grief[a.aff] = (q.grief[a.aff] || 0) + 0.5;
              q.why = a.aff;
            }
          }
      if (a.aff === 'eat' || a.aff === 'drink') {
        const T = s.cits
          .filter(q => q !== c && q.act?.obj === a.obj && ['eat', 'drink'].includes(q.act.aff) && q.act.phase === 'do')
          .slice(0, 4);
        if (T.length) {
          add('belonging', 4 + T.length * 2);
          for (const q of T) {
            const w = (c.rel[q.id] || 0) < -35 ? 0.4 : 1.6;
            this.relate(c, q, w);
            this.relate(q, c, w);
          }
        }
      } // meals are social
      if (a.aff === 'eat' && o.card.home) {
        c.ate = s.t;
        const T = this.family(c).filter(
          q => !q.baby && ((q.act?.obj === o.id && q.act.aff === 'eat' && q.act.phase === 'do') || s.t - (q.ate ?? -99) < 14)
        );
        if (T.length) {
          c.did.table = 1;
          c.tally.table = (c.tally.table || 0) + 1;
          add('belonging', 10);
          add('safety', 4);
          for (const q of T) {
            if (q.child) q.cared = s.t;
            if (c.child) c.cared = s.t;
            this.relate(c, q, 1.5);
            this.relate(q, c, 1.5);
            if (q.did.table !== 1) {
              q.did.table = 1;
              q.tally.table = (q.tally.table || 0) + 1;
              q.needs.belonging = clamp(q.needs.belonging + 10);
            }
          }
          this.solace(c, 0.994);
        }
        const gone = (c.loss || []).find(l => l.tie !== 'friend' && l.tie !== 'kin' && this.sorrowFor(l) > 0.3);
        if (gone && this.rnd() < 0.25) {
          this.feel(c, 'sad', 14);
          this.remember(c, `${gone.name.split(' ')[0]}’s chair was empty at supper.`, 3);
        }
      }
      if (a.aff === 'mourn' && o.card.grave) {
        const l = (c.loss || []).find(l => o.card.name.endsWith(' ' + l.name));
        if (l) {
          l.w *= 0.985;
          this.mournful(c);
        }
      }
      if (a.aff === 'grow') this.yieldTo(c, 'food', this.temp < 1 && !P.includes('warm') ? 1 : 2);
      if (a.aff === 'craft') s.res[this.one(MATS)] += 2;
      if (a.aff === 'work') this.wage(c, 4);
      if (a.aff === 'wager' && own && own !== c) {
        const win = this.rnd() < 0.5,
          v = Math.min(4, win ? own.money : c.money);
        c.money += win ? v : -v;
        own.money += win ? -v : v;
      }
      if (o.source !== 'founding') {
        if (!o.uses[c.id])
          this.remember(c, `I tried ${o.card.name}${own && own !== c ? ', ' + own.name + '’s invention' : ''}.`, 2);
        if (own && own !== c) {
          this.relate(c, own, 1);
          own.needs.status = clamp(own.needs.status + 2);
        }
      }
      o.uses[c.id] = (o.uses[c.id] || 0) + 1;
      o.n++;
      o.last = s.t;
      c.lastUse = o.id + a.aff;
      this.tryLaw(c, a.aff, `chose to ${a.aff} at ${o.card.name}`);
      this.happened('used', { a: c, thing: o.id, aff: a.aff });
      this.usedItem(c, o);
    }
  }
);
