/* LiveTown, travelling vendors. */
(root => {
  'use strict';
  const L = root.LG;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });
  const { MATS, DAY } = L;
  const VENDORS = ['Bastian', 'Marisol', 'Old Hendrik', 'Zahra', 'Tomé', 'Agnes', 'Ravi', 'Ludmila'];

  L.mixin(
    class {
      /* A travelling vendor comes when something runs short, sells it, and spends part of the money before leaving */
      callVendor(res) {
        const s = this.s,
          m = N / 2 - 1;
        if (s.vendor) return null;
        const low = res || [...MATS, 'food'].sort((a, b) => this.storeOf(a) - this.storeOf(b))[0],
          from = this.freeNear(1 * N + m),
          to = this.freeNear((m - 3) * N + m - 2),
          P = this.path(from, to);
        if (!P) return null;
        s.vendor = {
          name: this.one(VENDORS),
          look: this.rnd(),
          res: low,
          st: 'in',
          x: from % N,
          y: (from / N) | 0,
          px: from % N,
          py: (from / N) | 0,
          path: P,
          stock: 8,
          price: 4,
          money: 0,
          sold: 0,
          t: s.t
        };
        this.log('event', `${s.vendor.name}, a travelling vendor, arrives with ${low} to sell.`);
        s.stats.vendors = (s.stats.vendors || 0) + 1;
        return s.vendor;
      }
      stepVendor() {
        const s = this.s,
          V = s.vendor;
        if (!V) {
          if (s.t % DAY === 110 && s.t > DAY && !s.fest) {
            const low = [...MATS, 'food'].filter(r => this.storeOf(r) < 10);
            if (low.length ? this.rnd() < 0.6 : this.rnd() < 0.04)
              this.callVendor(low.length ? low.sort((a, b) => this.storeOf(a) - this.storeOf(b))[0] : null);
          }
          return;
        }
        V.px = V.x;
        V.py = V.y;
        if (V.path?.length) {
          const i = V.path[0],
            X = i % N,
            Y = (i / N) | 0,
            d = Math.hypot(X - V.x, Y - V.y),
            v = Math.min(d, 0.36);
          if (d < 0.02 || d <= v) {
            V.x = X;
            V.y = Y;
            V.path.shift();
          } else {
            V.x += ((X - V.x) / d) * v;
            V.y += ((Y - V.y) / d) * v;
          }
          if (V.path.length) return;
          if (V.st === 'out') {
            s.treasury += V.money;
            this.book('vendors', V.money);
            s.vendor = null;
            return;
          }
          V.st = 'sell';
          V.until = s.t + 72;
        }
        if (V.st === 'sell' && (V.stock < 1 || s.t > V.until || this.sky === 'storm')) {
          let buy = [...MATS, 'food'].filter(r => r !== V.res).sort((a, b) => this.storeOf(b) - this.storeOf(a))[0],
            mine = ['food', 'wood'].includes(buy) ? this.mk[buy] : null,
            n = Math.min(V.money, Math.max(0, Math.floor(((mine ? mine.stock : s.res[buy]) - (mine ? 30 : 40)) / 2)));
          if (n > 0) {
            if (mine) {
              mine.stock -= n;
              this.mk.purse += n;
            } else {
              s.res[buy] -= n;
              s.treasury += n;
              this.book('vendors', n);
            }
            V.money -= n;
          }
          this.log(
            'event',
            V.sold
              ? `${V.name} leaves after selling ${V.sold * 5} ${V.res}${n > 0 ? ` and buying ${n} ${buy}` : ''}.`
              : `${V.name} leaves. Nobody bought anything.`
          );
          s.treasury += V.money;
          this.book('vendors', V.money);
          V.money = 0;
          const from = Math.round(V.y) * N + Math.round(V.x),
            P = this.path(from, this.freeNear(1 * N + N / 2 - 1));
          V.st = 'out';
          V.path = P && P.length ? P : null;
          if (!V.path) s.vendor = null;
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
