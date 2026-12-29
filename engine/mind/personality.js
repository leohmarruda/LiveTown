/* LiveTown, inner life: personality, stress, resilience, trauma, illness of the mind, thoughts, ideas and reflections.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, isChild, clamp } = L,
    first = c => c.name.split(' ')[0],
    low = t => t[0].toLowerCase() + t.slice(1),
    me = t => (/^(I |I’|My |They |Nobody |Someone |Some |Today)/.test(t) ? low(t).replace(/^i( |’)/, 'I$1') : t),
    person = c => !c.baby && (!c.body || ['person', 'spirit', 'robot'].includes(c.body));
  const FIVE = {
    open: ['Openness', 'curious and imaginative', 'practical, likes what is familiar'],
    disc: ['Discipline', 'organised, keeps promises', 'easygoing, improvises'],
    extra: ['Sociability', 'full of energy around people', 'happiest in small company'],
    agree: ['Warmth', 'trusting and helpful', 'competitive and blunt'],
    neuro: ['Sensitivity', 'feels stress strongly', 'hard to rattle']
  };
  const SHIFT = {
    curious: { open: 22 },
    stubborn: { open: -18, agree: -8 },
    pious: { open: -6, disc: 10 },
    lazy: { disc: -24 },
    honest: { disc: 10, agree: 6 },
    loyal: { disc: 8, agree: 10 },
    sly: { agree: -18, disc: -6 },
    sociable: { extra: 24 },
    timid: { extra: -18, neuro: 18 },
    kind: { agree: 24 },
    greedy: { agree: -14 },
    proud: { agree: -10 },
    jealous: { neuro: 14, agree: -6 },
    'hot-tempered': { neuro: 18, agree: -12 },
    brave: { neuro: -20, extra: 6 }
  };
  const ILL = {
    depression: {
      name: 'Depression',
      say: 'Everything feels heavy and far away.',
      does: 'They withdraw, sleep more and struggle to work.'
    },
    anxiety: {
      name: 'Anxiety',
      say: 'Something bad is about to happen. I can feel it.',
      does: 'They worry, and keep close to home.'
    },
    ptsd: {
      name: 'Post-traumatic stress',
      say: 'It happened long ago, and it happens again every night.',
      does: 'What happened comes back, above all near the place where it happened.'
    },
    burnout: {
      name: 'Burnout',
      say: 'I have nothing left to give.',
      does: 'They cannot face work until they have truly rested.'
    },
    insomnia: { name: 'Insomnia', say: 'I lie awake and count the hours.', does: 'They sleep badly and are tired all day.' }
  };
  const HURT = {
    attacked: [0.75, 'being attacked'],
    bereaved: [0.9, 'the killing of someone they loved'],
    cheated: [0.35, 'being betrayed'],
    robbed: [0.25, 'being robbed'],
    scared: [0.18, 'the sound of gunshots'],
    blaze: [0.5, 'the fire'],
    storm: [0.42, 'the storm'],
    terror: [0.55, 'seeing the violence'],
    lost: [0.4, 'a death']
  };
  // ideas that spread to everyone who does that work: each makes the whole trade a little better
  const KNOW = {
    fisher: ['nets with a finer weave', 'fishing where the birds gather', 'smoking fish so that it keeps'],
    farmer: ['planting in raised beds', 'saving the best seeds', 'resting a field every third season'],
    cook: ['bread that keeps for a week', 'soup from what others throw away'],
    woodcutter: ['sharpening the axe every morning', 'planting a tree for each one felled'],
    carpenter: ['joints that need no nails', 'cutting along the grain'],
    mason: ['splitting stone with wet wedges', 'a better mortar'],
    miner: ['following the darker veins', 'props that do not slip'],
    smith: ['a hotter forge', 'melting old tools down again'],
    weaver: ['a wider loom', 'dyeing the thread before weaving']
  };
  const pickBy = (sim, o) => {
    let t = Object.values(o).reduce((a, b) => a + b, 0) * sim.rnd();
    for (const k in o) if ((t -= o[k]) <= 0) return k;
    return Object.keys(o)[0];
  };
  Object.assign(Sim.prototype, {
    pers(c) {
      // five traits from 0 to 100. Children take after their parents, with a mind of their own
      if (c.pers) return c.pers;
      const P = {},
        par = (c.parents || []).map(i => this.c(i)).filter(q => q?.pers);
      let i = 0;
      for (const k in FIVE) {
        const h = (c.look * (1237 + 311 * ++i)) % 1,
          own = 50 + (h - 0.5) * 62;
        P[k] = par.length ? (par.reduce((a, q) => a + q.pers[k], 0) / par.length) * 0.5 + own * 0.5 : own;
        for (const t of c.traits) P[k] += SHIFT[t]?.[k] || 0;
        P[k] = Math.round(clamp(P[k]));
      }
      return (c.pers = P);
    },
    friends(c) {
      return this.s.cits.filter(k => k !== c && !k.baby && (c.rel[k.id] || 0) > 40 && this.trust(c, k) > 10).length;
    },
    resilience(c) {
      const P = this.pers(c);
      return Math.round(
        clamp(
          34 +
            (100 - P.neuro) * 0.28 +
            P.disc * 0.08 +
            Math.min(5, this.friends(c)) * 4 +
            (c.grit || 0) +
            (c.needs.meaning > 60 ? 5 : 0) -
            (c.trauma || []).reduce((a, q) => a + q.v, 0) * 9
        )
      );
    },
    wound(c, k, w, more) {
      // a bad event may leave a mark that lasts; how deep depends on resilience
      const H = HURT[k];
      if (!H || !person(c)) return;
      const tie = k === 'lost' && c.loss?.length ? c.loss[c.loss.length - 1].tie : '',
        v =
          H[0] *
          (1.35 - this.resilience(c) / 100) *
          (tie === 'child' ? 2 : tie === 'partner' ? 1.4 : tie === 'friend' || tie === 'kin' ? 0.4 : 1) *
          (0.7 + this.rnd() * 0.6);
      c.stress = clamp((c.stress ?? 20) + H[0] * 38);
      if (v < 0.28) return;
      const T = c.trauma || (c.trauma = []),
        what =
          k === 'lost' ? `the death of ${more?.name || 'someone close'}` : H[1] + (w && k !== 'bereaved' ? ` by ${w.name}` : ''),
        old = T.find(q => q.what === what);
      if (old) old.v = Math.min(1, old.v + v * 0.5);
      else {
        T.push({ what, who: w?.id ?? null, x: Math.round(c.x), y: Math.round(c.y), t: this.s.t, v: Math.min(1, v) });
        if (T.length > 4) T.sort((a, b) => b.v - a.v).pop();
      }
    },
    muse(c, kind, text) {
      const M = c.muse || (c.muse = []);
      if (M.some(m => m.text === text)) return;
      M.push({ t: this.s.t, kind, text });
      if (M.length > 9) M.shift();
    },
    mindHour(c) {
      if (!person(c)) return;
      const s = this.s,
        n = c.needs,
        P = this.pers(c),
        R = this.resilience(c),
        F = c.feel || {},
        asleep = c.act?.aff === 'sleep' && c.act.phase === 'do',
        T = c.trauma || [],
        tv = T.reduce((a, q) => a + q.v, 0);
      const up =
          0.42 +
          (n.food < 20 ? 2.2 : 0) +
          (n.rest < 18 ? 2 : 0) +
          (n.safety < 35 ? 1.8 : 0) +
          (n.belonging < 24 ? 1.4 : 0) +
          (n.status < 16 ? 0.6 : 0) +
          (this.purse(c) < 3 && !c.child ? 0.7 : 0) +
          (c.sorrow || 0) * 2.3 +
          (c.emo?.jealousy ? 0.9 : 0) +
          (c.confined > s.t ? 0.8 : 0) +
          ((c.health ?? 100) < 45 ? 1.5 : 0) +
          tv * 1.1 +
          (F.fearful > 45 ? 1 : 0) +
          (F.angry > 55 ? 0.6 : 0) +
          (c.shame || 0) * 0.03,
        down =
          (0.8 + (n.belonging > 65 ? 0.3 : 0) + (F.joyful > 40 ? 0.4 : 0) + (asleep ? 0.6 : 0) + (R - 50) * 0.012) *
          (0.25 + (c.stress ?? 20) / 42);
      c.stress = clamp((c.stress ?? 20) + (up * (0.55 + P.neuro / 115) * this.P.mind.stress - down) * 1.1);
      c.load = (c.load ?? 20) + (c.stress - (c.load ?? 20)) * 0.0096;
      if (c.shame) c.shame = c.shame < 1 ? 0 : c.shame * 0.985; // load: the stress of the last days, not of the moment
      for (const q of T) {
        q.v *= Math.pow(2, -1 / (24 * (this.P.mind.trauma - R * 0.16)));
        if (
          (!asleep && Math.hypot(q.x - c.x, q.y - c.y) < 2.5 && this.rnd() < q.v * 0.12) ||
          (asleep && this.rnd() < q.v * 0.02)
        ) {
          this.feel(c, 'fearful', 24 + q.v * 26);
          c.stress = clamp(c.stress + 6);
          this.muse(
            c,
            'memory',
            asleep ? `I dreamed of ${q.what} again.` : `This is where it happened. I still think of ${q.what}.`
          );
        }
      }
      const over = T.filter(q => q.v < 0.13);
      if (over.length) {
        c.trauma = T.filter(q => q.v >= 0.13);
        if (!c.trauma.length) delete c.trauma;
        c.grit = Math.min(24, (c.grit || 0) + 5);
        this.remember(c, `I can think of ${over[0].what} now without shaking. I came through it.`, 6);
        this.muse(c, 'reflection', 'I am stronger than I thought.');
      }
      this.illness(c, R, P, tv, asleep);
      if (!asleep && this.rnd() < 0.13) this.think(c);
      if (!asleep && !isChild(c) && this.rnd() < 0.0016 * (P.open / 50) * (c.ill ? 0.4 : 1)) this.idea(c);
      if (s.t % DAY >= 252 && c.lastRef !== this.day && c.act?.aff === 'sleep') this.reflect(c);
    },
    illness(c, R, P, tv, asleep) {
      const s = this.s,
        n = c.needs;
      if (!c.ill) {
        if (isChild(c) || c.load < 46 || this.rnd() > ((c.load - 46) / 54) * 0.014 * (1.45 - R / 100) * 1.6) return;
        const k = pickBy(this, {
          depression: 0.5 + (c.sorrow || 0) * 3 + (n.belonging < 35 ? 1.5 : 0),
          anxiety: 0.5 + (n.safety < 45 ? 1.6 : 0) + P.neuro / 80,
          ptsd: tv > 0.45 ? tv * 4 : 0,
          burnout: c.child || c.retired ? 0 : 0.3 + Math.min(2, (c.tally.work || 0) / 30) + P.disc / 90,
          insomnia: 0.5 + (n.rest < 40 ? 1.4 : 0)
        });
        c.ill = { k, v: 42, since: s.t };
        c.ills = (c.ills || 0) + 1;
        this.remember(c, ILL[k].say, 6);
        this.muse(c, 'thought', ILL[k].say);
        this.log('event', `${c.name} has not been well lately. The strain of the last days is showing.`, [c.id]);
        return;
      }
      const I = c.ill,
        sup = Math.min(4, this.friends(c));
      I.v = clamp(
        I.v +
          (c.load - 36) * 0.016 -
          (R - 30) * 0.006 -
          sup * 0.05 -
          0.1 -
          (I.k === 'burnout' && c.act?.act === 'work' ? -0.5 : 0)
      );
      if (I.k === 'insomnia' && asleep) n.rest = clamp(n.rest - (3.5 * I.v) / 60);
      if (I.k === 'anxiety' && this.rnd() < (0.05 * I.v) / 60) this.feel(c, 'fearful', 20);
      if (I.k === 'depression' && this.rnd() < (0.06 * I.v) / 60) this.feel(c, 'sad', 18);
      if (I.v < 8) {
        const d = Math.max(1, Math.round((s.t - I.since) / DAY));
        c.ill = undefined;
        c.grit = Math.min(24, (c.grit || 0) + 6);
        c.load *= 0.8;
        this.remember(c, 'I feel like myself again.', 7);
        this.muse(c, 'reflection', 'It got better. Slowly, and then I noticed.');
        this.log('love', `${c.name} is feeling better, after ${d} hard day${d > 1 ? 's' : ''}.`, [c.id]);
      }
    },
    think(c) {
      // a passing thought, made from what is really going on
      const s = this.s,
        n = c.needs,
        O = [],
        put = (w, t) => t && O.push([w, t]),
        E = c.emo || {},
        nm = e => e && this.c(e.id) && first(this.c(e.id)),
        p = this.c(c.partner),
        kid = s.cits.find(k => k.child && !k.baby && this.minds(c, k) === 1),
        m = c.mem
          .filter(m => m.w >= 4 && s.t - m.t < DAY * 5 && !/^(I did it|Now I want|I reached|I told .* not true)/.test(m.text))
          .slice(-1)[0],
        kt = this.temp;
      if (c.ill) put(4, ILL[c.ill.k].say);
      if ((c.sorrow || 0) > 0.25 && c.loss?.[0])
        put(
          4,
          this.one([
            `${first(c.loss[c.loss.length - 1])} would have laughed at this.`,
            `I keep a little silence for ${first(c.loss[c.loss.length - 1])}.`
          ])
        );
      if ((c.stress || 0) > 65)
        put(3, this.one(['I cannot keep this up.', 'Too much, all at once.', 'If one more thing goes wrong today...']));
      if (nm(E.jealousy)) put(4, `What does everyone see in ${nm(E.jealousy)}?`);
      if (nm(E.envy)) put(3, `${nm(E.envy)} never has to count coins. It is not fair.`);
      if (nm(E.compersion)) put(3, `${nm(E.compersion)} came home smiling. I like that.`);
      if (nm(E.compassion)) put(2, `I hope ${nm(E.compassion)} will be all right.`);
      if ((c.shame || 0) > 25) put(4, 'I hope nobody asks me about it.');
      for (const q of this.lovers(c)) if (this.secret(c, q)) put(4, `If ${p ? first(p) : 'anyone'} knew about ${first(q)}...`);
      if (p && (c.rel[p.id] || 0) > 45)
        put(
          1.5,
          this.trust(c, p) < -5
            ? `I love ${first(p)}. I just do not believe ${first(p)} any more.`
            : this.one([`I should do something nice for ${first(p)}.`, `${first(p)} makes the days lighter.`])
        );
      if (p && (c.rel[p.id] || 0) < 20) put(3, `When did ${first(p)} and I stop talking?`);
      if (kid) put(1.5, `${first(kid)} is growing so fast.`);
      if (n.belonging < 30) put(3, 'I could walk through town and nobody would stop me to talk.');
      if (n.meaning < 30) put(3, 'Is this all there is?');
      if (n.safety < 35) put(3, 'I do not feel safe here any more.');
      if (c.retired) put(1, 'So many winters. I remember when none of these houses stood here.');
      if (c.child)
        put(
          2,
          this.one([
            'When I am big I will build a boat that flies.',
            'Do fish know it is raining?',
            'I bet I can run faster than the dog.'
          ])
        );
      if (this.sky === 'snow') put(0.8, 'Everything is so quiet when it snows.');
      if (this.sky === 'heat') put(0.8, 'Too hot to think.');
      if (this.season === 0 && this.sky === 'sunny') put(0.8, 'It smells of spring.');
      if (m) put(1.2, `I keep thinking about it: ${me(m.text)}`);
      put(1, c.ambition ? `One day: ${low(c.ambition)}.` : '');
      if (!O.length) return;
      let t = O.reduce((a, q) => a + q[0], 0) * this.rnd();
      for (const q of O)
        if ((t -= q[0]) <= 0) {
          this.muse(c, 'thought', q[1]);
          return;
        }
    },
    idea(c) {
      // creative ideas: some are only pleasant, some make a whole trade better
      const s = this.s,
        K = KNOW[c.job],
        done = s.know || (s.know = {}),
        left = K && K.filter(x => !(done[c.job] || []).includes(x)),
        P = this.pers(c);
      if (left?.length && this.rnd() < 0.3 + P.open / 250) {
        const x = this.one(left);
        this.muse(c, 'idea', `What about ${x}?`);
        c.plan = { x, job: c.job, n: 0 };
        return;
      }
      this.muse(
        c,
        'idea',
        this.one([
          'A bell for every season.',
          'A story in which the lake is the hero.',
          'What if we painted all the doors?',
          'A song made only of the sounds of work.',
          'A day when everyone swaps jobs.',
          'A lantern that shows the way home.',
          'Shoes for walking on snow without sinking.',
          'A game with only one rule.',
          'A garden shaped like a snail.',
          'A map of all the good places to sit.'
        ])
      );
      c.needs.meaning = clamp(c.needs.meaning + 10);
      this.feel(c, 'joyful', 14);
    },
    reflect(c) {
      // in the evening people look back on the day, and sometimes change their mind about someone
      const s = this.s;
      c.lastRef = this.day;
      const D = c.mem.filter(m => s.t - m.t < DAY && m.w >= 3),
        top = D.sort((a, b) => b.w - a.w)[0];
      let best = null;
      for (const k of s.cits) {
        if (k === c || k.baby) continue;
        const g = c.mem.filter(m => m.w >= 2 && m.text.includes(k.name)),
          bad = g.filter(m => /stole|lied|shouted|attacked|warned|expense|killed|left me|ran me over/.test(m.text)).length,
          good = g.filter(m => /hugged|there for me|gave me|held me|took me in|taught|showed me|forgave/.test(m.text)).length;
        if (bad >= 2 && bad > good && (!best || bad > best[1])) best = [k, bad, -1];
        else if (good >= 3 && good > bad * 2 && (!best || good > best[1])) best = [k, good, 1];
      }
      if (best && this.rnd() < 0.5) {
        const [k, , d] = best,
          x = d < 0 ? `${first(k)} is not someone I can count on.` : `${first(k)} is a true friend.`;
        this.muse(c, 'reflection', x);
        this.trusting(c, k, d * 9);
        this.relate(c, k, d * 4);
        c.belief = x;
      } else if (top && this.rnd() < 0.6)
        this.muse(
          c,
          'reflection',
          this.one([
            `Today I will remember this: ${me(top.text)}`,
            (c.stress || 0) > 55 ? 'I have been carrying too much. Something has to change.' : 'All in all, a day worth having.',
            c.needs.belonging > 60 ? 'I am glad of the people around me.' : 'I should let people come closer.'
          ])
        );
      c.stress = clamp((c.stress || 0) - 3 - this.pers(c).open * 0.03);
    },
    mindBias(c, o) {
      if (!person(c)) return 0;
      const P = this.pers(c),
        a = o.act,
        soc = ['chat', 'joke', 'games', 'play', 'gather', 'celebrate', 'drink'].includes(a);
      let v =
        (soc ? (P.extra - 50) * 0.06 : 0) +
        (a === 'work' || a === 'learn' ? (P.disc - 50) * 0.06 : 0) +
        (['craft', 'teach', 'admire', 'build'].includes(a) ? (P.open - 50) * 0.05 : 0) +
        (['hug', 'gift', 'care', 'support'].includes(a) ? (P.agree - 50) * 0.05 : 0) +
        (a === 'argue' || a === 'fight' ? (50 - P.agree) * 0.05 : 0);
      if ((c.stress || 0) > 55) {
        const x = (c.stress - 55) / 45;
        if (a === 'argue') v += 4 * x;
        if (['recline', 'worship', 'pet', 'warm', 'wash', 'swim'].includes(a)) v += 6 * x;
        if (a === 'work') v -= 3 * x;
      }
      const I = c.ill;
      if (!I) return v;
      const x = I.v / 60;
      if (I.k === 'depression')
        v += soc
          ? -7 * x
          : a === 'work'
            ? -8 * x
            : a === 'recline'
              ? 9 * x
              : ['play', 'perform', 'court'].includes(a)
                ? -8 * x
                : 0;
      if (I.k === 'burnout') v += a === 'work' ? -26 * x : ['recline', 'swim', 'admire', 'pet'].includes(a) ? 7 * x : 0;
      if (I.k === 'anxiety') {
        const h = this.o(c.home);
        v -= h ? Math.max(0, Math.abs(o.x - h.x) + Math.abs(o.y - h.y) - 5) * 0.5 * x : 0;
        if (a === 'gather' || a === 'celebrate' || a === 'assemble') v -= 7 * x;
      }
      if (I.k === 'ptsd' && c.trauma) for (const q of c.trauma) if (Math.hypot(o.x - q.x, o.y - q.y) < 4) v -= 14 * q.v;
      if (a === 'heal' || a === 'talk') v += 6 * x;
      return v;
    },
    mindOptions(c, push, ph) {
      const s = this.s;
      if (ph === 'night' || !person(c) || this.night) return;
      if (!isChild(c))
        for (const k of s.cits) {
          if (k === c || k.baby || !k.ill || k.act?.aff === 'sleep') continue;
          const r = c.rel[k.id] || 0,
            d = Math.abs(k.x - c.x) + Math.abs(k.y - c.y);
          if ((r < 22 && !c.traits.includes('kind')) || d > 14 || c.did['with' + k.id] > 1) continue;
          push({
            act: 'support',
            to: k.id,
            x: k.x,
            y: k.y,
            score: 14 + r * 0.08 - d * 0.35,
            label: `Sit with ${k.name}`,
            why: `${first(k)} is having a hard time`
          });
        }
      if ((c.ill || (c.stress || 0) > 70) && !c.did.talk) {
        const k = s.cits
          .filter(
            k =>
              k !== c &&
              !isChild(k) &&
              k.act?.aff !== 'sleep' &&
              !this.sheltered(k) &&
              (L.medic(k) || k.job === 'priest' || ((c.rel[k.id] || 0) > 45 && this.trust(c, k) > 25))
          )
          .sort((a, b) => L.medic(b) * 40 + this.trust(c, b) - L.medic(a) * 40 - this.trust(c, a))[0];
        if (k)
          push({
            act: 'talk',
            to: k.id,
            x: k.x,
            y: k.y,
            score: 17 + (c.ill ? 6 : 0) - (Math.abs(k.x - c.x) + Math.abs(k.y - c.y)) * 0.3,
            label: `Talk to ${k.name} about how they feel`,
            why: c.ill ? 'They do not want to carry it alone' : 'It has all been too much'
          });
      }
      if (c.plan && c.plan.job === c.job && ph === 'work' && !c.did.plan)
        push({
          act: 'do',
          duty: 'plan',
          what: `tries out ${c.plan.x}`,
          x: Math.round(c.x),
          y: Math.round(c.y),
          score: 24,
          label: `Try out an idea: ${c.plan.x}`,
          why: 'It might work'
        });
    },
    mindFinish(c, a, k) {
      // returns true when the action was one of ours
      const s = this.s;
      if (a.duty === 'plan' && c.plan) {
        c.did.plan = 1;
        const Q = c.plan;
        Q.n++;
        if (this.rnd() < 0.22 + this.pers(c).open / 400 + Q.n * 0.08) {
          const N = s.know || (s.know = {});
          (N[Q.job] = N[Q.job] || []).push(Q.x);
          c.needs.meaning = 100;
          c.needs.status = clamp(c.needs.status + 40);
          this.feel(c, 'joyful', 45);
          this.remember(c, `My idea worked: ${Q.x}.`, 8);
          this.log('invent', `${c.name}’s idea works: ${Q.x}. Every ${Q.job} brings in more from now on.`, [c.id]);
          c.plan = undefined;
        } else if (Q.n > 4) {
          this.remember(c, `I tried and tried, but ${Q.x} did not work out.`, 4);
          c.plan = undefined;
        }
        return true;
      }
      if ((a.act !== 'support' && a.act !== 'talk') || !k) return false;
      const q = a.act === 'support' ? k : c,
        o = q === k ? c : k,
        pro = L.medic(o) ? 1.8 : 1;
      q.stress = clamp((q.stress || 0) - 12 * pro);
      if (q.ill) q.ill.v = clamp(q.ill.v - 5 * pro);
      for (const T of q.trauma || []) T.v *= 1 - 0.035 * pro;
      this.solace(q, 0.985);
      q.needs.belonging = clamp(q.needs.belonging + 16);
      this.relate(q, o, 6);
      this.trusting(q, o, 6);
      this.relate(o, q, 3);
      this.emote(o, 'compassion', q, 60);
      o.needs.meaning = clamp(o.needs.meaning + 8);
      if (q.feel) {
        q.feel.sad *= 0.7;
        q.feel.fearful *= 0.7;
      }
      this.remember(q, `${o.name} listened, and it helped.`, 5);
      this.mark(q, 'helped', o.id);
      if (q === c) c.did.talk = 1;
      return true;
    }
  });
  Object.assign(L, { FIVE, ILL, KNOW });
})(typeof window !== 'undefined' ? window : globalThis);
