/* LiveTown, life in common: norms, gossip and reputation, and laws that people pass, write down and enforce.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, isChild, clamp, lawText } = L,
    first = c => c.name.split(' ')[0],
    able = c => !isChild(c) && !['beast', 'bird'].includes(c.body);
  // norm: what people feel they should or should not do, law or no law. base = usual strength, sev = how badly others take it, say = how it is told
  const NORMS = {
    kill: { base: 95, sev: 2.4, name: 'Do not kill', say: 'killed someone' },
    steal: { base: 72, sev: 1, name: 'Do not steal', say: 'steals' },
    cheat: { base: 60, sev: 1, name: 'Do not cheat on your partner', say: 'cheats on their partner' },
    lie: { base: 52, sev: 0.7, name: 'Do not lie', say: 'tells lies' },
    fight: { base: 46, sev: 0.8, name: 'Do not fight', say: 'starts fights' },
    bribe: { base: 55, sev: 1, name: 'Do not take bribes', say: 'takes bribes' },
    idle: { base: 38, sev: 0.35, name: 'Do your share of the work', say: 'lets others do the work' },
    pray: { base: 30, sev: 0.3, name: 'Go to pray', say: 'never prays' },
    argue: { base: 20, sev: 0.3, name: 'Do not shout at people', say: 'shouts at people' },
    undress: { base: 45, sev: 0.5, name: 'Keep your clothes on in the street', say: 'walks around in underwear' }
  };
  const GOOD = {
    kind: { w: 1, say: 'helps people and asks for nothing' },
    brave: { w: 0.9, say: 'risked their life for others' }
  };
  const OF = {
    steal: 'steal',
    hijack: 'steal',
    lie: 'lie',
    fight: 'fight',
    kill: 'kill',
    runover: 'kill',
    argue: 'argue',
    undress: 'undress'
  };
  Object.assign(Sim.prototype, {
    norms() {
      const s = this.s;
      if (s.norms) return s.norms;
      const N = (s.norms = {}),
        pious = s.cits.filter(c => c.traits.includes('pious')).length / Math.max(1, s.cits.length),
        holy = /relig|pray|god|monast|temple|monk|priest|sacred/i.test(s.card.premise || '');
      for (const k in NORMS) N[k] = NORMS[k].base;
      N.pray += pious * 60 + (holy ? 28 : 0);
      for (const l of s.laws) if (l.modal === 'must not' && OF[l.act]) N[OF[l.act]] += 18;
      for (const k in N) N[k] = Math.round(clamp(N[k], 3, 98));
      return N;
    },
    adherence(c, k) {
      const P = this.pers(c),
        T = x => c.traits.includes(x),
        h = (((c.look * (997 + k.length * 131 + k.charCodeAt(0) * 17)) % 1) - 0.5) * 34;
      return Math.round(
        clamp(
          48 +
            (P.disc - 50) * 0.45 +
            (P.agree - 50) * 0.3 +
            h +
            (T('honest') ? 14 : 0) +
            (T('loyal') ? 8 : 0) -
            (T('sly') ? 30 : 0) -
            (T('greedy') && k === 'steal' ? 14 : 0) +
            (T('pious') ? (k === 'pray' ? 45 : 8) : 0) +
            (T('lazy') && k === 'idle' ? -30 : 0) +
            (T('hot-tempered') && ['fight', 'argue'].includes(k) ? -26 : 0) +
            (k === 'cheat' && this.style(c) === 'open' ? -10 : 0),
          3,
          98
        )
      );
    },
    pressure(c, k) {
      return ((this.norms()[k] / 100) * this.adherence(c, k)) / 100;
    }, // how strongly this person feels bound by it
    normBias(c, o) {
      if (!able(c) || o.forced) return 0;
      const k =
        o.act === 'court' || o.act === 'night'
          ? o.to && this.c(o.to) && c.partner && o.to !== c.partner && !this.agreed(c)
            ? 'cheat'
            : null
          : OF[o.act];
      if (k) return -this.pressure(c, k) * { steal: 20, cheat: 22, fight: 14, kill: 30, argue: 7, undress: 18, lie: 10 }[k];
      if (o.act === 'worship' && !c.did.worship) return this.pressure(c, 'pray') * 13;
      if (o.act === 'work') return (this.pressure(c, 'idle') - 0.18) * 9;
      return 0;
    },
    ashamed(c, k, f = 1) {
      const v = this.pressure(c, k) * 80 * f;
      if (v < 12) return;
      c.shame = clamp((c.shame || 0) + v);
      c.stress = clamp((c.stress || 0) + v * 0.25);
      c.needs.status = clamp(c.needs.status - v * 0.2);
      if (v > 22) this.remember(c, `I am ashamed. Someone like me does not do such things.`, 4);
    },
    judge(w, c, k, f = 1) {
      // one person's opinion of another shifts because of something seen or heard
      if (w === c || w.baby) return;
      if (GOOD[k]) {
        this.trusting(w, c, 9 * GOOD[k].w * f);
        this.relate(w, c, 6 * GOOD[k].w * f);
        return;
      }
      const own = ['partner', 'child', 'parent', 'sibling', 'lover'].includes(this.tie(w, c)) ? 0.45 : 1,
        v = this.pressure(w, k) * NORMS[k].sev * f * own;
      this.trusting(w, c, -Math.min(60, v * 55));
      this.relate(w, c, -Math.min(40, v * 30));
    },
    /* Gossip. A rumour may be true or not; those who hear it cannot tell. B[id] = 1 believes it, 0 heard it and doubts it */
    rumour(who, k, real, by, knows = [], other) {
      const s = this.s,
        R = s.talk || (s.talk = []);
      let r = R.find(r => r.who === who.id && r.k === k && r.real === real);
      if (!r) {
        r = { id: s.nid++, who: who.id, k, real, by: by?.id ?? null, t: s.t, B: {}, other: other || '' };
        R.push(r);
        if (R.length > 36) R.shift();
      }
      r.last = s.t;
      for (const q of [by, ...knows]) if (q && q.id !== who.id) r.B[q.id] = 1;
      return r;
    },
    hear(k, r, from) {
      // believe it? That depends on who tells it and on whom it is about
      const c = this.c(r.who);
      if (!c || k.id === r.who || r.B[k.id] != null) return false;
      const good = !!GOOD[r.k],
        p =
          0.42 +
          this.trust(k, from) / 170 +
          (good ? 1 : -1) * (this.trust(k, c) / 190 + (k.rel[c.id] || 0) / 320) +
          (Object.values(r.B).filter(Boolean).length > 4 ? 0.15 : 0),
        yes = this.rnd() < clamp(p * 100, 5, 95) / 100;
      r.B[k.id] = yes ? 1 : 0;
      r.last = this.s.t;
      const tale = `${from.name} told me that ${c.name} ${good ? GOOD[r.k].say : NORMS[r.k].say}`;
      if (yes) {
        this.judge(k, c, r.k, 0.55);
        this.remember(k, `${tale}.`, 3);
        if (r.k === 'cheat' && k.id === c.partner && r.other) {
          const q = this.c(+r.other);
          if (q && (c.known || []).indexOf(q.id) < 0) {
            if (r.real && c.lovers?.includes(q.id)) this.found(k, c, q, from);
            else {
              this.emote(k, 'jealousy', q, 60);
              this.trusting(k, c, -30);
              this.relate(k, c, -12);
              this.log('feud', `${k.name} believes that ${c.name} is unfaithful.${r.real ? '' : ' It is not true.'}`, [
                k.id,
                c.id
              ]);
            }
          }
        }
      } else {
        this.trusting(k, from, -3);
        this.remember(k, `${tale}. I do not believe it.`, 2);
      }
      return yes;
    },
    gossip(c, k) {
      const s = this.s,
        R = s.talk || (s.talk = []);
      if (k.baby || c.baby) return;
      const about = R.filter(r => r.who === k.id && r.B[c.id] != null && !GOOD[r.k] && !(r.told || []).includes(k.id));
      if (about.length && (c.rel[k.id] || 0) > 30 && this.rnd() < 0.5) return this.confront(k, about[0], c);
      const L1 = R.filter(r => r.B[c.id] === 1 && r.who !== k.id && r.B[k.id] == null && this.c(r.who));
      if (L1.length && this.rnd() < 0.62) {
        const r = L1.sort((a, b) => b.last - a.last)[0],
          w = this.c(r.who);
        if (!['partner', 'child', 'parent'].includes(this.tie(c, w)) || GOOD[r.k]) {
          this.hear(k, r, c);
          c.said = `Have you heard about ${first(w)}?`;
          return;
        }
      }
      if (able(c) && !c.did.slander) {
        const E = c.emo?.envy || c.emo?.jealousy,
          q = (E && this.c(E.id)) || s.cits.find(q => (c.rel[q.id] || 0) < -48);
        if (q && q !== k && able(q) && this.rnd() < 0.11 * (1.05 - this.pressure(c, 'lie') * 1.6)) {
          c.did.slander = 1;
          const d = this.one(['steal', 'lie', q.partner ? 'cheat' : 'steal', 'idle']),
            o = d === 'cheat' ? s.cits.find(x => L.romance(q, x) && x.id !== q.partner && x !== c) : null,
            r = this.rumour(q, d, false, c, [], o?.id);
          s.stats.slander = (s.stats.slander || 0) + 1;
          this.remember(c, `I told ${k.name} that ${q.name} ${NORMS[d].say}. It is not true.`, 4);
          this.ashamed(c, 'lie', 0.6);
          this.hear(k, r, c);
          return;
        }
      }
      const T = s.cits.filter(q => q !== c && q !== k && !q.baby && Math.abs(this.trust(c, q)) > 30);
      if (!T.length || this.trust(k, c) < 5 || this.rnd() > 0.3) return;
      const q = this.one(T),
        v = this.trust(c, q),
        d = (v - this.trust(k, q)) * 0.1 * Math.min(1, this.trust(k, c) / 60);
      if (Math.sign(d) === Math.sign(v)) this.trusting(k, q, d);
    },
    confront(c, r, from) {
      // someone learns what is being said about them
      const s = this.s;
      (r.told = r.told || []).push(c.id);
      c.stress = clamp((c.stress || 0) + 14);
      c.needs.status = clamp(c.needs.status - 14);
      this.trusting(c, from, 8);
      if (r.real) {
        this.ashamed(c, r.k, 0.8);
        this.remember(c, `${from.name} told me what people say about me. They are right.`, 5);
        return;
      }
      this.feel(c, 'angry', 40);
      this.remember(c, `People say that I ${NORMS[r.k].say.replace(/^(\w+?)s\b/, '$1').replace('their', 'my')}. It is a lie.`, 6);
      const b = this.c(r.by);
      let back = 0;
      for (const i in r.B) {
        const q = this.c(+i);
        if (q && q !== b && r.B[i] === 1 && this.rnd() < 0.3 + Math.max(0, this.trust(q, c)) / 130) {
          r.B[i] = 0;
          this.judge(q, c, 'kind', 0.8);
          back++;
        }
      }
      if (b && b !== c && this.rnd() < 0.45) {
        r.out = 1;
        for (const i in r.B) r.B[i] = 0;
        this.relate(c, b, -40);
        this.trusting(c, b, -60);
        this.emote(c, 'jealousy', b, 0);
        c.madAt = b.id;
        this.ashamed(b, 'lie');
        this.rumour(b, 'lie', true, c, [from]);
        this.log('feud', `${c.name} finds out that ${b.name} has been spreading lies about them.`, [c.id, b.id]);
        this.tryLaw(b, 'lie', `spread lies about ${c.name}`, from);
      } else this.log('feud', `${c.name} hears what people are saying, and says it is not true.`, [c.id]);
    },
    repute(c) {
      const A = this.s.cits.filter(k => k !== c && !k.baby);
      return A.length ? Math.round(A.reduce((a, k) => a + this.trust(k, c), 0) / A.length) : 0;
    },
    seen(c, k) {
      // two lovers are seen together by a partner, or by someone who may talk
      for (const [a, b] of [
        [c, k],
        [k, c]
      ]) {
        if (!this.secret(a, b)) continue;
        const p = this.c(a.partner);
        if (this.solid(p) && Math.hypot(p.x - a.x, p.y - a.y) < 6.5 && p.act?.aff !== 'sleep' && this.rnd() < 0.7) {
          this.found(p, a, b, null);
          continue;
        }
        const w = this.s.cits.find(
          q =>
            q !== a &&
            q !== b &&
            q !== p &&
            !isChild(q) &&
            this.solid(q) &&
            q.act?.aff !== 'sleep' &&
            Math.hypot(q.x - a.x, q.y - a.y) < 5
        );
        if (w && this.rnd() < 0.5) {
          const r = this.rumour(a, 'cheat', true, w, [], b.id);
          r.other = String(b.id);
          this.judge(w, a, 'cheat', 0.8);
          this.remember(w, `I saw ${a.name} with ${b.name}. ${p.name} does not know.`, 5);
        }
      }
    },
    /* When someone does something others may mind: conscience first, then witnesses, then, if there is a law, the law */
    tryLaw(c, act, why, w = this.witness(c)) {
      const s = this.s,
        k = OF[act];
      if (k) {
        const D = s.deeds || (s.deeds = {});
        D[k] = (D[k] || 0) + 1;
        if (!c.act?.forced) this.ashamed(c, k, w ? 1 : 0.5);
        if (w && w !== c && w.act?.aff !== 'sleep') {
          this.judge(w, c, k);
          if (k !== 'argue' && able(w)) this.rumour(c, k, true, w);
        }
      }
      if (act === 'gift' && w) this.rumour(c, 'kind', true, w);
      const l = this.illegal(c, act);
      if (!l) return;
      if (!w || w === c) {
        l.broken++;
        this.remember(c, `I ${why}. It is against the law, but nobody saw.`, 2);
        return;
      }
      const close = ['partner', 'child', 'parent', 'sibling', 'lover'].includes(this.tie(w, c)) || (w.rel[c.id] || 0) > 58;
      if (isChild(w) ? this.rnd() < 0.5 : close && this.rnd() < 0.85 - this.adherence(w, 'lie') / 220) {
        l.broken++;
        this.remember(w, `I saw it: ${c.name} ${why}. I will not say anything.`, 4);
        s.stats.hushed = (s.stats.hushed || 0) + 1;
        return;
      }
      this.openCase(c, l, why, w, this.keepers(c).includes(w) ? 'told' : 'seen', this.harmed(c, act));
    },
    openCase(c, l, why, w, st, harmed) {
      const s = this.s,
        K = s.cases || (s.cases = []);
      if (K.some(q => q.who === c.id && q.law === l.id)) return;
      K.push({
        id: s.nid++,
        who: c.id,
        law: l.id,
        why,
        by: w?.id ?? null,
        st,
        t: s.t,
        tries: 0,
        ...(harmed != null ? { harmed } : {})
      });
      if (K.length > 20) K.shift();
    },
    guards() {
      const s = this.s,
        G = s.cits.filter(c => c.job === 'guard' && able(c) && !c.retired);
      return G.length ? G : s.cits.filter(c => c.id === s.warden && able(c));
    },
    keepers(k) {
      const G = this.guards().filter(g => g !== k);
      if (G.length) return G;
      const b = this.clerk();
      if (b && b !== k) return [b];
      return this.s.cits
        .filter(c => c !== k && able(c))
        .sort((a, b) => this.adherence(b, 'steal') - this.adherence(a, 'steal'))
        .slice(0, 1);
    }, // when the guard is the one who did it, someone else has to act
    clerk() {
      return this.s.cits.find(c => c.id === this.s.clerk && able(c));
    },
    offices() {
      // someone has to keep the records, and someone has to keep order
      const s = this.s,
        A = s.cits.filter(c => able(c) && !(c.ill && c.ill.v > 50));
      if (!A.length) return;
      if (!this.clerk()) {
        const c = A.slice().sort((a, b) => v(b) - v(a))[0];
        function v(q) {
          return (['teacher', 'priest'].includes(q.job) ? 30 : 0) + (q.traits.includes('honest') ? 20 : 0);
        }
        const val = q => v(q) + this.pers(q).disc * 0.4 + this.repute(q),
          b = A.sort((x, y) => val(y) - val(x))[0] || c,
          had = s.clerk != null;
        s.clerk = b.id;
        if (had || s.t > DAY) this.log('law', `The town asks ${b.name} to keep the book of laws.`, [b.id]);
      }
      if (!this.guards().length && s.laws.length) {
        const val = q => (q.traits.includes('brave') ? 25 : 0) + this.pers(q).disc * 0.3 + this.repute(q) - (q.retired ? 40 : 0),
          b = A.filter(q => q.id !== s.clerk).sort((x, y) => val(y) - val(x))[0];
        if (b) {
          s.warden = b.id;
          this.log('law', `There is no guard, so the town asks ${b.name} to keep order.`, [b.id]);
        }
      }
    },
    /* A law starts as a proposal, needs a meeting in the square, a majority of those who come, and someone to write it down */
    propose(l, by) {
      if (!by || !this.s.cits.includes(by) || isChild(by))
        return {
          ok: false,
          why: by && isChild(by) ? `${by.name} is too young to propose a law.` : 'A law needs a person to propose it.'
        };
      const s = this.s;
      if (s.proposal) return { ok: false, why: 'Another proposal is waiting for its meeting.' };
      if (s.laws.some(x => !l.repeal && x.act === l.act && x.who === l.who && x.modal === l.modal && x.cond === l.cond))
        return { ok: false, why: 'That law already exists.' };
      let at = Math.floor(s.t / DAY) * DAY + 216;
      if (at - s.t < 24) at += DAY;
      s.proposal = { ...l, by: by?.id ?? null, at: s.t, vote: at, tries: l.tries || 0 };
      this.log(
        'law',
        `${by ? by.name : 'You'} propose${by ? 's' : ''} ${l.repeal ? 'to repeal' : 'a law'}: “${lawText(l, s.card)}.” The town meets at 18:00.`,
        by ? [by.id] : []
      );
      return { ok: true };
    },
    meeting() {
      // called at the hour of the meeting
      {
        const l = this.s.proposal;
        if (l && l.by != null && !this.c(l.by)) {
          this.s.proposal = null;
          this.log('law', `Nobody is left to speak for the proposal “${lawText(l, this.s.card)}”, so it is dropped.`);
          return;
        }
      }
      const s = this.s,
        l = s.proposal,
        A = s.cits.filter(able),
        here = A.filter(c => c.act?.act === 'assemble' && Math.hypot(c.x - L.N / 2 + 0.5, c.y - L.N / 2 + 0.5) < 6.5),
        need = Math.max(3, Math.ceil(A.length * this.P.law.quorum));
      if (here.length < need) {
        if (l.tries < 1) {
          l.tries++;
          l.vote += DAY;
          this.log(
            'law',
            `Only ${here.length} ${here.length === 1 ? 'person comes' : 'people come'} to the meeting, and ${need} are needed. They will try again tomorrow.`
          );
        } else {
          s.proposal = null;
          this.log('law', `Too few people come again, and the proposal is dropped: “${lawText(l, s.card)}.”`);
        }
        return;
      }
      l.here = here.map(c => c.id);
      const n = s.laws.length,
        open = s.cits.length;
      this.vote();
      const v = s.lastVote;
      if (v) {
        v.came = here.length;
        v.of = A.length;
      }
      if (s.laws.length > n) {
        const x = s.laws[s.laws.length - 1];
        x.written = false;
        this.offices();
      }
      for (const c of here) {
        c.needs.belonging = clamp(c.needs.belonging + 10);
        c.needs.status = clamp(c.needs.status + 5);
      }
      return open;
    },
    skipped(c, l, why) {
      const g = this.guards()[0];
      if (g && g !== c && this.rnd() < 0.22 + Math.max(0, -this.trust(g, c)) / 300 + this.adherence(g, 'pray') / 600)
        this.openCase(c, l, why, g, 'told');
      else l.broken++;
    },
    civicDay() {
      const s = this.s,
        N = this.norms(),
        D = s.deeds || {};
      this.offices();
      for (const k in N) {
        const n = D[k] || 0,
          sh = (s.shamed || {})[k] || 0;
        N[k] = Math.round(clamp(N[k] - n * 0.35 + sh * 1.4 + (NORMS[k].base - N[k]) * 0.02, 3, 98) * 10) / 10;
      }
      s.deeds = {};
      s.shamed = {}; // rules that nobody defends wear away
      if (s.talk) s.talk = s.talk.filter(r => this.c(r.who) && s.t - r.last < DAY * 12);
      s.cases = (s.cases || []).filter(q => {
        const c = this.c(q.who),
          l = s.laws.find(l => l.id === q.law);
        if (!c || !l) return false;
        if (s.t - q.t < DAY * 3) return true;
        l.broken++;
        const k = OF[l.act];
        if (k) N[k] = clamp(N[k] - 2, 3, 98);
        const w = this.c(q.by);
        if (w && q.st === 'told') {
          for (const g of this.guards()) this.trusting(w, g, -10);
          this.log('law', `Nobody has done anything about ${c.name}, who ${q.why}.`, [c.id]);
        }
        return false;
      });
      for (const c of s.cits)
        if (able(c) && s.t > DAY) {
          if (!c.did.worship && (N.pray > 40 || c.traits.includes('pious'))) {
            this.ashamed(c, 'pray', 0.35);
            if (this.pressure(c, 'pray') < 0.12 && this.rnd() < 0.06) {
              const w = s.cits.find(q => q !== c && able(q) && this.pressure(q, 'pray') > 0.4);
              if (w) this.rumour(c, 'pray', true, w);
            }
          }
          if (
            !c.did.work &&
            !c.retired &&
            !c.ill &&
            !c.expecting &&
            c.job !== 'wanderer' &&
            !(c.sorrow > 0.4) &&
            !this.s.cits.some(b => b.baby && this.guardian(b) === c)
          ) {
            c.idle = (c.idle || 0) + 1;
            if (c.idle > 1) {
              this.ashamed(c, 'idle', 0.5);
              if (this.rnd() < 0.12) {
                const w = s.cits.find(q => q !== c && able(q) && (q.did.work || 0) > 0 && (q.rel[c.id] || 0) < 45);
                if (w) this.rumour(c, 'idle', true, w);
              }
            }
          } else c.idle = 0;
        }
    },
    civicOptions(c, push, ph) {
      if (!able(c)) return;
      const s = this.s,
        p = s.proposal,
        P = this.pers(c);
      if (p && s.t > p.vote - 22 && s.t < p.vote)
        push({
          act: 'assemble',
          x: L.N / 2 - 3 + ((c.id * 7) % 6),
          y: L.N / 2 - 3 + ((c.id * 5) % 6),
          until: p.vote,
          score:
            41 +
            P.disc * 0.14 +
            Math.min(12, (c.grief[p.act] || 0) * 6) +
            (p.by === c.id ? 40 : 0) +
            (c.id === s.clerk ? 14 : 0) -
            (c.traits.includes('lazy') ? 9 : 0),
          label: 'Go to the town meeting',
          why: `The town votes on “${lawText(p, s.card)}”`
        });
      const l = s.laws.find(l => l.written === false);
      if (l && c.id === s.clerk && ph !== 'night') {
        const h = this.o(c.home) || s.objs.find(o => o.status === 'open' && o.card.props.includes('shelter'));
        if (h)
          push({
            act: 'record',
            obj: h.id,
            x: h.x,
            y: h.y,
            score: 34,
            label: 'Write down the new law',
            why: 'A law counts once it is in the book'
          });
      }
      for (const q of s.cases || []) {
        const k = this.c(q.who),
          l = s.laws.find(l => l.id === q.law);
        if (!k || !l || k === c) continue;
        const d = Math.abs(k.x - c.x) + Math.abs(k.y - c.y);
        if (q.st === 'seen' && q.by === c.id && ph !== 'night') {
          const g = this.keepers(k).find(g => g !== c && g.act?.aff !== 'sleep');
          if (g)
            push({
              act: 'report',
              to: g.id,
              cs: q.id,
              x: g.x,
              y: g.y,
              score:
                15 +
                this.adherence(c, OF[l.act] || 'steal') * 0.14 -
                (c.rel[k.id] || 0) * 0.08 -
                (c.traits.includes('timid') ? 6 : 0) -
                (Math.abs(g.x - c.x) + Math.abs(g.y - c.y)) * 0.25,
              label: `Tell ${g.name} what ${first(k)} did`,
              why: `${first(k)} ${q.why}`
            });
        }
        if (
          q.st === 'told' &&
          this.keepers(k).includes(c) &&
          k.act?.aff !== 'sleep' &&
          !this.sheltered(k) &&
          !k.act?.wet &&
          s.t > (q.wait || 0)
        )
          push({
            act: 'enforce',
            to: k.id,
            cs: q.id,
            x: k.x,
            y: k.y,
            score: 31 - (c.rel[k.id] || 0) * 0.12 - d * 0.3,
            label: {
              'pay a fine': `Fine ${k.name}`,
              'be shamed': `Shame ${k.name} in public`,
              'stay home for a day': `Send ${k.name} home`,
              'be banished': `Banish ${k.name}`
            }[l.pen],
            why: `They ${q.why}`
          });
      }
    },
    civicFinish(c, a, k) {
      const s = this.s;
      if (a.act === 'assemble') return true;
      if (a.act === 'record') {
        const l = s.laws.find(l => l.written === false);
        if (l) {
          delete l.written;
          l.clerk = c.name;
          c.needs.status = clamp(c.needs.status + 12);
          this.log('law', `${c.name} writes it in the book: “${lawText(l, s.card)}.” From now on it counts.`, [c.id]);
        }
        return true;
      }
      if (a.act !== 'report' && a.act !== 'enforce') return false;
      const q = (s.cases || []).find(q => q.id === a.cs),
        l = q && s.laws.find(l => l.id === q.law),
        w = q && this.c(q.who);
      if (!q || !l || !w || !k) return true;
      if (a.act === 'report') {
        q.st = 'told';
        q.t = s.t;
        this.trusting(w, c, this.rnd() < 0.4 ? -25 : 0);
        this.remember(c, `I told ${k.name} that ${w.name} ${q.why}.`, 4);
        this.remember(k, `${c.name} reported ${w.name}.`, 3);
        this.log('law', `${c.name} tells ${k.name} that ${w.name} ${q.why}.`, [c.id, w.id]);
        return true;
      }
      const fine = l.fine || 5;
      if (
        this.purse(w) > fine + 6 &&
        this.rnd() <
          (1 - this.adherence(c, 'bribe') / 100) * (w.traits.includes('sly') || w.traits.includes('greedy') ? 0.55 : 0.2)
      ) {
        this.draw(w, fine + 3);
        const v = Math.min(w.money, fine + 3);
        w.money -= v;
        c.money += v;
        s.cases = s.cases.filter(x => x !== q);
        s.stats.bribes = (s.stats.bribes || 0) + 1;
        this.remember(c, `${w.name} gave me ${v} coins, and I looked away.`, 5);
        this.ashamed(c, 'bribe');
        this.remember(w, `${c.name} took my money and let me go.`, 5);
        const z = this.witness(c);
        if (z && z !== w) {
          this.judge(z, c, 'bribe');
          this.rumour(c, 'bribe', true, z);
        }
        this.log(
          'crime',
          `${w.name} pays ${c.name} ${v} coins to forget that they ${q.why}.${z && z !== w ? ` ${z.name} sees it.` : ''}`,
          [c.id, w.id]
        );
        return true;
      }
      if (
        q.tries < 2 &&
        (w.traits.includes('hot-tempered') || w.traits.includes('brave') || w.traits.includes('stubborn')) &&
        this.rnd() < 0.3
      ) {
        q.tries++;
        q.wait = s.t + 60;
        this.relate(w, c, -10);
        this.relate(c, w, -8);
        this.feel(w, 'angry', 30);
        c.needs.safety = clamp(c.needs.safety - 8);
        this.log('law', `${w.name} refuses to listen to ${c.name} and walks off.`, [w.id, c.id]);
        return true;
      }
      s.cases = s.cases.filter(x => x !== q);
      this.punish(w, l, q.why, q.harmed);
      l.kept = (l.kept || 0) + 1;
      this.relate(w, c, -7);
      c.needs.status = clamp(c.needs.status + 8);
      const n = OF[l.act];
      if (n) {
        (s.shamed = s.shamed || {})[n] = (s.shamed[n] || 0) + 1;
        this.ashamed(w, n, 0.8);
        const r = this.rumour(
          w,
          n,
          true,
          c,
          s.cits.filter(x => x !== w && !x.baby && Math.hypot(x.x - w.x, x.y - w.y) < 5)
        );
        r.last = s.t;
      }
      return true;
    }
  });
  Object.assign(L, { NORMS, GOOD });
})(typeof window !== 'undefined' ? window : globalThis);
