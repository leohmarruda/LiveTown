/* LiveTown, what laws forbid, how votes are counted, and penalties. */
(root => {
  'use strict';
  const L = root.LG;
  const { DUTY, cap, lawSay } = L;

  const { clamp, DAY, AFF, LAWACTS, PENS, isChild, lawText } = L;
  let N = L.N,
    H = L.N / 2 - 0.5;
  L.sizers.push(n => {
    N = n;
    H = n / 2 - 0.5;
  });

  L.mixin(
    class {
      /* laws */
      stepLaw() {
        const p = this.s.proposal;
        if (p && this.s.t >= p.vote) this.meeting();
      }
      applies(l, c, x = c.x, y = c.y) {
        if (l.act === 'festival') return false; // the whole town answers for this one, on one day of the year
        const w = l.who;
        if (!(w === 'everyone' || w === c.job || c.traits.includes(w) || w === this.s.card.groups[c.group]?.toLowerCase()))
          return false;
        if (l.cond === 'at night') return this.night;
        if (l.cond === 'by day') return !this.night;
        if (l.cond === 'in the square') return Math.abs(x - H) < 4 && Math.abs(y - H) < 4;
        if (l.cond === 'near water') {
          for (let b = -2; b <= 2; b++)
            for (let a = -2; a <= 2; a++) if (this.s.tiles[(Math.round(y) + b) * N + Math.round(x) + a] === 2) return true;
          return false;
        }
        return true;
      }
      illegal(c, act, x, y) {
        if (
          this.s.laws.some(l => l.modal === 'may' && (l.act === act || l.deed?.covers.includes(act)) && this.applies(l, c, x, y))
        )
          return null;
        return (
          this.s.laws.find(
            l =>
              l.modal === 'must not' &&
              l.written !== false &&
              (l.act === act || l.deed?.covers.includes(act)) &&
              this.applies(l, c, x, y)
          ) || null
        );
      }
      witness(c) {
        const o = this.s.objs.find(o => o.card.props.includes('private') && o.id === c.act?.obj);
        if (o) return null;
        return this.s.cits.find(
          k => k !== c && Math.abs(k.x - c.x) + Math.abs(k.y - c.y) < 5 && !(k.act?.aff === 'sleep') && k.partner !== c.id
        );
      }
      punish(c, l, why, harmed) {
        const s = this.s;
        l.broken++;
        s.stats.crimes++;
        if (l.act === 'arm') c.weapon = null; // confiscated

        if (l.pen === 'pay a fine') {
          this.payFine(c, l, why, harmed);
        } else if (l.pen === 'be shamed') {
          c.needs.status = clamp(c.needs.status - 30);
          this.log('law', `${c.name} ${why} and was shamed in public.`, [c.id]);
          this.remember(c, `They shamed me because I ${why}.`, 4);
        } else if (l.pen === 'be banished') {
          if (s.cits.length > 3) {
            this.log('law', `${c.name} ${why} and is banished.`, [c.id]);
            c.gone = 1;
          }
        } else {
          c.confined = s.t + DAY;
          this.log('law', `${c.name} ${why} and must stay home for a day.`, [c.id]);
          this.remember(c, `I am shut in at home because I ${why}.`, 4);
        }
      }

      vote() {
        const s = this.s,
          l = s.proposal;
        s.proposal = null;
        const yes = [],
          no = [],
          by = this.c(l.by);
        for (const c of s.cits) {
          if (isChild(c) || (l.here && !l.here.includes(c.id))) continue;
          let v = this.rnd() * 2 - 1 + (by ? (c.id === by.id ? 5 : (c.rel[by.id] || 0) / 40) : 0.2);
          const hit =
            l.who === 'everyone' ||
            l.who === c.job ||
            c.traits.includes(l.who) ||
            l.who === s.card.groups[c.group]?.toLowerCase();
          const cost = (c.tally[l.act] || 0) / 6;
          let k = 0;
          if (l.modal === 'must not') k = (hit ? -Math.min(2.2, cost) : 0.5) + (c.grief[l.act] || 0) * 0.9;
          else if (l.modal === 'must')
            k = hit ? (AFF[l.act] ? (c.traits.includes('lazy') ? -1.2 : cost > 0.6 ? 0.8 : -0.5) : -0.3) : 0.7;
          else k = hit ? 0.6 : -0.2;
          if (['steal', 'lie'].includes(l.act) && l.modal === 'must not')
            k += c.traits.includes('sly') ? -1.5 : c.traits.includes('honest') ? 1.6 : 0.5;
          if (l.deed)
            k +=
              (l.deed.likes.some(x => c.traits.includes(x)) ? 0.9 : 0) * (l.modal === 'must not' ? -1 : 1) +
              (l.deed.hates.some(x => c.traits.includes(x)) ? 0.9 : 0) * (l.modal === 'must not' ? 1 : -1);
          if (c.traits.includes('stubborn')) k -= 0.4;
          v += l.repeal ? -k : k;
          (v > 0 ? yes : no).push(c.id);
        }
        const pass = yes.length > no.length;
        const text = lawText(l, s.card);
        if (pass) {
          if (l.repeal) s.laws = s.laws.filter(x => x.id !== l.repeal);
          else
            s.laws.push({
              who: l.who,
              modal: l.modal,
              act: l.act,
              cond: l.cond,
              pen: l.pen,
              fine: l.fine,
              ...(l.deed ? { deed: l.deed } : {}),
              id: s.nid++,
              by: l.by,
              day: this.day,
              broken: 0,
              yes: yes.length,
              no: no.length
            });
          if (by) by.needs.status = clamp(by.needs.status + 25);
        } else if (!l.repeal) for (const c of s.cits) c.grief[l.act] = 0;
        s.lastVote = { text, repeal: !!l.repeal, yes, no, pass, t: s.t };
        this.log(
          'law',
          `The town votes ${yes.length} to ${no.length} ${pass ? (l.repeal ? 'to repeal' : 'for') : 'against'}${pass && l.repeal ? '' : l.repeal ? ' repealing' : ''}: “${text}.”`,
          by ? [by.id] : []
        );
      }
      politics() {
        const s = this.s;
        if (s.proposal || s.laws.length > 8 || this.rnd() < 0.35) return;
        let best = null,
          bv = 1.1;
        for (const c of s.cits)
          for (const g in c.grief)
            if (LAWACTS.includes(g) && c.grief[g] > bv && !s.laws.some(l => l.act === g && l.modal === 'must not')) {
              bv = c.grief[g];
              best = [c, g];
            }
        if (best)
          return this.propose(
            {
              who: 'everyone',
              modal: 'must not',
              act: best[1],
              cond: AFF[best[1]] ? 'at night' : 'at any time',
              pen: best[1] === 'kill' ? 'be banished' : this.one(PENS.slice(0, 3)),
              fine: 5
            },
            best[0]
          );
        const hated = s.laws.find(l => l.broken > 7 && l.modal === 'must not');
        if (hated && this.rnd() < 0.5) {
          const c = s.cits.find(c => (c.tally[hated.act] || 0) > 3);
          if (c) {
            hated.broken = 0;
            return this.propose({ ...hated, repeal: hated.id }, c);
          }
        }
        const p = s.cits.find(c => c.traits.includes('pious') && c.needs.meaning < 60);
        if (p && !s.laws.some(l => l.act === 'worship') && this.rnd() < 0.3)
          this.propose({ who: 'everyone', modal: 'must', act: 'worship', cond: 'at any time', pen: 'be shamed', fine: 4 }, p);
      }
    }
  );
  L.mixin(
    class {
      /* What a law asks for every day */
      dutyChoices(c, push, X) {
        const s = this.s;
        const { ph, trait } = X;
        for (const l of s.laws)
          if (
            l.modal === 'must' &&
            (DUTY[l.act] || l.deed) &&
            !c.did[l.act] &&
            ph !== 'night' &&
            this.applies({ ...l, cond: 'at any time' }, c)
          )
            push({
              act: 'do',
              duty: l.act,
              what: DUTY[l.act] || l.deed.does,
              x: Math.round(c.x),
              y: Math.round(c.y),
              score: 26 + Math.max(0, this.hour - 13) * 4 - (trait('lazy') || trait('stubborn') ? 24 : 0),
              label: cap(lawSay(l).replace('their', 'your')),
              why: 'The law asks for it every day'
            });
      }
      /* Collecting names for a law */
      petitioned(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const l = ['steal', 'fight', 'lie', 'argue', 'arm']
            .map(x => ({ who: 'everyone', modal: 'must not', act: x, cond: 'at any time', pen: 'pay a fine', fine: 6 }))
            .filter(l => !s.laws.some(q => q.act === l.act && q.modal === 'must not')),
          G = Object.entries(c.grief).sort((x, y) => y[1] - x[1])[0]?.[0],
          r = l.length ? this.propose(l.find(q => q.act === G) || l[0], c) : { ok: true };
        if (!r.ok) c.goal && (c.goal.n = Math.max(-1, c.goal.n - 1));
        add('status', 8);
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
