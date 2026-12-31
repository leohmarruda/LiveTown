/* LiveTown, art and festivals: people make music, paint, dance and carve; and they set up, enjoy and clear away a festival.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, isChild, clamp } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });
  const mid = () => N / 2 - 1,
    first = c => c.name.split(' ')[0],
    hash = (c, k) => Math.abs((c.look * 997 * k) % 1),
    ART = ['music', 'paint', 'dance', 'sculpt'];
  const VIEWS = { spring: 'first flowers', summer: 'long evening', autumn: 'red leaves', winter: 'quiet snow' },
    CARVE = [
      'A sleeping cat',
      'The long wait',
      'Two hands',
      'A bird about to fly',
      'Mother and child',
      'The dancer',
      'An old face',
      'The harvest'
    ];
  Object.assign(Sim.prototype, {
    artOf(c, a = c.act) {
      if (!a) return null;
      if (ART.includes(a.act)) return a.act;
      if (
        a.aff === 'perform' ||
        a.duty === 'perform' ||
        (a.act === 'do' && /perform|\bshow\b|music|\bsings?\b|guitar|lute|piano|concert/i.test(a.what || ''))
      )
        return /danc/i.test(a.what || '') || (c.job !== 'musician' && hash(c, 3) > 0.68) ? 'dance' : 'music';
      return null;
    }, // what a performer is seen doing
    plays(c, a = c.act) {
      return /piano/i.test(a?.what || '')
        ? 'piano'
        : /lute|guitar|violin/i.test(a?.what || '')
          ? 'lute'
          : hash(c, 7) > 0.3
            ? 'piano'
            : 'lute';
    },
    gift(c) {
      return c.job === 'musician'
        ? 0
        : c.job === 'mason' || c.job === 'carpenter'
          ? hash(c, 5) > 0.4
            ? 3
            : 1
          : Math.floor(hash(c, 5) * 4);
    },
    artSpot(c, k) {
      const s = this.s,
        m = mid(),
        C = [];
      if (k === 'music' || k === 'dance') {
        for (let y = m - 2; y < m + 4; y++)
          for (let x = m - 2; x < m + 4; x++)
            if (this.open(y * N + x) && (k === 'dance' || x < m || x > m + 1 || y < m || y > m + 1)) C.push([x, y]);
      } else {
        const h = this.o(c.home),
          P = k === 'paint' ? [s.spots.food, s.spots.wood, h && [h.x, h.y]] : [h && [h.x, h.y], s.spots.stone];
        for (const p of P.filter(Boolean))
          for (let y = -3; y < 4; y++)
            for (let x = -3; x < 4; x++) {
              const X = p[0] + x,
                Y = p[1] + y,
                i = Y * N + X;
              if (
                X > 0 &&
                Y > 0 &&
                X < N - 1 &&
                Y < N - 1 &&
                this.open(i) &&
                s.tiles[i] === 0 &&
                this.open(i + N) &&
                !(x === 0 && y === 0)
              )
                C.push([X, Y]);
            }
      }
      const free = C.filter(
        q =>
          !s.cits.some(
            z =>
              z !== c &&
              (Math.hypot(z.x - q[0], z.y - q[1]) < 1.1 || (z.path?.length && z.path[z.path.length - 1] === q[1] * N + q[0]))
          )
      );
      return free.length ? this.one(free) : null;
    },
    artOptions(c, push, ph) {
      const s = this.s,
        F = s.fest;
      if (c.baby || (c.body && !['person', 'robot', 'spirit'].includes(c.body))) return;
      if (F && F.st !== 'wait') this.festOptions(c, push, ph);
      if (ph === 'night' || ['storm', 'rain'].includes(this.sky) || this.temp < -14 || (F && F.st === 'party')) return;
      const P = this.pers(c),
        pro = c.job === 'musician',
        ban =
          ['music', 'dance'].includes(ART[this.gift(c)]) && this.illegal(c, 'perform')
            ? c.traits.includes('honest')
              ? 40
              : 14
            : 0,
        want =
          -ban +
          (100 - c.needs.meaning) * 0.1 +
          (P.open - 50) * 0.16 +
          (pro ? 9 : 0) +
          (c.traits.includes('curious') ? 3 : 0) -
          (c.traits.includes('lazy') ? 3 : 0),
        k = ART[this.gift(c)],
        n = c.did.art || 0;
      if (ph === 'work' && !pro && !c.retired && !isChild(c)) return;
      if (want > -1 && n < (pro ? 3 : 2) && !(isChild(c) && k === 'sculpt') && this.rnd() < 0.7 * this.P.culture.art) {
        const p = this.artSpot(c, k);
        if (p)
          push({
            act: k,
            x: p[0],
            y: p[1],
            score: 18 - n * 7 + (c.carve && k === 'sculpt' ? 4 : 0) + want - (Math.abs(p[0] - c.x) + Math.abs(p[1] - c.y)) * 0.25,
            ...this.artSay(c, k)
          });
      }
      const band = s.cits.find(
        q => q !== c && q.act?.phase === 'do' && this.artOf(q) === 'music' && Math.hypot(q.x - c.x, q.y - c.y) < 9
      );
      if (band && !c.did.dance && !(c.sorrow > 0.3)) {
        const p = this.artSpot(c, 'dance');
        if (p && Math.hypot(p[0] - band.x, p[1] - band.y) < 6)
          push({
            act: 'dance',
            x: p[0],
            y: p[1],
            score: 14 + P.extra * 0.08 + (isChild(c) ? 5 : 0) - Math.hypot(p[0] - c.x, p[1] - c.y) * 0.4,
            label: 'Dance to the music',
            why: `${first(band)} is playing`
          });
      }
    },
    artSay(c, k) {
      return {
        music: {
          label: this.plays(c, null) === 'piano' ? 'Play the piano' : 'Play the lute',
          why: 'Music makes the day lighter'
        },
        paint: { label: 'Paint a picture', why: 'They see something worth keeping' },
        dance: { label: 'Dance', why: 'They feel like moving' },
        sculpt: { label: c.carve ? 'Work on their sculpture' : 'Start a sculpture', why: 'There is a shape in the stone' }
      }[k];
    },
    artFinish(c, a) {
      const s = this.s,
        k = ART.includes(a.act) ? a.act : null;
      if (!k) return this.festFinish(c, a);
      const up = (q, v) => (c.needs[q] = clamp(c.needs[q] + v)),
        near = s.cits.filter(q => q !== c && !q.baby && Math.hypot(q.x - c.x, q.y - c.y) < 5 && q.act?.aff !== 'sleep');
      c.did.art = (c.did.art || 0) + 1;
      up('meaning', 9);
      up('status', near.length ? 5 : 1);
      s.stats.arts = (s.stats.arts || 0) + 1;
      if (k === 'music' || k === 'dance') {
        for (const q of near) {
          q.needs.meaning = clamp(q.needs.meaning + 4);
          q.needs.belonging = clamp(q.needs.belonging + 4);
          if (this.rnd() < 0.4) this.relate(q, c, 2);
        }
        up('belonging', near.length ? 8 : 0);
        if (this.feel) this.feel(c, 'joyful', 10);
        if (this.illegal(c, 'perform')) this.tryLaw(c, 'perform', k === 'music' ? 'played music in public' : 'danced in public');
        return true;
      }
      if (k === 'paint') {
        const scene = `${VIEWS[['spring', 'summer', 'autumn', 'winter'][this.season]]}`,
          sad = c.sorrow > 0.3,
          T = sad
            ? `After ${c.loss?.[c.loss.length - 1]?.name.split(' ')[0] || 'the loss'}`
            : this.rnd() < 0.35 && near[0]
              ? `Portrait of ${first(near[0])}`
              : scene[0].toUpperCase() + scene.slice(1),
          h = this.o(c.home);
        (s.art = (s.art || []).slice(-39)).push({ k, title: T, by: c.name, t: s.t, at: h ? h.id : null });
        this.log('invent', `${c.name} finishes a painting: “${T}”.`, [c.id]);
        this.remember(c, `I painted “${T}”.`, 4);
        if (sad) c.sorrow *= 0.95;
        if (T.startsWith('Portrait')) {
          this.relate(near[0], c, 7);
          this.remember(near[0], `${c.name} painted me.`, 3);
        }
        return true;
      }
      c.carve = c.carve || { n: 0, what: this.one(CARVE) };
      c.carve.n++;
      if (c.carve.n < 3) return true;
      const w = c.carve.what;
      c.carve = null;
      const old = s.objs.filter(o => o.card.art);
      if (old.length > 5) {
        old[0].gone = 1;
        s.objs = s.objs.filter(o => !o.gone);
        this.reindex();
      }
      const m = this.one(['stone', 'stone', 'metal', 'wood']),
        z = 0.8 + this.rnd() * 0.35,
        card = L.checkCard(
          {
            name: w,
            size: 1,
            uses: ['admire'],
            price: 0,
            props: ['valuable'],
            effect: `Carved by ${c.name} on day ${this.day}.`,
            parts: [
              { p: 'platform', s: [0.72, 0.16, 0.72], m: 'stone', c: 'light' },
              {
                p: 'statue',
                y: 0.16,
                s: [0.4 * z, 0.95 * z, 0.36 * z],
                m,
                ...(m === 'wood' ? { c: 'wood' } : m === 'metal' ? { c: 'dark' } : { c: 'light' })
              }
            ]
          },
          null,
          { builtin: 1 }
        ).card;
      card.art = 1;
      const sp = this.findSpot(card, [mid() + (this.rnd() < 0.5 ? -4 : 5), mid() + (this.rnd() < 0.5 ? -4 : 5)]);
      if (sp) {
        this.place(card, sp, c, 'founding', true);
        s.stats.statues = (s.stats.statues || 0) + 1;
        this.log('invent', `${c.name} finishes a sculpture, “${w}”, and it is put up for everyone to see.`, [c.id]);
        this.remember(c, `My sculpture “${w}” stands in town.`, 6);
        up('status', 25);
      }
      return true;
    },

    /* A festival: people bring decorations from home, party in the square, and clear everything away again */
    holdFest() {
      const s = this.s;
      if (s.fest)
        return this.log(
          'event',
          s.fest.st === 'clear'
            ? 'The town is still clearing up after the last festival.'
            : 'The town already has a festival coming.'
        );
      const m = mid(),
        late = this.hour > 14 || this.hour < 7,
        t = late ? (this.hour > 14 ? s.t + Math.round((32 - this.hour) * 12) : s.t + Math.round((8 - this.hour) * 12)) : s.t; // after 14:00 it waits for the next morning
      s.fest = {
        st: 'wait',
        t,
        n: 0,
        deco: [
          ['post', m - 2, m - 2],
          ['post', m + 3, m - 2],
          ['post', m + 3, m + 3],
          ['post', m - 2, m + 3],
          ['table', m - 2, m - 1],
          ['cake', m + 3, m + 2],
          ['table', m + 2, m - 2],
          ['flowers', m - 1, m - 2],
          ['flowers', m + 2, m + 3],
          ['lamp', m - 2, m + 2],
          ['lamp', m + 3, m - 1],
          ['drums', m - 1, m + 3]
        ].map(q => ({ k: q[0], x: q[1], y: q[2], up: 0 }))
      };
      if (late) this.log('event', 'The town will hold a festival tomorrow. People will bring decorations from 8:00.');
    },
    stepFest() {
      const s = this.s,
        F = s.fest;
      for (const c of s.cits) if (c.hands && !['setdeco', 'storedeco', 'bring', 'sell'].includes(c.act?.act)) c.hands = null;
      if (!F) return;
      const up = F.deco.filter(i => i.up).length,
        went = s.t - F.t;
      if (F.st === 'wait' && went >= 0) {
        F.st = 'prepare';
        F.t = s.t;
        this.log('event', 'A festival is coming today. People bring decorations to the square.');
        this.free();
      } else if (F.st === 'prepare' && (up === F.deco.length || went > 84 || (went > 54 && up > 8))) {
        if (up < 4) {
          F.st = 'clear';
          F.t = s.t;
          this.log('event', 'Too few people helped, so there is no festival after all.');
          return;
        }
        F.st = 'party';
        F.t = s.t;
        F.who = [];
        s.mods.push({ k: 'festival', until: s.t + 84 });
        this.log('event', `The square is decorated and the festival begins.`);
        this.free();
      } else if (F.st === 'party') {
        if (s.t % 4 === 0)
          for (const c of s.cits)
            if (!c.baby && !F.who.includes(c.id) && Math.abs(c.x - N / 2 + 0.5) < 4.5 && Math.abs(c.y - N / 2 + 0.5) < 4.5) {
              F.who.push(c.id);
              c.needs.belonging = clamp(c.needs.belonging + 30);
              c.needs.meaning = clamp(c.needs.meaning + 15);
              if (c.stress) c.stress = clamp(c.stress - 12);
            }
        if (went > 84 || (went > 20 && this.sky === 'storm')) {
          F.st = 'clear';
          F.t = s.t;
          s.mods = s.mods.filter(m => m.k !== 'festival');
          const W = F.who.map(i => this.c(i)).filter(Boolean);
          for (const a of W) {
            for (const b of W) if (a !== b) this.relate(a, b, 3);
            this.remember(a, `${W.length} of us danced and ate together in the square.`, 3);
          }
          s.stats.fests = (s.stats.fests || 0) + 1;
          this.log(
            'event',
            `${this.sky === 'storm' ? 'A storm ends the festival early.' : 'The festival ends.'} ${W.length} people came. Now the square has to be cleared.`
          );
          this.free(1);
        }
      } else if (F.st === 'clear' && !up && !s.cits.some(c => c.hands)) {
        this.log('event', 'The square is clear again.');
        s.fest = null;
      } else if (F.st === 'clear' && went > DAY * 1.2) {
        this.log('event', 'The last decorations are thrown away.');
        s.fest = null;
      }
    },
    free(all) {
      for (const c of this.s.cits)
        if (
          c.act &&
          !c.act.forced &&
          !c.ride &&
          !['sleep', 'fight', 'kill', 'douse', 'swim', 'skate', 'treat', 'seedoc', 'care', 'enforce', 'shelter'].includes(
            c.act.act
          ) &&
          (all || c.act.phase !== 'do' || c.act.act === 'work')
        ) {
          c.act = null;
          c.path = null;
        }
    }, // people look up from what they are doing
    festOptions(c, push, ph) {
      const s = this.s,
        F = s.fest,
        D = q => Math.abs(q.x - c.x) + Math.abs(q.y - c.y),
        taken = i => s.cits.some(q => q !== c && q.act?.cs === i && ['fetchdeco', 'setdeco', 'takedeco'].includes(q.act.act)),
        gloom = (c.sorrow || 0) * 26 + Math.max(0, (c.sick?.v || 0) - 20) * 0.6,
        T = x => c.traits.includes(x);
      if (F.st === 'party') {
        if (['storm'].includes(this.sky)) return;
        const m = mid(),
          did = k => c.did['fest' + k] || 0,
          sp = k => this.artSpot(c, k),
          base = 40 - gloom - (T('solitary') ? 8 : 0) + this.pers(c).extra * 0.06,
          player = s.cits.filter(q => q !== c && q.act?.act === 'music').length;
        let p;
        if (!isChild(c) && player < 2 && (c.job === 'musician' || this.gift(c) === 0) && (p = sp('music')))
          push({
            act: 'music',
            x: p[0],
            y: p[1],
            score: base + 8 - did('music') * 9,
            label: this.artSay(c, 'music').label,
            why: 'It is a festival'
          });
        if ((p = sp('dance')))
          push({
            act: 'dance',
            x: p[0],
            y: p[1],
            score: base + this.rnd() * 9 - did('dance') * 3,
            label: 'Dancing in the square',
            why: 'It is a festival'
          });
        const tb = F.deco.filter(i => i.up && ['table', 'cake'].includes(i.k));
        if (tb.length && s.res.food >= 1) {
          const q = this.one(tb);
          push({
            act: 'feast',
            x: q.x,
            y: q.y,
            score: base + (90 - c.needs.food) * 0.3 - did('feast') * 9,
            label: q.k === 'cake' ? 'Eat festival cake' : 'Eat at the festival table',
            why: 'There is food for everyone'
          });
        }
        return;
      }
      if (isChild(c) && this.age(c) != null && this.age(c) < 7) return;
      if (ph === 'night') return;
      const home = this.o(c.home) || s.objs.find(o => o.card.workshop) || s.objs[0];
      if (!home) return;
      const base = 34 - gloom - (T('lazy') ? 12 : 0) + (T('kind') || T('sociable') ? 3 : 0);
      if (F.st === 'prepare') {
        const i = F.deco.findIndex((q, i) => !q.up && !taken(i));
        if (i >= 0)
          push({
            act: 'fetchdeco',
            cs: i,
            obj: home.id,
            x: home.x,
            y: home.y,
            score: base - D(home) * 0.15,
            label: `Fetch ${DECO[F.deco[i].k]} for the festival`,
            why: 'The square needs decorating'
          });
      }
      if (F.st === 'clear') {
        const L1 = F.deco
          .map((q, i) => [q, i])
          .filter(([q, i]) => q.up && !taken(i))
          .sort((a, b) => D(a[0]) - D(b[0]))[0];
        if (L1)
          push({
            act: 'takedeco',
            cs: L1[1],
            x: L1[0].x,
            y: L1[0].y,
            score: base + 2 - D(L1[0]) * 0.3,
            label: `Take down ${DECO[L1[0].k]}`,
            why: 'The festival is over'
          });
      }
    },
    festFinish(c, a) {
      const s = this.s,
        F = s.fest,
        q = F?.deco[a.cs],
        go = o => {
          if (!this.start(c, o)) {
            c.act = null;
            return false;
          }
          return true;
        };
      if (a.act === 'feast') {
        if (s.res.food >= 1) s.res.food--;
        c.needs.food = clamp(c.needs.food + 34);
        c.needs.belonging = clamp(c.needs.belonging + 8);
        c.did.festfeast = (c.did.festfeast || 0) + 1;
        return true;
      }
      if (F?.st === 'party' && ART.includes(a.act)) c.did['fest' + a.act] = (c.did['fest' + a.act] || 0) + 1;
      if (a.act === 'fetchdeco') {
        if (q && !q.up && F.st !== 'clear') {
          if (go({ act: 'setdeco', cs: a.cs, x: q.x, y: q.y, label: `Put up ${DECO[q.k]}`, why: 'The square needs decorating' }))
            c.hands = q.k;
        }
        return true;
      }
      if (a.act === 'setdeco') {
        if (q && c.hands) {
          q.up = 1;
          q.by = c.id;
          if (['table', 'cake'].includes(q.k)) {
            const P = this.larder(c),
              n = Math.min(4, P.food * 0.4);
            P.food -= n;
            s.res.food = Math.round((s.res.food + n) * 10) / 10;
          }
          c.needs.meaning = clamp(c.needs.meaning + 6);
          c.needs.belonging = clamp(c.needs.belonging + 5);
        }
        c.hands = null;
        return true;
      }
      if (a.act === 'takedeco') {
        const h = this.o(c.home) || s.objs.find(o => o.card.workshop);
        if (q?.up) {
          q.up = 0;
          if (
            h &&
            go({ act: 'storedeco', obj: h.id, x: h.x, y: h.y, label: `Carry ${DECO[q.k]} home`, why: 'The festival is over' })
          )
            c.hands = q.k;
        }
        return true;
      }
      if (a.act === 'storedeco') {
        c.hands = null;
        c.needs.status = clamp(c.needs.status + 3);
        return true;
      }
      return false;
    }
  });
  const DECO = {
    post: 'a pole with lights',
    table: 'a festival table',
    cake: 'the cake',
    flowers: 'flowers',
    lamp: 'a lantern',
    drums: 'the drums'
  };
  const event = Sim.prototype.event;
  Sim.prototype.event = function (k) {
    return k === 'festival' ? this.holdFest() : event.call(this, k);
  };
  // orders: "paint", "play the piano", "dance", "carve a statue"
  const ASK = [
    ['music', /\b(play|toque|tocar)\b.*\b(music|piano|lute|guitar|violin|song|música|violão)\b|\bsing\b/i],
    ['paint', /\b(paint|pinte|pintar)\b/i],
    ['dance', /\b(dance|dances|dancing|dance|dançar|dança)\b/i],
    ['sculpt', /\b(sculpt|sculpture|carve|esculpa|esculpir)\b/i]
  ];
  L.ORDERS.push(...ART);
  const rule = L.ruleOrder;
  L.ruleOrder = (sim, c, text) => {
    const parts = String(text)
        .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
        .filter(x => x.trim())
        .slice(0, 4),
      hit = t => ASK.find(a => a[1].test(t));
    if (!parts.some(hit)) return rule(sim, c, text);
    return parts.flatMap(t => {
      const k = hit(t);
      return k ? [{ act: k[0], target: '', what: t }] : rule(sim, c, t);
    });
  };
  const resolve = Sim.prototype.resolve;
  Sim.prototype.resolve = function (c, st) {
    if (!ART.includes(st.act)) return resolve.call(this, c, st);
    if (c.baby) return { error: `${c.name} is a baby.` };
    const p = this.artSpot(c, st.act) || [Math.round(c.x), Math.round(c.y)],
      what = L.str(st.what, 80);
    return {
      act: st.act,
      x: p[0],
      y: p[1],
      what,
      label: {
        music: this.plays(c, { what }) === 'piano' ? 'Play the piano' : 'Play the lute',
        paint: 'Paint a picture',
        dance: 'Dance',
        sculpt: 'Work on a sculpture'
      }[st.act],
      why: 'You asked for it'
    };
  };
  L.checkArts = s => {
    const n = v => typeof v === 'number',
      F = s.fest;
    if (F?.items && !F.deco) {
      F.deco = F.items; // towns saved when decorations were called items
      delete F.items;
    }
    if (
      F &&
      !(
        ['wait', 'prepare', 'party', 'clear'].includes(F.st) &&
        n(F.t) &&
        Array.isArray(F.deco) &&
        F.deco.length < 30 &&
        F.deco.every(i => i && Object.prototype.hasOwnProperty.call(DECO, i.k) && n(i.x) && n(i.y)) &&
        (F.st !== 'party' || Array.isArray(F.who))
      )
    )
      delete s.fest;
    if (s.art && !(Array.isArray(s.art) && s.art.every(q => q && typeof q.title === 'string' && typeof q.by === 'string')))
      delete s.art;
    for (const c of s.cits) {
      if (c.hands && !DECO[c.hands] && !['basket', 'logs'].includes(c.hands)) c.hands = null;
      if (c.carve && !(n(c.carve.n) && typeof c.carve.what === 'string')) delete c.carve;
    }
  };
  Object.assign(L, { DECO, ART });
})(typeof window !== 'undefined' ? window : globalThis);
