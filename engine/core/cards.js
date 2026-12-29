/* LiveTown, turning raw descriptions (from Claude, a file or the rules) into valid towns, things, characters and events. */
(root => {
  'use strict';
  const L = root.LG;

  const {
    SIZES,
    NEEDS,
    MATS,
    AFF,
    SOFT,
    MATP,
    MATC,
    PARTS,
    COLORS,
    TRAITS,
    JOBS,
    str,
    num,
    hex,
    pick,
    CLIMATES,
    WALLS,
    ROOFS,
    normLaw,
    GENDERS,
    cap,
    GOALS
  } = L;

  function whoText(w, card) {
    if (w === 'everyone') return 'Everyone';
    const g = (card?.groups || []).find(x => x.toLowerCase() === w);
    if (g) return 'The ' + g + 's';
    return JOBS[w] !== undefined ? cap(w) + 's' : cap(w) + ' people';
  }
  // plain words for what a law bans or asks for
  const LAWSAY = {
    festival: 'hold a festival',
    arm: 'carry weapons',
    runover: 'run people over',
    perform: 'play music or put on a show',
    wager: 'gamble',
    gather: 'meet up with others',
    teach: 'share what they know',
    signal: 'send word to others',
    grow: 'tend plants',
    mourn: 'remember the dead',
    admire: 'stop to admire something',
    worship: 'pray',
    heal: 'look after their health',
    guard: 'keep watch',
    sit: 'sit and rest',
    craft: 'make something by hand',
    court: 'flirt',
    trade: 'trade with others'
  };
  const DUTY = {
    perform: 'plays music for whoever is near',
    worship: 'says a prayer',
    gather: 'waves the neighbours over',
    play: 'plays a quick game',
    celebrate: 'dances a few steps',
    mourn: 'stands in silence for the dead',
    admire: 'stops to admire the view',
    wager: 'bets on a coin toss',
    grow: 'waters a plant',
    craft: 'carves a bit of wood',
    sit: 'sits down for a while',
    teach: 'tells an old lesson',
    signal: 'waves to the hills',
    trade: 'swaps a small thing',
    guard: 'keeps watch for a while',
    wash: 'washes their hands'
  }; // done on the spot, so everyone is able to keep the law
  const lawSay = l => (l.deed ? l.deed.say : LAWSAY[l.act] || l.act);
  function lawText(l, card) {
    if (l.act === 'festival') return 'The town must hold a festival every autumn';
    const c = l.cond === 'at any time' ? (l.modal === 'must' ? ' every day' : '') : ' ' + l.cond;
    return (
      `${whoText(l.who, card)} ${l.modal} ${lawSay(l)}${c}` +
      (l.modal === 'may' ? '' : `, or ${l.pen === 'pay a fine' ? 'pay a fine of ' + l.fine : l.pen}`)
    );
  }

  function normWorld(raw, fallback) {
    raw = raw && typeof raw === 'object' ? raw : {};
    fallback = fallback || {};
    const climate = pick(raw.climate, Object.keys(CLIMATES), fallback.climate || 'temperate');
    const base = CLIMATES[climate],
      pal = {};
    for (const k in base) pal[k] = hex(raw.palette?.[k], base[k]);
    let groups = (Array.isArray(raw.groups) ? raw.groups : [])
      .map(g => str(g?.name ?? g, 18))
      .filter(Boolean)
      .slice(0, 3);
    if (groups.length < 2) groups = fallback.groups || ['Alder', 'Reed'];
    const w = {
      name: str(raw.name, 34, 'New town'),
      premise: str(raw.premise, 220),
      climate,
      palette: pal,
      groups,
      water: pick(raw.water, ['none', 'pond', 'river', 'coast'], 'pond'),
      weather: pick(raw.weather, ['none', 'snow', 'rain', 'dust', 'petals'], climate === 'frozen' ? 'snow' : 'none'),
      walls: pick(raw.walls, WALLS, 'wood'),
      roof: pick(raw.roof, ROOFS, 'gable'),
      economy: str(raw.economy, 90),
      tension: str(raw.tension, 120),
      hostility: num(raw.hostility, 0, 100, 40),
      wealth: num(raw.wealth, 0, 100, 40),
      res: {},
      laws: [],
      citizens: [],
      extra: [],
      size: pick(raw.size, Object.keys(SIZES), 'medium'),
      changed: str(raw.changed, 200)
    };
    for (const k of ['food', ...MATS]) w.res[k] = Math.round(num(raw.res?.[k], 0, 100, 50));
    w.laws = (Array.isArray(raw.laws) ? raw.laws : [])
      .map(l => normLaw(l, w))
      .filter(Boolean)
      .slice(0, 4);
    const seen = new Set();
    for (const c of Array.isArray(raw.citizens) ? raw.citizens : []) {
      const name = str(c?.name, 20);
      if (!name || seen.has(name) || w.citizens.length >= 14) continue;
      seen.add(name);
      const g = groups.findIndex(x => x.toLowerCase() === String(c.group || '').toLowerCase());
      w.citizens.push({
        name,
        age: Number.isFinite(+c.age) && c.age ? num(c.age, 18, 78, 35) : undefined,
        gender: pick(c.gender, GENDERS, ''),
        group: g < 0 ? w.citizens.length % groups.length : g,
        job: pick(c.job, Object.keys(JOBS), 'farmer'),
        traits: (Array.isArray(c.traits) ? c.traits : [])
          .map(t => String(t).toLowerCase())
          .filter(t => TRAITS[t])
          .slice(0, 3),
        ambition: str(c.ambition, 90),
        goal: pick(c.goal, Object.keys(GOALS), ''),
        secret: str(c.secret, 90)
      });
    }
    w.extra = (Array.isArray(raw.extra) ? raw.extra : [])
      .map(n => str(n, 20))
      .filter(n => n && !seen.has(n))
      .slice(0, 14);
    w.pop = Math.round(num(raw.pop, 8, 24, 14));
    return w;
  }

  /* ---------- Object cards: the world check ---------- */
  const dims = p => p.s;
  function normParts(list, size, notes) {
    const H = size / 2,
      out = [];
    let bad = 0,
      loose = 0;
    for (const r of Array.isArray(list) ? list : []) {
      const P = PARTS[String(r?.p || '').toLowerCase()];
      if (!P) {
        bad++;
        continue;
      }
      if (out.length >= 26) break;
      const s = P.d.map((d, i) => num(r.s?.[i], 0.04, i === 1 ? 2.6 : size, d));
      out.push({
        p: String(r.p).toLowerCase(),
        x: num(r.x, -H + s[0] / 2 > 0 ? 0 : -H + s[0] / 2, Math.max(0, H - s[0] / 2), 0),
        y: num(r.y, 0, 3.2, 0),
        z: num(r.z, Math.min(0, -H + s[2] / 2), Math.max(0, H - s[2] / 2), 0),
        s,
        r: num(r.r, -360, 360, 0),
        c: pick(r.c, COLORS, null),
        m: pick(r.m, Object.keys(MATP), P.m)
      });
    }
    // gravity: every part rests on the ground or another part, or touches one if it can hang
    out.sort((a, b) => a.y - b.y);
    out.forEach((a, i) => {
      let top = 0,
        touch = false;
      out.forEach((b, j) => {
        if (i === j) return;
        const ox = (a.s[0] + b.s[0]) / 2 - Math.abs(a.x - b.x),
          oz = (a.s[2] + b.s[2]) / 2 - Math.abs(a.z - b.z),
          bt = b.y + b.s[1];
        if (j < i && ox > 0.02 && oz > 0.02 && bt <= a.y + 0.25) top = Math.max(top, bt);
        if (ox > -0.14 && oz > -0.14 && a.y < bt + 0.14 && a.y + a.s[1] > b.y - 0.14) touch = true;
      });
      if (a.y > top + 0.06 && !(PARTS[a.p].hang && touch)) {
        a.y = top;
        loose++;
      } else if (a.y < top && a.y > top - 0.06) a.y = top;
    });
    if (bad) notes.push(`${bad} unknown part${bad > 1 ? 's' : ''} left out`);
    if (loose) notes.push(`${loose} floating part${loose > 1 ? 's' : ''} dropped into place`);
    return out;
  }
  function deriveProps(parts, claimed) {
    const P = new Set(),
      n = {};
    let roof = 0,
      wall = 0,
      vol = {},
      tot = 0,
      h = 0;
    for (const a of parts) {
      n[a.p] = 1;
      (PARTS[a.p].p || []).forEach(x => P.add(x));
      const v = a.s[0] * a.s[1] * a.s[2];
      tot += v;
      for (const m of MATP[a.m]) vol[m] = (vol[m] || 0) + v;
      if (['gable', 'flat', 'cone', 'dome'].includes(a.p)) roof = 1;
      if (['box', 'wall', 'tower'].includes(a.p)) wall += a.p === 'wall' ? 1 : 3;
      h = Math.max(h, a.y + a.s[1]);
    }
    for (const m in vol) if (vol[m] > tot * 0.3) P.add(m);
    if (roof && wall >= 2) {
      P.add('shelter');
      if (wall >= 3) P.add('private');
    }
    if (h > 2) P.add('tall');
    if (n.wheel && parts.filter(a => a.p === 'wheel').length >= 2 && !P.has('heavy')) P.add('mobile');
    if (P.has('floats')) P.delete('heavy');
    for (const c of Array.isArray(claimed) ? claimed : []) if (SOFT.includes(c)) P.add(c);
    if (P.has('quiet') && P.has('loud')) P.delete('quiet');
    return [...P];
  }
  function costOf(parts) {
    const c = { wood: 0, stone: 0, metal: 0, cloth: 0 };
    for (const a of parts) {
      const k = MATC[a.m];
      if (k) c[k] += 1.2 * Math.cbrt(a.s[0] * a.s[1] * a.s[2]);
    }
    for (const k in c) c[k] = Math.ceil(c[k]);
    return c;
  }
  /* Returns {card, errors, notes}. Errors are written so that Claude can act on them. */
  function checkCard(raw, s, opt = {}) {
    const errors = [],
      notes = [];
    raw = raw && typeof raw === 'object' ? raw : {};
    const size = Math.round(num(raw.size, 1, 3, 2)),
      parts = normParts(raw.parts, size, notes);
    if (parts.length < 2) errors.push('It needs at least 2 parts from the kit.');
    let aff = [...new Set((Array.isArray(raw.uses) ? raw.uses : []).map(a => String(a).toLowerCase()))];
    const unknown = aff.filter(a => !AFF[a]);
    aff = aff.filter(a => AFF[a]).slice(0, 4);
    if (unknown.length && s) {
      s.stats.unexpressed.push(...unknown.slice(0, 3));
      notes.push('No such use in this world: ' + unknown.slice(0, 3).join(', '));
    }
    const have = new Set(parts.map(p => p.p));
    const ok = aff.filter(a => AFF[a].need.some(n => have.has(n)));
    for (const a of aff) if (!ok.includes(a)) errors.push(`Nobody can "${a}" here: add one of ${AFF[a].need.join(', ')}.`);
    if (!aff.length) errors.push('It has no use. Choose 1 to 4 uses from the list.');
    const props = deriveProps(parts, raw.props),
      water = raw.place === 'water';
    if (water && !props.includes('floats')) errors.push('It is placed on water but has no raft, so it would sink.');
    if (water && s && !s.tiles.includes(2)) errors.push('This town has no open water. Place it on land.');
    const card = {
      name: str(raw.name, 36, 'Unnamed thing'),
      idea: str(raw.idea, 160),
      effect: str(raw.effect, 160),
      size,
      parts,
      aff: ok,
      claimed: (Array.isArray(raw.props) ? raw.props : []).filter(p => SOFT.includes(p)),
      props,
      price: Math.round(num(raw.price, 0, 8, 1)),
      water,
      cost: costOf(parts),
      sign: typeof raw.sign === 'string' ? raw.sign : ''
    };
    if (s && !opt.builtin) {
      const key = c => c.aff.slice().sort() + '|' + [...new Set(c.parts.map(p => p.p))].sort();
      const dup = s.objs.find(
        o => o.status !== 'ruin' && (key(o.card) === key(card) || o.card.name.toLowerCase() === card.name.toLowerCase())
      );
      if (dup) errors.push(`It duplicates "${dup.card.name}". Change its parts or uses.`);
    }
    return { card, errors, notes };
  }
  // The simpler version used when repairs run out
  function simplify(raw, s) {
    const r = JSON.parse(JSON.stringify(raw || {}));
    r.parts = (Array.isArray(r.parts) ? r.parts : []).filter(p => PARTS[String(p?.p).toLowerCase()]).slice(0, 14);
    if (!r.parts.length) r.parts = [{ p: 'platform' }, { p: 'awning', y: 0.7 }];
    r.uses = (Array.isArray(r.uses) ? r.uses : []).filter(a => AFF[a]).slice(0, 3);
    if (!r.uses.length) r.uses = ['gather'];
    for (const a of r.uses)
      if (!r.parts.some(p => AFF[a].need.includes(p.p))) r.parts.push({ p: AFF[a].need[0], x: 0.3, z: 0.4 });
    if (r.place === 'water') {
      if (s && !s.tiles.includes(2)) r.place = 'land';
      else if (!r.parts.some(p => p.p === 'raft')) r.parts.unshift({ p: 'raft' });
    }
    let c = checkCard(r, s);
    if (c.errors.some(e => e.startsWith('It duplicates'))) {
      r.name = str(r.name, 28, 'Thing') + ' II';
      r.parts.push({ p: 'flag', x: -0.5, z: -0.5 }, { p: 'pot', x: 0.5, z: -0.5 });
      c = checkCard(r, s);
    }
    return c;
  }

  /* ---------- Characters: people, animals and stranger beings ---------- */
  // A character carries uses with them, so meeting them changes others just as visiting a place does.
  const OFFER = {
    eat: 'Get food from',
    drink: 'Get a drink from',
    sit: 'Rest beside',
    warm: 'Warm up beside',
    gather: 'Join the circle around',
    play: 'Play with',
    perform: 'Perform with',
    worship: 'Pray with',
    teach: 'Learn from',
    heal: 'Be treated by',
    guard: 'Shelter with',
    hide: 'Hide with',
    trade: 'Trade with',
    grow: 'Tend plants with',
    admire: 'Admire',
    wash: 'Get cleaned up by',
    signal: 'Send word through',
    mourn: 'Mourn with',
    celebrate: 'Celebrate with'
  };
  const CPROPS = {
    hot: 'may set flammable things nearby on fire',
    warm: 'makes people nearby feel safer',
    bright: 'makes people nearby feel safer at night',
    loud: 'costs people nearby their rest',
    quiet: 'adds a little meaning for people nearby',
    fragrant: 'draws people from further away',
    sacred: 'adds meaning for people nearby'
  };
  const BODIES = ['person', 'beast', 'bird', 'spirit', 'robot'],
    FEATURES = ['wings', 'horns', 'tail', 'ears', 'beard', 'crown', 'cape', 'staff', 'spikes', 'antenna', 'mane', 'pack'];
  function checkCharacter(raw, s, w) {
    const errors = [],
      notes = [];
    raw = raw && typeof raw === 'object' ? raw : {};
    w = w || s.card;
    const name = str(raw.name, 26),
      arr = v => (Array.isArray(v) ? v.map(x => String(x).toLowerCase().trim()) : []),
      asked = [...new Set(arr(raw.offers))],
      offers = asked.filter(a => OFFER[a]).slice(0, 3),
      odd = asked.filter(a => !OFFER[a]);
    if (!name) errors.push('The character needs a name.');
    if (s.cits.some(c => c.name.toLowerCase() === name.toLowerCase()))
      errors.push(`Someone called ${name} already lives here. Choose another name.`);
    if (odd.length) {
      s.stats.unexpressed.push(...odd.slice(0, 3));
      notes.push('Cannot be offered by a character here: ' + odd.slice(0, 3).join(', '));
    }
    if (!offers.length) errors.push('They would change nothing here. Give them 1 to 3 offers from the list.');
    const body = pick(raw.body, BODIES, 'person'),
      L = raw.look && typeof raw.look === 'object' ? raw.look : {},
      g = w.groups.findIndex(x => x.toLowerCase() === String(raw.group || '').toLowerCase());
    const ties = (Array.isArray(raw.ties) ? raw.ties : [])
      .map(t => {
        const n = String(t?.name || '').toLowerCase(),
          k =
            n &&
            (s.cits.find(c => c.name.toLowerCase() === n) ||
              s.cits.find(c => c.name.toLowerCase().split(' ')[0] === n.split(' ')[0]));
        return k ? { id: k.id, feel: Math.round(num(t.feel, -90, 90, 0)), why: str(t.why, 110) } : null;
      })
      .filter(Boolean)
      .slice(0, 4);
    return {
      errors,
      notes,
      card: {
        name: name || 'Nobody',
        gender: pick(raw.gender, GENDERS, ''),
        idea: str(raw.idea, 170),
        effect: str(raw.effect, 170),
        body,
        size: num(raw.size, 0.55, 2, body === 'person' ? 1 : 0.9),
        child:
          raw.child === true ||
          /\b(child|kid|baby|toddler|boy|girl|teen\w*|criança|menin[oa]|bebê)\b/i.test(`${raw.idea || ''} ${raw.name || ''}`),
        group: g < 0 ? s.nid % w.groups.length : g,
        job: pick(raw.job, Object.keys(JOBS), 'wanderer'),
        traits: [...new Set(arr(raw.traits))].filter(t => TRAITS[t]).slice(0, 3),
        ambition: str(raw.ambition, 90),
        goal: pick(raw.goal, Object.keys(GOALS), ''),
        secret: str(raw.secret, 90),
        offers,
        props: [...new Set(arr(raw.props))].filter(p => CPROPS[p]).slice(0, 3),
        price: Math.round(num(raw.price, 0, 5, 0)),
        ties,
        look: {
          body: hex(L.body, ''),
          skin: hex(L.skin, ''),
          accent: hex(L.accent, ''),
          features: arr(L.features)
            .filter(f => FEATURES.includes(f))
            .slice(0, 4)
        }
      }
    };
  }
  function simplifyCharacter(raw, s) {
    const r = { ...(raw && typeof raw === 'object' ? raw : {}) },
      body = pick(r.body, BODIES, 'person');
    r.offers = (Array.isArray(r.offers) ? r.offers : []).filter(a => OFFER[a]);
    if (!r.offers.length)
      r.offers = [{ person: 'gather', beast: 'play', bird: 'admire', spirit: 'worship', robot: 'guard' }[body]];
    let n = str(r.name, 22, 'Newcomer'),
      i = 2;
    while (s.cits.some(c => c.name.toLowerCase() === (r.name = i > 2 ? n + ' ' + (i - 1) : n).toLowerCase())) i++;
    return checkCharacter(r, s);
  }

  /* ---------- Events: weather, disasters, wonders and customs ---------- */
  const LOOKS = {
    tornado: 'path',
    swarm: 'path',
    parade: 'path',
    meteors: 'strikes',
    storm: 'strikes',
    quake: 'town',
    flood: 'town',
    fog: 'town',
    blizzard: 'town',
    heat: 'town',
    eclipse: 'town',
    lights: 'town'
  };
  function checkEvent(raw, s) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const errors = [],
      notes = [],
      o = v => (v && typeof v === 'object' ? v : {}),
      look = pick(raw.look, Object.keys(LOOKS), 'storm'),
      needs = {},
      res = {};
    for (const n of NEEDS) {
      const v = Math.round(num(o(raw.needs)[n], -50, 50, 0));
      if (v) needs[n] = v;
    }
    for (const n of ['food', ...MATS]) {
      const v = Math.round(num(o(raw.res)[n], -60, 60, 0));
      if (v) res[n] = v;
    }
    const card = {
      name: str(raw.name, 34),
      idea: str(raw.idea, 170),
      memory: str(raw.memory, 130),
      effect: str(raw.effect, 170),
      look,
      reach: LOOKS[look],
      hours: num(raw.hours, 1, 72, 6),
      radius: num(raw.radius, 1.2, 4.5, 2.4),
      harm: Math.round(num(raw.harm, 0, 100, 0)),
      lift: raw.lift === true,
      fire: raw.fire === true,
      needs,
      res,
      bond: Math.round(num(raw.bond, -20, 20, 0)),
      work: num(raw.work, 0, 2, 1),
      every: Math.round(num(raw.every, 0, 30, 0))
    };
    if (card.reach === 'path') card.hours = Math.min(card.hours, 24);
    if (!card.name) errors.push('The event needs a name.');
    if (
      !card.harm &&
      !card.lift &&
      !card.fire &&
      !card.bond &&
      card.work === 1 &&
      !Object.keys(needs).length &&
      !Object.keys(res).length
    )
      errors.push('It would change nothing. Give it at least one effect: harm, lift, fire, needs, res, bond or work.');
    if ((s.recur || []).some(r => r.card.name.toLowerCase() === card.name.toLowerCase()))
      errors.push(`"${card.name}" already happens here regularly. Make something different.`);
    return { card, errors, notes };
  }
  function simplifyEvent(raw, s) {
    const r = { ...(raw && typeof raw === 'object' ? raw : {}) };
    r.name = str(r.name, 30, 'Strange weather');
    r.harm = Math.round(num(r.harm, 0, 100, 0) * 0.4);
    r.fire = false;
    r.every = 0;
    if (checkEvent(r, s).errors.length) {
      r.needs = { meaning: 10, safety: -10 };
      r.name += ' ';
    }
    if ((s.recur || []).some(x => x.card.name.toLowerCase() === r.name.trim().toLowerCase())) r.name = r.name.trim() + ' again';
    return checkEvent(r, s);
  }

  /* ---------- Built-in cards ---------- */
  function Builtins(w) {
    const m = w.walls,
      rf = w.roof,
      roofM = rf === 'dome' ? 'stone' : m === 'cloth' ? 'cloth' : 'wood',
      tall = rf === 'cone' ? 0.85 : rf === 'flat' ? 0.1 : 0.6;
    const house = (sx, h, sz) => [
      { p: 'box', s: [sx, h, sz], m, c: 'wall' },
      { p: rf, y: h, s: [sx + 0.2, tall, sz + 0.2], m: roofM, c: 'roof' },
      { p: 'door', x: sx * 0.2, z: sz / 2 + 0.03, c: 'trim' },
      { p: 'window', x: -sx * 0.24, y: h * 0.42, z: sz / 2 + 0.03 },
      { p: 'window', x: sx / 2 + 0.03, y: h * 0.42, z: 0, r: 90 }
    ];
    return {
      home: i => ({
        name: `${['North', 'Corner', 'Long', 'Low', 'Old', 'Crooked', 'Quiet', 'East'][i % 8]} house`,
        size: 2,
        uses: ['sleep'],
        parts: [
          ...house(1.35 + (i % 3) * 0.15, 0.75 + (i % 2) * 0.2, 1.25),
          { p: 'bed', x: -0.3, z: -0.1 },
          i % 2 ? { p: 'chimney', x: -0.4, y: 0.85, z: -0.3, s: [0.2, 0.75, 0.2], c: 'dark' } : { p: 'barrel', x: -0.8, z: 0.75 }
        ],
        price: 0,
        home: 1
      }),
      kitchen: {
        name: 'Common kitchen',
        size: 3,
        uses: ['eat', 'warm'],
        price: 1,
        parts: [
          ...house(1.9, 0.9, 1.4).map(p => ({ ...p, z: (p.z || 0) - 0.5 })),
          { p: 'oven', x: -0.9, z: 0.8, c: 'accent' },
          { p: 'table', x: 0.45, z: 0.9 },
          { p: 'bench', x: 0.45, z: 1.3 },
          { p: 'chimney', x: -0.6, y: 1, z: -0.7, s: [0.22, 0.9, 0.22], c: 'dark' }
        ]
      },
      market: {
        name: 'Market',
        size: 3,
        uses: ['trade', 'gather'],
        price: 1,
        parts: [
          { p: 'counter', x: -0.8, z: -0.6 },
          { p: 'awning', x: -0.8, y: 0.85, z: -0.5, s: [1.1, 0.25, 0.8], c: 'accent' },
          { p: 'pillar', x: -1.3, z: -0.2, m: 'wood', c: 'trim', s: [0.08, 0.9, 0.08] },
          { p: 'pillar', x: -0.3, z: -0.2, m: 'wood', c: 'trim', s: [0.08, 0.9, 0.08] },
          { p: 'counter', x: 0.75, z: 0.6 },
          { p: 'awning', x: 0.75, y: 0.85, z: 0.7, s: [1.1, 0.25, 0.8], c: 'roof' },
          { p: 'pillar', x: 0.25, z: 1, m: 'wood', c: 'trim', s: [0.08, 0.9, 0.08] },
          { p: 'pillar', x: 1.25, z: 1, m: 'wood', c: 'trim', s: [0.08, 0.9, 0.08] },
          { p: 'crate', x: -0.9, z: 0.7 },
          { p: 'crate', x: -0.55, z: 0.95 },
          { p: 'barrel', x: 0.9, z: -0.8 }
        ]
      },
      shrine: {
        name: 'Shrine',
        size: 2,
        uses: ['worship', 'mourn'],
        price: 0,
        props: ['sacred', 'quiet'],
        parts: [
          { p: 'platform', s: [1.7, 0.18, 1.7], m: 'stone', c: 'light' },
          { p: 'statue', y: 0.18, c: 'light' },
          { p: 'pillar', x: -0.65, y: 0.18, z: -0.65, c: 'light' },
          { p: 'pillar', x: 0.65, y: 0.18, z: -0.65, c: 'light' },
          { p: 'lantern', x: -0.6, y: 0.18, z: 0.6 },
          { p: 'lantern', x: 0.6, y: 0.18, z: 0.6 },
          { p: 'flowers', y: 0.18, z: 0.55 }
        ]
      },
      well: {
        name: 'Well',
        size: 1,
        uses: ['drink', 'wash'],
        price: 0,
        parts: [
          { p: 'basin', s: [0.75, 0.34, 0.75], m: 'stone', c: 'light' },
          { p: 'pillar', x: -0.32, s: [0.07, 1, 0.07], m: 'wood', c: 'trim' },
          { p: 'pillar', x: 0.32, s: [0.07, 1, 0.07], m: 'wood', c: 'trim' },
          { p: 'gable', y: 1, s: [0.95, 0.3, 0.7], c: 'roof' }
        ]
      },
      workshop: {
        name: 'Workshop',
        size: 2,
        uses: ['work', 'craft'],
        price: 0,
        workshop: 1,
        parts: [
          { p: 'wall', z: -0.7, s: [1.6, 1, 0.12], m, c: 'wall' },
          { p: 'pillar', x: -0.7, z: 0.6, s: [0.1, 1, 0.1], m: 'wood', c: 'trim' },
          { p: 'pillar', x: 0.7, z: 0.6, s: [0.1, 1, 0.1], m: 'wood', c: 'trim' },
          { p: 'flat', y: 1, s: [1.8, 0.1, 1.7], c: 'roof' },
          { p: 'table', z: 0.1, s: [0.8, 0.36, 0.4] },
          { p: 'gear', x: -0.4, y: 0.4, z: -0.6, c: 'dark' },
          { p: 'crate', x: 0.5, z: -0.4 }
        ]
      }
    };
  }
  const _check = checkCard; // keep the two builtin-only flags through checking
  function checkCardB(raw, s, o) {
    const r = _check(raw, s, o);
    if (o?.builtin) {
      if (raw.home) r.card.home = 1;
      if (raw.workshop) r.card.workshop = 1;
      if (raw.power) r.card.power = 1;
    }
    return r;
  }
  checkCard = checkCardB; // eslint-disable-line no-func-assign
  Object.assign(L, {
    whoText,
    LAWSAY,
    lawSay,
    DUTY,
    lawText,
    normWorld,
    normParts,
    checkCard,
    simplify,
    OFFER,
    CPROPS,
    BODIES,
    FEATURES,
    checkCharacter,
    simplifyCharacter,
    LOOKS,
    checkEvent,
    simplifyEvent,
    Builtins
  });
})(typeof window !== 'undefined' ? window : globalThis);
