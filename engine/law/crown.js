/* LiveTown, the crown: whoever wears it gives orders, and may have it snatched. Rules reach it through `does` in this theme's module.js. */
(root => {
  'use strict';
  const L = root.LG,
    { clamp, isChild } = L;
  const first = c => c.name.split(' ')[0];
  L.mixin(
    class {
      crownable(c) {
        return this.partaker(c) && !isChild(c);
      }
      takeCrown(a) {
        if (!this.crownable(a) || this.s.cits.some(c => c.spells?.crown)) return false;
        this.spell(a, 'crown', { next: this.s.t + 6, moved: this.s.t });
        this.bubble(a, 'I am in charge now!');
        this.log('rule', `${first(a)} puts on the crown.`, [a.id]);
        return true;
      }
      stepCrown() {
        const s = this.s,
          h = s.cits.find(c => c.spells?.crown);
        if (!h || s.t < h.spells.crown.next) return;
        h.spells.crown.next = s.t + 24;
        const near = d => s.cits.filter(c => c !== h && this.crownable(c) && c.act?.aff !== 'sleep' && Math.hypot(c.x - h.x, c.y - h.y) <= d);
        if (s.t - h.spells.crown.moved > 96) {
          const rivals = near(4).filter(c => (c.rel[h.id] || 0) < 5 || ['greedy', 'proud', 'jealous'].some(t => c.traits.includes(t)));
          if (rivals.length && this.rnd() < 0.5) {
            const thief = this.one(rivals);
            delete h.spells.crown;
            this.spell(thief, 'crown', { next: s.t + 12, moved: s.t });
            this.relate(h, thief, -20);
            this.bubble(thief, 'Mine now!');
            this.bubble(h, 'Give it back!');
            this.log('rule', `${first(thief)} snatches the crown off ${first(h)}’s head!`, [thief.id, h.id]);
            return;
          }
        }
        const some = near(10);
        if (!some.length) return;
        const q = this.one(some),
          name = first(q);
        if ((q.rel[h.id] || 0) < 0) {
          this.bubble(h, `${name}, bow to me!`);
          this.bubble(q, 'No!');
          this.relate(q, h, -6);
          this.log('rule', `${name} refuses to obey ${first(h)}.`, [q.id, h.id]);
          return;
        }
        const wish = this.ri(3);
        if (wish === 0) {
          this.bubble(h, `Dance for me, ${name}!`);
          this.spell(q, 'dance', { drum: null });
          this.log('rule', `${first(h)} orders ${name} to dance.`, [h.id, q.id]);
        } else if (wish === 1 && q.money >= 1) {
          this.bubble(h, `Pay your tribute, ${name}!`);
          q.money -= 1;
          h.money += 1;
          this.log('rule', `${name} hands ${first(h)} a coin as tribute.`, [q.id, h.id]);
        } else {
          this.bubble(h, `Come here, ${name}!`);
          this.start(q, { act: 'follow', to: h.id, x: Math.round(h.x), y: Math.round(h.y), label: `Obeying ${first(h)}`, why: 'The crown says so' }, true);
          this.log('rule', `${name} is summoned by ${first(h)}.`, [q.id, h.id]);
        }
        this.relate(q, h, -2); // nobody likes being ordered about for long
        q.needs.status = clamp(q.needs.status - 4);
        h.needs.status = clamp(h.needs.status + 6);
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
