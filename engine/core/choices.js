/* LiveTown, how a person decides what to do next. */
(root => {
  'use strict';
  const L = root.LG;

  const { NEEDS, AFF, TRAITS, JOBS, isChild, cap, LEVELS } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  L.mixin(
    class {
      /* choices: everything the world allows this citizen right now */
      options(c, all) {
        const s = this.s,
          out = [],
          W = {},
          trait = t => c.traits.includes(t);
        LEVELS.forEach((L, l) => {
          const g = this.gate(c, l);
          for (const n of L.needs) W[n] = Math.pow((100 - c.needs[n]) / 100, 1.7) * g * (l ? 1 : 1.25);
        });
        const ph = this.phase(c),
          M = this.marksOf(c),
          st = this.goalStep(c),
          owed = new Set(M.filter(q => q.m.k === 'helped' && !q.m.paid && q.m.who).map(q => q.m.who)),
          wronged = new Set(
            M.filter(q => ['robbed', 'deceived', 'bereaved', 'attacked'].includes(q.m.k) && q.m.who).map(q => q.m.who)
          );
        for (const n of NEEDS) {
          for (const t of c.traits) W[n] *= TRAITS[t][n] || 1;
        }
        const W0 = W;
        const gain = g => {
          let v = 0;
          for (const n in g) v += W[n] * g[n];
          return v;
        };
        const low = NEEDS.reduce((a, b) => (c.needs[a] < c.needs[b] ? a : b));
        const tot = c.child && this.age(c) < 9 ? this.guardian(c) : null; // small children stay near whoever looks after them
        const push = o => {
          const mb = this.memBias(c, o, M),
            gb = this.goalBias(c, o, st, ph);
          if (c.sorrow > 0.12) {
            const S = c.sorrow;
            if (['play', 'celebrate', 'perform', 'swim', 'skate', 'court', 'wager'].includes(o.act)) o.score -= 16 * S;
            else if (o.act === 'work' || o.act === 'build') o.score -= 6 * S;
            else if (o.act === 'worship' || o.act === 'recline') o.score += 7 * S;
            else if (o.act === 'chat' || o.act === 'hug') o.score += (c.rel[o.to] || 0) > 40 ? 7 * S : -4 * S;
          }
          if (tot && !['sleep', 'care', 'shelter', 'eat'].includes(o.act)) {
            const d = Math.abs(o.x - tot.x) + Math.abs(o.y - tot.y);
            if (d > 8) o.score -= (d - 8) * 1.2;
          }
          o.score +=
            this.societyBias(c, o) +
            this.sickBias(c, o) +
            this.skyBias(c, o) +
            this.mindBias(c, o) +
            this.normBias(c, o) +
            this.moodBias(c, o) +
            this.routine(c, o, ph) +
            mb.v +
            gb;
          if (gb > 3 && gb > mb.v) {
            o.why = this.goalWhy(c);
            o.aim = 1;
          } else if (mb.why && mb.v > 2.5) {
            o.why = mb.why;
            o.mem = 1;
          }
          const ds = AFF[o.act] || o.act === 'work' ? o.act : o.act;
          const l = this.illegal(c, o.duty && o.act === 'do' ? o.duty : ds, o.x, o.y);
          if (l) {
            o.law = l.id;
            o.score -= (trait('honest') ? 38 : trait('sly') ? 2 : 11) + this.fineRisk(c, l);
            o.label += ' (against the law)';
          }
          out.push(o);
        };
        if (c.confined > s.t) {
          const h = this.o(c.home);
          return [{ act: 'stay', label: 'Stay at home', why: 'Confined by law', score: 1, x: h ? h.x : c.x, y: h ? h.y : c.y }];
        }
        this.thingChoices(c, push, { gain, trait, M, W });
        this.dutyChoices(c, push, { ph, trait });
        this.weatherChoices(c, push, { ph, trait, W });
        const own = this.o(c.home);
        this.mealChoices(c, push, { own, ph, gain });
        const arms = s.cits.some(k => k.baby && this.guardian(k) === c),
          S = c.sorrow || 0;
        this.childChoices(c, push, { ph, trait });
        this.forageChoices(c, push, { arms });
        this.funeralChoices(c, push, { trait });
        const r = JOBS[c.job],
          sp = r && s.spots[r],
          ws = s.objs.find(o => o.card.workshop && o.status === 'open' && !o.fire);
        this.workChoices(c, push, { sp, ws, r, trait, arms });
        for (const k of s.cits) {
          if (k === c || k.act?.aff === 'sleep') continue;
          const d = Math.abs(k.x - c.x) + Math.abs(k.y - c.y),
            rel = c.rel[k.id] || 0;
          if (d > 15 && !all) continue;
          const at = { to: k.id, x: k.x, y: k.y };
          this.nearChoices(c, k, push, { rel, at, trait, d, gain, W });
          this.talkChoices(c, k, push, { at, W, rel, d, trait, all, wronged, owed });
          this.violenceChoices(c, k, push, { rel, trait, at, d });
          this.loveChoices(c, k, push, { rel, at, d, W, all, trait, ph });
          this.theftChoices(c, k, push, { trait, all, at, rel });
          if ((c.sorry && c.sorry[k.id]) || all)
            push({
              ...at,
              act: 'apologise',
              score: (trait('kind') ? 10 : 3) - (trait('proud') ? 8 : 0) - d * 0.3,
              label: `Apologise to ${k.name}`,
              why: 'Something weighs on them'
            });
        }
        this.animalChoices(c, push, { W0, trait, W });
        this.eventChoices(c, push, { trait });
        this.repairChoices(c, push, { trait });
        this.fireChoices(c, push, { trait });
        this.weaponChoices(c, push, { trait });
        if ((trait('sly') || trait('greedy')) && !trait('honest') && !isChild(c) && this.rnd() < 0.008) {
          const r = this.resolve(c, { act: 'hijack', target: 'car', by: '' });
          if (!r.error) push({ ...r, score: 15, why: 'It was just standing there' });
        }
        this.waterChoices(c, push, { W, trait });
        if (!this.night && c.needs.rest < 55)
          push({
            act: 'recline',
            x: c.x,
            y: c.y,
            score: W.rest * 9 + (trait('lazy') ? 4 : 0),
            label: 'Lie down for a while',
            why: `Rest is at ${Math.round(c.needs.rest)}`
          });
        for (const f of L.CHOICES) this[f](c, push, ph);
        if (st) {
          const o = this.goalOption(c, st);
          if (o && ph !== 'night') push(o);
        }
        out.push({
          act: 'stroll',
          x: c.x,
          y: c.y,
          score: 1.5,
          label: 'Take a walk',
          why: `${cap(low)} is at ${Math.round(c.needs[low])}`
        });
        return out.sort((a, b) => b.score - a.score);
      }
      decide(c) {
        if (c.order && this.nextStep(c)) return;
        if (c.undressed && this.s.t > c.undressed) c.undressed = 0;
        if (c.mode === 'control' && c.needs.food > 8) {
          c.act = { act: 'idle', phase: 'do', left: 3, label: 'Waiting for your order', why: 'You are in control' };
          return;
        }
        const op = this.options(c),
          top = op.slice(0, 4).filter(o => o.score > op[0].score - 7),
          i = Math.min(top.length - 1, Math.floor(-Math.log(1 - this.rnd()) * 0.75));
        this.start(c, top[i]);
      }
      /* begin an action; returns false if the world does not allow it */
      start(c, o, forced) {
        if (c.dead) return false;
        if (c.undressed && ['kiss', 'hug', 'court'].includes(o.act)) c.undressed = 0; // they dress first
        const s = this.s;
        let to,
          here = Math.round(c.y) * N + Math.round(c.x);
        if (!this.open(here) && !this.iced(here)) {
          here = this.freeNear(here);
          c.x = c.px = here % N;
          c.y = c.py = (here / N) | 0;
        }
        if (o.act === 'stroll') {
          for (let k = 0; k < 8 && !to; k++) {
            const i = this.ri(N) * N + this.ri(N);
            if (this.walk(i) && Math.abs((i % N) - c.x) + Math.abs(((i / N) | 0) - c.y) < 9) to = i;
          }
        } else if (o.act === 'douse' && this.o(o.obj)?.fire && this.hose(this.o(o.obj))) {
          const P = this.o(o.obj).line.P,
            n = s.cits.filter(q => q !== c && q.act?.act === 'douse' && q.act.obj === o.obj).length;
          o.rank = n;
          to = P[Math.min(P.length - 1, Math.round((P.length - 1) * (n % 2 ? 0.75 : 0.25)))];
        } else if (o.obj && this.o(o.obj)) to = this.door(this.o(o.obj), c);
        else if (o.act === 'stay') {
          const h = this.o(c.home);
          to = h ? this.door(h, c) : here;
        } else if (o.to) {
          const k = this.c(o.to);
          to = k ? this.near(k, c) : null;
        } else to = Math.round(o.y) * N + Math.round(o.x);
        const p = to == null ? null : this.path(here, to);
        if (!p) {
          c.act = { act: 'idle', left: 6, phase: 'do', label: 'Looking for a way through' };
          return false;
        }
        c.act = {
          act: o.act,
          obj: o.obj ?? null,
          to: o.to ?? null,
          aff: AFF[o.act] && !o.job ? o.act : null,
          job: o.job,
          res: o.res,
          price: o.price || 0,
          phase: 'go',
          left:
            o.act === 'stay'
              ? 40
              : AFF[o.act]?.dur ||
                {
                  chat: 15,
                  build: 16,
                  host: 22,
                  petition: 10,
                  patrol: 5,
                  argue: 9,
                  gift: 5,
                  court: 10,
                  steal: 4,
                  apologise: 6,
                  douse: 8,
                  shelter: 16,
                  repair: 14,
                  fight: 46,
                  follow: 48,
                  say: 9,
                  kiss: 8,
                  hug: 7,
                  lunch: 9,
                  recline: 30,
                  undress: 5,
                  dress: 5,
                  kill: 7,
                  swim: 400,
                  skate: 400,
                  ride: 3,
                  hijack: 3,
                  runover: 2,
                  pet: 9,
                  milk: 10,
                  eggs: 5,
                  joke: 7,
                  games: 20,
                  support: 14,
                  talk: 14,
                  report: 7,
                  enforce: 6,
                  record: 14,
                  chop: 22,
                  discard: 20,
                  sell: 8,
                  shop: 9,
                  bring: 2,
                  askfood: 8,
                  stealfood: 4,
                  exercise: 16,
                  jog: 2,
                  blame: 9,
                  buy: 6,
                  seedoc: 12,
                  treat: 14,
                  nurse: 10,
                  music: 26,
                  paint: 40,
                  sculpt: 40,
                  dance: 16,
                  feast: 12,
                  fetchdeco: 3,
                  setdeco: 5,
                  takedeco: 4,
                  storedeco: 2,
                  paybill: 5,
                  solar: 30,
                  turbine: 30,
                  fixline: 18,
                  assemble: 20,
                  feel: 12,
                  marry: 10,
                  breakup: 8,
                  night: 4,
                  adopt: 10,
                  care: 8,
                  learn: 18,
                  arm: 8,
                  disarm: 4,
                  burn: 8,
                  go: 6,
                  do: 14,
                  stroll: 4
                }[o.act] ||
                8,
          label: o.label,
          why: o.why,
          forced: !!forced,
          pet: o.pet,
          goal: o.goal,
          words: o.words,
          feel: o.feel,
          what: o.what,
          with: o.with,
          duty: o.duty,
          wake: o.wake,
          cs: o.cs,
          veh: o.veh
        };
        if (o.rank != null) c.act.rank = o.rank;
        if (o.until) c.act.left = Math.max(3, o.until - s.t + 2);
        if (o.pet) {
          const q = s.pets?.find(q => q.id === o.pet);
          if (q) {
            q.held = s.t + Math.min(60, p.length * 4 + 14);
            q.go = null;
          }
        }
        if (o.act === 'sleep') {
          const w = this.clock(c).wake,
            h = this.hour,
            H = (w - h + 24) % 24;
          c.act.left = H < 11.5 ? Math.max(16, Math.round((H + 0.1) * 12)) : 26;
        }
        if (o.job) c.act.left = Math.max(14, Math.min(36, Math.round(((this.hour < 12 ? 12.1 : 17.5) - this.hour) * 12)));
        c.path = this.mountUp(c, here, to, p, o);
        if (o.tour && c.path === p) return false;
        return true;
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
