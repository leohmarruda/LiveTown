/* LiveTown, how people take what happens: fear, blame, prejudice, falling in love, exercise, travelling vendors and the autumn festival.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, Sim, isChild, romance, MATS, clamp } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });
  const first = c => c.name.split(' ')[0],
    person = c => !['beast', 'bird'].includes(c.body),
    hash = (c, k) => Math.abs((c.look * 991 * k) % 1),
    T = (c, x) => c.traits.includes(x);
  const GYM = ['stretches', 'star jumps', 'push-ups', 'squats'],
    VENDORS = ['Bastian', 'Marisol', 'Old Hendrik', 'Zahra', 'Tomé', 'Agnes', 'Ravi', 'Ludmila'],
    FEAR = {
      fire: { k: 'blaze', v: 9, d: 5.5, say: 'the fire' },
      storm: { k: 'storm', v: 1.9, d: 0, say: 'the storm' },
      violence: { k: 'terror', v: 9, d: 5, say: 'the fighting' }
    };
  Object.assign(Sim.prototype, {
    stepSociety() {
      const s = this.s,
        t = s.t;
      if (s.lawA == null) {
        s.lawA = 1;
        if (!s.laws.some(l => l.act === 'festival'))
          s.laws.push({
            who: 'everyone',
            modal: 'must',
            act: 'festival',
            cond: 'every autumn',
            pen: 'be shamed',
            fine: 1,
            id: s.nid++,
            by: null,
            day: 0,
            broken: 0
          });
      }
      if (t % DAY === 97 && this.season === 2 && !s.fest && s.laws.some(l => l.act === 'festival' && l.written !== false)) {
        const y = Math.floor((t + s.sky.off) / (DAY * L.SEASON * 4));
        if (s.lastFest !== y) {
          s.lastFest = y;
          this.log('law', 'It is autumn, and the law calls for a festival.');
          this.holdFest();
        }
      }
      this.stepVendor();
      for (const m of MATS.concat('food')) {
        if (this.storeOf(m) < 1 && t % 48 === 0 && s.t > 400) this.woe(`the lack of ${m}`);
      }
      if (t % 48 === 30) {
        const ill = s.cits.filter(c => c.sick?.v > 28).length;
        if (ill > 2) this.woe('the illness going around');
      }
      if (t % 4 === 0) this.stepFear();
      if (t % 12 === 6)
        for (const c of s.cits) {
          if (c.fit) c.fit = Math.max(0, c.fit - 0.035);
          if (c.crush && !this.smitten(c)) delete c.crush;
          if (isChild(c) || c.baby || !person(c) || c.crush || c.b0 == null || c.sorrow > 0.35 || c.act?.aff === 'sleep')
            continue;
          for (const k of s.cits) {
            if (
              k === c ||
              !romance(c, k) ||
              k.b0 == null ||
              k.id === c.partner ||
              Math.abs(c.b0 - k.b0) > L.YEAR * 14 ||
              Math.hypot(k.x - c.x, k.y - c.y) > 6
            )
              continue;
            const a = this.drawn(c, k),
              taken = c.partner && this.c(c.partner);
            if (a < 20 || (c.rel[k.id] || 0) < 4) continue;
            if (
              this.rnd() <
              0.06 * (a / 45) * (taken ? (c.style === 'open' ? 0.4 : 0.05) : 1) * (this.biasTo(c, k.group) > 50 ? 0.5 : 1)
            ) {
              this.fall(c, k);
              break;
            }
          }
        }
    },

    societyBias(c, o) {
      let v = 0;
      const k = o.to && this.c(o.to);
      if (k && k.group !== c.group && ['chat', 'joke', 'games', 'hug', 'gift', 'support', 'court', 'nurse'].includes(o.act))
        v -= this.biasTo(c, k.group) * 0.07;
      if (c.dread > 40 && !['shelter', 'sleep', 'eat', 'care'].includes(o.act)) v -= (c.dread - 40) * 0.3;
      const m = this.smitten(c);
      if (m && k === m) v += { court: 10, chat: 8, gift: 8, joke: 6, games: 6, hug: 5 }[o.act] || 0;
      return v;
    },
    societyOptions(c, push, ph) {
      const s = this.s,
        D = q => Math.abs(q.x - c.x) + Math.abs(q.y - c.y);
      if (c.baby || !person(c) || ph === 'night') return;
      const P = this.pers(c);
      if (!isChild(c)) {
        for (const w of s.woe || []) {
          if (s.t - w.t > 80 || w.n > 3 || c.did.blame || w.by === c.id) continue;
          const temper =
            (100 - P.agree) * 0.12 +
            P.neuro * 0.05 +
            (T(c, 'hot-tempered') ? 6 : 0) +
            (T(c, 'proud') ? 3 : 0) -
            (T(c, 'kind') ? 9 : 0) -
            (T(c, 'honest') ? 4 : 0) +
            (c.stress || 0) * 0.06;
          if (temper < 5) continue;
          const k = this.scapegoat(c, w);
          if (!k || k.act?.aff === 'sleep' || this.sheltered(k) || D(k) > 18) continue;
          push({
            act: 'blame',
            to: k.id,
            cs: w.id,
            x: k.x,
            y: k.y,
            score: 15 + temper + this.biasTo(c, k.group) * 0.06 - D(k) * 0.3,
            label: `Blame ${k.name} for ${w.what}`,
            why:
              this.biasTo(c, k.group) > 35 && k.group !== c.group
                ? `“It is always the ${s.card.groups[k.group]}s”`
                : 'Someone has to be at fault'
          });
        }
        const V = s.vendor;
        if (V?.st === 'sell' && V.stock > 0 && !(c.did.buy > 1) && (s.treasury >= V.price || this.purse(c) > V.price + 8))
          push({
            act: 'buy',
            x: Math.round(V.x) + (c.id % 2 ? 1 : 0),
            y: Math.round(V.y) + 1,
            score:
              26 +
              (c.job === 'trader' ? 7 : 0) +
              Math.max(0, 14 - this.storeOf(V.res)) * 0.5 -
              D(V) * 0.25 -
              s.cits.filter(q => q !== c && q.act?.act === 'buy').length * 7,
            label: `Buy ${V.res} from ${V.name}`,
            why: `The town is short of ${V.res}`
          });
      }
      if (
        !c.did.exercise &&
        !['storm', 'rain', 'heat'].includes(this.sky) &&
        this.temp > -13 &&
        ['morning', 'evening', 'supper', 'free'].includes(ph) !== false &&
        ph !== 'work' &&
        !(c.sick?.v > 20) &&
        (c.health ?? 100) > 45 &&
        !c.expecting &&
        this.rnd() < 0.7
      ) {
        const want =
          2 +
          (P.disc - 45) * 0.13 +
          (T(c, 'lazy') ? -8 : 0) +
          (c.stress || 0) * 0.06 +
          hash(c, 11) * 7 -
          ((this.age(c) ?? 30) > 66 ? 3 : 0) +
          (isChild(c) ? 2 : 0);
        if (want > 3) {
          const run = hash(c, 13) > 0.55 && (this.age(c) ?? 30) < 70,
            m = N / 2 - 1,
            p = run
              ? [
                  [3, m],
                  [N - 4, m + 1],
                  [m, N - 4],
                  [m + 1, 3]
                ][(c.id + this.day) % 4]
              : this.artSpot(c, 'dance');
          if (p)
            push({
              act: run ? 'jog' : 'exercise',
              what: run ? 'a run' : GYM[(c.id + this.day) % 4],
              x: p[0],
              y: p[1],
              score: 19 + want,
              label: run ? 'Go for a run' : `Do ${GYM[(c.id + this.day) % 4]}`,
              why: 'It keeps them well'
            });
        }
      }
    },
    societyFinish(c, a, k) {
      const s = this.s,
        up = (n, v) => (c.needs[n] = clamp(c.needs[n] + v));
      if (a.act === 'exercise' || a.act === 'jog') {
        c.did.exercise = 1;
        c.fit = Math.min(20, (c.fit || 0) + (a.act === 'jog' ? 2.2 : 1.7));
        c.health = Math.min(100, (c.health ?? 100) + 3);
        if (c.stress) c.stress = clamp(c.stress - 6);
        up('rest', -3);
        up('status', 2);
        s.stats.workouts = (s.stats.workouts || 0) + 1;
        return true;
      }
      if (a.act === 'buy') {
        const V = s.vendor;
        if (V?.st === 'sell' && V.stock > 0 && Math.hypot(V.x - c.x, V.y - c.y) < 3) {
          let paid = 0;
          const mine = ['food', 'wood'].includes(V.res) ? this.mk[V.res] : null;
          if (mine && this.mk.purse >= V.price + 5) {
            this.mk.purse -= V.price;
            paid = 1;
          } else if (s.treasury >= V.price) {
            s.treasury -= V.price;
            this.book('vendors', -V.price);
            paid = 1;
          } else if (this.purse(c) >= V.price) {
            this.draw(c, V.price);
            if (c.money >= V.price) {
              c.money -= V.price;
              paid = 2;
            }
          }
          if (paid) {
            V.money += V.price;
            V.stock--;
            V.sold++;
            if (mine) mine.stock += 5;
            else s.res[V.res] += 5;
            up('status', paid === 2 ? 14 : 5);
            up('meaning', 3);
            if (paid === 2) {
              this.remember(c, `I paid ${V.price} of my own coins for ${V.res}, for everyone.`, 4);
              for (const q of s.cits) if (q !== c && !q.baby && this.rnd() < 0.3) this.relate(q, c, 3);
            }
          }
        }
        return true;
      }
      if (a.act !== 'blame') return false;
      const w = (s.woe || []).find(w => w.id === a.cs);
      if (!k || !w) return true;
      w.n++;
      w.goat = k.id;
      s.stats.blames = (s.stats.blames || 0) + 1;
      const right = w.by === k.id,
        pre = this.biasTo(c, k.group);
      if (this.wrong == null) this.wrong = 0;
      this.relate(k, c, -14);
      this.trusting(k, c, -8);
      this.feel(k, right ? 'sad' : 'angry', 24);
      k.needs.status = clamp(k.needs.status - 10);
      k.needs.belonging = clamp(k.needs.belonging - 8);
      if (k.stress != null && k.load != null) k.stress = clamp(k.stress + 7);
      this.remember(k, `${c.name} blamed me for ${w.what}${right ? '' : '. I had nothing to do with it'}.`, 5);
      this.relate(c, k, -6);
      if (k.group !== c.group) {
        this.shiftBias(k, c.group, 5);
        this.shiftBias(c, k.group, 2);
      }
      const see = s.cits.filter(
          q => q !== c && q !== k && !q.baby && person(q) && Math.hypot(q.x - c.x, q.y - c.y) < 6 && q.act?.aff !== 'sleep'
        ),
        A = [],
        B = [];
      for (const q of see) {
        const lean =
          this.biasTo(q, k.group) * 0.5 -
          (q.rel[k.id] || 0) * 0.5 +
          (q.rel[c.id] || 0) * 0.3 +
          (right ? 40 : 0) -
          (T(q, 'kind') ? 15 : 0) -
          (T(q, 'honest') ? 12 : 0);
        if (lean > 22) {
          A.push(q);
          this.relate(q, k, -5);
        } else if (lean < 0) {
          B.push(q);
          this.relate(q, c, -4);
          this.relate(k, q, 5);
        }
      }
      this.log(
        'feud',
        `${c.name} blames ${k.name} for ${w.what}${right ? '' : ', without any proof'}.${B[0] ? ` ${B[0].name} speaks up for ${first(k)}.` : A[0] ? ` ${A[0].name} agrees.` : ''}`,
        [c.id, k.id]
      );
      if (!right && pre > 35 && this.rnd() < 0.5 && this.ashamed && T(c, 'honest')) this.ashamed(c, 'lie', 0.5);
      return true;
    }
  });
  // good and bad moments between two groups slowly change what people think of the whole group
  const relate = Sim.prototype.relate;
  Sim.prototype.relate = function (a, b, d) {
    relate.call(this, a, b, d);
    if (a.group !== b.group && !a.baby && Math.abs(d) >= 3 && person(a))
      this.shiftBias(a, b.group, d > 0 ? -d * 0.05 : -d * 0.07);
  };
  const coins = Sim.prototype.coins;
  Sim.prototype.coins = function () {
    return coins.call(this) + (this.s.vendor?.money || 0);
  };
  const die = Sim.prototype.die;
  Sim.prototype.die = function (k, by, seen, cause) {
    const n = k.name;
    die.call(this, k, by, seen, cause);
    if (cause && cause !== 'old age') this.woe(`the death of ${n}`);
  };
  const ASK = [
    ['exercise', /\b(exercise|work out|workout|push-?ups|squats|star jumps|stretch|exercite|exercício|alongue|flexões)\b/i],
    ['jog', /\b(jog|go for a run|corra|correr)\b/i],
    ['blame', /\b(blame|accuse|culpe|acuse)\b/i],
    ['buy', /\b(buy|compre)\b.*\b(vendor|vendedor|food|wood|stone|metal|cloth|comida|madeira)\b/i]
  ];
  L.ORDERS.push(...ASK.map(a => a[0]));
  const rule = L.ruleOrder;
  L.ruleOrder = (sim, c, text) => {
    const P = String(text)
        .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
        .filter(x => x.trim())
        .slice(0, 4),
      hit = t => ASK.find(a => a[1].test(t));
    if (!P.some(hit)) return rule(sim, c, text);
    return P.flatMap(t => {
      const k = hit(t);
      return k ? [{ act: k[0], target: k[0] === 'blame' ? sim.find(t, c)?.person?.name || '' : '', what: t }] : rule(sim, c, t);
    });
  };
  const resolve = Sim.prototype.resolve;
  Sim.prototype.resolve = function (c, st) {
    const k = st.act,
      why = 'You asked for it',
      s = this.s;
    if (!ASK.some(a => a[0] === k)) return resolve.call(this, c, st);
    if (c.baby) return { error: `${c.name} is a baby.` };
    if (k === 'exercise') {
      const w = GYM.find(g => new RegExp(g.slice(0, 5), 'i').test(st.what || '')) || GYM[c.id % 4],
        p = this.artSpot(c, 'dance') || [Math.round(c.x), Math.round(c.y)];
      return { act: k, what: w, x: p[0], y: p[1], label: `Do ${w}`, why };
    }
    if (k === 'jog') {
      const m = N / 2 - 1,
        p = [
          [3, m],
          [N - 4, m + 1],
          [m, N - 4],
          [m + 1, 3]
        ].sort((a, b) => Math.hypot(b[0] - c.x, b[1] - c.y) - Math.hypot(a[0] - c.x, a[1] - c.y))[0];
      return { act: k, x: p[0], y: p[1], label: 'Go for a run', why };
    }
    if (k === 'buy') {
      const V = s.vendor;
      return V?.st !== 'sell' || V.stock < 1
        ? { error: 'There is no vendor in town.' }
        : { act: k, x: Math.round(V.x), y: Math.round(V.y) + 1, label: `Buy ${V.res} from ${V.name}`, why };
    }
    const q = this.find(st.target, c)?.person;
    if (!q || q === c) return { error: 'Tell them who to blame.' };
    if (isChild(q)) return { error: 'Nobody blames a child for that.' };
    let w = (s.woe || [])[s.woe?.length - 1];
    if (!w) {
      this.woe('everything that goes wrong here');
      w = s.woe[s.woe.length - 1];
    }
    return { act: k, to: q.id, cs: w.id, x: q.x, y: q.y, label: `Blame ${q.name} for ${w.what}`, why };
  };
  L.checkSociety = s => {
    const n = v => typeof v === 'number',
      V = s.vendor;
    if (
      V &&
      !(
        typeof V.name === 'string' &&
        ['in', 'sell', 'out'].includes(V.st) &&
        ['x', 'y', 'px', 'py', 'stock', 'price', 'money', 'sold', 'look'].every(k => n(V[k])) &&
        [...MATS, 'food'].includes(V.res) &&
        (V.path == null || (Array.isArray(V.path) && V.path.every(Number.isInteger)))
      )
    ) {
      if (n(V.money)) s.treasury += V.money;
      delete s.vendor;
    }
    if (s.woe && !(Array.isArray(s.woe) && s.woe.every(w => w && typeof w.what === 'string' && n(w.t) && n(w.id)))) delete s.woe;
    for (const c of s.cits) {
      if (c.bias && !(typeof c.bias === 'object' && Object.values(c.bias).every(n))) delete c.bias;
      if (c.crush && !(n(c.crush.id) && n(c.crush.t))) delete c.crush;
      for (const f of ['dread', 'fit', 'shock']) if (c[f] != null && !n(c[f])) delete c[f];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
