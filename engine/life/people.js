/* LiveTown, who lives here: arrivals, deaths, needs, daily rhythm, memories, goals and feelings. */
(root => {
  'use strict';
  const L = root.LG;

  const {
    clamp,
    DAY,
    NEEDS,
    TRAITS,

    GENDERS,
    genderOf,
    kin,

    OLD,
    checkCard
  } = L;
  let N = L.N,
    M = L.mid();
  L.sizers.push(n => {
    N = n;
    M = n / 2 - 1;
  });

  L.mixin(
    class {
      addCitizen(d, home) {
        const s = this.s,
          tr = d.traits?.length ? d.traits.slice() : [];
        while (tr.length < 2) {
          const t = this.one(Object.keys(TRAITS));
          if (!tr.includes(t)) tr.push(t);
        }
        const p = home ? this.door(home) : null,
          xy = p != null ? [p % N, (p / N) | 0] : [M, M];
        const c = {
          id: s.nid++,
          name: d.name,
          group: d.group || 0,
          job: d.job || 'farmer',
          traits: tr,
          ambition:
            d.ambition ||
            this.one([
              'Own a business',
              'Be remembered',
              'Find love',
              'Get rich',
              'Make peace',
              'Build something nobody has seen'
            ]),
          secret: d.secret || '',
          home: home?.id ?? null,
          gender: '',
          needs: {},
          money: Math.round(6 + s.card.wealth * 0.25 + this.rnd() * 10),
          rel: {},
          partner: null,
          mem: [],
          x: xy[0],
          y: xy[1],
          px: xy[0],
          py: xy[1],
          act: null,
          path: null,
          mode: 'watch',
          mood: 60,
          did: {},
          tally: {},
          grief: {},
          hold: 0,
          confined: 0,
          look: this.rnd(),
          order: null
        };
        c.gender = GENDERS.includes(d.gender) ? d.gender : genderOf(c.name, c.look);
        if (!c.body || c.body === 'person') this.setAge(c, d.age ?? 20 + Math.floor(Math.pow((c.look * 997) % 1, 1.25) * 42));
        if (this.age(c) >= OLD) c.retired = 1;
        this.setGoal(c, d.goal);
        for (const n of NEEDS) c.needs[n] = 50 + this.rnd() * 40;
        s.cits.push(c);
        return c;
      }
      welcome(card, src, by) {
        // a new character walks in along the road
        const s = this.s,
          homes = s.objs.filter(o => o.card.home && o.status === 'open'),
          c = this.addCitizen(card, homes.length ? this.one(homes) : null);
        c.x = c.px = M;
        c.y = c.py = 2;
        c.money = card.job === 'wanderer' ? 6 : 14;
        c.body = card.body;
        c.size = card.size;
        c.child = card.child || undefined;
        if (c.body !== 'person') {
          c.b0 = undefined;
          c.retired = undefined;
        } else if (c.child) {
          this.setAge(c, 7);
          c.raised = 1;
          c.retired = undefined;
        }
        c.look2 = card.look;
        c.offers = card.offers;
        c.props = card.props;
        c.price = card.price;
        c.met = {};
        c.made = { src, idea: card.idea, effect: card.effect, by: by?.id ?? null, t: s.t };
        for (const q of s.cits)
          if (q !== c) {
            q.rel[c.id] = q.traits.includes('curious') ? 12 : q.traits.includes('timid') && card.body !== 'person' ? -14 : 2;
            c.rel[q.id] = 4;
          }
        if (card.idea) this.remember(c, card.idea, 5);
        for (const t of card.ties) {
          const q = this.c(t.id);
          if (!q) continue;
          c.rel[q.id] = t.feel;
          q.rel[c.id] = Math.round(t.feel * 0.8);
          if (t.why) {
            this.remember(c, `${q.name}: ${t.why}`, 5);
            this.remember(q, `${c.name} is here. ${t.why}`, 5);
          }
        }
        this.log('event', `${c.name} arrives in town.`, [c.id]);
        return c;
      }
      leave(c) {
        const s = this.s;
        for (const q of s.cits) {
          if (q.lovers?.includes(c.id)) this.part(q, c);
          if (q.bond) delete q.bond[c.id];
          if (q.partner === c.id) {
            q.partner = null;
            q.married = false;
            this.remember(q, `${c.name} left me and the town.`, 6);
            q.needs.belonging = clamp(q.needs.belonging - 40);
          }
          if (q.act?.to === c.id) q.act = null;
          delete q.rel[c.id];
          if (q.sorry) delete q.sorry[c.id];
        }
        s.treasury += c.money;
        this.book('estates', c.money);
        s.cits = s.cits.filter(q => q !== c);
        this.log('event', `${c.name} leaves town.`);
      }
      /* Death: permanent, never shown graphically, and felt by everyone who knew them */
      die(k, by, seen, cause) {
        // cause: only for a death nobody is to blame for
        const s = this.s,
          day = this.day,
          age = this.age(k),
          first = k.name.split(' ')[0];
        k.dead = 1;
        s.dead = (s.dead || []).slice(-39);
        s.dead.push({
          name: k.name,
          job: k.job,
          group: k.group,
          t: s.t,
          age,
          by: seen && by ? by.name : null,
          cause: cause || undefined
        });
        if (!cause) {
          s.fallen = (s.fallen || []).slice(-3);
          s.fallen.push({
            until: s.t + 26,
            c: {
              ...k,
              px: k.x,
              py: k.y,
              act: { act: 'recline', phase: 'do' },
              path: null,
              carry: null,
              rel: {},
              mem: [],
              order: null
            }
          });
          s.stats.crimes++;
        }
        const heirs = [this.c(k.partner)].filter(Boolean),
          kids = s.cits.filter(q => q !== k && q.parents?.includes(k.id)),
          H = heirs.length ? heirs : kids;
        let left = k.money;
        for (let n = 0; n < H.length; n++) {
          const v = n === H.length - 1 ? left : Math.floor(k.money / H.length);
          H[n].money += v;
          left -= v;
          if (v > 0) this.remember(H[n], `${first} left me ${v} coins.`, 3);
        }
        s.treasury += left;
        this.book('estates', left);
        for (const o of s.objs) if (o.owner === k.id && H[0]) o.owner = H[0].id;
        const ties = new Map(s.cits.map(q => [q.id, this.tie(q, k)]));
        s.cits = s.cits.filter(q => q !== k);
        s.stats.deaths = (s.stats.deaths || 0) + 1;
        for (const q of s.cits) {
          const v = q.rel[k.id] || 0,
            love = q.partner === k.id,
            tie = ties.get(q.id),
            kinq = kin(q, k) || !!tie;
          if (q.act?.to === k.id) q.act = null;
          delete q.rel[k.id];
          if (q.bond) delete q.bond[k.id];
          if (q.lovers) {
            q.lovers = q.lovers.filter(i => i !== k.id);
            if (!q.lovers.length) delete q.lovers;
          }
          if (q.sorry) delete q.sorry[k.id];
          if (love) {
            q.partner = null;
            q.married = false;
            q.widow = 1;
          }
          if (!cause) q.needs.safety = clamp(q.needs.safety - 25);
          if (q !== by) {
            const w = (tie && tie !== 'friend' ? 70 : kinq || v > 35 ? 40 : v < -40 ? 0 : 12) * (cause ? 0.7 : 1);
            q.needs.meaning = clamp(q.needs.meaning - w);
            q.needs.belonging = clamp(q.needs.belonging - w * 0.6);
            this.remember(
              q,
              love
                ? `${k.name}, the person I love, is dead.`
                : tie === 'child'
                  ? `My child ${k.name} is dead.`
                  : tie === 'parent'
                    ? `${k.name}, who raised me, is dead.`
                    : v < -40
                      ? `${k.name} is dead. I do not know what I feel.`
                      : cause
                        ? `${k.name} died, ${age} years old.`
                        : `${k.name} is dead.`,
              tie ? 8 : 4
            );
            if (seen && by) {
              this.relate(q, by, love ? -100 : kinq || v > 35 ? -75 : v < -40 ? -8 : -35);
              if (w > 20) {
                this.remember(q, `${by.name} killed ${k.name}.`, 7);
                this.mark(q, 'bereaved', by.id);
              }
            }
            if (tie || kinq || v > 35) this.mark(q, 'lost', null, { name: k.name });
            const w0 =
              { partner: 1, child: 1, parent: 0.8, lover: 0.8, sibling: 0.7, friend: 0.5 }[tie] || (kinq && v > 10 ? 0.3 : 0);
            if (w0) {
              q.loss = (q.loss || []).slice(-5);
              q.loss.push({ name: k.name, tie: tie || 'kin', t: s.t, w: w0 * (cause && tie !== 'child' ? 0.85 : 1) });
              if (w0 >= 0.7) q.black = s.t + DAY * (w0 >= 1 ? 12 : 8);
              this.mournful(q);
            }
            if (!cause) q.grief.kill = (q.grief.kill || 0) + (kinq || v > 20 ? 3 : 1);
          }
        }
        {
          const t0 = (day - (this.hour < 9 ? 1 : 0)) * DAY + 180;
          s.wakes = (s.wakes || []).slice(-3);
          s.wakes.push({ name: k.name, t: t0 });
        }
        for (const q of s.cits) if (q.child) this.takeIn(q);
        const g = checkCard(
            {
              name: `Grave of ${k.name}`,
              size: 1,
              uses: ['mourn'],
              price: 0,
              props: ['quiet'],
              effect: `Here lies ${k.name}, ${k.job}. Died on day ${day}.`,
              parts: [
                { p: 'wall', y: 0, z: -0.15, s: [0.46, 0.62, 0.13], m: 'stone', c: 'light' },
                { p: 'box', z: 0.16, s: [0.5, 0.08, 0.5], m: 'stone', c: 'plant' },
                { p: 'flowers', y: 0.08, z: 0.2, s: [0.34, 0.2, 0.3] }
              ]
            },
            null,
            { builtin: 1 }
          ).card,
          graves = s.objs.filter(o => o.card.grave);
        g.grave = 1;
        if (graves.length > 9) {
          graves[0].gone = 1;
          s.objs = s.objs.filter(o => !o.gone);
          this.reindex();
        }
        const sp = this.findSpot(g, [M + 5, M + 5]);
        if (sp) this.place(g, sp, null, 'founding', true);
      }
      kill(c, k, forced) {
        const s = this.s,
          rel = c.rel[k.id] || 0,
          asleep = k.act?.aff === 'sleep' && k.act.phase === 'do',
          w = s.cits.find(
            q =>
              q !== c &&
              q !== k &&
              Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 6 &&
              !(q.act?.aff === 'sleep' && q.act.phase === 'do')
          );
        const p =
          0.72 +
          (asleep ? 0.2 : 0) +
          (c.traits.includes('brave') ? 0.08 : 0) -
          (k.traits.includes('brave') ? 0.1 : 0) +
          ((c.size || 1) - (k.size || 1)) * 0.25 -
          (w && w.traits.includes('brave') ? 0.18 : 0) +
          ({ knife: 0.08, gun: 0.15 }[c.act.with] || 0);
        if (c.act.with === 'gun') this.panic(c, k);
        c.tally.fight = (c.tally.fight || 0) + 1;
        if (this.rnd() > p) {
          k.needs.rest = clamp(k.needs.rest - 45);
          k.needs.safety = 0;
          k.health = Math.min(k.health ?? 100, 25);
          k.hurt = s.t;
          k.rel[c.id] = -100;
          k.grief.kill = (k.grief.kill || 0) + 3;
          if (k.act?.aff === 'sleep') k.act = null;
          this.remember(k, `${c.name} tried to kill me.`, 7);
          this.mark(k, 'attacked', c.id);
          this.remember(c, `I tried to kill ${k.name} and failed.`, 5);
          if (w) {
            this.relate(w, c, -40);
            this.remember(w, `${c.name} tried to kill ${k.name}.`, 6);
          }
          this.log(
            'crime',
            `${c.name} tries to kill ${k.name}, who gets away${w && w.traits.includes('brave') ? ` with ${w.name}’s help` : ''}.`,
            [c.id, k.id]
          );
          this.tryLaw(c, 'kill', `tried to kill ${k.name}`, w);
          return;
        }
        this.die(k, c, !!w);
        this.remember(c, `I killed ${k.name}.`, 7);
        const cold = c.traits.includes('sly') || (rel < -60 && !c.traits.includes('kind'));
        c.needs.meaning = clamp(c.needs.meaning - (cold ? 15 : 55));
        c.needs.belonging = clamp(c.needs.belonging - (cold ? 5 : 30));
        if (forced && rel > 20) this.remember(c, `${k.name} was my friend. It did not feel like my own choice.`, 8);
        this.log(
          'crime',
          w ? `${c.name} kills ${k.name}. ${w.name} sees it.` : `${k.name} is found dead. Nobody saw who did it.`,
          w ? [c.id, w.id] : []
        );
        this.tryLaw(c, 'kill', `killed ${k.name}`, w);
      }

      // Glitch test for a character: a copy of the city runs until they have acted and somebody has met them.
      trialCharacter(card) {
        const k = this.clone(),
          s = k.s;
        s.auto = 0;
        s.aiIdeas = 0;
        s.laws = [];
        s.proposal = null;
        const c = k.welcome(card, 'trial'),
          q = s.cits.filter(q => q !== c)[0],
          out = [];
        for (let i = 0; i < 60; i++) k.step();
        if (!c.path && !c.act && !Object.keys(c.tally).length)
          return { ok: false, error: 'In the copy of the city they never managed to do anything.' };
        c.mode = 'control';
        c.act = null;
        c.hold = 0;
        if (!k.walk(Math.round(c.y) * N + Math.round(c.x))) {
          const f = k.freeNear(Math.round(c.y) * N + Math.round(c.x));
          c.x = f % N;
          c.y = (f / N) | 0;
        }
        for (const a of card.offers) {
          for (const n of NEEDS) q.needs[n] = 40;
          q.money = 40;
          q.hold = 0;
          q.confined = 0;
          c.hold = 200;
          const b = { ...q.needs },
            h = Math.round(q.y) * N + Math.round(q.x);
          if (!k.walk(h)) {
            const f = k.freeNear(h);
            q.x = f % N;
            q.y = (f / N) | 0;
          }
          if (!k.start(q, { act: a, to: c.id, x: c.x, y: c.y, price: card.price, label: a, why: '' }))
            return { ok: false, error: `Nobody could reach them to ${a}.` };
          let g = 0;
          while (q.act && g++ < 500) k.tick(q, false);
          const gained = NEEDS.filter(n => q.needs[n] - b[n] > 2).map(n => [n, Math.round(q.needs[n] - b[n])]);
          if (!gained.length) return { ok: false, error: `Meeting them to ${a} changed nothing.` };
          out.push({ a, gained });
        }
        return { ok: true, who: q.name, uses: out };
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
