/* LiveTown, storms, quakes, parades and other events, and fire starting. */
(root => {
  'use strict';
  const L = root.LG;

  const { clamp, DAY, NEEDS } = L;
  let N = L.N,
    M = L.mid(),
    H = L.N / 2 - 0.5;
  L.sizers.push(n => {
    N = n;
    M = n / 2 - 1;
    H = n / 2 - 0.5;
  });

  L.mixin(
    class {
      startEvent(card, src, by) {
        const s = this.s;
        s.events = s.events || [];
        const ticks = Math.max(12, Math.round(card.hours * 12)),
          e = {
            id: s.nid++,
            card,
            src,
            t0: s.t,
            until: s.t + ticks,
            hit: {},
            warn: {},
            strikes: [],
            hurt: {},
            razed: 0,
            lifted: 0,
            x: 0,
            y: 0
          };
        if (card.reach === 'path') {
          const a = this.rnd() * 6.283,
            off = (this.rnd() - 0.5) * 7,
            R = N / 2 + 4;
          e.path = [
            H + Math.cos(a) * R - Math.sin(a) * off,
            H + Math.sin(a) * R + Math.cos(a) * off,
            H - Math.cos(a) * R - Math.sin(a) * off * 0.3,
            H - Math.sin(a) * R + Math.cos(a) * off * 0.3
          ];
          e.x = e.path[0];
          e.y = e.path[1];
        }
        for (const k in card.res) s.res[k] = Math.max(0, s.res[k] + card.res[k]);
        s.events.push(e);
        this.log('event', `${card.name} begins.${card.effect ? ' ' + card.effect : ''}`, by ? [by.id] : []);
        if (card.every && src !== 'again') {
          s.recur = (s.recur || []).slice(-3);
          s.recur.push({ id: s.nid++, card, next: s.t + card.every * DAY });
        }
        return e;
      }
      sheltered(c) {
        const a = c.act;
        if (a?.phase !== 'do') return false;
        if (a.act === 'shelter' || a.aff === 'sleep') return true;
        const o = a.obj && this.o(a.obj);
        return !!(o && o.card.props.includes('shelter'));
      }
      touch(e, c) {
        // an event reaches one citizen, once
        if (e.hit[c.id]) return;
        e.hit[c.id] = 1;
        const k = e.card,
          safe = this.sheltered(c);
        for (const n in k.needs) c.needs[n] = clamp(c.needs[n] + k.needs[n] * (safe && k.needs[n] < 0 ? 0.4 : 1));
        this.remember(c, k.memory ? `${k.name}: ${k.memory}` : `I lived through ${k.name}.`, 4);
        if (k.lift && !safe && !c.baby && !c.expecting) {
          c.carry = { e: e.id, until: this.s.t + 14 + this.ri(12), a: this.rnd() * 6 };
          c.act = null;
          c.path = null;
          e.lifted++;
          c.needs.safety = clamp(c.needs.safety - 25);
          this.log('event', `${k.name} sweeps ${c.name} off the ground.`, [c.id]);
        }
      }
      damage(e, o, v) {
        const P = o.card.props;
        if (o.status !== 'open' || o.gone) return;
        v *= (P.includes('heavy') ? 0.55 : 1) * (P.includes('fragile') ? 1.5 : 1) * (P.includes('tall') ? 1.25 : 1);
        o.hp -= v;
        e.hurt[o.id] = 1;
        if (o.hp <= 0) {
          e.razed++;
          this.raze(o, `${e.card.name} destroys ${o.card.name}.`);
        }
      }
      raze(o, text) {
        const s = this.s;
        if (o.gone) return;
        o.gone = 1;
        o.status = 'ruin';
        this.log('fire', text);
        for (const c of s.cits) {
          if (o.card.props.includes('sacred')) c.needs.meaning = clamp(c.needs.meaning - 25);
          if (c.home === o.id) {
            c.home = null;
            c.needs.safety = clamp(c.needs.safety - 30);
            this.remember(c, 'I lost my home.', 6);
          }
          if (o.owner === c.id) this.remember(c, `${o.card.name}, my own invention, was destroyed.`, 6);
          if (c.act?.obj === o.id) c.act = null;
        }
      }
      stepEvents() {
        const s = this.s;
        if (s.recur)
          for (const r of s.recur)
            if (s.t >= r.next) {
              r.next += r.card.every * DAY;
              this.startEvent(r.card, 'again');
            }
        if (!s.events?.length) return;
        for (const e of s.events) {
          const k = e.card,
            T = e.until - e.t0,
            f = (s.t - e.t0) / T,
            near = (o, r, x = e.x, y = e.y) =>
              Math.hypot(o.x + (o.card ? o.card.size / 2 - 0.5 : 0) - x, o.y + (o.card ? o.card.size / 2 - 0.5 : 0) - y) < r;
          if (k.reach === 'path') {
            const [a, b, c, d] = e.path,
              w = Math.sin(f * 11 + e.id) * 2.2 * Math.sin(f * 3.14);
            e.x = a + (c - a) * f + ((d - b) / 32) * w;
            e.y = b + (d - b) * f - ((c - a) / 32) * w;
            const stay = Math.max(1, (2 * k.radius) / (Math.hypot(c - a, d - b) / T));
            for (const o of s.objs)
              if (near(o, k.radius + o.card.size * 0.3)) {
                if (k.harm) this.damage(e, o, (k.harm / stay) * 1.15);
                if (k.fire && this.rnd() < 0.04) this.ignite(o);
              }
            for (const q of s.cits) if (near(q, k.radius)) this.touch(e, q);
          } else if (k.reach === 'strikes') {
            const gap = Math.max(5, Math.round(T / 14));
            if ((s.t - e.t0) % gap === 0) {
              const p = this.rnd() < 0.4 && s.objs.length ? this.one(s.objs) : { x: 2 + this.ri(N - 4), y: 2 + this.ri(N - 4) };
              e.strikes.push([p.x, p.y, s.t]);
              if (e.strikes.length > 6) e.strikes.shift();
              for (const o of s.objs)
                if (near(o, 1.9, p.x, p.y)) {
                  if (k.harm) this.damage(e, o, k.harm);
                  if (k.fire && this.rnd() < 0.5) this.ignite(o);
                }
              for (const q of s.cits) if (near(q, 2.6, p.x, p.y)) this.touch(e, q);
            }
            if (f > 0.5)
              for (const q of s.cits)
                if (!e.hit[q.id] && this.rnd() < 0.04) {
                  const l = k.lift;
                  k.lift = false;
                  this.touch(e, q);
                  k.lift = l;
                }
          } else {
            for (const q of s.cits) if (!e.hit[q.id] && (this.rnd() < 0.06 || f > 0.9)) this.touch(e, q);
            if (k.harm) for (const o of s.objs) this.damage(e, o, ((k.harm * 0.55) / T) * (0.6 + (o.id % 5) * 0.2));
            if (k.fire && this.rnd() < 2.5 / T) this.ignite(this.one(s.objs));
          }
          if (k.harm > 5 || k.lift)
            for (const q of s.cits)
              if (!e.warn[q.id] && !q.carry && (k.reach === 'path' ? near(q, k.radius + 6) : f > 0.02) && this.rnd() < 0.3) {
                e.warn[q.id] = 1;
                if (q.mode !== 'control' && !this.sheltered(q)) {
                  q.act = null;
                  q.hold = 0;
                }
              }
          if (s.t >= e.until) {
            e.done = 1;
            const who = s.cits.filter(q => e.hit[q.id]);
            if (k.bond) for (const a of who) for (const b of who) if (a !== b) this.relate(a, b, k.bond);
            const h = Object.keys(e.hurt).length - e.razed;
            const bits = [
              e.razed && `${e.razed} building${e.razed > 1 ? 's' : ''} destroyed`,
              h > 0 && `${h} damaged`,
              e.lifted && `${e.lifted} ${e.lifted > 1 ? 'people' : 'person'} carried off and dropped`
            ].filter(Boolean);
            this.log('event', `${k.name} is over${bits.length ? ': ' + bits.join(', ') : ''}.`);
          }
        }
        s.events = s.events.filter(e => !e.done);
      }
      // Glitch test for an event: it runs from start to finish in a copy of the city, beside a copy without it.
      trialEvent(card) {
        const a = this.clone(),
          b = this.clone();
        for (const k of [a, b]) {
          k.s.auto = 0;
          k.s.aiIdeas = 0;
          k.s.recur = [];
          k.s.events = [];
        }
        const n = a.s.objs.filter(o => o.status === 'open').length;
        const e = a.startEvent({ ...card, every: 0 }, 'trial');
        let g = 0,
          homes = 0;
        while (a.s.events.length && g++ < 900) {
          a.step();
          b.step();
        }
        const need = k => {
            const o = {};
            for (const m of NEEDS) o[m] = k.s.cits.reduce((v, c) => v + c.needs[m], 0) / k.s.cits.length;
            return o;
          },
          A = need(a),
          B = need(b),
          diff = NEEDS.map(m => [m, Math.round(A[m] - B[m])]).filter(x => Math.abs(x[1]) > 1),
          hurt = Object.keys(e.hurt).length,
          res = Object.keys(card.res).length;
        if (e.razed > n * 0.5)
          return { ok: false, error: `It would destroy ${e.razed} of ${n} buildings and end the town. Lower harm.` };
        if (!diff.length && !hurt && !e.lifted && !res && !card.bond && card.work === 1)
          return { ok: false, error: 'In the copy of the city nobody noticed it. Make its effects stronger.' };
        return { ok: true, diff, razed: e.razed, hurt: Math.max(0, hurt - e.razed), lifted: e.lifted };
      }

      ignite(o) {
        if (!o || o.fire || o.status !== 'open' || !o.card.props.includes('flammable') || o.card.props.includes('wet'))
          return false;
        o.fire = 60;
        o.lit = this.s.t;
        this.log('fire', `${o.card.name} is on fire!`, []);
        this.version++;
        return true;
      }
      event(k) {
        const s = this.s;
        if (k === 'drought') {
          s.mods.push({ k, until: s.t + DAY * 3 });
          this.log('event', 'The food supply fails. Workers bring in a third of the usual for three days.');
        }
        if (k === 'festival') {
          s.mods.push({ k, until: s.t + 72 });
          for (const c of s.cits) {
            c.needs.belonging = clamp(c.needs.belonging + 30);
            c.needs.meaning = clamp(c.needs.meaning + 15);
            if (c.act?.aff !== 'sleep' && c.act?.phase !== 'do') {
              c.act = null;
              c.fest = 1;
            }
            for (const q of s.cits) if (q !== c) this.relate(c, q, 3);
            this.remember(c, 'The whole town danced in the square.', 3);
          }
          this.log('event', 'A festival fills the square. Old grudges soften a little.');
        }
        if (k === 'stranger') {
          const names = 'Sabine Corvo Ilse Tamsin Bexley Rune Oriel Marek Zinnia Caspian Odile Fenn'
            .split(' ')
            .filter(n => !s.cits.some(c => c.name === n));
          if (!names.length || s.cits.length >= 28) return this.log('event', 'A stranger arrives, finds no room, and moves on.');
          const h = s.objs.filter(o => o.card.home);
          const c = this.addCitizen(
            {
              name: this.one(names),
              group: this.ri(s.card.groups.length),
              job: this.one(['trader', 'musician', 'doctor', 'inventor', 'priest']),
              traits: [this.one(['sly', 'curious', 'brave', 'pious']), this.one(['sociable', 'proud', 'kind'])],
              ambition: 'Belong somewhere at last'
            },
            this.one(h)
          );
          c.x = c.px = M;
          c.y = c.py = 2;
          c.money += 25;
          for (const q of s.cits)
            if (q !== c) {
              q.rel[c.id] = q.traits.includes('curious') ? 15 : 0;
              c.rel[q.id] = 5;
            }
          this.remember(c, 'I walked in from outside with 25 coins and a story.', 5);
          this.log('event', `A stranger, ${c.name}, arrives. They say they are a ${c.job}.`, [c.id]);
          return c;
        }
        if (k === 'fire') {
          const f = s.objs.filter(
            o => o.status === 'open' && o.card.props.includes('flammable') && !o.card.props.includes('wet') && !o.fire
          );
          if (!f.length) return this.log('event', 'A spark lands, but nothing here can burn.');
          this.ignite(this.one(f));
        }
        if (k === 'treasure') {
          const v = 80;
          s.treasury += v;
          this.book('finds', v);
          this.log('event', `A chest with ${v} coins is found under the road. It goes to the town treasury.`);
        }
      }
    }
  );
  L.mixin(
    class {
      /* Taking shelter from what is happening */
      eventChoices(c, push, X) {
        const s = this.s;
        const { trait } = X;
        for (const e of s.events || [])
          if ((e.card.harm > 5 || e.card.lift) && !this.sheltered(c)) {
            const d = e.card.reach === 'path' ? Math.hypot(e.x - c.x, e.y - c.y) - e.card.radius : 3;
            if (d < 8) {
              const h = this.o(c.home) || s.objs.filter(o => o.status === 'open' && o.card.props.includes('shelter'))[0];
              if (h && !h.fire)
                push({
                  act: 'shelter',
                  obj: h.id,
                  x: h.x,
                  y: h.y,
                  score: 34 - d * 2 + (trait('timid') ? 12 : 0) - (trait('brave') ? 14 : 0),
                  label: 'Run for shelter',
                  why: `${e.card.name} is close`
                });
            }
          }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
