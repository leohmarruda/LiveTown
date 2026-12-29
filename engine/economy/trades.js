/* LiveTown, what work pays, and changing trade. */
(root => {
  'use strict';
  const L = root.LG;
  const { isChild, DAY } = L;
  const G = ['food', 'wood'];
  const YIELD = { food: 8.2, wood: 6.6 };
  const person = c => !['beast', 'bird', 'spirit', 'robot'].includes(c.body);
  const r1 = v => Math.round(v * 100) / 100;

  L.mixin(
    class {
      pays(g) {
        const M = this.mk;
        return G.includes(g)
          ? M[g].p *
              (1 - this.P.economy.cut) *
              (M[g].yld ?? YIELD[g]) *
              M[g].sf *
              (g === 'food' && this.mod('drought') ? 0.45 : 1)
          : 2 * this.P.economy.wage * M.pay;
      } // coins a day in this line of work
      changeTrades() {
        const s = this.s,
          A = s.cits.filter(
            c => !isChild(c) && !c.baby && !c.retired && person(c) && (this.age(c) ?? 30) < 62 && !(c.sick?.v > 40)
          ),
          few = Math.max(1, Math.ceil(A.length / 12));
        let n = 0;
        const kind = c => (L.JOBS[c.job] === 'food' ? 'food' : L.JOBS[c.job] === 'wood' ? 'wood' : 'other'),
          count = k => A.filter(c => kind(c) === k).length;
        for (const c of A.sort(() => this.rnd() - 0.5)) {
          if (n >= few) break;
          const now = kind(c);
          if ((c.swap || -9999) > s.t - DAY * 5) continue;
          if (
            now === 'other' &&
            (L.medic(c) || c.id === s.clerk || c.id === s.warden || ['guard', 'priest', 'teacher'].includes(c.job)) &&
            this.pays(now) > 4
          )
            continue;
          const best = ['food', 'wood', 'other']
            .filter(k => k !== now && !(count(now) <= 1 && now !== 'other'))
            .sort((a, b) => this.pays(b) - this.pays(a))[0];
          if (!best) continue;
          const hold =
              this.P.economy.loyalty +
              ((this.age(c) ?? 30) > 45 ? 0.25 : 0) +
              (c.traits.includes('stubborn') ? 0.35 : 0) +
              (c.traits.includes('proud') ? 0.2 : 0) +
              (c.traits.includes('loyal') ? 0.1 : 0) +
              ((c.skill ?? 1) - 1) * 0.8 -
              (c.traits.includes('greedy') ? 0.2 : 0) -
              (c.traits.includes('curious') ? 0.1 : 0) +
              (c.job === 'musician' ? 0.3 : 0),
            gain = this.pays(best) / Math.max(1, this.pays(now));
          if (gain < hold || this.rnd() > 0.28 * Math.min(2, gain - hold + 0.8)) continue;
          const water = s.tiles.includes(2),
            job =
              best === 'food'
                ? water && this.rnd() < 0.7
                  ? 'fisher'
                  : 'farmer'
                : best === 'wood'
                  ? 'woodcutter'
                  : ['mason', 'weaver', 'smith', 'miner'].sort((a, b) => s.res[L.JOBS[a]] - s.res[L.JOBS[b]])[0],
            old = c.job;
          c.job = job;
          c.swap = s.t;
          this.newTrade(c, old);
          n++;
          s.stats.swaps = (s.stats.swaps || 0) + 1;
          this.remember(c, `I gave up being a ${old} and became a ${job}. It pays better.`, 5);
          this.log('event', `${c.name} gives up being a ${old} and becomes a ${job}: it pays better now.`, [c.id]);
        }
      }
      newTrade(c, old) {
        const K = c.trades || (c.trades = {});
        K[old] = r1(c.skill ?? 1);
        c.skill = Math.max(0.65, (K[c.job] || 0) * 0.95);
      } // a new trade starts clumsily, an old one comes back
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
