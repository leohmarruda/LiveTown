/* LiveTown, inventions by citizens, and the trial of new things. */
import { isChild, DAY, NEEDS, N } from '../core/tables.js';
import { ruleInvention } from '../core/ideas.js';
import { checkCard, simplify } from '../core/cards.js';
import { mixin } from '../core/sim.js';


mixin(
  class {
    inspire() {
      // citizens have ideas on their own; built from rules unless Claude ideas are left (s.aiIdeas)
      const s = this.s,
        live = s.objs.filter(o => o.source !== 'founding');
      if (live.length > 13 || live.some(o => o.status === 'site')) return;
      const who = () =>
        s.cits
          .filter(c => !isChild(c))
          .sort(
            (a, b) =>
              b.traits.includes('curious') * 30 +
              b.needs.food * 0.2 -
              b.needs.meaning * 0.5 -
              (a.traits.includes('curious') * 30 + a.needs.food * 0.2 - a.needs.meaning * 0.5)
          )[this.ri(4)];
      if (s.aiIdeas > 0) {
        if (s.t % 40 === 0 && !s.want) s.want = who().id;
        return;
      }
      if (s.t % DAY !== 130 || this.rnd() < 1 - this.P.town.ideas) return;
      const c = who();
      this.buildByRules('', c);
    }
    /* Ideas an AI may still write for this town, when its people want one */
    allowAiIdeas(n) {
      this.s.aiIdeas = n;
    }
    stopAiIdeas() {
      this.s.aiIdeas = 0;
      this.s.want = null;
    }
    /* Who is waiting for an idea, if one is still allowed. The wish is used up either way. */
    takeIdeaRequest() {
      const s = this.s,
        c = this.c(s.want);
      s.want = null;
      if (!c || !(s.aiIdeas > 0)) return null;
      s.aiIdeas--;
      return c;
    }
    buildByRules(text, c) {
      const s = this.s,
        raw = ruleInvention(this, text);
      let r = checkCard(raw, s),
        sp = this.findSpot(r.card),
        tr = sp && !r.errors.length && this.trial(r.card, sp);
      s.stats.attempts++;
      if (!tr || !tr.ok) {
        r = simplify(raw, s);
        sp = this.findSpot(r.card);
        s.stats.simplified++;
      } else s.stats.first++;
      if (!sp) {
        s.stats.failed++;
        return null;
      }
      s.stats.byRules++;
      const o = this.place(r.card, sp, c, 'rules');
      o.trial = tr || null;
      this.log('invent', `${c.name} has an idea: ${o.card.name}.`, [c.id]);
      return o;
    }
    /* Glitch test: a test citizen uses the object in a copy of the city. */
    trial(card, spot) {
      const k = this.clone(),
        s = k.s,
        o = k.place(card, spot, null, 'trial', true),
        out = [];
      s.laws = [];
      s.proposal = null;
      const c = s.cits
        .slice()
        .sort((a, b) => Math.abs(a.x - o.x) + Math.abs(a.y - o.y) - Math.abs(b.x - o.x) - Math.abs(b.y - o.y))[0];
      const h = Math.round(c.y) * N + Math.round(c.x);
      if (!k.walk(h)) {
        const f = k.freeNear(h);
        c.x = f % N;
        c.y = (f / N) | 0;
      }
      for (const a of card.aff) {
        for (const n of NEEDS) c.needs[n] = 40;
        c.money = 50;
        s.res.food = 20;
        k.larder(c).food = 20;
        c.hold = 0;
        c.confined = 0;
        const b = { ...c.needs };
        if (!k.start(c, { act: a, obj: o.id, x: o.x, y: o.y, price: card.price, label: a, why: '' }))
          return { ok: false, error: `The test citizen could not reach it to ${a}.` };
        let g = 0;
        while (c.act && g++ < 500) k.tick(c, false);
        const gained = NEEDS.filter(n => c.needs[n] - b[n] > 2).map(n => [n, Math.round(c.needs[n] - b[n])]);
        if (c.act) return { ok: false, error: `The test citizen got stuck trying to ${a}.` };
        if (!gained.length && a !== 'work') return { ok: false, error: `Using it to ${a} changed nothing.` };
        out.push({ a, gained, ticks: g });
      }
      return { ok: true, who: c.name, uses: out };
    }
  }
);
