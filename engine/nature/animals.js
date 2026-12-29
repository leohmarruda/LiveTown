/* LiveTown, pets, farm animals and wild animals. */
(root => {
  'use strict';
  const L = root.LG;
  const { JOBS } = L;

  const { clamp, DAY, YEAR, PETS, BREED, WILD, VISITORS, isChild, cap } = L;
  let N = L.N,
    M = L.mid();
  L.sizers.push(n => {
    N = n;
    M = n / 2 - 1;
  });

  L.mixin(
    class {
      /* Animals */
      firstPets() {
        const s = this.s;
        s.pets = [];
        const P = s.cits.filter(c => !isChild(c));
        for (const [k, x, y, sex] of [
          ['dog', 11, 14, 'm'],
          ['dog', 14, 10, 'f'],
          ['cat', 10, 13, 'f'],
          ['cat', 15, 14, 'm'],
          ['chicken', 7, 14, 'f'],
          ['chicken', 8, 15, 'f'],
          ['chicken', 7, 16, 'm'],
          ['cow', 18, 6, 'f'],
          ['cow', 20, 7, 'm']
        ])
          this.addPet({ type: k, sex }, [x + M - 12, y + M - 12], k === 'dog' ? P[this.ri(P.length)] : null);
      }
      addPet(card, at, owner) {
        const s = this.s,
          k = PETS[card.type] ? card.type : 'dog',
          i = this.freeNear(at ? at[1] * N + at[0] : M * N + M),
          used = new Set(s.pets.map(p => p.name)),
          F = s.pets.filter(p => p.kind === k),
          names = {
            dog: 'Biscuit Rusk Bramble Fogo Pepper Bosco Tango Maple Bruno Nico Trufa Scout',
            cat: 'Miso Soot Pickle Duchess Nuvem Olive Fig Pixel Mel Ash Juniper Tico',
            chicken: 'Henrietta Pip Dot Clementine Goldie Matilda Peck Popcorn Pena Nugget Saffron Kiki',
            cow: 'Daisy Buttercup Mimosa Hazel Clover Estrela Juno Bento Violet Mocha'
          }[k]
            .split(' ')
            .filter(n => !used.has(n));
        const p = {
          id: s.nid++,
          kind: k,
          name: card.name || (names.length ? this.one(names) : cap(k) + ' ' + s.nid),
          body: card.body || '',
          accent: card.accent || '',
          look: this.rnd(),
          owner: owner?.id ?? null,
          x: i % N,
          y: (i / N) | 0,
          hx: i % N,
          hy: (i / N) | 0,
          go: null,
          wait: 5 + this.ri(20),
          petted: 0
        };
        p.sex = ['f', 'm'].includes(card.sex)
          ? card.sex
          : F.filter(q => q.sex === 'f').length <= F.filter(q => q.sex === 'm').length
            ? 'f'
            : 'm';
        this.animate(p, card.age);
        p.px = p.x;
        p.py = p.y;
        s.pets.push(p);
        return p;
      }
      /* Animals: they eat, sleep, keep out of the rain, play, quarrel, have young, grow old and die */
      animate(p, age) {
        const B = BREED[p.kind];
        p.b0 = this.s.t - Math.round((age ?? B.adult + p.look * B.life * 0.4) * YEAR);
        p.food = 60 + this.ri(35);
        p.rest = 60 + this.ri(35);
        p.hp = 100;
        p.st = '';
        p.until = 0;
        p.milk = 40;
        p.tale = [];
      }
      petAge(p) {
        return (this.s.t - p.b0) / YEAR;
      }
      grownPet(p) {
        return this.petAge(p) >= BREED[p.kind].adult;
      }
      petWord(p) {
        return !this.grownPet(p)
          ? BREED[p.kind].baby
          : p.kind === 'chicken'
            ? p.sex === 'm'
              ? 'rooster'
              : 'hen'
            : p.kind === 'cow'
              ? p.sex === 'm'
                ? 'bull'
                : 'cow'
              : p.kind;
      }
      petDoing(p) {
        const o = (p.with && this.s.pets.find(q => q.id === p.with)?.name) || this.c(p.with)?.name.split(' ')[0];
        const wl = p.with && !o && (this.s.wild || []).find(q => q.id === p.with);
        if (wl && p.st === 'play') return `Chasing a ${wl.kind}`;
        return p.st === 'sleep'
          ? 'Asleep'
          : p.st === 'eat'
            ? p.kind === 'cow'
              ? 'Grazing'
              : p.kind === 'chicken'
                ? 'Pecking for food'
                : 'Eating'
            : p.st === 'fight'
              ? `Fighting${o ? ' with ' + o : ''}`
              : p.st === 'play'
                ? `Playing${o ? ' with ' + o : ''}`
                : p.st === 'flee'
                  ? 'Running away'
                  : p.st === 'dry'
                    ? 'Sheltering from the rain'
                    : p.held > this.s.t
                      ? 'With someone'
                      : p.aim === 'food'
                        ? 'Looking for food'
                        : p.aim === 'roof'
                          ? 'Running for shelter'
                          : p.aim === 'bed'
                            ? 'Going to sleep'
                            : p.aim === 'mom'
                              ? 'Following its mother'
                              : p.aim === 'own'
                                ? `Following ${this.c(p.owner)?.name.split(' ')[0] || 'its person'}`
                                : 'Wandering about';
      }
      tell(p, x) {
        p.tale = (p.tale || []).slice(-7);
        p.tale.push({ t: this.s.t, x });
      }
      eaves() {
        // dry places: open tiles against the wall of a house or under a roof
        if (this._eaves?.v === this.version) return this._eaves.L;
        const L = [];
        for (const o of this.s.objs)
          if (o.status === 'open' && (o.card.home || o.card.props.includes('shelter'))) {
            const n = o.card.size;
            for (let k = 0; k < n; k++)
              for (const [x, y] of [
                [o.x + k, o.y - 1],
                [o.x + k, o.y + n],
                [o.x - 1, o.y + k],
                [o.x + n, o.y + k]
              ])
                if (x >= 0 && y >= 0 && x < N && y < N && this.open(y * N + x) && this.s.tiles[y * N + x] === 0) L.push([x, y]);
          }
        this._eaves = { v: this.version, L };
        return L;
      }
      petSleepy(p) {
        const h = this.hour,
          o = (p.look - 0.5) * 1.4;
        if (p.st === 'sleep')
          return (
            p.rest < 97 ||
            (p.kind === 'chicken' ? h > 18 || h < 6 + o : p.kind === 'cat' ? h > 1 && h < 6 : h > 21 || h < 5.8 + o)
          );
        if (p.rest < 14) return true;
        if (p.kind === 'chicken') return h > 19 + o * 0.5 || h < 5.5;
        if (p.kind === 'cat') return (h > 12.5 + o && h < 16 + o && p.rest < 85) || (h > 1 && h < 5.5);
        return h > 21.6 + o || h < 5;
      }
      petEat(p) {
        const s = this.s;
        if (p.kind === 'cow' || p.kind === 'chicken') {
          if (s.sky.cover > 0.5) {
            if (s.res.food < 1) {
              p.food = clamp(p.food + 12);
              return;
            }
            s.res.food = Math.max(0, Math.round((s.res.food - 0.3) * 10) / 10);
          }
          p.food = clamp(p.food + 60);
        } else if (s.res.food >= 1) {
          s.res.food = Math.round((s.res.food - 0.4) * 10) / 10;
          p.food = clamp(p.food + 65);
        } else p.food = clamp(p.food + 14);
      } // hay or scraps when the ground is white; mice and leftovers when the store is empty
      stepPets() {
        const s = this.s,
          S = s.pets || [],
          wet = ['rain', 'storm'].includes(this.sky),
          storm = this.sky === 'storm',
          cars = (s.rides || []).filter(r => r.rider && r.kind === 'car');
        for (const p of [...S]) {
          p.px = p.x;
          p.py = p.y;
          const P = PETS[p.kind],
            h = Math.round(p.y) * N + Math.round(p.x);
          if (!this.open(h) && !this.iced(h)) {
            const f = this.freeNear(h);
            p.x = p.px = f % N;
            p.y = p.py = (f / N) | 0;
            p.go = null;
          }
          const zz = p.st === 'sleep',
            near = q => Math.hypot(q.x - p.x, q.y - p.y);
          p.food = Math.max(0, p.food - (zz ? 0.06 : 0.17));
          p.rest = clamp(p.rest + (zz ? 0.75 : -0.2));
          if (p.hp < 100) p.hp = Math.min(100, p.hp + 0.06);
          if (p.kind === 'cow' && p.sex === 'f' && this.grownPet(p) && p.food > 25) p.milk = Math.min(100, (p.milk || 0) + 0.32);
          const scare = !zz && p.kind !== 'cow' && cars.find(r => near(r) < 2.2);
          if (scare && p.st !== 'fight') {
            p.st = 'flee';
            p.until = s.t + 8;
            p.fx = scare.x;
            p.fy = scare.y;
            p.go = null;
            if (p.kind === 'dog') p.bark = s.t;
          }
          if (p.st === 'fight') {
            this.petFight(p);
            continue;
          }
          if (p.held > s.t && p.st !== 'flee') {
            if (p.st && p.st !== 'sleep') p.st = '';
            continue;
          }
          if (p.st && p.st !== 'sleep' && p.st !== 'dry' && s.t >= p.until) {
            if (p.st === 'eat') this.petEat(p);
            p.st = '';
            p.with = null;
            p.wait = 2;
          }
          if (p.st === 'eat') continue;
          if (zz) {
            if (this.petSleepy(p) && p.food > 4 && !(storm && !this.dryAt(p))) continue;
            p.st = '';
            p.wait = 2;
          }
          if (p.st === 'dry') {
            if (wet && !(p.food < 12)) {
              if (this.petSleepy(p)) p.st = 'sleep';
              continue;
            }
            p.st = '';
          }
          const own = p.owner && this.c(p.owner),
            mom = !this.grownPet(p) && S.find(q => q.id === p.mom),
            baby = this.petAge(p) < BREED[p.kind].adult;
          let v = P.v * (baby ? 1.1 : this.petAge(p) > BREED[p.kind].life * 0.8 ? 0.7 : 1);
          if (!p.go) {
            const X = Math.round(p.x),
              Y = Math.round(p.y),
              here = Y * N + X,
              O = () =>
                [
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1]
                ]
                  .map(([a, b]) => [X + a, Y + b])
                  .filter(
                    ([x, y]) =>
                      x > 0 &&
                      y > 0 &&
                      x < N - 1 &&
                      y < N - 1 &&
                      this.open(y * N + x) &&
                      !S.some(q => q !== p && Math.hypot((q.go ? q.go[0] : q.x) - x, (q.go ? q.go[1] : q.y) - y) < 0.8)
                  );
            let to = null;
            p.aim = '';
            const walk = (i, aim) => {
              p.aim = aim;
              const q = i === here ? [] : this.path(here, i);
              if (q && q.length) to = q[0];
              return !!q && !q.length;
            };
            if (p.st === 'flee') {
              const w = O();
              if (w.length) {
                const b = w.sort((a, b) => Math.hypot(b[0] - p.fx, b[1] - p.fy) - Math.hypot(a[0] - p.fx, a[1] - p.fy))[0];
                to = b[1] * N + b[0];
              }
            } else if (p.st === 'play') {
              const q = S.find(q => q.id === p.with) || this.c(p.with) || (s.wild || []).find(q => q.id === p.with);
              if (q && near(q) > 1.4) {
                const w = O();
                if (w.length) {
                  const b = w.sort((a, b) => Math.hypot(a[0] - q.x, a[1] - q.y) - Math.hypot(b[0] - q.x, b[1] - q.y))[0];
                  to = b[1] * N + b[0];
                }
              } else if (this.rnd() < 0.5) {
                const w = O();
                if (w.length) {
                  const b = this.one(w);
                  to = b[1] * N + b[0];
                }
              }
            } else if (wet && !this.dryAt(p) && (p.food > 12 || storm)) {
              const L = this.eaves().filter(
                ([x, y]) => !S.some(q => q !== p && (q.roof === y * N + x || Math.hypot(q.x - x, q.y - y) < 0.7))
              );
              if (L.length) {
                const b = L.reduce((a, b) => (near({ x: a[0], y: a[1] }) <= near({ x: b[0], y: b[1] }) ? a : b));
                p.roof = b[1] * N + b[0];
                if (walk(p.roof, 'roof')) {
                  p.st = 'dry';
                  continue;
                }
              }
            } else if (this.petSleepy(p) && p.food > 8) {
              const H = own && this.o(own.home),
                L = this.eaves(),
                free = (x, y) => !S.some(q => q !== p && Math.hypot(q.x - x, q.y - y) < 0.7);
              let b = here;
              if ((p.kind === 'dog' || p.kind === 'cat') && L.length) {
                const c = H ? { x: H.x + H.card.size / 2, y: H.y + H.card.size / 2 } : p,
                  w = L.filter(([x, y]) => free(x, y)).sort(
                    (a, b) => Math.hypot(a[0] - c.x, a[1] - c.y) - Math.hypot(b[0] - c.x, b[1] - c.y)
                  )[0];
                if (w && Math.hypot(w[0] - p.x, w[1] - p.y) < 14) b = w[1] * N + w[0];
              } else if (Math.hypot(p.hx - p.x, p.hy - p.y) > 2.5) {
                const f = p.hy * N + p.hx;
                b = this.open(f) ? f : this.freeNear(f);
              }
              if (walk(b, 'bed') || p.rest < 4 || (to == null && b !== here)) {
                p.st = 'sleep';
                p.go = null;
                continue;
              }
            } else if (p.food < 45 && s.t >= (p.full || 0)) {
              let i = null;
              if (p.kind === 'cow' || p.kind === 'chicken') i = s.tiles[here] === 0 ? here : p.hy * N + p.hx;
              else {
                const K = s.objs.filter(
                    o =>
                      o.status === 'open' &&
                      !o.fire &&
                      ((o.card.aff.includes('eat') && o.source === 'founding') || (own && o.id === own.home))
                  ),
                  k = K.sort((a, b) => near(a) - near(b))[0];
                i = k ? this.door(k, p) : here;
              }
              if (i == null || !this.open(i)) i = here;
              if (walk(i, 'food') || near({ x: i % N, y: (i / N) | 0 }) < 1.6 || to == null) {
                p.st = 'eat';
                p.until = s.t + (p.kind === 'cow' ? 26 : 12);
                p.full = s.t + 40;
                p.go = null;
                continue;
              }
            } else if (mom && near(mom) > 1.7) {
              const g = this.near(mom, p);
              if (g != null) walk(g, 'mom');
            } else if (own && this.solid(own) && !own.act?.wet && near(own) > 1.9 && (!this.night || near(own) < 9)) {
              const g = this.near(own, p);
              if (g != null) walk(g, 'own');
            } else if (p.wait-- > 0) {
              if (this.meet(p, S)) continue;
              continue;
            } else {
              const w = O();
              if (w.length) {
                const b = w
                  .map(([x, y]) => [
                    Math.max(0, Math.hypot(x - p.hx, y - p.hy) - (p.kind === 'cat' ? 9 : 3)) + this.rnd() * 2,
                    x,
                    y
                  ])
                  .sort((a, b) => a[0] - b[0])[0];
                to = b[2] * N + b[1];
              }
              p.wait = (this.night ? 25 : { dog: 6, cat: 22, chicken: 5, cow: 30 }[p.kind]) + this.ri(18);
            }
            if (to != null) p.go = [to % N, (to / N) | 0];
            continue;
          }
          if (p.st === 'flee') v = Math.max(v * 2, 0.3);
          else if (p.st === 'play') v *= 1.5;
          else if (['roof', 'mom'].includes(p.aim)) v = Math.max(v * 1.4, 0.16);
          else if (p.aim === 'own' && near(own || p) > 1.9) v = Math.max(v, 0.36);
          const d = Math.hypot(p.go[0] - p.x, p.go[1] - p.y);
          if (d <= v) {
            p.x = p.go[0];
            p.y = p.go[1];
            p.go = null;
          } else {
            const nx = p.x + ((p.go[0] - p.x) / d) * v,
              ny = p.y + ((p.go[1] - p.y) / d) * v;
            if (
              s.cits.some(
                q =>
                  this.solid(q) &&
                  q.id !== p.owner &&
                  Math.hypot(q.x - nx, q.y - ny) < 0.42 &&
                  Math.hypot(q.x - nx, q.y - ny) < Math.hypot(q.x - p.x, q.y - p.y)
              ) &&
              (p.shy = (p.shy || 0) + 1) < 12
            )
              continue;
            p.shy = 0;
            p.x = nx;
            p.y = ny;
          }
        }
        if (s.eggs?.length && s.t % 24 === 0) this.hatch();
      }
      dryAt(p) {
        const x = Math.round(p.x),
          y = Math.round(p.y);
        return this.eaves().some(q => q[0] === x && q[1] === y);
      }
      meet(p, S) {
        // what two animals do when they come across each other
        const s = this.s,
          up = q => q !== p && !['sleep', 'fight', 'eat', 'flee'].includes(q.st) && !(q.held > s.t);
        if (p.kind === 'dog' && s.t - (p.bark || -99) > 60) {
          const k = this.night && s.cits.find(c => c.id !== p.owner && this.solid(c) && Math.hypot(c.x - p.x, c.y - p.y) < 2.4);
          if ((k && this.rnd() < 0.12) || this.rnd() < 0.0025) p.bark = s.t;
        }
        if (this.rnd() > 0.07) return false;
        const q = S.find(q => up(q) && Math.hypot(q.x - p.x, q.y - p.y) < (p.kind === 'dog' ? 3.4 : 2.2));
        if (!q) return false;
        const same = q.kind === p.kind,
          grown = this.grownPet(p) && this.grownPet(q),
          kin = this.petKin(p, q),
          foe = (p.kind === 'dog' && q.kind === 'cat') || (p.kind === 'cat' && q.kind === 'dog'),
          male = same && p.sex === 'm' && q.sex === 'm';
        if (
          grown &&
          !kin &&
          s.t - (p.row || -9999) > DAY * 1.5 &&
          s.t - (q.row || -9999) > DAY * 1.5 &&
          this.rnd() < (male ? 0.11 : foe ? 0.035 : same && Math.min(p.food, q.food) < 25 ? 0.12 : 0.008)
        ) {
          for (const [a, b] of [
            [p, q],
            [q, p]
          ]) {
            a.st = 'fight';
            a.with = b.id;
            a.until = s.t + 9;
            a.go = null;
            a.row = s.t;
            if (a.kind === 'dog') a.bark = s.t;
          }
          return true;
        }
        if (foe) {
          const [dog, cat] = p.kind === 'dog' ? [p, q] : [q, p];
          if (!(this.rnd() < 0.45) || (dog.owner && dog.owner === cat.owner)) return false;
          dog.bark = s.t;
          dog.st = 'play';
          dog.with = cat.id;
          dog.until = s.t + 14;
          cat.st = 'flee';
          cat.fx = dog.x;
          cat.fy = dog.y;
          cat.until = s.t + 18;
          cat.go = dog.go = null;
          return true;
        }
        if ((same && p.kind !== 'cow' && p.kind !== 'chicken' && !male) || (same && !grown)) {
          if (this.rnd() < 0.6) {
            for (const [a, b] of [
              [p, q],
              [q, p]
            ]) {
              a.st = 'play';
              a.with = b.id;
              a.until = s.t + 20 + this.ri(16);
              a.go = null;
            }
            if (p.kind === 'dog' && this.rnd() < 0.6) p.bark = s.t;
            return true;
          }
        }
        return false;
      }
      petFight(p) {
        const s = this.s,
          q = s.pets.find(q => q.id === p.with);
        if (!q || q.st !== 'fight') {
          p.st = '';
          return;
        }
        if (s.t < p.until || p.id > q.id) return;
        const pow = a => this.rnd() * 40 + a.hp * 0.3 + (a.kind === 'dog' ? 14 : 0) + (a.sex === 'm' ? 6 : 0),
          [w, l] = pow(p) > pow(q) ? [p, q] : [q, p];
        l.hp = Math.max(20, l.hp - 14 - this.ri(16));
        w.hp = Math.max(40, w.hp - 5);
        w.st = '';
        w.wait = 10;
        l.st = 'flee';
        l.until = s.t + 16;
        l.fx = w.x;
        l.fy = w.y;
        this.tell(w, `Fought ${l.name} and won`);
        this.tell(l, `Fought ${w.name} and ran away`);
        this.log('event', `${w.name} the ${this.petWord(w)} and ${l.name} the ${this.petWord(l)} fight. ${l.name} runs away.`);
      }
      petKin(a, b) {
        return (
          [a.mom, a.dad].includes(b.id) ||
          [b.mom, b.dad].includes(a.id) ||
          (a.mom != null && a.mom === b.mom) ||
          (a.dad != null && a.dad === b.dad)
        );
      }
      newborn(m, dad, n) {
        const s = this.s,
          L = [];
        for (let i = 0; i < n && s.pets.length < 26; i++) {
          const k = this.addPet(
            { type: m.kind, sex: this.rnd() < 0.5 ? 'f' : 'm', age: 0 },
            [Math.round(m.x), Math.round(m.y)],
            null
          );
          k.mom = m.id;
          k.dad = dad ?? null;
          k.momn = m.name;
          k.dadn = s.pets.find(q => q.id === dad)?.name || '';
          if (this.rnd() < 0.5) k.body = (this.rnd() < 0.5 ? m : s.pets.find(q => q.id === dad) || m).body;
          k.look =
            clamp(((this.rnd() < 0.5 ? m : s.pets.find(q => q.id === dad) || m).look + (this.rnd() - 0.5) * 0.12) * 100, 0, 99) /
            100;
          L.push(k);
        }
        return L;
      }
      hatch() {
        // eggs that nobody collects hatch when a rooster is about, or spoil
        const s = this.s;
        s.eggs = s.eggs.filter(e => {
          const age = s.t - e.t;
          if (e.dad && age > DAY * 1.2) {
            const m = s.pets.find(p => p.id === e.hen);
            if (s.pets.filter(p => p.kind === 'chicken').length < BREED.chicken.cap) {
              const k = this.newborn(
                m || { id: null, kind: 'chicken', name: 'a hen', x: e.x, y: e.y, look: this.rnd(), body: '' },
                e.dad,
                1
              )[0];
              if (k) {
                k.x = k.px = e.x;
                k.y = k.py = e.y;
                this.log('love', `${k.name} the chick hatches${m ? `. ${m.name} is its mother` : ''}.`);
              }
            }
            return false;
          }
          return age < DAY * 2.5;
        });
      }
      petDay() {
        // once a day: laying, mating, birth, age
        const s = this.s;
        for (const p of [...s.pets]) {
          const B = BREED[p.kind],
            a = this.petAge(p),
            W = this.petWord(p);
          if (p.owner && !this.c(p.owner)) {
            const o = this.c(p.owner);
            p.owner = o ? p.owner : null;
          }
          if (a > B.life * 0.72 && this.rnd() < Math.pow((a / B.life - 0.72) * 3.2, 2) * 0.3 + (p.hp < 25 ? 0.05 : 0)) {
            s.pets = s.pets.filter(q => q !== p);
            this.log('love', `${p.name} the ${W} dies of old age, ${Math.max(1, Math.floor(a))} year${a >= 2 ? 's' : ''} old.`);
            for (const c of s.cits)
              if (c.id === p.owner || (p.fans?.[c.id] || 0) > 3) {
                c.loss = (c.loss || []).slice(-5);
                c.loss.push({ name: p.name, tie: p.kind, t: s.t, w: c.id === p.owner ? 0.45 : 0.3 });
                this.mournful(c);
                this.feel(c, 'sad', 35);
                this.remember(c, `${p.name} the ${p.kind} is dead. I will miss that ${p.kind}.`, 5);
              }
            continue;
          }
          if (
            p.kind === 'chicken' &&
            p.sex === 'f' &&
            a >= B.adult &&
            a < B.life * 0.85 &&
            p.food > 15 &&
            (s.eggs || []).length < 14
          ) {
            const dad = s.pets.find(q => q.kind === 'chicken' && q.sex === 'm' && this.grownPet(q) && !this.petKin(p, q));
            s.eggs = s.eggs || [];
            const n = Math.round(p.hy) * N + Math.round(p.hx),
              f = this.freeNear(n);
            s.eggs.push({
              id: s.nid++,
              x: f % N,
              y: (f / N) | 0,
              t: s.t,
              hen: p.id,
              by: p.name,
              dad: dad && this.rnd() < 0.5 ? dad.id : null
            });
            p.eggs = (p.eggs || 0) + 1;
          }
          if (p.preg && s.t >= p.preg.due) {
            const L = this.newborn(p, p.preg.dad, p.preg.n);
            p.preg = null;
            p.litters = (p.litters || 0) + 1;
            if (L.length) {
              this.tell(
                p,
                `Had ${L.length} ${L.length > 1 ? { puppy: 'puppies', calf: 'calves' }[B.baby] || B.baby + 's' : B.baby}: ${L.map(k => k.name).join(', ')}`
              );
              this.log(
                'love',
                `${p.name} the ${W} has ${L.length > 1 ? L.length + ' ' + ({ puppy: 'puppies', calf: 'calves' }[B.baby] || B.baby + 's') : 'a ' + B.baby}: ${L.map(k => k.name).join(', ')}.`
              );
            }
          }
          const n = s.pets.filter(q => q.kind === p.kind).length;
          if (
            p.kind !== 'chicken' &&
            p.sex === 'f' &&
            !p.preg &&
            a >= B.adult &&
            a < B.life * 0.7 &&
            p.food > 25 &&
            n < B.cap &&
            s.pets.length < 24 &&
            this.rnd() < 0.3 * (1 - (n - 1) / B.cap) * (this.season === 0 ? 1.8 : 1)
          ) {
            const d = s.pets.find(
              q =>
                q.kind === p.kind &&
                q.sex === 'm' &&
                this.grownPet(q) &&
                this.petAge(q) < BREED[q.kind].life * 0.85 &&
                !this.petKin(p, q) &&
                Math.hypot(q.x - p.x, q.y - p.y) < 16
            );
            if (d) {
              p.preg = { dad: d.id, due: s.t + Math.round(DAY * B.gest), n: B.young[0] + this.ri(B.young[1] - B.young[0] + 1) };
              this.tell(p, `Expecting young with ${d.name}`);
              this.tell(d, `Expecting young with ${p.name}`);
            }
          }
        }
        for (const k in BREED) {
          const L = s.pets.filter(p => p.kind === k),
            pair = L.some(
              f =>
                f.sex === 'f' &&
                this.petAge(f) < BREED[k].life * 0.7 &&
                L.some(m => m.sex === 'm' && this.petAge(m) < BREED[k].life * 0.85 && !this.petKin(f, m))
            );
          if (!pair && s.hadPets?.[k] && L.length < BREED[k].cap && s.pets.length < 22 && this.rnd() < 0.16) {
            const f = L.filter(p => p.sex === 'f' && this.petAge(p) < BREED[k].life * 0.7).length,
              p = this.addPet({ type: k, sex: f ? 'm' : 'f' }, k === 'cow' ? [N - 7, 7] : k === 'chicken' ? [7, M + 3] : [M, 2]);
            this.log(
              'event',
              k === 'dog' || k === 'cat'
                ? `A stray ${k} wanders into town. People call ${p.sex === 'f' ? 'her' : 'him'} ${p.name}.`
                : `The town buys a ${this.petWord(p)} called ${p.name}.`
            );
          }
        }
        s.hadPets = s.hadPets || {};
        for (const p of s.pets) s.hadPets[p.kind] = 1;
      }
      /* Wild animals: shy, belonging to nobody. shy = how close (in tiles) a person can come before they bolt */
      wildLife() {
        // which animals live here in this season
        const c = this.s.card.climate,
          S = this.season,
          w = this.s.tiles.includes(2) && c !== 'volcanic' && c !== 'space';
        return c === 'space'
          ? {}
          : {
              bird: S === 3 ? 4 : 8,
              squirrel: ['temperate', 'frozen'].includes(c) ? (S === 3 ? 2 : 4) : 0,
              lizard: ['desert', 'tropical', 'volcanic', 'temperate'].includes(c) && this.temp > 13 ? 4 : 0,
              fish: w ? 7 : 0
            };
      }
      addWild(k, x, y) {
        const s = this.s,
          w = {
            id: s.nid++,
            kind: k,
            x,
            y,
            z: 0,
            px: x,
            py: y,
            pz: 0,
            look: this.rnd(),
            st: '',
            go: null,
            wait: this.ri(30),
            until: 0
          };
        s.wild.push(w);
        return w;
      }
      wildPlace(k) {
        // birds and squirrels start at trees, lizards at rocks, fish in the water, others at the edge of the map
        const s = this.s,
          at = q => (q ? [q.x, q.y] : null);
        if (k === 'fish') {
          const L = [];
          for (let i = 0; i < N * N; i++) if (this.wet(i)) L.push([i % N, (i / N) | 0]);
          return L.length ? this.one(L) : null;
        }
        if (['bird', 'squirrel', 'lizard'].includes(k)) {
          const L = s.decor.filter(d => d.k === (k === 'lizard' ? 'rock' : 'tree'));
          return L.length ? at(this.one(L)) : k === 'bird' ? [this.ri(N), this.ri(N)] : null;
        }
        const L = [];
        for (let i = 0; i < N * N; i++) {
          const x = i % N,
            y = (i / N) | 0;
          if ((x < 2 || y < 2 || x > N - 3 || y > N - 3) && this.open(i)) L.push([x, y]);
        }
        return L.length ? this.one(L) : null;
      }
      visit(k) {
        const s = this.s;
        if (!VISITORS[k] || s.card.climate === 'space' || s.wild.some(w => VISITORS[w.kind])) return null;
        const p = this.wildPlace(k);
        if (!p) return null;
        const w = this.addWild(k, p[0], p[1]);
        w.until = s.t + VISITORS[k].stays;
        w.hx = p[0];
        w.hy = p[1];
        this.log(
          'event',
          {
            fox: 'A fox slips out from between the trees.',
            wolf: 'A wolf howls at the edge of town.',
            bear: 'A bear wanders in from the wild, looking for food.'
          }[k]
        );
        if (k === 'wolf') w.howl = s.t;
        return w;
      }
      wildDoing(w) {
        return w.st === 'flee'
          ? w.kind === 'bird'
            ? 'Flying off in fright'
            : 'Running away'
          : w.st === 'home'
            ? 'Going back into the wild'
            : w.kind === 'bird'
              ? w.z > 0.3
                ? 'Flying'
                : this.night
                  ? 'Asleep in a tree'
                  : 'Looking for seeds'
              : w.kind === 'fish'
                ? w.jump && this.s.t - w.jump < 6
                  ? 'Jumping'
                  : this.s.sky.iced
                    ? 'Swimming under the ice'
                    : 'Swimming'
                : w.kind === 'lizard'
                  ? w.go
                    ? 'Darting between rocks'
                    : this.sky === 'sunny'
                      ? 'Basking in the sun'
                      : 'Hiding by a rock'
                  : w.kind === 'squirrel'
                    ? this.night
                      ? 'Asleep in a tree'
                      : w.go
                        ? 'Running between trees'
                        : 'Eating a nut'
                    : w.st === 'eat'
                      ? 'Eating what it found'
                      : w.kind === 'fox'
                        ? 'Sneaking around, looking for a hen'
                        : w.kind === 'wolf'
                          ? 'Prowling around the town'
                          : 'Following its nose to food';
      }
      stepWild() {
        const s = this.s,
          A = s.wild || (s.wild = []),
          H = s.cits.filter(c => !c.baby && this.solid(c) && !this.sheltered(c)),
          slow = this.night;
        if (s.t % 36 === 0) {
          const L = this.wildLife();
          for (const k in L) {
            const G = A.filter(w => w.kind === k);
            if (G.length < L[k]) {
              const p = this.wildPlace(k);
              if (p) this.addWild(k, p[0], p[1]);
            } else if (G.length > L[k]) {
              const w = G.find(w => !H.some(c => Math.hypot(c.x - w.x, c.y - w.y) < 7));
              if (w) A.splice(A.indexOf(w), 1);
            }
          }
        }
        if (s.auto && s.t % 12 === 0 && !A.some(w => VISITORS[w.kind]))
          for (const k in VISITORS)
            if (VISITORS[k].when(this) && this.rnd() < VISITORS[k].odds) {
              this.visit(k);
              break;
            }
        for (const w of [...A]) {
          w.px = w.x;
          w.py = w.y;
          w.pz = w.z;
          const K = WILD[w.kind],
            d = q => Math.hypot(q.x - w.x, q.y - w.y),
            big = VISITORS[w.kind];
          if (big) {
            this.prowl(w, H);
            continue;
          }
          const threat =
            w.kind === 'fish'
              ? null
              : H.find(c => d(c) < K.shy) ||
                (s.pets || []).find(p => p.st !== 'sleep' && (p.kind === 'cat' || p.kind === 'dog') && d(p) < K.shy * 0.9) ||
                (s.rides || []).find(r => r.rider && d(r) < K.shy * 1.5) ||
                A.find(q => VISITORS[q.kind] && d(q) < K.shy * 1.3);
          if (threat && w.st !== 'flee') {
            w.st = 'flee';
            const cat = threat.kind === 'cat' || threat.kind === 'dog' ? threat : null;
            if (cat && !cat.st && !(cat.held > s.t) && cat.food < 85 && this.rnd() < 0.5) {
              cat.st = 'play';
              cat.with = w.id;
              cat.until = s.t + 10;
              cat.go = null;
              if (cat.kind === 'dog') cat.bark = s.t;
            }
            if (w.kind === 'bird') for (const q of A) if (q !== w && q.kind === 'bird' && d(q) < 2.5) q.st = 'flee';
            w.go = null;
            w.wait = 0;
          }
          if (!w.go) {
            if (w.st !== 'flee') {
              if (w.wait-- > 0) continue;
              if (slow && w.kind !== 'fish') {
                w.wait = 30;
                if (
                  w.kind === 'bird' &&
                  !s.decor.some(q => q.k === 'tree' && q.x === Math.round(w.x) && q.y === Math.round(w.y))
                ) {
                  const p = this.wildPlace('bird');
                  if (p) w.go = p;
                }
                continue;
              }
            }
            const away = p => p && (!threat || Math.hypot(p[0] - threat.x, p[1] - threat.y) > d(threat) + 1.5);
            let best = null;
            for (let n = 0; n < 8 && !best; n++) {
              let p;
              if (w.kind === 'fish') {
                p = [w.x + (this.rnd() - 0.5) * 5, w.y + (this.rnd() - 0.5) * 5];
                if (!this.swims(w, p)) p = null;
              } else if (w.kind === 'bird' && this.rnd() < 0.4) {
                p = this.rnd() < 0.9 ? this.one(this.cover()) : [1 + this.ri(N - 2), 1 + this.ri(N - 2)];
                if (!p || !this.dry(p[1] * N + p[0]) || H.some(c => Math.hypot(c.x - p[0], c.y - p[1]) < 3)) p = null;
              } else {
                p = this.wildPlace(w.kind);
                if (p && w.kind !== 'bird' && w.st !== 'flee' && Math.hypot(p[0] - w.x, p[1] - w.y) > 7) p = null;
              }
              if (away(p)) best = p;
            }
            w.go = best;
            w.wait = { bird: 14, squirrel: 12, lizard: 34, fish: 4 }[w.kind] + this.ri(30);
            if (!best) {
              w.st = '';
              continue;
            }
            w.d0 = Math.hypot(best[0] - w.x, best[1] - w.y);
            if (w.kind === 'fish' && !s.sky.iced && this.rnd() < 0.05) w.jump = s.t;
          }
          const v = K.v * (w.st === 'flee' ? 1.7 : 1),
            D = Math.hypot(w.go[0] - w.x, w.go[1] - w.y);
          if (w.kind === 'bird') w.z += (Math.min(3.2, 0.8 + w.d0 * 0.25) * Math.min(1, D / 1.6) - w.z) * 0.35;
          if (D <= v) {
            w.x = w.go[0];
            w.y = w.go[1];
            w.go = null;
            w.st = '';
            if (w.kind === 'bird') w.z = 0;
          } else {
            w.x += ((w.go[0] - w.x) / D) * v;
            w.y += ((w.go[1] - w.y) / D) * v;
          }
        }
      }
      cover() {
        // open ground beside trees or water, where wild animals feel safe
        if (this._cover?.v === this.version) return this._cover.L;
        const L = [],
          T = this.s.tiles;
        for (let y = 1; y < N - 1; y++)
          for (let x = 1; x < N - 1; x++) {
            const i = y * N + x;
            if (T[i] !== 0 || this.occ[i]) continue;
            let n = 0;
            for (const j of [i - 1, i + 1, i - N, i + N, i - N - 1, i - N + 1, i + N - 1, i + N + 1])
              if (T[j] === 3 || T[j] === 2) n++;
            if (n > 1) L.push([x, y]);
          }
        this._cover = { v: this.version, L };
        return L;
      }
      swims(w, p) {
        if (p[0] < 0 || p[1] < 0 || p[0] > N - 1 || p[1] > N - 1) return false;
        for (let k = 1; k <= 40; k++)
          if (!this.wet(Math.round(w.y + ((p[1] - w.y) * k) / 40) * N + Math.round(w.x + ((p[0] - w.x) * k) / 40))) return false;
        return true;
      }
      prowl(w, H) {
        // fox, wolf and bear: they want food, and they do not want to meet people. They never hurt anyone
        const s = this.s,
          V = VISITORS[w.kind],
          d = q => Math.hypot(q.x - w.x, q.y - w.y),
          X = Math.round(w.x),
          Y = Math.round(w.y),
          dogs = s.pets.filter(p => p.kind === 'dog' && this.grownPet(p) && !['fight', 'flee'].includes(p.st) && d(p) < 6),
          close = H.filter(c => d(c) < V.nerve);
        for (const c of s.cits)
          if (
            !c.baby &&
            w.kind !== 'fox' &&
            d(c) < 6 &&
            s.t - (c.sawWild || -999) > 40 &&
            !(c.act?.aff === 'sleep' && c.act.phase === 'do')
          ) {
            c.sawWild = s.t;
            this.feel(c, 'fearful', c.traits.includes('brave') ? 22 : 46);
            c.needs.safety = clamp(c.needs.safety - 12);
            this.remember(c, `I came face to face with a ${w.kind}.`, 4);
            if (!c.order && c.mode !== 'control' && !c.ride && c.act?.act !== 'shelter') {
              c.act = null;
              c.path = null;
            }
          }
        if (w.st !== 'home') {
          const dog = dogs.find(() => this.rnd() < 0.1);
          if (dog) {
            dog.bark = s.t;
            dog.st = 'play';
            dog.with = w.id;
            dog.until = s.t + 26;
            dog.go = null;
            dog.held = 0;
            if (w.kind !== 'bear' || dogs.length > 1 || this.rnd() < 0.4) {
              w.st = 'home';
              this.tell(dog, `Chased a ${w.kind} away`);
              this.log('event', `${dog.name} barks and chases the ${w.kind} away.`);
              for (const c of s.cits) if (c.id === dog.owner) c.needs.safety = clamp(c.needs.safety + 10);
            }
          } else if (close.length >= V.crowd) {
            w.st = 'home';
            this.log('event', `The ${w.kind} sees people and runs off.`);
          } else if (s.t > w.until) w.st = 'home';
          if (w.st === 'home') {
            w.go = null;
            w.path = null;
            w.fast = 1;
          }
        }
        if (w.st === 'eat') {
          if (s.t < w.done) return;
          w.st = 'home';
        }
        if (!w.go) {
          const here = Y * N + X;
          let to = null;
          if (w.st === 'home') to = [w.hx, w.hy];
          else if (w.kind === 'bear') {
            const K = s.objs
                .filter(o => o.status === 'open' && !o.fire && (o.card.aff.includes('eat') || o.card.aff.includes('store')))
                .sort((a, b) => d(a) - d(b))[0],
              i = K && this.door(K, w);
            to = i != null ? [i % N, (i / N) | 0] : s.spots.food;
          } else {
            const P = s.pets
                .filter(p => p.kind === 'chicken' || (w.kind === 'wolf' && p.kind === 'cow' && !this.grownPet(p)))
                .sort((a, b) => d(a) - d(b)),
              q = P[0];
            if (q) {
              w.prey = q.id;
              to = [Math.round(q.x), Math.round(q.y)];
            } else {
              const L = this.cover();
              to = L.length ? this.one(L) : [this.ri(N), this.ri(N)];
            }
            if (q && !w.near && d(q) > 6) {
              const L = this.cover().filter(([x, y]) => Math.hypot(x - q.x, y - q.y) < 5);
              if (L.length) {
                const b = L.reduce((a, b) => (Math.hypot(a[0] - w.x, a[1] - w.y) <= Math.hypot(b[0] - w.x, b[1] - w.y) ? a : b));
                if (Math.hypot(b[0] - w.x, b[1] - w.y) < 1) w.near = 1;
                else to = [...b];
              }
            }
          }
          if (!to) {
            w.st = 'home';
            return;
          }
          let i = to[1] * N + to[0];
          if (!this.open(i)) i = this.freeNear(i);
          const p = this.path(here, i);
          if (!p || !p.length) {
            if (w.st === 'home') {
              s.wild.splice(s.wild.indexOf(w), 1);
              return;
            }
            if (w.kind === 'bear') {
              const n = Math.min(Math.floor(this.mk.food.stock), 5 + this.ri(6));
              this.mk.food.stock -= n;
              w.st = 'eat';
              w.done = s.t + 18;
              this.log('event', n ? `The bear helps itself to ${n} food.` : 'The bear finds nothing to eat.');
              return;
            }
            if (!p) {
              w.st = 'home';
              return;
            }
          } else w.go = [p[0] % N, (p[0] / N) | 0];
          if (w.st !== 'home' && w.prey) {
            const q = s.pets.find(p => p.id === w.prey);
            if (q && d(q) < 1.3) {
              if (q.st === 'sleep' ? this.rnd() < 0.75 : this.rnd() < 0.45) {
                s.pets = s.pets.filter(p => p !== q);
                w.st = 'home';
                w.fast = 1;
                w.go = null;
                w.prey = null;
                this.log('event', `The ${w.kind} carries off ${q.name} the ${this.petWord(q)}.`);
                for (const c of s.cits)
                  if ((q.fans?.[c.id] || 0) > 3) {
                    this.feel(c, 'sad', 30);
                    this.remember(c, `A ${w.kind} took ${q.name}.`, 4);
                  }
                return;
              }
              q.st = 'flee';
              q.until = s.t + 14;
              q.fx = w.x;
              q.fy = w.y;
              q.go = null;
              w.wait = 6;
              if (this.rnd() < 0.4) w.st = 'home';
            }
          }
          if (!w.go) return;
        }
        if (w.wait > 0 && w.st !== 'home') {
          w.wait--;
          return;
        }
        const v = w.fast ? 0.42 : V.v,
          D = Math.hypot(w.go[0] - w.x, w.go[1] - w.y);
        if (D <= v) {
          w.x = w.go[0];
          w.y = w.go[1];
          w.go = null;
        } else {
          w.x += ((w.go[0] - w.x) / D) * v;
          w.y += ((w.go[1] - w.y) / D) * v;
        }
        if (w.kind === 'wolf' && s.t - (w.howl || 0) > 50 && this.rnd() < 0.03) w.howl = s.t;
      }
      bark(c) {
        // a dog that sees a theft wakes the street
        const s = this.s,
          dog = (s.pets || []).find(p => p.kind === 'dog' && p.owner !== c.id && Math.hypot(p.x - c.x, p.y - c.y) < 5);
        if (!dog || this.rnd() > 0.75) return null;
        const w = s.cits
          .filter(k => k !== c && !k.baby && k.partner !== c.id)
          .sort((a, b) => Math.hypot(a.x - dog.x, a.y - dog.y) - Math.hypot(b.x - dog.x, b.y - dog.y))[0];
        if (!w || Math.hypot(w.x - dog.x, w.y - dog.y) > 13) return null;
        dog.bark = s.t;
        this.log('crime', `${dog.name} barks and barks until ${w.name} comes to look.`, [w.id]);
        return w;
      }
    }
  );
  L.mixin(
    class {
      /* What people do with animals, and when they run from them */
      animalChoices(c, push, X) {
        const s = this.s;
        const { W0, trait, W } = X;
        if (!this.night) {
          for (const p of s.pets || []) {
            const d = Math.abs(p.x - c.x) + Math.abs(p.y - c.y);
            if (['fight', 'flee', 'sleep'].includes(p.st) || p.held > s.t) continue;
            const mine = p.owner === c.id,
              W = this.petWord(p),
              hungry = p.food < 45 && this.larder(c).food >= 1.5,
              fetch = p.kind === 'dog' && !hungry && (mine || isChild(c)) && this.sky !== 'rain';
            if (d < 7 && c.lastPet !== p.id)
              push({
                act: 'pet',
                pet: p.id,
                what: hungry ? 'feed' : fetch ? 'fetch' : '',
                x: Math.round(p.x),
                y: Math.round(p.y),
                score:
                  8 +
                  W0.belonging * 11 +
                  W0.meaning * 6 +
                  (isChild(c) ? 6 : 0) +
                  (mine ? 3 : 0) +
                  (hungry ? 5 : 0) -
                  (p.kind === 'chicken' || p.kind === 'cow' ? 2 : 0) -
                  d * 0.5,
                label: hungry ? `Feed ${p.name} the ${W}` : fetch ? `Play fetch with ${p.name}` : `Pet ${p.name} the ${W}`,
                why: hungry ? `${p.name} is hungry` : (c.feel?.sad || 0) > 40 ? 'They need some comfort' : 'It is right there'
              });
            if (
              p.kind === 'cow' &&
              (p.milk || 0) > 70 &&
              d < 16 &&
              (!isChild(c) || this.age(c) > 9) &&
              !(c.body && c.body !== 'person')
            )
              push({
                act: 'milk',
                pet: p.id,
                x: Math.round(p.x),
                y: Math.round(p.y),
                score: 19 + (JOBS[c.job] === 'food' ? 6 : 0) + (this.mk.food.p > 1.2 ? 6 : 0) - d * 0.4 - (c.did.milk || 0) * 8,
                label: `Milk ${p.name}`,
                why: `${p.name} has not been milked today`
              });
          }
          const E = s.eggs || [];
          if (E.length && !(c.body && c.body !== 'person') && !c.did.eggs) {
            const e = E.reduce((a, b) =>
                Math.abs(a.x - c.x) + Math.abs(a.y - c.y) <= Math.abs(b.x - c.x) + Math.abs(b.y - c.y) ? a : b
              ),
              d = Math.abs(e.x - c.x) + Math.abs(e.y - c.y);
            if (d < 14)
              push({
                act: 'eggs',
                x: e.x,
                y: e.y,
                score: 16 + (isChild(c) ? 5 : 0) + (JOBS[c.job] === 'food' ? 5 : 0) + Math.min(5, E.length) - d * 0.4,
                label: 'Collect the eggs',
                why: `${E.length === 1 ? 'There is an egg' : `There are ${E.length} eggs`} lying about`
              });
          }
        }
        {
          const B = (s.wild || []).find(
              w => (w.kind === 'bear' || w.kind === 'wolf') && w.st !== 'home' && Math.hypot(w.x - c.x, w.y - c.y) < 7
            ),
            h = B && (this.o(c.home) || s.objs.find(o => o.status === 'open' && o.card.props.includes('shelter')));
          if (h && h.status === 'open' && !h.fire && !this.sheltered(c))
            push({
              act: 'shelter',
              obj: h.id,
              x: h.x,
              y: h.y,
              score: 44 - (trait('brave') ? 22 : 0),
              label: `Get away from the ${B.kind}`,
              why: `There is a ${B.kind} close by`
            });
          if (!this.night && !c.did.skywild && (!c.body || c.body === 'person')) {
            const w = (s.wild || []).find(
              w =>
                WILD[w.kind].shy < 3 &&
                w.kind !== 'bear' &&
                w.z < 0.3 &&
                Math.hypot(w.x - c.x, w.y - c.y) < 7 &&
                !(w.kind === 'fish' && s.sky.iced)
            );
            if (w)
              push({
                act: 'do',
                duty: 'skywild',
                what: `watches a ${w.kind}`,
                x: Math.round(c.x),
                y: Math.round(c.y),
                score: 12 + W.meaning * 14 + (isChild(c) ? 8 : 0) + (trait('curious') ? 5 : 0),
                label: `Watch a ${w.kind}`,
                why: 'It has not noticed them yet'
              });
          }
        }
      }
      petted(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const p = (s.pets || []).find(p => p.id === a.pet);
        c.lastPet = a.pet;
        if (!p || Math.hypot(p.x - c.x, p.y - c.y) > 2.6) return;
        p.petted++;
        p.love = s.t;
        p.fans = p.fans || {};
        p.fans[c.id] = (p.fans[c.id] || 0) + 1;
        if ((a.what === 'feed' || p.food < 40) && this.bite(c)) {
          p.food = clamp(p.food + 60);
          this.tell(p, `${c.name} brought food`);
        } else if (a.what === 'fetch') {
          p.st = 'play';
          p.with = c.id;
          p.until = s.t + 24;
          p.held = 0;
          p.bark = s.t;
          add('belonging', 4);
        } else if (p.petted % 4 === 1) this.tell(p, `Petted by ${c.name}`);
        add('belonging', 12);
        add('meaning', 8);
        this.feel(c, 'joyful', 26);
        if (c.feel) {
          c.feel.sad *= p.kind === 'cat' ? 0.4 : 0.6;
          c.feel.fearful *= 0.6;
        }
        if (p.kind === 'dog' && p.petted > 6 && !p.owner) {
          p.owner = c.id;
          this.remember(c, `${p.name} has decided to follow me home.`, 4);
          this.log('love', `${p.name} the dog picks ${c.name} as its person.`, [c.id]);
        }
      }
      tookEggs(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const E = (s.eggs || []).filter(e => Math.hypot(e.x - c.x, e.y - c.y) < 2.6);
        if (!E.length) return;
        s.eggs = s.eggs.filter(e => !E.includes(e));
        this.yieldTo(c, 'food', E.length);
        add('meaning', 7);
        if (c.mode !== 'watch') this.log('event', `${c.name} collects ${E.length} egg${E.length > 1 ? 's' : ''}.`, [c.id]);
      }
      milked(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const p = (s.pets || []).find(p => p.id === a.pet);
        if (!p || Math.hypot(p.x - c.x, p.y - c.y) > 2.8 || !(p.milk > 20)) return;
        const n = 1 + Math.round(p.milk / 34);
        this.yieldTo(c, 'food', n);
        p.milk = 0;
        add('meaning', 6);
        add('status', 3);
        this.tell(p, `Milked by ${c.name}`);
        if (c.mode !== 'watch') this.log('event', `${c.name} milks ${p.name}. The town gets ${n} food.`, [c.id]);
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
