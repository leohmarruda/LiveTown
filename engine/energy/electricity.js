/* LiveTown, electricity: lines from outside town, bills, solar panels and turbines.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { Sim, isChild, clamp } = L;
  let N = L.N,
    C = N + 1;
  L.sizers.push(n => {
    N = n;
    C = n + 1;
  });
  const able = c => !isChild(c) && !['beast', 'bird', 'spirit'].includes(c.body),
    first = c => c.name.split(' ')[0];
  const GEN = {
    solar: { name: 'solar panels', a: 'solar panels', price: 22, metal: 8, wood: 0 },
    turbine: { name: 'a wind turbine', a: 'a wind turbine', price: 18, metal: 5, wood: 5 }
  };
  const SUN = { sunny: 1, heat: 1.05, wind: 0.85, cloudy: 0.45, snow: 0.3, fog: 0.3, rain: 0.22, storm: 0.08 },
    WIND = { sunny: 0.4, heat: 0.15, fog: 0.08, cloudy: 0.55, rain: 0.75, snow: 0.7, storm: 1.1, wind: 1.6 },
    CAP = 26,
    DAYUSE = 30;
  const fresh = () => ({
    solar: 0,
    turbine: 0,
    bat: 0,
    owe: 0,
    due: 0,
    late: 0,
    cut: 0,
    on: 1,
    dk: 0,
    use: 0,
    made: 0,
    sold: 0,
    at: null
  });
  Object.assign(Sim.prototype, {
    sunPower() {
      const h = this.hour;
      return h <= 6 || h >= 18 ? 0 : Math.sin(((h - 6) / 12) * Math.PI) * 5 * (SUN[this.sky] ?? 0.6);
    }, // what one set of panels gives in an hour
    windPower() {
      return 2.3 * (WIND[this.sky] ?? 0.5);
    },
    office() {
      const O = this.s.objs.filter(o => o.status === 'open' && !o.fire);
      return (
        O.find(o => o.source === 'founding' && o.card.aff.includes('trade')) ||
        O.find(o => o.source === 'founding' && o.card.aff.includes('eat')) ||
        O[0]
      );
    }, // where bills are paid
    wired() {
      return this.s.objs.filter(
        o =>
          o.status === 'open' &&
          !o.card.grave &&
          (o.card.home ||
            (o.source === 'founding' &&
              !o.card.power &&
              (o.card.workshop || o.card.aff.includes('eat') || o.card.aff.includes('trade'))))
      );
    },
    powerUp(instant) {
      // called when a town is founded, and once for older saves
      const s = this.s;
      s.power = { rate: 4, poles: [], sig: '', v: 1, load: 0, sun: 26, wind: 28 };
      this.lay(true);
      if (!instant) this.log('event', `Electricity comes to ${s.card.name}: a line from outside, and wires to every home.`);
    },
    /* Poles stand on the corners between tiles, so nobody walks into them. The lines form a tree that starts at the edge of the map, where the power comes in. */
    lay(ready) {
      const s = this.s,
        P = s.power,
        W = this.wired();
      P.sig = 'x:' + W.map(o => o.id).join();
      const T = s.tiles,
        old = new Map(P.poles.map(p => [p.id, p])),
        node = new Map(),
        ok = new Float32Array(C * C).fill(-1);
      for (let y = 1; y < N; y++)
        for (let x = 1; x < N; x++) {
          const q = [(y - 1) * N + x - 1, (y - 1) * N + x, y * N + x - 1, y * N + x],
            oc = q.map(i => this.occ[i]),
            road = q.filter(i => T[i] === 1).length;
          if (
            q.some(i => T[i] === 2) ||
            road === 4 ||
            oc.filter(Boolean).length > 2 ||
            (oc[0] && oc[0] === oc[3]) ||
            (oc[1] && oc[1] === oc[2])
          )
            continue;
          ok[y * C + x] = 1 + (road ? 0 : 0.7) + (oc.some(Boolean) ? 0.5 : 0);
        }
      const gap = (o, x, y) =>
          Math.hypot(Math.max(o.x - x, 0, x - o.x - o.card.size), Math.max(o.y - y, 0, y - o.y - o.card.size)),
        add = (i, a) => {
          if (node.has(i)) return;
          const q = old.get(i);
          node.set(i, {
            id: i,
            x: i % C,
            y: (i / C) | 0,
            a,
            up: ready ? 1 : q ? q.up : 0,
            ...(ready || (q && !q.plan) ? {} : { plan: 1 })
          });
        };
      let b0 = -1,
        bd = 1e9;
      for (let i = 0; i < ok.length; i++)
        if (ok[i] > 0) {
          const x = i % C,
            y = (i / C) | 0;
          if (y > 2) continue;
          const d = Math.abs(x - N / 2 - 2) + y * 1.5;
          if (d < bd) {
            bd = d;
            b0 = i;
          }
        }
      if (b0 < 0) return;
      add(b0, null);
      const J = [];
      for (let y = -3; y < 4; y++)
        for (let x = -3; x < 4; x++) {
          const d = Math.hypot(x, y);
          if (d && d < 3.7) J.push([x, y, d]);
        }
      for (const o of W) {
        const D = new Float64Array(C * C).fill(1e9),
          F = new Int32Array(C * C).fill(-1),
          done = new Uint8Array(C * C),
          open = new Set();
        for (const i of node.keys()) {
          D[i] = 0;
          open.add(i);
        }
        let end = -1;
        while (open.size) {
          let i = -1,
            d = 1e9;
          for (const k of open)
            if (D[k] < d) {
              d = D[k];
              i = k;
            }
          open.delete(i);
          done[i] = 1;
          const x = i % C,
            y = (i / C) | 0;
          if (gap(o, x, y) < 1.3) {
            end = i;
            break;
          }
          for (const [a, b, l] of J) {
            const X = x + a,
              Y = y + b,
              k = Y * C + X;
            if (X < 1 || Y < 1 || X >= N || Y >= N || ok[k] < 0 || done[k]) continue;
            const v = d + ok[k] + l * 0.5;
            if (v < D[k]) {
              D[k] = v;
              F[k] = i;
              open.add(k);
            }
          }
        }
        const way = [];
        for (let i = end; i >= 0 && !node.has(i); i = F[i]) way.push(i);
        for (const i of way.reverse()) add(i, F[i]);
        (o.pw = o.pw || fresh()).at = end < 0 ? null : end;
      }
      P.poles = [...node.values()];
      P.v++;
    },
    live() {
      // the poles that carry power now
      const P = this.s.power;
      if (!P) return new Set();
      if (this._live && this._live.v === P.v && this._live.P === P) return this._live.set;
      const set = new Set();
      for (const p of P.poles) if (p.up && (p.a == null || set.has(p.a))) set.add(p.id);
      this._live = { v: P.v, P, set };
      return set; // parents always come first in the list
    },
    onLine(o) {
      return !!(o.pw && o.pw.at != null && this.live().has(o.pw.at));
    },
    lit(o) {
      return !o.pw || (o.card.home ? !!o.pw.on : this.onLine(o));
    },
    adults(o) {
      return this.s.cits.filter(c => c.home === o.id && able(c));
    },
    means(o) {
      return this.adults(o).reduce((a, c) => a + c.money, 0);
    },
    chip(o, n, c) {
      const A = this.adults(o).sort((a, b) => a.money - b.money);
      if (c && !A.includes(c)) A.push(c);
      let left = n;
      A.forEach((q, i) => {
        const v = Math.min(q.money, Math.ceil(left / (A.length - i)));
        q.money -= v;
        left -= v;
      });
      this.s.treasury += n - left;
      this.book('electricity', n - left);
      return !left;
    }, // everyone in the house shares the cost
    wage(c, n, kind = 'wages') {
      const v = Math.min(n, Math.max(0, this.s.treasury));
      this.s.treasury -= v;
      c.money += v;
      this.book(kind, -v);
      if (kind === 'wages') this.workOff(c, v);
    },
    fell(p, why) {
      const s = this.s,
        P = s.power;
      if (!p.up) return;
      const was = s.objs.filter(o => o.pw && this.onLine(o)).length;
      p.up = 0;
      p.t = s.t;
      P.v++;
      s.stats.poles = (s.stats.poles || 0) + 1;
      const n = was - s.objs.filter(o => o.pw && this.onLine(o)).length;
      if (n > 2) this.woe('the power cut');
      this.log('event', `${why} a power pole.${n ? ` ${n} building${n > 1 ? 's lose' : ' loses'} the line.` : ''}`);
    },
    stepPower() {
      const s = this.s;
      if (s.objs.some(o => o.card.power)) {
        for (const o of s.objs) if (o.card.power) o.gone = 1;
        s.objs = s.objs.filter(o => !o.gone);
        this.reindex();
        delete s.power;
      }
      if (!s.power) this.powerUp();
      const P = s.power,
        storm = (s.events || []).filter(e => e.card.harm > 5);
      for (const e of storm)
        if (e.card.reach === 'path') {
          const p = P.poles.find(p => p.up && Math.hypot(p.x - 0.5 - e.x, p.y - 0.5 - e.y) < e.card.radius);
          if (p && this.rnd() < e.card.harm * 0.0012) this.fell(p, `${e.card.name} tears down`);
        }
      if (s.t % 12) return;
      if (
        P.sig !==
        'x:' +
          this.wired()
            .map(o => o.id)
            .join()
      )
        this.lay();
      const k = this.sky,
        up = P.poles.filter(p => p.up),
        odds =
          (k === 'storm' ? 0.05 : k === 'wind' ? 0.012 : 0) +
          (storm.some(e => e.card.reach !== 'path' && e.card.harm > 20) ? 0.08 : 0);
      if (up.length && this.rnd() < odds)
        this.fell(
          this.one(up),
          k === 'storm'
            ? 'The storm brings down'
            : k === 'wind'
              ? 'The wind brings down'
              : `${storm[0]?.card.name || 'The wind'} brings down`
        );
      const h = this.hour,
        eve = h >= 17 && h < 23,
        asleep = h >= 23 || h < 6,
        sun = this.sunPower(),
        wind = this.windPower(),
        unit = P.rate / DAYUSE;
      P.sun += (sun * 24 - P.sun) / 96;
      P.wind += (wind * 24 - P.wind) / 96;
      let load = 0;
      for (const o of s.objs) {
        const w = o.pw;
        if (!w || o.status !== 'open') continue;
        const line = this.onLine(o);
        if (!o.card.home) {
          if (line) load += 1;
          continue;
        }
        const live = s.cits.filter(c => c.home === o.id),
          need =
            (eve ? 2.6 : asleep ? 0.6 : 1) * (0.55 + 0.15 * live.length) + (this.temp < 4 ? 0.7 : 0) + (k === 'heat' ? 0.4 : 0),
          made = w.solar * sun + w.turbine * wind,
          was = w.on;
        w.made += made;
        let left = w.bat + made - need;
        if (left >= 0) {
          w.on = 1;
          w.bat = Math.min(w.solar || w.turbine ? CAP : 0, left);
          const over = left - w.bat;
          if (over > 0 && line) {
            w.sold += over;
            w.owe -= over * unit * this.P.energy.sellBack;
            load -= over;
          }
        } else {
          w.bat = 0;
          if (line && !w.cut) {
            w.on = 1;
            w.use -= left;
            w.owe -= left * unit;
            load -= left;
          } else {
            w.on = 0;
          }
        }
        w.dk = Math.max(0, w.on ? w.dk - 0.06 : w.dk + 1);
        s.stats.darkh = (s.stats.darkh || 0) + (w.on ? 0 : 1);
        s.stats.homeh = (s.stats.homeh || 0) + 1;
        for (const c of live) {
          const n = c.needs,
            up = (q, v) => (n[q] = clamp(n[q] + v));
          if (w.on) {
            if ((this.temp < 4 || k === 'heat') && this.indoors(c)) up('rest', 0.25);
            continue;
          }
          if (h >= 18 || h < 1) {
            up('safety', -1.5);
            up('meaning', -0.5);
          }
          if (this.temp < 2 && this.night) {
            up('rest', -1.2);
            if (c.load != null) c.stress = clamp((c.stress || 0) + 0.8);
          }
          if (was && !c.baby)
            this.remember(
              c,
              w.cut
                ? 'They cut off our electricity because of the bill.'
                : w.at != null && !line
                  ? 'The lights went out, and the whole line is dead.'
                  : 'The battery ran out and the lights went off.',
              3
            );
        }
      }
      P.load = Math.max(0, load);
    },
    powerDay() {
      // the meter is read at midnight
      const s = this.s,
        P = s.power;
      if (!P) return;
      for (const o of s.objs) {
        const w = o.pw;
        if (!w || !o.card.home) continue;
        w.last = { use: Math.round(w.use), made: Math.round(w.made), sold: Math.round(w.sold) };
        w.use = w.made = w.sold = 0;
        const A = this.adults(o);
        if (!A.length) {
          w.owe = w.due = w.late = 0;
          continue;
        }
        if (w.owe <= -1) {
          const v = Math.min(Math.floor(-w.owe), w.due);
          w.due -= v;
          w.owe += v;
          const pay = Math.min(Math.floor(Math.max(0, -w.owe)), Math.max(0, s.treasury - 5));
          if (pay) {
            const q = A.sort((a, b) => a.money - b.money)[0];
            s.treasury -= pay;
            this.book('electricity', -pay);
            q.money += pay;
            w.owe += pay;
            s.stats.soldc = (s.stats.soldc || 0) + pay;
          }
          w.owe = Math.max(w.owe, -6);
        }
        if (w.owe >= 1) {
          const v = Math.floor(w.owe);
          w.due += v;
          w.owe -= v;
        }
        if (!w.due) {
          w.late = 0;
          w.cut = 0;
          continue;
        }
        w.late++;
        if (w.late > this.P.energy.patience && !w.cut) {
          w.cut = 1;
          s.stats.cuts = (s.stats.cuts || 0) + 1;
          this.log(
            'event',
            `${o.card.name} is cut off: the electricity bill has not been paid for three days.`,
            A.map(c => c.id)
          );
          for (const c of A) {
            if (c.load != null) c.stress = clamp((c.stress || 0) + 8);
            c.needs.status = clamp(c.needs.status - 8);
          }
        }
      }
    },
    poleSpot(p) {
      for (let r = 0; r < 3; r++)
        for (let y = p.y - 1 - r; y <= p.y + r; y++)
          for (let x = p.x - 1 - r; x <= p.x + r; x++)
            if (x >= 0 && y >= 0 && x < N && y < N && this.open(y * N + x)) return { x, y };
      return null;
    },
    canGet(o, k) {
      const G = GEN[k],
        s = this.s;
      return !o?.pw || o.pw[k]
        ? 'They have that already.'
        : s.res.metal < G.metal || s.res.wood < G.wood
          ? `The town does not have enough ${s.res.metal < G.metal ? 'metal' : 'wood'} for ${G.name}.`
          : this.means(o) < G.price
            ? `${G.name[0].toUpperCase() + G.name.slice(1)} cost${k === 'solar' ? '' : 's'} ${G.price} coins, and the house has ${this.means(o)}.`
            : '';
    },
    powerOptions(c, push, ph) {
      const s = this.s,
        P = s.power;
      if (!P || !able(c) || ph === 'night') return;
      const home = this.o(c.home),
        w = home?.card.home && home.pw,
        plant = this.office(),
        D = this.pers(c).disc,
        T = x => c.traits.includes(x),
        busy = (a, id) => s.cits.some(q => q !== c && q.act?.act === a && (id == null || q.act.cs === id)),
        dist = q => Math.abs(q.x - c.x) + Math.abs(q.y - c.y);
      if (w && w.due > 0 && plant && !busyHome(this, home, c) && this.means(home) >= w.due)
        push({
          act: 'paybill',
          obj: plant.id,
          x: plant.x,
          y: plant.y,
          score: 7 + w.late * 5 + (D - 50) * 0.1 - (T('greedy') || T('lazy') ? 7 : 0) + (T('honest') ? 4 : 0) + (w.cut ? 10 : 0),
          label: 'Pay the electricity bill',
          why: w.cut ? 'Their home is cut off' : `They owe ${w.due} coin${w.due > 1 ? 's' : ''}`
        });
      if (w && !w.solar + !w.turbine && !busy('solar') && !busy('turbine')) {
        const keen = (home.id * 0.37 + home.x * 0.13) % 1,
          luck = (home.id * 0.71 + home.y * 0.19) % 1,
          want =
            w.dk * 1.4 +
            (w.cut ? 5 : 0) +
            (T('curious') ? 3 : 0) +
            (T('greedy') ? 2 : 0) +
            (T('stubborn') ? 2 : 0) +
            (['smith', 'inventor'].includes(c.job) ? 4 : 0) +
            keen * 7 -
            (w.solar || w.turbine ? 7 : 0);
        if (want > 7.4) {
          const best =
              P.sun / GEN.solar.price > (P.wind / GEN.turbine.price) * (0.35 + luck)
                ? ['solar', 'turbine']
                : ['turbine', 'solar'],
            k = best.find(k => !this.canGet(home, k));
          if (k && this.means(home) >= GEN[k].price + 12)
            push({
              act: k,
              obj: home.id,
              x: home.x,
              y: home.y,
              score: 8 + want,
              label: `Put up ${GEN[k].name}`,
              why: w.dk > 3 ? 'They are tired of sitting in the dark' : 'They would rather make their own electricity'
            });
        }
      }
      if (this.sky !== 'storm' && s.res.wood >= 1 && P.poles.some(p => !p.up)) {
        const p = P.poles
            .filter(p => !p.up && (p.a == null || P.poles.find(q => q.id === p.a)?.up) && !busy('fixline', p.id))
            .sort((a, b) => dist(a) - dist(b))[0],
          at = p && this.poleSpot(p);
        if (at)
          push({
            act: 'fixline',
            cs: p.id,
            ...at,
            score:
              13 +
              (['smith', 'carpenter', 'mason'].includes(c.job) ? 8 : 0) +
              (w && !w.on ? 9 : 0) +
              (T('brave') ? 2 : 0) +
              (p.plan
                ? 0
                : Math.min(14, (s.t - (p.t ?? s.t)) / 14) +
                  1.6 * s.objs.filter(o => o.pw && o.card.home && !this.onLine(o)).length) -
              dist(p) * (p.plan ? 0.3 : 0.18),
            label: p.plan ? 'Put up a power pole' : 'Repair the power line',
            why: p.plan ? 'A new building needs power' : 'A pole is down'
          });
      }
    },
    powerFinish(c, a) {
      const s = this.s,
        P = s.power,
        o = a.obj && this.o(a.obj),
        up = (n, v) => (c.needs[n] = clamp(c.needs[n] + v));
      if (!P) return false;
      if (a.act === 'paybill') {
        const h = this.o(c.home),
          w = h?.pw;
        if (w && w.due > 0 && this.means(h) >= w.due) {
          const n = w.due,
            cut = w.cut;
          this.chip(h, n, c);
          w.due = w.late = w.cut = 0;
          s.stats.bills = (s.stats.bills || 0) + n;
          if (cut) {
            this.log('event', `${c.name} pays ${n} coins, and ${h.card.name} has power again.`, [c.id]);
            this.remember(c, 'I paid the electricity bill. We have light again.', 3);
          }
        }
        return true;
      }
      if (GEN[a.act]) {
        if (o?.pw && !this.canGet(o, a.act)) {
          const G = GEN[a.act];
          this.chip(o, G.price, c);
          s.res.metal -= G.metal;
          s.res.wood -= G.wood;
          o.pw[a.act] = 1;
          s.stats[a.act] = (s.stats[a.act] || 0) + 1;
          up('status', 6);
          up('meaning', 5);
          this.log('invent', `${c.name} puts up ${G.name} at ${o.card.name}.`, [c.id]);
          this.remember(c, `I put up ${G.name}. We make our own electricity now.`, 5);
        }
        return true;
      }
      if (a.act === 'fixline') {
        const p = P.poles.find(p => p.id === a.cs);
        if (p && !p.up && s.res.wood >= 1) {
          s.res.wood--;
          const plan = p.plan,
            n0 = s.objs.filter(q => q.pw && this.onLine(q)).length;
          p.up = 1;
          delete p.plan;
          P.v++;
          const n = s.objs.filter(q => q.pw && this.onLine(q)).length - n0;
          this.wage(c, 2);
          up('status', 3);
          up('meaning', 3);
          if (!plan || n)
            this.log(
              'event',
              plan
                ? `${c.name} finishes a new power line.`
                : `${c.name} puts a power pole back up.${n ? ` ${n} building${n > 1 ? 's have' : ' has'} the line again.` : ''}`,
              [c.id]
            );
          if (n && !plan)
            for (const q of s.cits)
              if (q !== c && !q.baby && this.o(q.home)?.pw && this.onLine(this.o(q.home)) && this.rnd() < 0.4)
                this.relate(q, c, 3);
        }
        return true;
      }
      return false;
    },
    give(o, k) {
      if (o?.pw && GEN[k] && !o.pw[k]) {
        o.pw[k] = 1;
        this.log('invent', `${o.card.name} gets ${GEN[k].name}.`);
      }
    },
    knock() {
      const P = this.s.power,
        L = P?.poles.filter(p => p.up && p.a != null) || [];
      if (L.length) {
        const p = this.one(L);
        this.fell(p, 'Someone upstairs knocks down');
        return p;
      }
    }
  });
  function busyHome(m, h, c) {
    return m.s.cits.some(q => q !== c && q.home === h.id && q.act?.act === 'paybill');
  }

  // orders: "pay the bill", "put up solar panels", "fix the power line"
  const ASK = [
    ['paybill', /\b(pay)\b.*\b(bill|electricity|power)|pag(ue|ar)\b.*(conta|luz)/i],
    ['solar', /solar/i],
    ['turbine', /turbine|turbina|windmill/i],
    ['fixline', /(fix|repair|mend|restore|consert\w*|arrum\w*).*(line|pole|power|electric|poste|luz|energia)/i]
  ];
  L.ORDERS.push(...ASK.map(a => a[0]));
  const rule = L.ruleOrder;
  L.ruleOrder = (sim, c, text) => {
    const parts = String(text)
      .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
      .filter(x => x.trim())
      .slice(0, 4);
    if (!parts.some(t => ASK.some(a => a[1].test(t)))) return rule(sim, c, text);
    return parts.flatMap(t => {
      const k = ASK.find(a => a[1].test(t));
      return k ? [{ act: k[0], target: '' }] : rule(sim, c, t);
    });
  };
  const resolve = Sim.prototype.resolve;
  Sim.prototype.resolve = function (c, st) {
    const k = st.act;
    if (!ASK.some(a => a[0] === k)) return resolve.call(this, c, st);
    const s = this.s,
      P = s.power,
      h = this.o(c.home),
      plant = this.office(),
      why = 'You asked for it',
      no = error => ({ error });
    if (c.baby || isChild(c)) return no(`${c.name} is too young for that.`);
    if (!P) return no('There is no electricity here.');
    if (k === 'paybill')
      return !h?.pw
        ? no(`${c.name} has no home to pay for.`)
        : !h.pw.due
          ? no('There is nothing to pay.')
          : !plant
            ? no('There is nowhere to pay.')
            : this.means(h) < h.pw.due
              ? no(`They owe ${h.pw.due} coins, and the house has ${this.means(h)}.`)
              : { act: k, obj: plant.id, x: plant.x, y: plant.y, label: 'Pay the electricity bill', why };
    if (GEN[k]) {
      if (!h?.pw) return no(`${c.name} has no home for it.`);
      const e = this.canGet(h, k);
      return e ? no(e) : { act: k, obj: h.id, x: h.x, y: h.y, label: `Put up ${GEN[k].name}`, why };
    }
    const p = P.poles.find(p => !p.up && this.poleSpot(p));
    return !p
      ? no('No power pole is down.')
      : s.res.wood < 1
        ? no('There is no wood for a new pole.')
        : { act: k, cs: p.id, ...this.poleSpot(p), label: 'Repair the power line', why };
  };
  // used when a saved town is opened
  L.checkPower = s => {
    const n = v => typeof v === 'number',
      P = s.power,
      max = C * C;
    if (
      P &&
      !(
        [P.rate, P.v, P.load, P.sun, P.wind].every(n) &&
        P.rate >= 0 &&
        typeof P.sig === 'string' &&
        Array.isArray(P.poles) &&
        P.poles.length < 400 &&
        P.poles.every(
          p =>
            p &&
            Number.isInteger(p.id) &&
            p.id >= 0 &&
            p.id < max &&
            p.x === p.id % C &&
            p.y === ((p.id / C) | 0) &&
            (p.a == null || Number.isInteger(p.a))
        )
      )
    )
      delete s.power;
    for (const o of s.objs)
      if (
        o.pw &&
        !(
          typeof o.pw === 'object' &&
          Object.entries(fresh()).every(([k, v]) => v === null || n(o.pw[k])) &&
          (o.pw.at == null || n(o.pw.at))
        )
      )
        delete o.pw;
      else if (o.pw?.last && !['use', 'made', 'sold'].every(k => n(o.pw.last[k]))) delete o.pw.last;
  };
  Object.assign(L, { GEN, CAP });
})(typeof window !== 'undefined' ? window : globalThis);
