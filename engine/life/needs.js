/* LiveTown, needs, their order, and the hours of the day. */
(root => {
  'use strict';
  const L = root.LG;
  const { LEVELS, rise, isChild, OFFER } = L;

  L.mixin(
    class {
      /* Maslow */
      level(c, l) {
        const v = Math.min(...LEVELS[l].needs.map(n => c.needs[n]));
        return l === 1 && c.health < 50 ? Math.min(v, c.health) : v;
      }
      gate(c, l) {
        let g = 1;
        for (let i = 0; i < l; i++) g = Math.min(g, 0.2 + 0.8 * rise(10, 42, this.level(c, i)));
        return g;
      } // the weakest lower level sets how much a higher one matters
      focus(c) {
        for (let l = 0; l < 4; l++) if (this.level(c, l) < 36) return l;
        return 4;
      }
      /* Daily rhythm: each person has their own clock */
      clock(c) {
        const off =
          (((c.look * 53) % 1) - 0.5) * 1.6 +
          (c.traits.includes('lazy') ? 0.9 : 0) -
          (c.job === 'cook' || c.job === 'fisher' ? 0.7 : 0);
        return isChild(c) ? { wake: 7 + off * 0.4, bed: 20.3 + off * 0.4 } : { wake: 6.5 + off, bed: 22 + off };
      }
      awake(c, h = this.hour) {
        const k = this.clock(c);
        return h >= k.wake && h < k.bed;
      }
      phase(c) {
        const h = this.hour,
          k = this.clock(c);
        const H = this.o(c.home),
          trip = H ? (Math.abs(H.x - c.x) + Math.abs(H.y - c.y)) * 0.15 : 0;
        if (h < k.wake || h + trip >= k.bed) return 'night';
        /* set off in time to reach bed */ if (h < k.wake + 1.6) return 'morning';
        if (h >= 12 && h < 13.8) return 'lunch';
        if (h < 17.2) return 'work';
        if (h >= 18.4 && h < 20.6) return 'supper';
        return 'evening';
      }
      routine(c, o, ph) {
        const a = o.act;
        if (a === 'night') return 36;
        if (['douse', 'shelter', 'heal'].includes(a)) return 0;
        if (ph === 'night') return a === 'sleep' ? 44 : -16;
        if (a === 'sleep') return c.needs.rest < 14 ? 6 : -22;
        if (a === 'eat')
          return ['morning', 'lunch', 'supper'].includes(ph) ? (c.needs.food < 80 ? 19 : -4) : c.needs.food < 25 ? 8 : -9;
        if (a === 'work') return ph === 'work' ? 10 : ph === 'evening' ? -9 : -6;
        if (a === 'wash') return ph === 'morning' ? 7 : -2;
        if (a === 'fight') return 12;
        if (['kill', 'hijack', 'arm', 'marry'].includes(a)) return a === 'kill' ? 15 : 18;
        if (a === 'steal' || a === 'court') return 9;
        if (a === 'pet') return ph === 'evening' ? 12 : 5;
        if (o.to && OFFER[a]) return ph === 'evening' ? 13 : 5;
        if (a === 'teach' && isChild(c)) return ph === 'work' ? 9 : 0;
        if (
          [
            'chat',
            'gather',
            'play',
            'perform',
            'celebrate',
            'drink',
            'swim',
            'skate',
            'joke',
            'games',
            'kiss',
            'court',
            'gift',
            'pet',
            'wager',
            'marry',
            'host'
          ].includes(a)
        )
          return ph === 'evening' ? 8 : ph === 'supper' || ph === 'lunch' ? 3 : -1;
        return 0;
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
