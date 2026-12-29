/* LiveTown, laws in the player's own words. Claude turns the words into a deed the town can do, see and forbid; this file checks and runs it.
   deed: { say: 'whistle', does: 'whistles a tune', did: 'whistled', covers: known acts it includes, tempt: 0 to 1, likes, hates: traits } */
(root => {
  'use strict';
  const L = root.LG,
    { str, num, isChild, cap, LAWACTS, TRAITS, NOTHERE } = L,
    own = act => typeof act === 'string' && act.startsWith('own ');
  L.ownDeed = raw => {
    if (!raw || typeof raw !== 'object') return null;
    const line = (v, n) =>
        str(v, n)
          .replace(/[<>“”"]/g, '')
          .replace(/[.!]+$/, ''),
      d = { say: line(raw.say, 60), does: line(raw.does, 80), did: line(raw.did, 80) };
    if (!d.say || !d.does || !d.did || NOTHERE.test(`${d.say} ${d.does} ${d.did}`)) return null;
    const some = (a, of, n) => [...new Set((Array.isArray(a) ? a : []).filter(x => of.includes(x)))].slice(0, n);
    d.covers = some(raw.covers, LAWACTS, 6).filter(a => a !== 'festival');
    d.tempt = Math.round(num(raw.tempt, 0, 1, 0.3) * 100) / 100;
    d.likes = some(raw.likes, Object.keys(TRAITS), 4);
    d.hates = some(raw.hates, Object.keys(TRAITS), 4).filter(t => !d.likes.includes(t));
    return d;
  };
  L.ownAct = d => 'own ' + d.say.toLowerCase();
  L.mixin(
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
  L.checkOwnLaws = s => {
    const fix = l => {
      if (!l || (!own(l.act) && !l.deed)) return true;
      const d = L.ownDeed(l.deed);
      if (!d) return false;
      l.deed = d;
      l.act = L.ownAct(d);
      return true;
    };
    s.laws = s.laws.filter(fix);
    if (s.proposal && !fix(s.proposal)) s.proposal = null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
