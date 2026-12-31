/* LiveTown, rules: checking them, running them through what the themes declare, and five ready-made ones.
   A rule: { name, thing: id or null, when: trigger, if: [conditions], then: [effects], perDay, say }
     condition  { value: name, atLeast?, atMost? } or { aff: use }
     effect     { change: name, by, who: 'a' | 'b' }, { remember: text, who } or { do: name }, a behaviour a theme declares
   a is the person the moment is about, b somebody standing by. {a} and {b} in a text become their names. */
(root => {
  'use strict';
  const L = root.LG,
    { clamp, DAY, AFF, str, num, NOTHERE, isChild } = L;
  const MOST = 20,
    MORNING = 96; /* 08:00 */

  const declared = part => Object.assign({}, ...Object.values(L.MODULES).map(m => m[part] || {}));
  L.ruleVocab = () => ({ shares: declared('shares'), triggers: declared('triggers'), does: declared('does') });

  /* Unknown blocks are refused with a reason; amounts are held inside what the owning theme allows */
  L.checkRule = raw => {
    const { shares, triggers, does } = L.ruleVocab(),
      errors = [],
      no = e => (errors.push(e), null),
      text = (v, n) => {
        const t = str(v, n).replace(/[<>]/g, '');
        return NOTHERE.test(t) ? no('a text this world does not show') : t;
      },
      who = w => (w === 'b' ? 'b' : 'a'),
      list = v => (Array.isArray(v) ? v : []);
    if (!raw || typeof raw !== 'object') return { rule: null, errors: ['not a rule'] };
    if (!Object.hasOwn(triggers, raw.when)) no(`no such moment: ${raw.when}`);
    if (list(raw.if).length > 3 || list(raw.then).length > 3) no('at most 3 conditions and 3 effects');
    const when = list(raw.if).map(c => {
      if (c?.aff !== undefined) return Object.hasOwn(AFF, c.aff) ? { aff: c.aff } : no(`no such use: ${c.aff}`);
      if (!Object.hasOwn(shares, c?.value) || !shares[c.value].get) return no(`nothing to read called ${c?.value}`);
      const o = { value: c.value };
      for (const k of ['atLeast', 'atMost']) if (Number.isFinite(c[k])) o[k] = c[k];
      return o;
    });
    const then = list(raw.then).map(e => {
      if (e?.do !== undefined) return Object.hasOwn(does, e.do) ? { do: e.do } : no(`nothing called ${e.do} can be done`);
      if (e?.remember !== undefined) return { remember: text(e.remember, 100), who: who(e.who) };
      const S = Object.hasOwn(shares, e?.change) && shares[e.change];
      if (!S || !S.change) return no(`nothing to change called ${e?.change}`);
      return { change: e.change, by: num(e.by, -S.by, S.by, 0), who: who(e.who) };
    });
    if (!then.length) no('a rule needs an effect');
    const rule = {
      name: text(raw.name, 40) || no('a rule needs a name'),
      thing: Number.isInteger(raw.thing) ? raw.thing : null,
      when: raw.when,
      if: when,
      then,
      perDay: Math.round(num(raw.perDay, 1, 40, 3)),
      say: text(raw.say || '', 140),
      day: Number.isInteger(raw.day) ? raw.day : 0,
      n: num(raw.n, 0, 40, 0),
      total: num(raw.total, 0, 1e9, 0),
      met: list(raw.met).filter(Number.isInteger).slice(0, 40),
      ...(raw.starter ? { starter: 1 } : {})
    };
    return { rule: errors.length ? null : rule, errors };
  };
  /* A saved town may come from anybody: keep only spells and words of the right shape */
  const SPELLS = ['dance', 'smash', 'crown', 'truth', 'smitten'];
  L.checkSpells = s => {
    for (const c of s.cits) {
      if (c.spells && typeof c.spells === 'object') {
        for (const k of Object.keys(c.spells)) {
          const v = c.spells[k];
          if (!SPELLS.includes(k) || !v || Object.values(v).some(x => x !== null && !Number.isFinite(x))) delete c.spells[k];
        }
      } else delete c.spells;
      if (c.bubble && !(typeof c.bubble.text === 'string' && Number.isFinite(c.bubble.until))) delete c.bubble;
    }
  };
  L.checkRules = s => {
    if (s.rules === undefined) return;
    s.rules = (Array.isArray(s.rules) ? s.rules : [])
      .map(r => L.checkRule(r).rule)
      .filter(Boolean)
      .slice(0, MOST);
  };

  /* A rule in plain words, so that anybody can see what it does */
  L.ruleText = r => {
    const when = r.when === 'used' ? 'When somebody uses its thing' : 'In the morning',
      cond = r.if.map(c =>
        c.aff
          ? `to ${c.aff}`
          : c.atLeast !== undefined
            ? c.value === 'first day of a season'
              ? 'on the first day of a season'
              : `if ${c.value} is at least ${c.atLeast}`
            : `if ${c.value} is at most ${c.atMost}`
      ),
      then = r.then.map(e =>
        e.remember
          ? `${e.who === 'b' ? 'the other person remembers' : 'they remember'} it`
          : e.do
            ? L.ruleVocab().does[e.do].says
          : `${e.who === 'b' ? 'the other person’s ' : ''}${e.change} ${e.by > 0 ? '+' : '−'}${Math.abs(e.by)}`
      );
    return `${[when, ...cond].join(', ')}: ${then.join(', ')}.`;
  };
  /* The ready-made ones: each belongs to a thing, and what it sets going is declared by a theme */
  const made = (name, uses, parts, deed, perDay) => ({
    card: { name, uses, parts },
    rule: { name, when: 'used', then: [{ do: deed }], perDay }
  });
  L.STARTER_RULES = [
    made('Cursed drum', ['play'], [{ p: 'drum' }, { p: 'flag', x: 0.8 }], 'dance', 2),
    made('Crown stand', ['sit'], [{ p: 'chair' }, { p: 'flag', x: -0.8 }, { p: 'statue', x: 0.9 }], 'crown', 8),
    made('Truth well', ['play'], [{ p: 'basin' }, { p: 'pillar', x: 0.7 }, { p: 'rope', x: -0.7 }], 'reveal', 4),
    made('Potion table', ['play'], [{ p: 'table' }, { p: 'pot', y: 0.6 }, { p: 'awning', y: 1.4 }], 'enchant', 2)
  ];

  L.mixin(
    class {
      stepRules() {
        if (this.s.t % DAY !== MORNING || !this.s.rules?.length) return;
        for (const c of [...this.s.cits]) this.happened('morning', { a: c });
      }
      spell(c, name, what) {
        (c.spells || (c.spells = {}))[name] = what;
      }
      /* Words over somebody's head, for a while */
      bubble(c, text, ticks = 30) {
        c.bubble = { text, until: this.s.t + ticks };
      }
      /* A thing with a rule draws people who have not met it today, and nobody throws it away */
      ruled(o) {
        return !!this.s.rules?.some(r => r.thing === o.id);
      }
      curiosity(c, o) {
        const r = this.s.rules?.find(r => r.thing === o.id);
        return r && this.partaker(c) && !(r.day === this.day && (r.met.includes(c.id) || r.n >= r.perDay)) ? 14 : 0;
      }
      /* Somebody who can take part: a person old enough to talk */
      partaker(c) {
        return c && !c.baby && !['beast', 'bird'].includes(c.body);
      }
      /* Called by the theme in which the moment happens. Effects cause no further moments, so rules cannot loop. */
      happened(when, { a, thing = null, aff = null }) {
        const s = this.s;
        if (!s.rules?.length || !this.partaker(a)) return;
        const { shares, does } = L.ruleVocab();
        for (const r of s.rules) {
          if (r.when !== when || (r.thing != null && r.thing !== thing)) continue;
          if (r.day !== this.day) {
            r.day = this.day;
            r.n = 0;
            r.met = [];
          }
          if (r.n >= r.perDay || r.met.includes(a.id)) continue; // once a day for each person
          const pair =
              /\{b\}/.test(r.say) || r.then.some(e => e.who === 'b' || shares[e.change]?.pair) || r.if.some(c => shares[c.value]?.pair),
            b = pair
              ? s.cits
                  .filter(q => q !== a && this.partaker(q) && Math.hypot(q.x - a.x, q.y - a.y) <= 3)
                  .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]
              : null;
          if (pair && !b) continue;
          const holds = c => {
            if (c.aff) return c.aff === aff;
            const v = shares[c.value].get(this, a, b);
            return !(v < c.atLeast) && !(v > c.atMost);
          };
          if (!r.if.every(holds)) continue;
          const named = t => t.replaceAll('{a}', a.name.split(' ')[0]).replaceAll('{b}', b?.name.split(' ')[0] ?? '');
          const deeds = r.then.filter(e => e.do);
          if (deeds.length && !deeds.map(e => does[e.do].run(this, a, this.o(thing))).some(Boolean)) continue; // nothing came of it
          for (const e of r.then) {
            if (e.do) continue;
            const me = e.who === 'b' ? b : a,
              other = e.who === 'b' ? a : b;
            if (e.remember) this.remember(me, named(e.remember), 3);
            else shares[e.change].change(this, me, e.by * this.P.rules.strength, other);
          }
          if (r.say && (r.thing != null || r.when !== 'morning' || /\{a\}/.test(r.say) || r.n === 0)) {
            this.log('rule', named(r.say), b ? [a.id, b.id] : [a.id]);
            this.muse(a, 'rule', r.name);
          }
          r.n++;
          r.total++;
          r.met.push(a.id);
        }
      }
      /* Builds the things the ready-made rules belong to, and adds the rules */
      addStarterRules() {
        const s = this.s,
          rules = (s.rules = s.rules || []);
        if (rules.some(r => r.starter)) return 0;
        let added = 0;
        for (const { card, rule } of L.STARTER_RULES) {
          let thing = null;
          if (card) {
            let made = L.checkCard(card, s);
            if (made.errors.length) made = L.simplify(card, s);
            const spot = this.findSpot(made.card);
            if (!spot) continue;
            thing = this.place(made.card, spot, null, 'rules', true).id;
          }
          const r = L.checkRule({ ...rule, thing, starter: 1 }).rule;
          if (r && rules.length < MOST) {
            rules.push(r);
            added++;
          }
        }
        return added;
      }
      removeRules() {
        this.s.rules = [];
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
