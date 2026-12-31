/* LiveTown, ages, households, care, births and grief. */
(root => {
  'use strict';
  const L = root.LG;
  const { TERM } = L;

  const { clamp, DAY, YEAR, NEEDS, JOBS, kin, isChild, romance, OLD, BABYDAYS, GOALS } = L;
  let N = L.N,
    M = L.mid();
  L.sizers.push(n => {
    N = n;
    M = n / 2 - 1;
  });

  L.mixin(
    class {
      /* Life stages. A year of childhood is two days in town; a grown-up year is the town's own number. */
      yearsOld(c) {
        const d = this.s.t - c.b0,
          grown = 18 * YEAR;
        return d < grown ? d / YEAR : 18 + (d - grown) / (this.P.life.adultYear * DAY);
      }
      age(c) {
        return c.b0 == null ? null : Math.max(0, Math.floor(this.yearsOld(c)));
      }
      ageGap(a, b) {
        return Math.abs(this.yearsOld(a) - this.yearsOld(b));
      }
      stage(c) {
        const a = this.age(c);
        return c.baby ? 'baby' : c.child ? (a >= 11 ? 'apprentice' : 'child') : a == null ? '' : a >= OLD ? 'elder' : 'adult';
      }
      setAge(c, a) {
        c.b0 = this.s.t - Math.round(Math.min(a, 18) * YEAR + Math.max(0, a - 18) * this.P.life.adultYear * DAY);
      }
      birthdays() {
        const s = this.s;
        for (const c of [...s.cits]) {
          if (c.b0 == null || c.baby) continue;
          const a = this.age(c);
          if (c.child) {
            c.size = Math.round(Math.min(0.84, 0.62 + Math.max(0, a - 3) * 0.0155) * 100) / 100;
            this.takeIn(c);
            if (a >= 11) this.findTrade(c);
            if (a >= 18) this.comeOfAge(c);
            continue;
          }
          if (a > 70) c.health = Math.min(c.health ?? 100, 100 - (a - 70) * 3);
          if (a >= OLD && !c.retired) {
            c.retired = 1;
            this.remember(c, `I am ${a}. I have done my share of work as a ${c.job}.`, 5);
            this.log('love', `${c.name}, ${a}, stops working as a ${c.job}.`, [c.id]);
          }
          if (c.retired) this.wage(c, this.P.economy.pension, 'pensions');
          if (a >= 68 && s.cits.length > 4 && this.rnd() < (Math.pow(a - 66, 2) * 0.00055 * 2) / this.P.life.adultYear) {
            this.die(c, null, false, 'old age');
            this.log('love', `${c.name} dies in their sleep of old age, ${a} years old.`);
          }
        }
        {
          const grown = s.cits.filter(c => !c.child && !c.retired).length;
          const p0 = s.pop0 || 14;
          if (grown < Math.round(p0 * this.P.life.newcomers) && this.rnd() < (grown < p0 * 0.5 ? 0.7 : 0.3)) this.newcomer();
        }
        this.rehouse();
      }
      newcomer() {
        // a small town draws people in, so it does not die out
        const s = this.s,
          names = 'Ivo Runa Teo Maja Emil Saga Otto Liv Bruno Alma Hugo Nina Dario Flora Anton Elin'
            .split(' ')
            .filter(n => !s.cits.some(c => c.name.split(' ')[0] === n) && !(s.dead || []).some(d => d.name === n));
        if (!names.length) return;
        const has = j => s.cits.filter(c => !c.child && c.job === j).length,
          job = ['farmer', 'cook', 'woodcutter', 'doctor', 'mason', 'teacher', 'smith', 'weaver'].sort((a, b) => has(a) - has(b))[
            this.mk.food.p > 1.4 ? 0 : this.ri(2)
          ];
        const c = this.addCitizen(
          { name: this.one(names), group: this.ri(s.card.groups.length), job, traits: [], age: 20 + this.ri(18) },
          this.one(s.objs.filter(o => o.card.home && o.status === 'open').concat(null))
        );
        c.x = c.px = M;
        c.y = c.py = 2;
        c.money = 0;
        for (const q of s.cits)
          if (q !== c) {
            q.rel[c.id] = 5;
            c.rel[q.id] = 5;
          }
        const rest = names.filter(n => n !== c.name);
        if (rest.length && this.rnd() < 0.55) {
          // often with someone they love
          const k = this.addCitizen(
            {
              name: this.one(rest),
              gender: c.gender === 'woman' ? 'man' : c.gender === 'man' && this.rnd() < 0.9 ? 'woman' : '',
              group: c.group,
              job: this.one(['farmer', 'cook', 'weaver', 'carpenter', 'teacher']),
              traits: [],
              age: clamp(this.age(c) + this.ri(7) - 3, 20, 40)
            },
            this.o(c.home)
          );
          k.x = k.px = 12;
          k.y = k.py = 3;
          k.money = 0;
          for (const q of s.cits)
            if (q !== k) {
              q.rel[k.id] = 5;
              k.rel[q.id] = 5;
            }
          c.rel[k.id] = k.rel[c.id] = 85;
          c.partner = k.id;
          k.partner = c.id;
          c.married = k.married = true;
          c.since = k.since = s.t;
          for (const [a, b] of [
            [c, k],
            [k, c]
          ]) {
            const q = this.bond(a, b);
            q.t = 60;
            q.a = Math.max(60, q.a);
          }
          this.log(
            'event',
            `${c.name}, ${this.age(c)}, and ${k.name}, ${this.age(k)}, move to town together and look for work.`,
            [c.id, k.id]
          );
          return;
        }
        this.log('event', `${c.name}, ${this.age(c)}, moves to town and looks for work as a ${job}.`, [c.id]);
      }
      comeOfAge(c) {
        const L = c.learn,
          m = L && this.c(L.with);
        c.child = undefined;
        c.size = 1;
        c.job = L ? L.job : this.mk.food.p > 1.2 ? 'farmer' : this.one(['farmer', 'woodcutter', 'weaver', 'mason']);
        c.skill = Math.min(1, 0.5 + (L?.n || 0) * 0.03);
        c.ambition = GOALS[this.one(['love', 'craft', 'rich', 'fame', 'explore'].filter(k => GOALS[k]))].say;
        this.setGoal(c);
        c.needs.status = c.needs.meaning = 90;
        c.learn = undefined;
        this.remember(c, `I am grown up now${L ? `, and a ${c.job} like ${L.of}` : ''}.`, 8);
        for (const p of this.minders(c)) {
          p.needs.meaning = clamp(p.needs.meaning + 30);
          this.remember(p, `${c.name.split(' ')[0]} is grown up now.`, 6);
        }
        this.log('love', `${c.name} comes of age and becomes a ${c.job}${L ? `, taught by ${m ? m.name : L.of}` : ''}.`, [c.id]);
      }
      findTrade(c) {
        // parents' trades come first, then people they like and what the town lacks
        if (c.learn && this.c(c.learn.with) && !this.c(c.learn.with).child) return;
        const s = this.s,
          old = c.learn,
          P = this.minders(c),
          A = s.cits.filter(q => !isChild(q) && !['wanderer'].includes(q.job) && !['beast', 'bird'].includes(q.body));
        if (!A.length) return;
        const val = q =>
            (old && q.job === old.job ? 6 : 0) +
            (P.includes(q) ? 2.5 : 0) +
            (c.rel[q.id] || 0) * 0.025 +
            (JOBS[q.job] && this.short(JOBS[q.job]) ? 3 : 0) -
            s.cits.filter(k => k.job === q.job || k.learn?.job === q.job).length * 0.5 +
            ((c.look * 7919 + q.id * 37) % 1) * 2,
          m = A.sort((a, b) => val(b) - val(a))[0];
        c.learn = { job: m.job, with: m.id, of: m.name, n: old && old.job === m.job ? old.n : 0 };
        if (!old) {
          this.remember(c, `${m.name} is teaching me to be a ${m.job}.`, 5);
          this.log('love', `${c.name}, ${this.age(c)}, starts learning to be a ${m.job} with ${m.name}.`, [c.id, m.id]);
        }
      }
      /* Households: who belongs together, who looks after whom, and one purse for a married couple */
      spark(c, k) {
        return (
          !c.partner &&
          !k.partner &&
          c.b0 != null &&
          k.b0 != null &&
          this.age(c) < 46 &&
          this.age(k) < 46 &&
          this.ageGap(c, k) < 13 &&
          !(c.sorrow > 0.3) &&
          !(k.sorrow > 0.3) &&
          romance(c, k) &&
          this.drawn(c, k) > 20 &&
          this.drawn(k, c) > 20 &&
          (c.rel[k.id] || 0) > -20
        );
      } // single adults of a similar age who like each other

      minders(k) {
        return [...(k.parents || []), ...(k.ward || [])].map(i => this.c(i)).filter(q => q && !isChild(q));
      }
      minds(c, k) {
        if (!k.child || isChild(c) || ['beast', 'bird'].includes(c.body)) return 0;
        if (k.parents?.includes(c.id) || k.ward?.includes(c.id)) return 1;
        const P = [...(k.parents || []), ...(k.ward || [])];
        if (P.some(i => this.c(i)?.parents?.includes(c.id))) return 0.75;
        if (P.includes(c.partner)) return 0.8;
        return c.retired && (c.rel[k.id] || 0) > 10 ? 0.35 : 0;
      }
      tie(q, k) {
        return q.partner === k.id
          ? 'partner'
          : q.lovers?.includes(k.id)
            ? 'lover'
            : k.parents?.includes(q.id) || k.ward?.includes(q.id)
              ? 'child'
              : q.parents?.includes(k.id) || q.ward?.includes(k.id)
                ? 'parent'
                : [...(q.parents || [])].some(p => k.parents?.includes(p))
                  ? 'sibling'
                  : (q.rel[k.id] || 0) > 45 && !q.baby
                    ? 'friend'
                    : null;
      }
      family(c) {
        return this.s.cits.filter(
          q =>
            q !== c && q.home === c.home && c.home != null && ['partner', 'child', 'parent', 'sibling'].includes(this.tie(c, q))
        );
      }
      purse(c) {
        const p = c.married && this.c(c.partner);
        return c.money + (p ? p.money : 0);
      }
      draw(c, n) {
        const p = c.married && this.c(c.partner);
        if (p && c.money < n) {
          const v = Math.min(p.money, n - c.money);
          p.money -= v;
          c.money += v;
        }
      }
      takeIn(k) {
        // a child with nobody left finds a new home
        if (this.minders(k).length) return;
        const A = this.s.cits.filter(
          q => q !== k && !isChild(q) && !['beast', 'bird'].includes(q.body) && (this.age(q) ?? 30) < 80
        );
        if (!A.length) return;
        const val = q => (kin(q, k) ? 40 : 0) + (q.rel[k.id] || 0) + (q.traits.includes('kind') ? 25 : 0) + (q.partner ? 15 : 0),
          c = A.sort((a, b) => val(b) - val(a))[0],
          p = this.c(c.partner);
        k.ward = [c.id, p?.id].filter(Boolean);
        if (this.o(c.home)) k.home = c.home;
        for (const q of [c, p])
          if (q) {
            q.rel[k.id] = Math.max(60, q.rel[k.id] || 0);
            k.rel[q.id] = Math.max(50, k.rel[q.id] || 0);
            this.remember(q, `${k.name} lives with us now.`, 6);
          }
        this.remember(k, `${c.name} took me in.`, 7);
        this.log('love', `${c.name}${p ? ` and ${p.name} take` : ' takes'} in ${k.name}, who has nobody else.`, [k.id, c.id]);
      }
      rehouse() {
        // couples and families spread out when a house stands free
        const s = this.s,
          H = s.objs.filter(o => o.card.home && o.status === 'open'),
          n = o => s.cits.filter(c => c.home === o.id).length;
        for (const c of s.cits)
          if (c.child) {
            const p = this.minders(c)[0];
            if (p?.home) c.home = p.home;
            else if (this.c(p?.partner)?.home) c.home = this.c(p.partner).home;
          }
        for (const o of H)
          if (n(o) > 4) {
            const free = H.find(q => !n(q));
            if (!free) break;
            const c = s.cits.find(
              c =>
                c.home === o.id &&
                !isChild(c) &&
                c.partner &&
                this.c(c.partner)?.home === o.id &&
                s.cits.some(q => q.home === o.id && q !== c && q.id !== c.partner && this.minds(c, q) < 0.8)
            );
            if (c) {
              for (const q of s.cits) if (q === c || q.id === c.partner || (q.child && this.minds(c, q) >= 0.8)) q.home = free.id;
              this.log('love', `${c.name}, ${this.c(c.partner).name} and their household move into ${free.card.name}.`, [c.id]);
            }
          }
      }
      /* Lasting loss: it fades over weeks, comes back in waves and around the same day a year of seasons later */
      sorrowFor(l) {
        const d = (this.s.t - l.t) / DAY,
          h = { partner: 10, child: 14, parent: 8, sibling: 7, lover: 8, friend: 5 }[l.tie] || 4,
          y = DAY && d > 8 ? Math.abs(((d + 8) % 16) - 8) : 9;
        return l.w * (Math.pow(2, -d / h) + (y < 0.6 ? 0.3 : 0));
      }
      mournful(c) {
        c.loss = (c.loss || []).filter(l => this.sorrowFor(l) > 0.04 || this.s.t - l.t < DAY * 34);
        if (!c.loss.length) c.loss = undefined;
        c.sorrow =
          Math.round(
            Math.min(
              1,
              (c.loss || []).reduce((a, l) => a + this.sorrowFor(l), 0)
            ) * 100
          ) / 100;
        if (c.black && this.s.t > c.black) c.black = 0;
        return c.sorrow;
      }
      sorrowing(c) {
        // every hour
        const S = this.mournful(c),
          n = c.needs;
        if (S < 0.05) return;
        n.meaning = Math.min(n.meaning, 100 - 45 * S);
        n.belonging = Math.min(n.belonging, 100 - 32 * S);
        if (this.rnd() < 0.09 * S) {
          this.feel(c, 'sad', 22 + 26 * S);
          if (this.rnd() < 0.3) {
            const l = this.one(c.loss),
              f = l.name.split(' ')[0];
            this.remember(
              c,
              this.one([
                `I thought I heard ${f} today.`,
                `I still keep ${f}’s things where they were.`,
                `I wanted to tell ${f} something, and then I remembered.`,
                `Some days are easier without ${f}. Not today.`
              ]),
              3
            );
          }
        }
      }
      solace(c, v) {
        if (!c.loss || this.s.t - (c.solaced ?? -99) < 96) return;
        c.solaced = this.s.t;
        for (const l of c.loss || []) l.w *= v;
        this.mournful(c);
      }
      care(c, k, what) {
        const s = this.s,
          n = k.needs,
          add = (x, v) => (n[x] = clamp(n[x] + v)),
          f = k.name.split(' ')[0];
        if (what === 'feed') {
          if (!this.bite(c) && !this.bite(k)) {
            if (s.res.food < 1) return;
            s.res.food--;
          }
          k.fed = s.t;
          add('food', 46);
        } else if (what === 'nurse') {
          k.health = Math.min(100, (k.health ?? 100) + 14);
          add('rest', 10);
        } else if (what === 'comfort') {
          if (k.feel) {
            k.feel.sad *= 0.3;
            k.feel.fearful *= 0.3;
          }
          add('belonging', 20);
          add('safety', 18);
          this.solace(k, 0.986);
          this.remember(k, `${c.name} held me until I felt better.`, 3);
        } else if (what === 'bed') {
          add('belonging', 10);
          add('safety', 8);
        } else if (what === 'fetch') {
          add('safety', 20);
        } else {
          add('meaning', 14);
          add('belonging', 14);
          this.feel(k, 'joyful', 16);
          c.needs.belonging = clamp(c.needs.belonging + 8);
        }
        this.relate(k, c, 3);
        this.relate(c, k, 2);
        c.needs.meaning = clamp(c.needs.meaning + 7);
        k.cared = s.t;
        c.tally.care = (c.tally.care || 0) + 1;
        if (!k.baby && ['bed', 'fetch'].includes(what) && !k.order && k.mode !== 'control') {
          const h = this.o(k.home);
          if (h && h.status === 'open' && !h.fire) {
            k.hold = 0;
            this.start(
              k,
              what === 'bed'
                ? {
                    act: 'sleep',
                    obj: h.id,
                    x: h.x,
                    y: h.y,
                    label: `Go to bed, ${c.name.split(' ')[0]} tucks them in`,
                    why: 'It is bedtime'
                  }
                : {
                    act: 'shelter',
                    obj: h.id,
                    x: h.x,
                    y: h.y,
                    label: `Go home with ${c.name.split(' ')[0]}`,
                    why: 'It is not safe outside'
                  }
            );
          }
        }
        if (what === 'feed' && k.baby) k.cry = 0;
        return f;
      }
      /* Families. A night together happens out of sight, and only when both adults want it: no order overrides that. */
      willing(c, k) {
        if (!romance(c, k)) return 'That is not possible here.';
        const lov = c.lovers?.includes(k.id) && k.lovers?.includes(c.id);
        if (!lov && (c.partner !== k.id || k.partner !== c.id)) return 'They are not a couple.';
        if (this.drawn(c, k) < 12) return `${c.name} does not want to.`;
        if (this.drawn(k, c) < 12) return `${k.name} does not want to.`;
        if ((c.rel[k.id] || 0) < 45) return `${c.name} does not want to.`;
        if ((k.rel[c.id] || 0) < 45) return `${k.name} does not want to.`;
        return null;
      }
      roomFor() {
        return this.s.cits.length + this.s.cits.filter(c => c.expecting).length < 30;
      }
      wed(c, k) {
        const s = this.s;
        if (c.lovers?.includes(k.id)) this.part(c, k);
        c.partner = k.id;
        k.partner = c.id;
        for (const [a, b] of [
          [c, k],
          [k, c]
        ]) {
          this.attract(a, b, Math.max(8, 45 - this.bond(a, b).a));
          this.trusting(a, b, 20);
        }
        c.married = k.married = true;
        const h = this.o(c.home) || this.o(k.home);
        if (h) c.home = k.home = h.id;
        for (const [q, w] of [
          [c, k],
          [k, c]
        ]) {
          for (const n of ['belonging', 'meaning', 'status']) q.needs[n] = 100;
          this.relate(q, w, 25);
          this.remember(q, `I married ${w.name}.`, 8);
        }
        for (const q of s.cits)
          if (q !== c && q !== k && !q.baby) {
            q.needs.belonging = clamp(q.needs.belonging + 20);
            this.remember(q, `${c.name} and ${k.name} got married.`, 3);
            if (!q.order && q.mode !== 'control' && q.act?.phase !== 'do') {
              q.act = null;
              q.path = null;
              q.fest = 1;
            }
            for (const w of [c, k])
              this.relate(
                q,
                w,
                c.group !== k.group && s.card.hostility > 60 && q.group !== w.group && !q.traits.includes('kind') ? -3 : 5
              );
          }
        this.log(
          'love',
          `${c.name} and ${k.name} get married${c.group !== k.group ? `, joining the ${s.card.groups[c.group]}s and the ${s.card.groups[k.group]}s` : ''}. The town dances.`,
          [c.id, k.id]
        );
      }
      addBaby(a, b, born) {
        const s = this.s,
          last = a.name.split(' ').length > 1 ? ' ' + a.name.split(' ').pop() : '',
          used = new Set(s.cits.map(c => c.name.split(' ')[0]).concat((s.dead || []).map(d => d.name.split(' ')[0]))),
          names =
            'Ari Bo Cai Dara Eli Fay Gil Hedy Ida Jun Kei Lea Milo Noa Oli Pia Remy Sol Tess Una Vik Zoe Bento Clara Davi Iara'
              .split(' ')
              .filter(n => !used.has(n));
        const c = this.addCitizen(
          {
            name: (names.length ? this.one(names) : 'Little ' + s.nid) + last,
            group: a.group,
            job: 'wanderer',
            traits: [this.one(a.traits), this.one((b || a).traits)].filter((x, i, l) => l.indexOf(x) === i),
            ambition: 'Grow up and see everything'
          },
          this.o(a.home)
        );
        c.money = 0;
        c.child = true;
        c.baby = true;
        c.raised = 1;
        c.size = 0.5;
        c.born = c.b0 = c.fed = s.t;
        c.retired = undefined;
        c.parents = [a.id, b?.id].filter(Boolean);
        c.x = c.px = a.x;
        c.y = c.py = a.y;
        for (const q of s.cits)
          if (q !== c) {
            const p = c.parents.includes(q.id);
            q.rel[c.id] = p ? 95 : 25;
            c.rel[q.id] = p ? 95 : 15;
          }
        for (const p of [a, b])
          if (p) {
            p.needs.meaning = p.needs.belonging = 100;
            this.remember(p, `${c.name} ${born ? 'was born' : 'came to live with us'}. I am a parent.`, 8);
          }
        if (b && a.group !== b.group)
          for (const q of s.cits) for (const w of s.cits) if (q.group !== w.group && q !== w) this.relate(q, w, 2);
        this.log(
          'love',
          `${c.name} ${born ? 'is born' : 'is adopted'}. ${b ? `${a.name} and ${b.name} are` : `${a.name} is`} now ${b ? 'parents' : 'a parent'}.`,
          [c.id, a.id]
        );
        return c;
      }
      stepFamily() {
        const s = this.s;
        for (const c of [...s.cits]) {
          if (c.expecting && s.t >= c.expecting.due) {
            const w = this.c(c.expecting.with);
            c.expecting = null;
            c.needs.rest = clamp(c.needs.rest - 30);
            this.addBaby(c, w, true);
          }
          if (c.baby && s.t % 12 === c.id % 12) {
            // parents take turns, feed the baby and hear it cry
            const p = this.guardian(c),
              q = this.minders(c).find(q => q !== p);
            if (q && Math.hypot(q.x - p.x, q.y - p.y) < 2.6 && s.t - (c.swap || 0) > 72) {
              c.keep = q.id;
              c.swap = s.t;
            }
            const late = s.t - (c.fed ?? c.born);
            c.cry = late > 150 ? 1 : 0;
            if (late > 130)
              for (const w of this.minders(c)) {
                w.needs.rest = clamp(w.needs.rest - 2);
                this.feel(w, 'sad', 4);
              }
            if (late > 260) {
              const g = p;
              if (g && (this.bite(g) || (s.res.food >= 1 && s.res.food--))) c.fed = s.t;
            }
          }
          if (c.baby) {
            const p = this.guardian(c);
            c.px = c.x;
            c.py = c.y;
            if (p) {
              c.x = p.x;
              c.y = p.y;
            }
            c.act = {
              act: 'stay',
              phase: 'do',
              left: 9,
              label: p ? (c.cry ? `Crying in ${p.name.split(' ')[0]}’s arms` : `In ${p.name.split(' ')[0]}’s arms`) : 'Crying',
              why: 'Too small to walk'
            };
            for (const n of NEEDS) c.needs[n] += ((p ? (c.cry ? 40 : 80) : 15) - c.needs[n]) * 0.02;
            c.mood += ((p ? 85 : 20) - c.mood) * 0.03;
            if (s.t - c.born > DAY * BABYDAYS) {
              c.baby = false;
              c.size = 0.62;
              c.act = null;
              const h = this.freeNear(Math.round(c.y) * N + Math.round(c.x));
              c.x = h % N;
              c.y = (h / N) | 0;
              this.log('love', `${c.name} takes a first few steps.`, [c.id]);
            }
          }
        }
      }
      guardian(c) {
        const g = c.keep && this.c(c.keep);
        if (g && !isChild(g)) return g;
        const W = this.minders(c)[0];
        if (W) return W;
        const A = this.s.cits.filter(q => q !== c && !isChild(q) && !['beast', 'bird'].includes(q.body));
        return (
          A.find(q => q.id === c.parents?.[0]) ||
          A.find(q => c.parents?.includes(q.id)) ||
          A.sort((a, b) => (b.rel[c.id] || 0) - (a.rel[c.id] || 0))[0]
        );
      }
    }
  );
  L.mixin(
    class {
      /* Funerals */
      funeralChoices(c, push, X) {
        const s = this.s;
        const { trait } = X;
        for (const w of s.wakes || [])
          if (s.t > w.t - 14 && s.t < w.t + 10 && !c.did['wake' + w.name]) {
            const g = s.objs.find(o => o.card.grave && o.card.name.endsWith(' ' + w.name) && o.status === 'open'),
              l = c.loss?.find(l => l.name === w.name);
            if (g && (l || !trait('lazy')))
              push({
                act: 'mourn',
                obj: g.id,
                x: g.x,
                y: g.y,
                wake: w.name,
                score: l ? 58 : 30,
                label: `Go to ${w.name}’s funeral`,
                why: l ? `They miss ${w.name.split(' ')[0]}` : 'The town says goodbye'
              });
          }
      }
      /* Learning a trade, and looking after children */
      childChoices(c, push, X) {
        const s = this.s;
        const { ph, trait } = X;
        if (c.child && c.learn && ph === 'work') {
          const m = this.c(c.learn.with);
          if (m && m.act?.aff !== 'sleep' && !this.sheltered(m))
            push({
              act: 'learn',
              to: m.id,
              x: m.x,
              y: m.y,
              score: 27 - (Math.abs(m.x - c.x) + Math.abs(m.y - c.y)) * 0.2 - (c.did.learn || 0) * 9,
              label: `Learn to be a ${c.learn.job} from ${m.name}`,
              why: `${c.learn.n} lesson${c.learn.n === 1 ? '' : 's'} so far`
            });
        }
        if (!isChild(c))
          for (const k of s.cits) {
            // looking after children
            const w = k.child && k !== c ? this.minds(c, k) : 0;
            if (!w || k.carry || k.ride || k.act?.wet) continue;
            const f = k.name.split(' ')[0],
              d = Math.abs(k.x - c.x) + Math.abs(k.y - c.y),
              at = { act: 'care', to: k.id, x: k.x, y: k.y },
              put = (what, v, label, why) =>
                push({ ...at, what, score: v * w + (trait('kind') ? 3 : 0) - (trait('lazy') ? 4 : 0) - d * 0.3, label, why });
            if (k.baby) {
              const late = s.t - (k.fed ?? k.born);
              if (this.guardian(k) === c && late > 72 && (this.larder(c).food >= 1 || s.res.food >= 1))
                put('feed', 38 + (late - 72) * 0.5, `Feed ${f}`, late > 130 ? `${f} is crying` : 'The baby needs feeding');
              continue;
            }
            if (k.act?.aff === 'sleep') continue;
            const a = this.age(k),
              risk =
                (this.sky === 'storm' ||
                  (s.events || []).some(
                    e => e.card.harm > 5 && (e.card.reach !== 'path' || Math.hypot(e.x - k.x, e.y - k.y) < 9)
                  )) &&
                !this.sheltered(k) &&
                !(k.act?.act === 'shelter');
            if (risk && a < 14) put('fetch', 46, `Bring ${f} home`, 'It is not safe outside');
            if (k.needs.food < 40 && (this.larder(c).food >= 1 || s.res.food >= 1))
              put('feed', 30 + (40 - k.needs.food) * 0.4, `Give ${f} something to eat`, `${f} needs a meal`);
            if ((k.health ?? 100) < 65) put('nurse', 27, `Nurse ${f}`, `${f} is hurt`);
            if ((k.feel?.sad || 0) > 38 || (k.feel?.fearful || 0) > 38) put('comfort', 26, `Comfort ${f}`, `${f} is upset`);
            if (a < 13 && this.hour > 19.2 && this.hour < 22) put('bed', 34, `Put ${f} to bed`, 'It is bedtime');
            else if (a < 14)
              put(
                'play',
                (ph === 'evening' || ph === 'supper' ? 19 : ph === 'work' && !c.retired ? 5 : 13) -
                  (c.did['with' + k.id] || 0) * 5 +
                  (s.t - (k.cared ?? k.b0) > DAY * 0.7 ? 22 : 0),
                ph === 'evening' ? `Tell ${f} a story` : a < 7 ? `Play with ${f}` : `Go exploring with ${f}`,
                `${f} is ${a}`
              );
          }
      }
      taught(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const L = c.learn;
        if (!L || L.with !== k.id) return;
        L.n++;
        add('status', 10);
        add('meaning', 10);
        k.needs.meaning = clamp(k.needs.meaning + 6);
        this.relate(c, k, 2.5);
        this.relate(k, c, 2);
        const r = JOBS[L.job];
        if (r === 'food' || r === 'wood') this.yieldTo(k, r, 0.6);
        else if (r) s.res[r] = Math.round((s.res[r] + 0.6) * 10) / 10;
        if (L.n % 3 === 1) this.remember(c, `${k.name} showed me how a ${L.job} works.`, 2);
        return;
      }
      /* A night together, out of sight */
      spentNight(c, a, k) {
        const s = this.s;

        if (this.willing(c, k) || k.carry || isChild(c) || isChild(k)) return;
        c.did.night = 1;
        (k.did = k.did || {}).night = 1;
        const pair = c.partner === k.id,
          h =
            this.o(c.home) && (pair || !s.cits.some(q => q.home === c.home && q.id === c.partner))
              ? this.o(c.home)
              : this.o(k.home) || this.o(c.home);
        if (h && pair) c.home = k.home = h.id;
        if (!pair) {
          for (const [a, b] of [
            [c, k],
            [k, c]
          ]) {
            const j = this.c(a.partner);
            if (j && this.agreed(a) && this.trust(j, a) > 25) this.emote(j, 'compersion', a, 40);
          }
          this.seen(c, k);
        }
        for (const q of [c, k]) q.desire = 4;
        for (const [q, w] of [
          [c, k],
          [k, c]
        ]) {
          this.attract(q, w, 6);
          this.trusting(q, w, 3);
          q.needs.belonging = clamp(q.needs.belonging + 35);
          q.needs.meaning = clamp(q.needs.meaning + 10);
          this.relate(q, w, 6);
          this.remember(q, `${w.name} and I slept together.`, 3);
        }
        if (h)
          ((k.act = null),
            (k.hold = 0),
            this.start(k, {
              act: 'sleep',
              obj: h.id,
              x: h.x,
              y: h.y,
              label: `At home with ${c.name}`,
              why: 'The door is closed'
            }));
        if (a.forced || (pair && !c.married))
          this.log('love', `${c.name} and ${k.name} go home together and close the door.`, [c.id, k.id]);
        const ppl = [c, k].every(q => (q.body || 'person') === 'person'),
          can = [c, k].filter(q => q.gender === 'woman' && (this.age(q) ?? 30) < 46);
        if (
          ppl &&
          can.length &&
          !c.expecting &&
          !k.expecting &&
          this.roomFor() &&
          !this.hardTimes(can[0]) &&
          this.rnd() < (s.cits.filter(q => q.parents?.includes(c.id)).length < 2 ? 0.4 : 0.14) * this.P.life.births
        ) {
          const m = this.one(can),
            o = m === c ? k : c;
          m.expecting = { with: o.id, since: s.t, due: s.t + DAY * TERM };
          this.remember(m, 'I am going to have a baby.', 7);
          this.remember(o, `${m.name} is expecting our baby.`, 7);
          this.log('love', `${m.name} and ${o.name} are expecting a baby.`, [m.id, o.id]);
        }
        return;
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
