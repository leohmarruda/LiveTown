/* LiveTown, the economy of food and wood: homes own what they keep, producers sell, one market sets a price, and people follow the money.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, isChild, clamp } = L,
    G = ['food', 'wood'],
    person = c => !['beast', 'bird', 'spirit', 'robot'].includes(c.body),
    first = c => c.name.split(' ')[0],
    r1 = v => Math.round(v * 100) / 100;
  const { cap, JOBS, AFF, MATS } = L;

  const MEALS = 1.7,
    YIELD = { food: 8.2, wood: 6.6 }; // meals a person eats in a day; what a worker is first expected to bring in, until the town learns better
  Object.assign(Sim.prototype, {
    openMarket() {
      // called when a town is founded, and once for older saves: what was in the common store is shared out
      const s = this.s,
        H = s.objs.filter(o => o.card.home),
        purse = Math.min(60, Math.floor(s.treasury * 0.5));
      s.treasury -= purse;
      const M = (s.mk = {
        purse,
        day: this.day,
        pay: 1,
        food: { p: 1, stock: 0, want: 0, offer: 0, sold: 0, sf: 1, hist: [1] },
        wood: { p: 1, stock: 0, want: 0, offer: 0, sold: 0, sf: 1, hist: [1] }
      });
      for (const g of G) {
        const T = s.res[g],
          keep = Math.min(T, g === 'food' ? 14 : 26),
          rest = T - keep;
        s.res[g] = r1(keep);
        for (const o of H) {
          o.pan = o.pan || { food: 0, wood: 0 };
          const n = s.cits.filter(c => c.home === o.id).length;
          o.pan[g] = r1(Math.min((rest * 0.55) / Math.max(1, H.length), g === 'food' ? n * MEALS * 3 : 7));
        }
        M[g].stock = r1(Math.min(rest * 0.35, g === 'food' ? s.cits.length * MEALS * 1.2 : 14));
      }
      return M;
    },
    larder(c) {
      const h = this.o(c.home);
      return h && h.status === 'open' ? h.pan || (h.pan = { food: 0, wood: 0 }) : c.bag || (c.bag = { food: 0, wood: 0 });
    },
    bite(c, n = 1) {
      if (n === 1 && (c.child || c.baby)) n = 0.6;
      const p = this.larder(c);
      if (p.food < n) return false;
      if (!isChild(c) && !c.baby && c.needs.food > 4 && !this.lastBite(c, p, n)) return false;
      p.food = r1(p.food - n);
      return true;
    },
    lastBite(c, p, n) {
      const kids = this.s.cits.filter(k => k !== c && k.home === c.home && (k.child || k.baby) && k.needs.food < 70).length;
      return p.food - n >= kids;
    }, // when little is left, the children of the house eat first
    mouths(o) {
      return this.s.cits.filter(c => c.home === o.id && person(c)).reduce((a, c) => a + (c.child || c.baby ? 0.6 : 1), 0);
    },
    storeOf(g) {
      return this.s.res[g] + (G.includes(g) ? this.mk[g].stock : 0);
    }, // what is for sale or in the common store
    hardTimes(c) {
      const p = this.larder(c);
      return (
        p.food < this.need(c).food * 0.7 ||
        this.mk.food.p > 1.9 ||
        this.s.cits.filter(k => k.home === c.home && (k.child || k.baby)).length > 2
      );
    }, // not a moment to have another child
    short(g) {
      return G.includes(g) ? this.mk[g].p > 1.3 || this.mk[g].stock < 3 : this.s.res[g] < 40;
    },
    need(c) {
      const h = this.o(c.home),
        n = h ? this.mouths(h) : 1;
      return { food: n * MEALS, wood: this.burn(h) * 24 + 0.3 };
    }, // for one day
    burn(h) {
      return h && this.temp < 9 ? Math.min(0.09, 0.025 + (9 - this.temp) * 0.0038) : 0;
    }, // wood a stove takes in an hour
    settle2(c, v) {
      c.odd = (c.odd || 0) + v;
      const n = c.odd >= 0 ? Math.floor(c.odd) : Math.ceil(c.odd);
      c.odd = r1(c.odd - n);
      return n;
    }, // prices have fractions, coins do not: the rest is carried over
    stall() {
      const s = this.s;
      return (
        s.objs.find(o => o.status === 'open' && !o.fire && o.source === 'founding' && o.card.aff.includes('trade')) ||
        s.objs.find(o => o.status === 'open' && !o.fire && o.card.aff.includes('trade')) ||
        s.objs.find(
          o => o.status === 'open' && !o.fire && o.source === 'founding' && o.card.aff.includes('eat') && !o.card.home
        ) ||
        s.objs.find(o => o.status === 'open' && !o.fire && !o.card.grave && !o.card.home)
      );
    }, // without a market building, people trade beside the kitchen
    yieldTo(c, g, q) {
      const k = c.sack || (c.sack = { food: 0, wood: 0 });
      k[g] = r1(k[g] + q);
      if (this.s.mk) this.s.mk[g].got = (this.s.mk[g].got || 0) + q;
    },
    unload(c) {
      // someone who comes home puts what the household needs in the pantry
      if (!c.sack || !(c.sack.food + c.sack.wood > 0)) return;
      const p = this.larder(c),
        N1 = this.need(c);
      for (const g of G) {
        const v = Math.min(c.sack[g], Math.max(0, N1[g] * (g === 'food' ? 2.4 : 3) - p[g]));
        p[g] = r1(p[g] + v);
        c.sack[g] = r1(c.sack[g] - v);
      }
    },
    spare(c, g) {
      const k = c.sack?.[g] || 0;
      if (!k) return 0;
      const p = this.larder(c);
      return Math.max(0, k - Math.max(0, this.need(c)[g] * 1.3 - p[g]));
    },
    sellAll(c) {
      const s = this.s,
        M = this.mk;
      let got = 0,
        left = 0;
      for (const g of G) {
        const q = this.spare(c, g);
        if (q < 0.5) continue;
        const m = M[g];
        m.offer += q;
        const price = m.p * (1 - this.P.economy.cut),
          n = Math.min(q, Math.floor(M.purse / price));
        if (n > 0) {
          const v = Math.max(0, Math.min(M.purse, this.settle2(c, n * price)));
          M.purse -= v;
          c.money += v;
          got += v;
          m.stock = r1(m.stock + n);
          m.sold += n;
          c.sack[g] = r1(c.sack[g] - n);
        }
        left += q - Math.max(0, n);
      }
      c.made = (c.made || 0) + got;
      this.workOff(c, got);
      if (left > 4 && !c.did.unsold) {
        c.did.unsold = 1;
        this.remember(c, 'The market could not take everything I brought.', 3);
      }
      return got;
    },
    basket(c) {
      // what this household would like to buy today at these prices, and what it can pay for
      const M = this.mk,
        p = this.larder(c),
        N1 = this.need(c),
        out = {};
      let cash = Math.max(0, this.purse(c) - 0.5);
      for (const g of G) {
        const days = g === 'food' ? clamp(3.1 - M[g].p * 0.6, 1.1, 2.6) : clamp(4 - M[g].p, 1, 3),
          want = Math.max(0, N1[g] * days - p[g]),
          can = Math.min(want, cash / M[g].p);
        out[g] = { want: r1(want), can: r1(can) };
        cash -= Math.min(cash, can * M[g].p);
      }
      return out;
    },
    buyAll(c) {
      const s = this.s,
        M = this.mk,
        B = this.basket(c),
        p = this.larder(c);
      let n = 0,
        poor = 0;
      for (const g of G) {
        const m = M[g],
          b = B[g];
        if (b.want < 0.4) continue;
        {
          const w = Math.max(b.can, Math.min(b.want, N0(this, c, g))),
            A = M.ask || (M.ask = {}),
            h = g + (c.home ?? 'c' + c.id),
            add = Math.max(0, w - (A[h] || 0));
          A[h] = r1((A[h] || 0) + add);
          m.want += add;
        }
        /* a household that comes back to empty stalls is not new demand */ const q = Math.min(b.can, m.stock);
        if (q > 0.05) {
          this.draw(c, Math.ceil(q * m.p) + 1);
          const v = Math.min(c.money, Math.max(0, -this.settle2(c, -q * m.p)));
          c.money -= v;
          M.purse += v;
          m.stock = r1(m.stock - q);
          p[g] = r1(p[g] + q);
          n += q;
        }
        if (g === 'food' && p.food < this.need(c).food * 0.8) poor = b.can < b.want * 0.6 ? 1 : 2;
      }
      if (poor && !c.did.poor) {
        c.did.poor = 1;
        this.remember(
          c,
          poor === 1 ? `Food costs ${coin(M.food.p)} now. I could not pay for enough.` : 'The food stalls were empty.',
          4
        );
        if (c.load != null) c.stress = clamp((c.stress || 0) + 5);
      }
      return n;
    },
    stepEconomy() {
      const s = this.s,
        M = this.mk;
      for (const c of s.cits)
        if (c.act?.act === 'sell' && !c.hands) c.hands = (c.sack?.food || 0) >= (c.sack?.wood || 0) ? 'basket' : 'logs';
      if (s.t % 12 === 3) {
        for (const o of s.objs) {
          if (!o.card.home || o.status !== 'open') continue;
          const p = o.pan || (o.pan = { food: 0, wood: 0 }),
            b = this.mouths(o) ? this.burn(o) : 0;
          o.cold = 0;
          if (b > 0) {
            if (p.wood >= b) p.wood = r1(p.wood - b);
            else {
              p.wood = 0;
              if (this.temp < 4) o.cold = 1;
            }
          }
        }
        for (const c of s.cits) {
          const h = this.o(c.home);
          if (c.sack && h && Math.hypot(h.x + 1 - c.x, h.y + 1 - c.y) < 3.2) this.unload(c);
          if (h?.cold && this.indoors(c)) {
            c.needs.rest = clamp(c.needs.rest - 0.7);
            c.needs.safety = clamp(c.needs.safety - 0.8);
            if (!c.baby && !c.did.coldhome) {
              c.did.coldhome = 1;
              this.remember(c, 'We have no wood left, and the house is cold.', 3);
              s.stats.coldh = (s.stats.coldh || 0) + 1;
            }
          }
          if (this.starving(c)) {
            c.health = Math.max(isChild(c) || c.baby ? 35 : 8, (c.health ?? 100) - 1.1);
            s.stats.hungerh = (s.stats.hungerh || 0) + 1;
            if (c.load != null) c.stress = clamp((c.stress || 0) + 0.7);
          }
          if (c.retired || isChild(c)) continue;
        }
      }
      if (s.t % DAY === 98) this.townBuys();
      if (s.t % DAY === 100) {
        const k = s.objs.find(o => o.source === 'founding' && o.card.aff.includes('eat') && !o.card.home);
        if (k) k.card.price = clamp(Math.round(M.food.p * 1.6), 1, 7);
      }
    },
    townBuys() {
      // taxes pay for the common kitchen and for building wood
      const s = this.s,
        M = this.mk,
        kids = s.cits.filter(c => c.child || c.baby).length,
        rich = s.treasury > s.cits.length * 7;
      for (const [g, goal, most] of [
        ['food', 6 + s.cits.length * (rich ? 0.9 : 0.4) + kids * 1.5, rich ? 22 : 12],
        ['wood', 26, 7]
      ]) {
        const want = Math.min(most, Math.max(0, goal - s.res[g]));
        if (want < 1) continue;
        M[g].want += want * 0.7;
        const q = Math.floor(
          Math.min(
            want,
            g === 'food' ? Math.max(M[g].stock * 0.5, Math.min(M[g].stock, kids * 1.5)) : M[g].stock * 0.5,
            Math.max(0, s.treasury - 12) / M[g].p
          )
        );
        if (q > 0) {
          const v = Math.min(s.treasury, Math.round(q * M[g].p));
          s.treasury -= v;
          this.book(g === 'food' ? 'kitchen food' : 'building wood', -v);
          M.purse += v;
          M[g].stock = r1(M[g].stock - q);
          s.res[g] = r1(s.res[g] + q);
        }
      }
      const low = s.cits.length * 2.4,
        top = s.cits.length * 6;
      if (M.purse < low && s.treasury > 25) {
        const v = Math.min(Math.ceil(low), Math.floor((s.treasury - 25) / 2) + 1);
        s.treasury -= v;
        this.book('market', -v);
        M.purse += v;
      }
      if (M.purse > top) {
        const v = Math.floor((M.purse - top) / 2) + 1;
        M.purse -= v;
        s.treasury += v;
        this.book('market', v);
      }
    },
    marketDay() {
      // at midnight: prices move with what was wanted and what was offered
      const s = this.s,
        M = this.mk;
      for (const g of G) {
        const m = M[g],
          f = m.offer + m.stock * 0.4,
          w = m.want,
          was = m.p;
        m.p = r1(clamp(m.p * (1 + (this.P.economy.priceSpeed * (w - f)) / (w + f + 1)), 0.3, 6));
        m.sf = r1(m.sf * 0.75 + 0.25 * (m.offer > 1 ? clamp(m.sold / m.offer, 0, 1) : 1));
        m.hist.push(m.p);
        if (m.hist.length > 60) m.hist.shift();
        if (m.p > 1.8 && was <= 1.8) {
          this.log('event', g === 'food' ? 'Food is getting expensive.' : 'Firewood is getting expensive.');
          this.woe(g === 'food' ? 'the price of food' : 'the price of wood');
        }
        if (m.p < 1.2 && m.hist.slice(-12).some(v => v > 1.8) && was >= 1.2)
          this.log('event', g === 'food' ? 'Food is affordable again.' : 'Firewood is affordable again.');
        {
          const W = s.cits.filter(c => !isChild(c) && !c.retired && L.JOBS[c.job] === g).length;
          m.yld = r1((m.yld ?? YIELD[g]) * 0.8 + 0.2 * (W ? Math.min(20, (m.got || 0) / W) : (m.yld ?? YIELD[g])));
          m.got = 0;
        }
        m.want = m.offer = m.sold = 0;
        M.ask = {};
        if (g === 'food') m.stock = r1(m.stock * (1 - this.P.economy.spoil));
      }
      for (const o of s.objs) if (o.pan) o.pan.food = r1(o.pan.food * 0.95);
      for (const c of s.cits) {
        if (c.sack) c.sack.food = r1(c.sack.food * 0.85);
        c.earn = r1((c.earn ?? 6) * 0.7 + (c.made || 0) * 0.3);
        c.made = 0;
      } // food goes off
      this.changeTrades();
    },

    economyOptions(c, push, ph) {
      const s = this.s,
        M = this.mk;
      if (c.baby || isChild(c) || !person(c) || ph === 'night') return;
      const st = this.stall(),
        D = o => Math.abs(o.x - c.x) + Math.abs(o.y - c.y),
        p = this.larder(c),
        N1 = this.need(c),
        open = this.hour > 7.5 && this.hour < 20,
        housemate = a => s.cits.some(q => q !== c && q.home === c.home && q.act?.act === a);
      const kid = s.cits.some(k => (k.child || k.baby) && this.minds(c, k) >= 0.8 && s.t - (k.cared ?? 0) > 150) ? 7 : 0; // looking after a child comes before trade
      if (st && open) {
        const sp = this.spare(c, 'food') + this.spare(c, 'wood');
        if (sp > 1.5 && M.purse > 2)
          push({
            act: 'sell',
            obj: st.id,
            x: st.x,
            y: st.y,
            score: 24 - kid + Math.min(14, sp * 1.1) + Math.max(0, 12 - c.money) * 0.5 - D(st) * 0.15,
            label: `Sell ${this.spare(c, 'food') >= this.spare(c, 'wood') ? 'food' : 'wood'} at the market`,
            why: `Food sells for ${coin(M.food.p)}, wood for ${coin(M.wood.p)}`
          });
        const B = this.basket(c),
          lowF = p.food < N1.food * 1.1,
          lowW = p.wood < N1.wood,
          get = Math.min(B.food.can, M.food.stock) * (lowF ? 1 : 0) + Math.min(B.wood.can, M.wood.stock) * (lowW ? 1 : 0);
        if ((lowF || lowW) && get > 0.5 && !housemate('shop') && !(c.did.shop > 2))
          push({
            act: 'shop',
            obj: st.id,
            x: st.x,
            y: st.y,
            score:
              27 -
              kid * 0.5 +
              (lowF ? 9 * (1 - p.food / (N1.food * 1.1)) + 4 : 0) +
              (lowW && this.temp < 5 ? 6 : 0) -
              D(st) * 0.15,
            label: lowF ? 'Buy food at the market' : 'Buy firewood',
            why: lowF ? 'The pantry is almost empty' : 'The woodpile is almost gone'
          });
      }
      const hungry = c.needs.food < 32 && p.food < 1,
        broke = this.purse(c) < M.food.p * 2 || M.food.stock < 1;
      if (hungry && broke) {
        const f = s.cits
          .filter(
            k =>
              k !== c &&
              !isChild(k) &&
              k.home !== c.home &&
              (c.rel[k.id] || 0) > 5 &&
              this.larder(k).food > this.need(k).food &&
              k.act?.aff !== 'sleep' &&
              !this.sheltered(k) &&
              !c.did['with' + k.id]
          )
          .sort((a, b) => (c.rel[b.id] || 0) - (c.rel[a.id] || 0) + (D(a) - D(b)) * 2)[0];
        if (f)
          push({
            act: 'askfood',
            to: f.id,
            x: f.x,
            y: f.y,
            score: 24 + (32 - c.needs.food) * 0.5 - (c.traits.includes('proud') ? 9 : 0) - D(f) * 0.3,
            label: `Ask ${f.name} for food`,
            why: 'There is nothing to eat at home'
          });
        if (st && M.food.stock > 1 && !c.did.stealfood && !c.traits.includes('honest'))
          push({
            act: 'stealfood',
            obj: st.id,
            x: st.x,
            y: st.y,
            score:
              12 +
              (32 - c.needs.food) * 0.45 +
              (c.traits.includes('sly') ? 8 : 0) +
              (s.cits.some(k => k.child && this.minds(c, k) >= 0.8) ? 6 : 0) -
              this.pressure(c, 'steal') * 22,
            label: 'Take food without paying',
            why: 'They are hungry and cannot pay'
          });
      }
      if (
        s.spots.food &&
        !this.night &&
        L.JOBS[c.job] !== 'food' &&
        !c.retired &&
        p.food < N1.food * 0.5 &&
        broke &&
        (c.did.work || 0) < 3
      )
        push({
          act: 'work',
          job: 1,
          res: 'food',
          obj: null,
          x: s.spots.food[0],
          y: s.spots.food[1],
          score: 22 + (50 - c.needs.food) * 0.2,
          label: 'Find something to eat for the family',
          why: 'They cannot afford food'
        });
      if (
        this.temp < 5 &&
        p.wood < 0.3 &&
        (this.purse(c) < M.wood.p * 2 || M.wood.stock < 1) &&
        !this.night &&
        !c.retired &&
        !this.thin() &&
        !c.did.chop
      ) {
        const q = this.chopSpot(c, 18);
        if (q)
          push({
            act: 'chop',
            what: 'own',
            x: q.x,
            y: q.y,
            score: 21,
            label: 'Cut firewood for the house',
            why: 'The house is cold and they cannot buy wood'
          });
      }
    },
    economyFinish(c, a, k) {
      const s = this.s,
        M = this.mk,
        home = kind => {
          const h = this.o(c.home);
          if (
            h &&
            h.status === 'open' &&
            this.start(c, {
              act: 'bring',
              obj: h.id,
              x: h.x,
              y: h.y,
              label: kind === 'logs' ? 'Carry firewood home' : 'Carry the shopping home',
              why: 'It is for the house'
            })
          )
            c.hands = kind;
        };
      if (a.act === 'sell' || a.act === 'shop') {
        const near = s.cits.filter(q => q !== c && !q.baby && Math.hypot(q.x - c.x, q.y - c.y) < 4 && q.act?.aff !== 'sleep');
        c.needs.belonging = clamp(c.needs.belonging + 11 + Math.min(3, near.length) * 4);
        for (const q of near.slice(0, 3)) {
          this.relate(c, q, 1.2);
          this.relate(q, c, 1.2);
          q.needs.belonging = clamp(q.needs.belonging + 4);
        }
        c.needs.meaning = clamp(c.needs.meaning + (a.act === 'sell' ? 9 : 5));
      } // the market is where people meet
      if (a.act === 'sell') {
        const v = this.sellAll(c);
        if (v) {
          c.needs.status = clamp(c.needs.status + 4);
          s.stats.sales = (s.stats.sales || 0) + 1;
        }
        c.hands = null;
        return true;
      }
      if (a.act === 'shop') {
        const w0 = this.larder(c).wood,
          f0 = this.larder(c).food;
        if (this.buyAll(c) > 0.5) {
          s.stats.shops = (s.stats.shops || 0) + 1;
          home(this.larder(c).wood - w0 > this.larder(c).food - f0 ? 'logs' : 'basket');
        }
        return true;
      }
      if (a.act === 'bring') {
        c.hands = null;
        return true;
      }
      if (a.act === 'askfood') {
        if (k) {
          const P = this.larder(k),
            give =
              P.food > 2 &&
              (k.rel[c.id] || 0) * 0.5 +
                (k.traits.includes('kind') ? 35 : 0) -
                (k.traits.includes('greedy') ? 30 : 0) -
                this.biasTo(k, c.group) * 0.3 +
                12 >
                8,
            n = Math.min(4, P.food * 0.4);
          if (give) {
            P.food = r1(P.food - n);
            const l = this.larder(c);
            l.food = r1(l.food + n);
            c.needs.status = clamp(c.needs.status - 6);
            this.relate(c, k, 10);
            this.trusting(c, k, 8);
            this.mark(c, 'helped', k.id);
            k.needs.meaning = clamp(k.needs.meaning + 10);
            this.log('love', `${c.name} has nothing to eat, and ${k.name} shares some food.`, [c.id, k.id]);
            s.stats.alms = (s.stats.alms || 0) + 1;
          } else {
            this.relate(c, k, -10);
            c.needs.status = clamp(c.needs.status - 12);
            this.remember(c, `I asked ${k.name} for food, and the answer was no.`, 5);
            this.log('feud', `${c.name} asks ${k.name} for food and is turned away.`, [c.id, k.id]);
            s.stats.refused = (s.stats.refused || 0) + 1;
          }
        }
        return true;
      }
      if (a.act === 'stealfood') {
        const n = Math.min(4, M.food.stock);
        if (n > 0.5) {
          M.food.stock = r1(M.food.stock - n);
          const l = this.larder(c);
          l.food = r1(l.food + n);
          s.stats.foodtheft = (s.stats.foodtheft || 0) + 1;
          const w = this.witness(c);
          c.tally.steal = (c.tally.steal || 0) + 1;
          this.remember(c, 'I took food from the market. We had nothing left.', 5);
          this.ashamed(c, 'steal', 0.6);
          if (w) {
            this.judge(w, c, 'steal');
            this.rumour(c, 'steal', true, w);
          }
          this.log(
            'crime',
            `${w ? c.name : 'Someone'} takes food from the market without paying${w ? `, and ${w.name} sees it` : ''}.`,
            w ? [c.id, w.id] : []
          );
          this.tryLaw(c, 'steal', 'stole food', w);
        }
        return true;
      }
      return false;
    }
  });
  L.mixin(
    class {
      /* A person’s own work */
      workChoices(c, push, X) {
        const s = this.s;
        const { sp, ws, r, trait, arms } = X;
        if (!this.night && c.job !== 'wanderer' && (sp || ws)) {
          const X = sp ? sp[0] : ws.x,
            Y = sp ? sp[1] : ws.y;
          const scarce =
            r === 'food' || r === 'wood' ? clamp((this.mk[r].p - 0.8) * 9, -3, 12) : r ? clamp(40 - s.res[r], 0, 40) * 0.3 : 0;
          push({
            act: 'work',
            job: 1,
            res: r || null,
            obj: sp ? null : ws.id,
            x: X,
            y: Y,
            score:
              9 +
              scarce +
              Math.max(0, 16 - c.money) * 0.6 -
              (trait('lazy') ? 4 : 0) -
              (c.retired ? (r === 'food' && this.mk.food.p > 2 ? 0 : 60) : 0) -
              (arms ? 9 : 0) -
              (c.did.work || 0) * 1.5,
            label: `Work as a ${c.job}`,
            why:
              r === 'food' || r === 'wood'
                ? `${cap(r)} sells for ${root.LG.coin(this.mk[r].p)}`
                : r && s.res[r] < 20
                  ? `The town is short of ${r}`
                  : `Has ${c.money} coins`
          });
        }
      }
      /* When the town runs out of food, others help */
      forageChoices(c, push, X) {
        const s = this.s;
        const { arms } = X;
        if (
          !this.night &&
          !isChild(c) &&
          !c.retired &&
          !arms &&
          JOBS[c.job] !== 'food' &&
          s.spots.food &&
          this.storeOf('food') < s.cits.length * 0.5 &&
          !['beast', 'bird'].includes(c.body)
        )
          push({
            act: 'work',
            job: 1,
            res: 'food',
            obj: null,
            x: s.spots.food[0],
            y: s.spots.food[1],
            score: 13 + (1 - this.storeOf('food') / (s.cits.length * 0.5)) * 9 - (c.did.work || 0) * 1.5,
            label: 'Help bring in food',
            why: 'The town is running out of food'
          });
      }
      /* Meals from the pantry */
      mealChoices(c, push, X) {
        const { own, ph, gain } = X;
        if (this.larder(c).food >= 1 && c.needs.food < 80 && !(c.body && c.body !== 'person')) {
          // breakfast and supper at home, a packed lunch at work
          if (own && !own.fire && own.status === 'open' && ['morning', 'supper', 'evening'].includes(ph)) {
            const table =
              ph !== 'morning' &&
              Math.abs(this.hour - 19 - (((c.home * 7) % 5) - 2) * 0.12) < 0.9 &&
              this.family(c).some(q => !q.baby);
            push({
              act: 'eat',
              obj: own.id,
              x: own.x,
              y: own.y,
              price: 0,
              score: gain(AFF.eat.g) + 5 + (table ? 15 : 0) - (Math.abs(own.x - c.x) + Math.abs(own.y - c.y)) * 0.42,
              label: ph === 'morning' ? 'Have breakfast at home' : table ? 'Have supper with the family' : 'Eat supper at home',
              why: this.foodWhy(c)
            });
          }
          if (ph === 'lunch' || c.needs.food < 30)
            push({
              act: 'lunch',
              x: c.x,
              y: c.y,
              score: gain(AFF.eat.g) + (ph === 'lunch' ? 19 : 14),
              label: 'Eat a packed lunch',
              why: this.foodWhy(c)
            });
        }
      }
      lunched(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        if (this.bite(c)) {
          add('food', 40);
          const T = s.cits.filter(q => q !== c && q.act?.act === 'lunch' && Math.hypot(q.x - c.x, q.y - c.y) < 3).slice(0, 3);
          for (const q of T) {
            add('belonging', 3);
            this.relate(c, q, 1);
            this.relate(q, c, 1);
          }
        }
      }
      /* A round of work */
      worked(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        add('status', 5);
        add('rest', -8);
        const d =
            (this.mod('drought') && a.res === 'food' ? 0.3 : 1) *
            (s.events || []).reduce((v, e) => v * e.card.work, 1) *
            (a.haul ? 1.6 : 1) *
            (a.res === 'food' ? [1.05, 1.15, 1.15, 0.92][this.season] : 1) *
            (this.sky === 'storm' ? 0.75 : 1) *
            (c.skill ?? 1) *
            (1 + ((s.know || {})[c.job]?.length || 0) * 0.07),
          ab = a.res ? s.card.res[a.res] / 100 : 0;
        if (a.res === 'food' || a.res === 'wood')
          this.yieldTo(
            c,
            a.res,
            (a.res === 'food' ? 2.6 + ab * 2.8 : 1.5 + ab * 5) * d * this.P.economy.harvest * (JOBS[c.job] === a.res ? 1 : 0.65)
          );
        else if (a.res) s.res[a.res] = Math.round((s.res[a.res] + (1 + ab * 5) * d) * 10) / 10;
        else if (c.job === 'trader') s.res[this.one([...MATS, 'food'])] += 2;
        else if (c.job === 'healer' || c.job === 'doctor' || c.job === 'guard')
          for (const q of s.cits) q.needs.safety = clamp(q.needs.safety + 3);
        else for (const q of s.cits) q.needs.meaning = clamp(q.needs.meaning + 2);
        if (c.skill != null || this.age(c) != null)
          c.skill = Math.min(1.35, (c.skill ?? 1) + ((c.skill ?? 1) < 1 ? 0.016 : 0.008));
        if (a.res !== 'food' && a.res !== 'wood') this.wage(c, this.P.economy.wage);
        this.tryLaw(c, 'work', 'worked');
      }
    }
  );

  Object.defineProperty(Sim.prototype, 'mk', {
    get() {
      return this.s.mk || this.openMarket();
    }
  });
  function N0(m, c, g) {
    return m.need(c)[g] * 0.5;
  } // even those who cannot pay still need something, and stand in line for it
  const coin = p => `${Math.round(p * 10) / 10} coin${Math.round(p * 10) === 10 ? '' : 's'}`;
  const coins = Sim.prototype.coins;
  Sim.prototype.coins = function () {
    return coins.call(this) + (this.s.mk?.purse || 0);
  };
  const wage = Sim.prototype.wage;
  Sim.prototype.wage = function (c, n) {
    const m = c.money;
    wage.call(this, c, n);
    const v = c.money - m;
    c.made = (c.made || 0) + v;
    if (n >= 4 && this.s.mk) this.s.mk.pay = clamp(this.s.mk.pay * 0.97 + 0.03 * (v / n), 0, 1);
  };
  const ASK = [
    ['sell', /\b(sell|venda|vender)\b/i],
    ['shop', /\b(shop|shopping|buy (some )?(food|wood|firewood|groceries)|go to the market|compras|comprar)\b/i]
  ];
  L.ORDERS.push('sell', 'shop');
  const rule = L.ruleOrder;
  L.ruleOrder = (sim, c, text) => {
    const P = String(text)
        .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
        .filter(x => x.trim())
        .slice(0, 4),
      hit = t => !/vendor|vendedor/i.test(t) && ASK.find(a => a[1].test(t));
    if (!P.some(hit)) return rule(sim, c, text);
    return P.flatMap(t => {
      const k = hit(t);
      return k ? [{ act: k[0], target: '' }] : rule(sim, c, t);
    });
  };
  const resolve = Sim.prototype.resolve;
  Sim.prototype.resolve = function (c, st) {
    if (!['sell', 'shop'].includes(st.act)) return resolve.call(this, c, st);
    const o = this.stall(),
      why = 'You asked for it';
    if (isChild(c)) return { error: `${c.name} is too young for that.` };
    if (!o) return { error: 'The market is closed.' };
    if (st.act === 'sell')
      return this.spare(c, 'food') + this.spare(c, 'wood') < 0.5
        ? { error: `${c.name} has nothing to sell.` }
        : { act: 'sell', obj: o.id, x: o.x, y: o.y, label: 'Sell at the market', why };
    const B = this.basket(c),
      M = this.mk;
    return Math.min(B.food.can, M.food.stock) + Math.min(B.wood.can, M.wood.stock) < 0.3
      ? {
          error:
            B.food.want + B.wood.want < 0.4
              ? 'The house has enough food and wood.'
              : M.food.stock + M.wood.stock < 0.5
                ? 'The stalls are empty.'
                : 'They cannot pay for anything.'
        }
      : { act: 'shop', obj: o.id, x: o.x, y: o.y, label: 'Go shopping', why };
  };
  L.checkEconomy = s => {
    const n = v => typeof v === 'number' && Number.isFinite(v),
      two = o => o && typeof o === 'object' && n(o.food) && n(o.wood) && o.food >= 0 && o.wood >= 0,
      M = s.mk;
    if (
      M &&
      !(
        Number.isInteger(M.purse) &&
        M.purse >= 0 &&
        n(M.pay) &&
        G.every(
          g =>
            M[g] &&
            ['p', 'stock', 'want', 'offer', 'sold', 'sf'].every(k => n(M[g][k])) &&
            ['yld', 'got'].every(k => M[g][k] == null || n(M[g][k])) &&
            M[g].p > 0 &&
            Array.isArray(M[g].hist) &&
            M[g].hist.every(n)
        )
      )
    ) {
      if (n(M.purse)) s.treasury += Math.max(0, Math.round(M.purse));
      delete s.mk;
    }
    for (const o of s.objs) if (o.pan && !two(o.pan)) delete o.pan;
    if (s.mk?.ask && !(typeof s.mk.ask === 'object' && Object.values(s.mk.ask).every(n))) delete s.mk.ask;
    for (const c of s.cits) {
      if (c.trades && !(typeof c.trades === 'object' && Object.values(c.trades).every(v => n(v) && v >= 0 && v <= 1.4)))
        delete c.trades;
      for (const f of ['sack', 'bag']) if (c[f] && !two(c[f])) delete c[f];
      for (const f of ['odd', 'earn', 'made', 'swap']) if (c[f] != null && !n(c[f])) delete c[f];
    }
  };
  Object.assign(L, { coin });
})(typeof window !== 'undefined' ? window : globalThis);
