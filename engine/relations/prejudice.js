/* LiveTown, prejudice between the groups, and blaming others. */
(root => {
  'use strict';
  const L = root.LG;
  const { clamp, isChild } = L;
  const person = c => !['beast', 'bird'].includes(c.body);
  const hash = (c, k) => Math.abs((c.look * 991 * k) % 1);
  const T = (c, x) => c.traits.includes(x);

  L.mixin(
    class {
      /* Prejudice: a feeling about a whole group. Good contact wears it down, harm feeds it, children take it from their parents. */
      biasTo(c, g) {
        if (g === c.group || !person(c)) return 0;
        const B = c.bias || (c.bias = {});
        if (B[g] == null) {
          const par = (c.parents || []).map(i => this.c(i)).filter(p => p && p.group !== g);
          B[g] = Math.round(
            par.length
              ? (par.reduce((a, p) => a + this.biasTo(p, g), 0) / par.length) * 0.7
              : clamp(
                  this.s.card.hostility * (0.2 + hash(c, 3) * 0.6) * this.P.relations.prejudice +
                    (T(c, 'stubborn') ? 12 : 0) +
                    (T(c, 'proud') ? 6 : 0) +
                    (T(c, 'loyal') ? 5 : 0) -
                    (T(c, 'kind') ? 20 : 0) -
                    (T(c, 'curious') ? 12 : 0) -
                    (T(c, 'sociable') ? 6 : 0)
                )
          );
        }
        return B[g];
      }
      shiftBias(c, g, v) {
        if (g === c.group) return;
        const b = this.biasTo(c, g),
          n = (c.bias[g] = clamp(b + v * (v > 0 && T(c, 'kind') ? 0.5 : 1)));
        if (b >= 30 && n < 30 && !c.baby) {
          this.remember(c, `I was wrong about the ${this.s.card.groups[g]}s.`, 6);
          if (this.muse)
            this.muse(c, 'reflection', `I used to think badly of all the ${this.s.card.groups[g]}s. I no longer do.`);
          this.log('love', `${c.name} no longer thinks badly of the ${this.s.card.groups[g]}s.`, [c.id]);
        }
      }
      /* Blame: when something goes wrong, someone has to be at fault, whether or not they are */
      woe(what, x) {
        const s = this.s;
        s.woe = (s.woe || []).filter(w => s.t - w.t < 96).slice(-3);
        if (!s.woe.some(w => w.what === what)) s.woe.push({ id: s.nid++, what, t: s.t, n: 0, by: x ?? null });
      }
      scapegoat(c, w) {
        let b = null,
          bv = 32;
        for (const k of this.s.cits) {
          if (
            k === c ||
            isChild(k) ||
            !person(k) ||
            (k.home === c.home && k.group === c.group) ||
            ['partner', 'child', 'parent', 'sibling', 'friend'].includes(this.tie(c, k))
          )
            continue;
          const v =
            this.biasTo(c, k.group) * 0.6 -
            (c.rel[k.id] || 0) * 0.4 -
            this.trust(c, k) * 0.15 +
            (this.repute ? Math.max(0, 40 - this.repute(k)) * 0.2 : 0) +
            (w.goat === k.id ? 26 : 0) +
            ((k.look * 613 + w.id) % 1) * 8;
          if (v > bv) {
            bv = v;
            b = k;
          }
        }
        return b;
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
