/* LiveTown, falling in love. */
(root => {
  'use strict';
  const L = root.LG;
  const { DAY } = L;
  const first = c => c.name.split(' ')[0];

  L.mixin(
    class {
      /* Falling in love: sudden, one-sided at first, and only between adults who could be a couple */
      fall(c, k) {
        const s = this.s;
        c.crush = { id: k.id, t: s.t };
        this.attract(c, k, 26);
        this.relate(c, k, 10);
        this.feel(c, 'joyful', 30);
        this.remember(c, `I cannot stop thinking about ${k.name}.`, 5);
        if (this.muse) this.muse(c, 'thought', `I think I am in love with ${first(k)}.`);
        this.log('love', `${c.name} falls in love with ${k.name}${k.crush?.id === c.id ? ', who feels the same' : ''}.`, [
          c.id,
          k.id
        ]);
        s.stats.crushes = (s.stats.crushes || 0) + 1;
      }
      smitten(c) {
        const k = c.crush && this.c(c.crush.id);
        return k && this.s.t - c.crush.t < DAY * 8 ? k : null;
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
