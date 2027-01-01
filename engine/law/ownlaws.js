/* LiveTown, laws in the player's own words. Claude turns the words into a deed the town can do, see and forbid; this file checks and runs it.
   deed: { say: 'whistle', does: 'whistles a tune', did: 'whistled', covers: known acts it includes, tempt: 0 to 1, likes, hates: traits } */
import { isChild, cap } from '../core/tables.js';
import { ownDeed, ownAct } from './lawcard.js';
import { mixin } from '../core/sim.js';

const own = act => typeof act === 'string' && act.startsWith('own ');
mixin(
  class {
    /* What only a law in the player's own words has brought to people's minds: some feel like doing it, allowed or not */
    ownChoices(c, push, { ph }) {
      const s = this.s;
      if (c.baby || isChild(c) || ph === 'night' || ['beast', 'bird'].includes(c.body)) return;
      for (const l of [...s.laws, s.proposal]) {
        const d = l?.deed;
        if (!d || l.modal === 'must' || c.did[l.act] || !(d.tempt > 0)) continue;
        const f =
          20 +
          d.tempt * 24 +
          (d.likes.some(t => c.traits.includes(t)) ? 7 : 0) -
          (d.hates.some(t => c.traits.includes(t)) ? 14 : 0);
        if (this.rnd() < 0.25)
          push({
            act: 'do',
            duty: l.act,
            what: d.does,
            x: Math.round(c.x),
            y: Math.round(c.y),
            score: f,
            label: cap(d.say),
            why: 'They feel like it'
          });
      }
    }
    ownDone(c, act) {
      const l = [...this.s.laws, this.s.proposal].find(l => l?.deed && l.act === act && l.modal !== 'must');
      if (!l) return;
      this.log('event', `${c.name} ${l.deed.does}.`, [c.id]);
      this.tryLaw(c, act, l.deed.did);
    }
  }
);
export const checkOwnLaws = s => {
  const fix = l => {
    if (!l || (!own(l.act) && !l.deed)) return true;
    const d = ownDeed(l.deed);
    if (!d) return false;
    l.deed = d;
    l.act = ownAct(d);
    return true;
  };
  s.laws = s.laws.filter(fix);
  if (s.proposal && !fix(s.proposal)) s.proposal = null;
};
