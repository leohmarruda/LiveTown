/* LiveTown, memories that steer people, and life goals. */
(root => {
  'use strict';
  const L = root.LG;
  let M = L.mid(),
    N = L.N;
  L.sizers.push(n => {
    M = n / 2 - 1;
    N = n;
  });
  const { MARKS, DAY, OFFER, GOALS, goalOf, isChild, romance, clamp } = L;

  L.mixin(
    class {
      /* Memories that steer people */
      mark(c, k, who, more) {
        if (!c || c.baby || c.dead) return;
        const w = who && this.c(who);
        this.wound(c, k, w, more);
        if (w) {
          const v = { robbed: -45, attacked: -50, deceived: -32, bereaved: -100, rejected: -4, helped: 14 }[k];
          if (v) this.trusting(c, w, v);
        }
        c.marks = (c.marks || []).filter(m => !(m.k === k && m.who === (who || null) && !more));
        c.marks.push({
          k,
          who: who || null,
          name: w?.name || more?.name || '',
          x: Math.round(c.x),
          y: Math.round(c.y),
          t: this.s.t,
          ...(more || {})
        });
        if (c.marks.length > 12) c.marks.sort((a, b) => this.weigh(b) - this.weigh(a)).pop();
      }
      weigh(m) {
        const [w, h] = MARKS[m.k];
        return w * Math.pow(2, -(this.s.t - m.t) / DAY / h) * (m.paid ? 0.3 : 1);
      }
      marksOf(c) {
        return (c.marks || [])
          .map(m => ({ m, s: this.weigh(m) }))
          .filter(q => q.s > 0.15)
          .sort((a, b) => b.s - a.s);
      }
      memBias(c, o, M) {
        let v = 0,
          why = null,
          best = 0;
        const T = t => c.traits.includes(t),
          a = o.act,
          add = (x, w) => {
            v += x;
            if (w && x > best) {
              best = x;
              why = w;
            }
          };
        for (const { m, s } of M) {
          const when = `on day ${Math.floor(m.t / DAY) + 1}`;
          if (m.who && o.to === m.who) {
            const say = `${m.name.split(' ')[0]} ${MARKS[m.k][2]} ${when}`;
            if (m.k === 'helped') {
              if (['chat', 'gift', 'hug', 'court'].includes(a))
                add((a === 'gift' ? 18 : 9) * s, `${say}, and they have not forgotten`);
            } else {
              if (['chat', 'gift', 'hug', 'court', 'kiss'].includes(a) || OFFER[a]) add(-(T('kind') ? 9 : 17) * s);
              if (a === 'argue' && m.k !== 'rejected') add((T('timid') ? 1 : T('kind') ? 4 : 11) * s, say);
              if (a === 'steal' && m.k === 'robbed' && !T('honest')) add(7 * s, `${say}. They want it back`);
              if (a === 'fight' && ['attacked', 'bereaved'].includes(m.k)) add(6 * s, say);
            }
          }
          if (['robbed', 'attacked', 'scared'].includes(m.k)) {
            if (o.x != null && Math.abs(o.x - m.x) + Math.abs(o.y - m.y) < 4 && !['work', 'sleep', 'eat'].includes(a))
              add(-7 * s * (T('brave') ? 0.3 : T('timid') ? 1.6 : 1));
            if (['guard', 'store', 'hide'].includes(a)) add(6 * s, `They have felt unsafe since ${when.slice(3)}`);
          }
          if (m.k === 'lost') {
            if (a === 'mourn' && (o.label.includes(m.name) || (o.obj && this.o(o.obj)?.names?.includes(m.name))))
              add(20 * s * (c.did.mourn ? 0.3 : 1), `They miss ${m.name.split(' ')[0]}, who died ${when}`);
            else if (a === 'worship' && !c.did.worship) add(6 * s, `They miss ${m.name.split(' ')[0]}`);
            else if (['play', 'celebrate', 'perform', 'swim'].includes(a)) add(-9 * s);
            else if (a === 'work') add(-3 * s);
          }
        }
        return { v, why };
      }
      /* Life goals */
      setGoal(c, type) {
        c.goal = { type: GOALS[type] ? type : goalOf(c.ambition, c.traits, c.look), step: 0, n: 0, since: this.s.t };
      }
      goalStep(c) {
        return c.goal && !isChild(c) ? GOALS[c.goal.type]?.steps[c.goal.step] || null : null;
      }
      goalFor(c, st, to) {
        const k = to && this.c(to);
        if (!st.who) return true;
        if (!k) return !to && st.who === 'match';
        if (st.who === 'other') return k.group !== c.group;
        if (st.who === 'match') return c.partner ? k.id === c.partner : romance(c, k) && !k.partner;
        if (st.who === 'foe') return (c.rel[k.id] || 0) < -10;
        return true;
      }
      goalBias(c, o, st, ph) {
        if (!st || !st.acts?.includes(o.act) || !this.goalFor(c, st, o.to)) return 0;
        if (st.unseen && this.witness(c)) return -8;
        return (
          12 *
          this.gate(c, 4) *
          (ph === 'evening' ? 1.25 : ph === 'work' && o.act !== 'work' ? 0.6 : 1) *
          (c.traits.includes('stubborn') ? 1.3 : c.traits.includes('lazy') ? 0.7 : 1)
        );
      }
      goalWhy(c) {
        const G = GOALS[c.goal.type];
        return `Step ${c.goal.step + 1} of ${G.steps.length} toward their goal: ${c.ambition[0].toLowerCase() + c.ambition.slice(1)}`;
      }
      goalDid(c, a) {
        const st = this.goalStep(c);
        if (!st) return;
        if (
          st.acts?.includes(a.act === 'do' && a.goal ? 'perform' : a.act) &&
          this.goalFor(c, st, a.to) &&
          !(st.unseen && a.seen)
        ) {
          c.goal.n++;
        }
        this.goalCheck(c);
      }
      goalCheck(c) {
        const st = this.goalStep(c),
          s = this.s;
        if (!st) return;
        const done = st.test ? st.test(this, c) : st.build != null ? c.goal.built : c.goal.n >= st.n;
        if (!done) return;
        c.goal.step++;
        c.goal.n = 0;
        c.goal.built = 0;
        c.needs.meaning = clamp(c.needs.meaning + 18);
        c.needs.status = clamp(c.needs.status + 10);
        this.feel(c, 'joyful', 30);
        const G = GOALS[c.goal.type];
        if (c.goal.step < G.steps.length) {
          this.remember(
            c,
            `I did it: ${st.t[0].toLowerCase() + st.t.slice(1)}. Next: ${G.steps[c.goal.step].t[0].toLowerCase() + G.steps[c.goal.step].t.slice(1)}.`,
            4
          );
          return;
        }
        this.log('love', `${c.name} reaches a life goal: “${c.ambition}.”`, [c.id]);
        this.remember(c, `I reached my goal: ${c.ambition}.`, 8);
        c.needs.meaning = c.needs.status = 100;
        this.feel(c, 'joyful', 80);
        c.reached = (c.reached || []).concat(c.ambition).slice(-5);
        const next = Object.keys(GOALS).filter(
            k =>
              k !== c.goal.type &&
              !(k === 'love' && c.partner) &&
              !(k === 'thrill' && !c.traits.includes('sly')) &&
              !(k === 'justice' && !Object.values(c.rel).some(v => v < -40)) &&
              !(k === 'peace' && this.feud() > 25)
          ),
          k = this.one(next);
        c.ambition = GOALS[k].say;
        this.setGoal(c, k);
        this.remember(c, `Now I want something new: ${c.ambition}.`, 4);
      }
      goalOption(c, st) {
        // some steps need an act that nothing else would suggest
        const why = this.goalWhy(c),
          sc = 9;
        if (st.build != null)
          return this.s.objs.filter(o => o.source !== 'founding').length > 14 || c.did.build
            ? null
            : { act: 'build', x: M, y: M, score: sc + 12 * this.gate(c, 4), label: 'Start building', why };
        const k = st.make;
        if (!k) return null;
        const E = [
          [3, M],
          [N - 4, M],
          [M, N - 4],
          [M, 3]
        ][(c.goal.n + c.id) % 4];
        return k.act
          ? { act: k.act, x: k.act === 'patrol' ? E[0] : M, y: k.act === 'patrol' ? E[1] : M, score: sc, label: k.label, why }
          : { act: 'do', goal: 1, x: M, y: M, what: k.what, feel: 0, score: sc + 12 * this.gate(c, 4), label: k.label, why };
      }
      remember(c, text, w = 1) {
        c.mem.push({ t: this.s.t, text, w });
        if (c.mem.length > 24) {
          let i = 0;
          c.mem.forEach((m, j) => {
            if (j < c.mem.length - 6 && m.w <= c.mem[i].w) i = Math.min(i, j);
          });
          c.mem.splice(i, 1);
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
