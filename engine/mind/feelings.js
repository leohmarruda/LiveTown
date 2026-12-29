/* LiveTown, feelings and fear. */
(root => {
  'use strict';
  const L = root.LG;
  const { clamp, FEELS, isChild, DAY } = L;
  const T = (c, x) => c.traits.includes(x);
  const person = c => !['beast', 'bird'].includes(c.body);
  const FEAR = {
    fire: { k: 'blaze', v: 9, d: 5.5, say: 'the fire' },
    storm: { k: 'storm', v: 1.9, d: 0, say: 'the storm' },
    violence: { k: 'terror', v: 9, d: 5, say: 'the fighting' }
  };

  L.mixin(
    class {
      /* Feelings: they rise from what happens to a person, fade over hours, and change what they do and how they move */
      feel(c, k, v) {
        if (c.baby) return;
        if (k === 'joyful' && c.sorrow > 0.1) v *= 1 - Math.min(0.9, c.sorrow * 1.3);
        const F = c.feel || (c.feel = { angry: 0, sad: 0, joyful: 0, fearful: 0 });
        if (k === 'fearful') v *= c.traits.includes('timid') ? 1.4 : c.traits.includes('brave') ? 0.5 : 1;
        if (k === 'angry') v *= c.traits.includes('hot-tempered') ? 1.5 : c.traits.includes('kind') ? 0.6 : 1;
        F[k] = clamp(F[k] + v);
        if (k === 'joyful') {
          F.sad *= 1 - v / 200;
          F.angry *= 1 - v / 250;
        } else if (v > 20) F.joyful *= 0.5;
      }
      feeling(c, min = 32) {
        const F = c.feel;
        if (!F) return null;
        const k = FEELS.reduce((a, b) => (F[a] >= F[b] ? a : b));
        return F[k] >= min ? k : null;
      }
      feelings(c) {
        // sudden changes in a person's needs become feelings
        const n = c.needs,
          p = c.was;
        if (c.baby) return;
        if (p) {
          const ds = n.safety - p[0],
            db = n.belonging - p[1],
            dm = n.meaning - p[2],
            dt = n.status - p[3];
          if (ds <= -8) this.feel(c, 'fearful', 10 - ds * 1.8);
          if (db <= -10 || dm <= -10) this.feel(c, 'sad', 12 - Math.min(db, dm) * 1.6);
          if (dt <= -10) this.feel(c, 'sad', 8 - dt * 1.2);
          if (db + dm >= 13) this.feel(c, 'joyful', (db + dm) * 0.75);
          if (this.s.t % 12 === c.id % 12) {
            if (n.belonging < 22 || n.meaning < 18) this.feel(c, 'sad', 7);
            if (n.safety < 28) this.feel(c, 'fearful', 8);
            if (n.rest < 14 || (n.status < 16 && c.traits.includes('proud'))) this.feel(c, 'angry', 7);
          }
        }
        c.was = [n.safety, n.belonging, n.meaning, n.status];
        const F = c.feel;
        if (F) for (const k of FEELS) F[k] = F[k] < 0.5 ? 0 : F[k] * (k === 'sad' ? 0.9945 : 0.992);
        if (n.food < 6 && this.s.t % 24 === 0) this.feel(c, 'sad', 12);
      }
      moodBias(c, o) {
        const F = c.feel;
        if (!F) return 0;
        const a = o.act;
        if (a === 'argue') return F.angry * (o.to === c.madAt ? 0.16 : 0.02) - F.fearful * 0.05;
        if (a === 'chat') return F.joyful * 0.05 - F.sad * 0.06 - F.fearful * 0.05 - F.angry * 0.04;
        if (['gift', 'hug', 'kiss', 'play', 'celebrate', 'perform'].includes(a)) return F.joyful * 0.07 - F.angry * 0.06;
        if (['mourn', 'worship', 'recline', 'pet'].includes(a)) return F.sad * 0.07;
        if (['shelter', 'hide', 'guard', 'sleep'].includes(a)) return F.fearful * 0.08;
        if (a === 'work') return -F.sad * 0.04;
        return 0;
      }
      /* Fear: people near fire, storms or violence get frightened, some far more than others */
      nerve(c) {
        return clamp(
          (this.pers(c).neuro - 38) * 0.022 +
            (T(c, 'timid') ? 0.55 : 0) -
            (T(c, 'brave') ? 0.7 : 0) +
            (isChild(c) ? 0.3 : 0) +
            (c.trauma?.length ? 0.2 : 0) +
            0.25,
          0.04,
          1.6
        );
      }
      stepFear() {
        const s = this.s,
          fires = [
            ...s.objs.filter(o => o.fire).map(o => [o.x + o.card.size / 2, o.y + o.card.size / 2]),
            ...s.decor.filter(d => d.fire).map(d => [d.x, d.y])
          ],
          fights = s.cits.filter(c => ['fight', 'kill', 'runover'].includes(c.act?.act) && c.act.phase === 'do'),
          storm = this.sky === 'storm';
        for (const c of s.cits) {
          if (c.dread) c.dread = c.dread < 1 ? 0 : c.dread * 0.955;
          if (c.baby || !person(c) || c.act?.aff === 'sleep' || c.dead) continue;
          if (!fires.length && !fights.length && !storm) continue;
          const near = (L, d) => L.some(q => Math.hypot(q[0] - c.x, q[1] - c.y) < d),
            k = near(fires, FEAR.fire.d)
              ? 'fire'
              : fights.some(f => f !== c && f.act.to !== c.id && Math.hypot(f.x - c.x, f.y - c.y) < FEAR.violence.d)
                ? 'violence'
                : storm && !this.sheltered(c)
                  ? 'storm'
                  : null;
          if (!k) continue;
          const F = FEAR[k],
            v = F.v * this.nerve(c) * (c.act?.act === 'douse' ? 0.3 : 1) * this.P.mind.fear;
          if (v < 1) continue;
          c.dread = clamp((c.dread || 0) + v);
          this.feel(c, 'fearful', v * 0.55);
          c.needs.safety = clamp(c.needs.safety - v * 0.12);
          if (this.nerve(c) > 0.5 && c.dreadT !== k + this.day && c.dread > 34) {
            c.dreadT = k + this.day;
            this.remember(c, `I was frightened by ${F.say}.`, 3);
            s.stats.frights = (s.stats.frights || 0) + 1;
          }
          if (
            c.dread > 58 &&
            !['shelter', 'douse', 'fight', 'care', 'swim'].includes(c.act?.act) &&
            !c.order &&
            c.mode !== 'control' &&
            !c.ride &&
            !c.carry
          ) {
            const h = this.o(c.home),
              safe =
                h && !h.fire && h.status === 'open'
                  ? h
                  : s.objs.find(o => o.status === 'open' && !o.fire && o.card.props.includes('shelter'));
            if (safe) {
              c.path = null;
              c.hold = 0;
              if (
                this.start(c, {
                  act: 'shelter',
                  obj: safe.id,
                  x: safe.x,
                  y: safe.y,
                  label: `Run from ${F.say}`,
                  why: 'They are terrified'
                })
              )
                c.act.flee = 1;
            }
          }
          if (c.dread > 84 && !(c.shock > s.t - DAY)) {
            c.shock = s.t;
            s.stats.shocks = (s.stats.shocks || 0) + 1;
            if (this.wound) this.wound(c, F.k);
            this.log('event', `${c.name} is terrified by ${F.say}.`, [c.id]);
          }
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
