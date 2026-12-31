/* LiveTown, the cursed drum: whoever hears it drops what they are doing and dances. Rules reach it through `does` in this theme's module.js. */
(root => {
  'use strict';
  const L = root.LG;
  L.mixin(
    class {
      drumDance(a, o) {
        const at = o || a,
          heard = this.s.cits.filter(
            c => this.partaker(c) && !c.carry && c.act?.aff !== 'sleep' && !c.spells?.dance && Math.hypot(c.x - at.x, c.y - at.y) <= 9
          );
        if (heard.length < 2) return false;
        // they start on the next step, so that whoever struck the drum has finished doing so
        for (const c of heard) this.spell(c, 'dance', { drum: o?.id ?? null });
        this.log('rule', `${a.name.split(' ')[0]} strikes the cursed drum, and ${heard.length} people cannot help dancing.`, heard.map(c => c.id));
        return true;
      }
      stepDrum() {
        const s = this.s;
        for (const c of s.cits) {
          const d = c.spells?.dance,
            vow = c.spells?.smash;
          if (d) {
            delete c.spells.dance;
            const was = c.act?.act;
            c.hold = 0;
            this.start(c, { act: 'dance', x: Math.round(c.x), y: Math.round(c.y), label: 'Dancing to the drum', why: 'They cannot help it' }, true);
            if (c.act?.act !== 'dance') continue;
            c.act.left = 40;
            this.feel(c, 'joyful', 15);
            this.bubble(c, '♪ I cannot stop! ♪', 40);
            if (was === 'enforce') this.log('rule', `${c.name.split(' ')[0]} stops in the middle of an arrest to dance.`, [c.id]);
            if (d.drum != null && this.guards().includes(c) && this.rnd() < 0.35) this.spell(c, 'smash', { drum: d.drum, at: s.t + 42 });
          }
          if (vow && s.t >= vow.at) {
            delete c.spells.smash;
            const o = this.o(vow.drum);
            if (!o || o.status !== 'open') continue;
            this.start(c, { act: 'discard', obj: o.id, x: o.x, y: o.y, label: `Take ${o.card.name} apart`, why: 'That drum again' }, true);
            this.bubble(c, 'That drum has to go!');
            this.log('rule', `${c.name.split(' ')[0]}, red-faced, marches off to take the drum apart.`, [c.id]);
          }
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
