/* LiveTown, writing and checking saved towns. */
(root => {
  'use strict';
  const L = root.LG;

  const {
    clamp,
    SIZES,
    setSize,
    NEEDS,
    AFF,
    PROPS,
    PARTS,
    TRAITS,
    JOBS,
    RIDES,
    PETS,
    WILD,
    hex,
    pick,
    CLIMATES,
    SKIES,
    LOOKS,
    MARKS,
    GOALS,
    Sim
  } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  /* Opening a saved town: the file may have been edited, so text is made inert, shapes are checked, and it must run before it is accepted */
  function openSave(text) {
    const was = N;
    try {
      return openSave2(text);
    } catch (e) {
      setSize(was);
      throw e;
    }
  }
  function openSave2(text) {
    if (typeof text !== 'string' || text.length > 12e6) throw new Error('This file is too large to be a saved town.');
    let d;
    try {
      d = JSON.parse(text);
    } catch {
      throw new Error('This file is not a saved town.');
    }
    if (!['livetown', 'livegen-simworld'].includes(d?.app) || !Array.isArray(d.sims) || !d.sims.length)
      throw new Error('This file is not a saved town.');
    if (!(d.version <= SAVE)) throw new Error('This town was saved by a newer version of the game.');
    let count = 0;
    const clean = (v, key, deep) => {
      if (++count > 4e5 || deep > 14) throw new Error('This file is damaged.');
      if (typeof v === 'string') return key === 'sign' ? v.slice(0, 7000) : v.slice(0, 600).replace(/[<>"`]/g, '');
      if (typeof v === 'number') {
        if (!Number.isFinite(v)) throw new Error('This file is damaged.');
        return v;
      }
      if (Array.isArray(v)) return v.map(x => clean(x, key, deep + 1));
      if (v && typeof v === 'object') {
        const o = {};
        for (const k in v)
          if (!['__proto__', 'constructor', 'prototype'].includes(k)) o[k.replace(/[<>"'`]/g, '')] = clean(v[k], k, deep + 1);
        return o;
      }
      return v;
    };
    const bad = () => {
        throw new Error('This file is damaged, so the town cannot be opened.');
      },
      int = v => Number.isInteger(v),
      isN = v => typeof v === 'number';
    const sims = d.sims.slice(0, 2).map(raw => {
      const s = clean(raw, '', 0);
      if (
        !s ||
        !int(s.t) ||
        s.t < 0 ||
        !isN(s.rng) ||
        !isN(s.treasury) ||
        !Array.isArray(s.tiles) ||
        !(s.size == null || Object.values(SIZES).includes(s.size)) ||
        (setSize(s.size), s.tiles.length !== N * N) ||
        !s.tiles.every(t => int(t) && t >= 0 && t <= 4)
      )
        bad();
      if (
        !s.card ||
        !Array.isArray(s.card.groups) ||
        !s.card.groups.every(g => typeof g === 'string') ||
        typeof s.card.name !== 'string'
      )
        bad();
      s.card.climate = pick(s.card.climate, Object.keys(CLIMATES), 'temperate');
      s.card.weather = pick(s.card.weather, ['none', 'snow', 'rain', 'dust', 'petals'], 'none');
      for (const k in CLIMATES.temperate)
        s.card.palette = { ...s.card.palette, [k]: hex(s.card.palette?.[k], CLIMATES[s.card.climate][k]) };
      for (const k of ['norms', 'know', 'deeds', 'shamed']) if (s[k] && typeof s[k] !== 'object') delete s[k];
      if (s.norms && !Object.keys(root.LG.NORMS).every(k => isN(s.norms[k]))) delete s.norms;
      if (
        s.talk &&
        !(
          Array.isArray(s.talk) &&
          s.talk.every(r => r && int(r.who) && (root.LG.NORMS[r.k] || root.LG.GOOD[r.k]) && r.B && typeof r.B === 'object')
        )
      )
        delete s.talk;
      if (s.cases && !(Array.isArray(s.cases) && s.cases.every(q => q && int(q.who) && int(q.law) && typeof q.why === 'string')))
        delete s.cases;
      if (
        s.wild &&
        !(
          Array.isArray(s.wild) &&
          s.wild.length < 60 &&
          s.wild.every(
            w =>
              w &&
              int(w.id) &&
              WILD.hasOwnProperty(w.kind) &&
              [w.x, w.y, w.z, w.px, w.py, w.pz, w.look].every(isN) &&
              w.x >= 0 &&
              w.y >= 0 &&
              w.x < N &&
              w.y < N &&
              (w.go == null || (Array.isArray(w.go) && w.go.length === 2 && w.go.every(isN)))
          )
        )
      )
        delete s.wild;
      if (s.sky && !(SKIES.includes(s.sky.k) && ['off', 'until', 'temp', 'cover', 'wet'].every(k => isN(s.sky[k])))) delete s.sky;
      if (s.wakes && !(Array.isArray(s.wakes) && s.wakes.every(w => typeof w?.name === 'string' && isN(w.t)))) delete s.wakes;
      for (const k of ['objs', 'cits', 'laws', 'log', 'decor', 'mods']) if (!Array.isArray(s[k])) bad();
      s.objs.forEach(o => {
        if (!o || typeof o !== 'object') bad();
      });
      root.LG.checkTune(s);
      root.LG.checkAccounts(s);
      root.LG.checkOwnLaws(s);
      root.LG.checkPower(s);
      root.LG.checkHealth(s);
      root.LG.checkArts(s);
      root.LG.checkNature(s);
      root.LG.checkSociety(s);
      root.LG.checkEconomy(s);
      root.LG.checkRules(s);
      root.LG.checkSpells(s);
      for (const o of s.objs) delete o.line;
      for (const d of s.decor) {
        if (!d || typeof d !== 'object') bad();
        for (const k of ['fire', 'ash', 'b']) if (d[k] != null && !isN(d[k])) delete d[k];
      }
      if (!s.cits.length || s.cits.length > 40 || s.objs.length > 120 || s.decor.length > 700) bad();
      for (const c of s.cits) {
        if (
          !int(c.id) ||
          typeof c.name !== 'string' ||
          !c.name ||
          !JOBS.hasOwnProperty(c.job) ||
          !Array.isArray(c.traits) ||
          !Array.isArray(c.mem) ||
          !c.needs ||
          !c.rel ||
          ![c.x, c.y, c.px, c.py, c.money, c.mood, c.look].every(isN) ||
          !NEEDS.every(n => isN(c.needs[n])) ||
          !int(c.group)
        )
          bad();
        c.traits = c.traits.filter(t => TRAITS[t]);
        if (!isN(c.b0)) delete c.b0;
        if (c.loss)
          c.loss = (Array.isArray(c.loss) ? c.loss : []).filter(
            l => l && typeof l.name === 'string' && isN(l.t) && isN(l.w) && typeof l.tie === 'string'
          );
        if (c.bond) {
          if (typeof c.bond !== 'object' || !Object.values(c.bond).every(q => q && isN(q.t) && isN(q.a))) delete c.bond;
        }
        if (c.lovers && !(Array.isArray(c.lovers) && c.lovers.every(int))) delete c.lovers;
        if (c.known && !Array.isArray(c.known)) delete c.known;
        if (c.style && !['one', 'open'].includes(c.style)) delete c.style;
        if (
          c.emo &&
          !(
            typeof c.emo === 'object' &&
            Object.entries(c.emo).every(
              ([k, e]) => ['jealousy', 'envy', 'compassion', 'compersion'].includes(k) && e && int(e.id) && isN(e.v)
            )
          )
        )
          delete c.emo;
        if (c.desire != null && !isN(c.desire)) delete c.desire;
        for (const f of ['stress', 'load', 'grit', 'shame', 'idle']) if (c[f] != null && !isN(c[f])) delete c[f];
        if (c.pers && !(typeof c.pers === 'object' && ['open', 'disc', 'extra', 'agree', 'neuro'].every(k => isN(c.pers[k]))))
          delete c.pers;
        if (c.muse && !(Array.isArray(c.muse) && c.muse.every(m => m && typeof m.text === 'string' && isN(m.t)))) delete c.muse;
        if (
          c.trauma &&
          !(Array.isArray(c.trauma) && c.trauma.every(q => q && typeof q.what === 'string' && [q.x, q.y, q.t, q.v].every(isN)))
        )
          delete c.trauma;
        if (c.ill && !(root.LG.ILL[c.ill.k] && isN(c.ill.v) && isN(c.ill.since))) delete c.ill;
        if (c.plan && !(typeof c.plan.x === 'string' && isN(c.plan.n))) delete c.plan;
        if (
          c.learn &&
          !(JOBS.hasOwnProperty(c.learn.job) && int(c.learn.with) && isN(c.learn.n) && typeof c.learn.of === 'string')
        )
          delete c.learn;
        for (const f of ['parents', 'ward']) if (c[f] && !(Array.isArray(c[f]) && c[f].every(int))) delete c[f];
        if (!GOALS.hasOwnProperty(c.goal?.type) || !int(c.goal.step) || !isN(c.goal.n)) delete c.goal;
        if (c.marks)
          c.marks = (Array.isArray(c.marks) ? c.marks : []).filter(
            m =>
              MARKS.hasOwnProperty(m?.k) &&
              [m.t, m.x, m.y].every(isN) &&
              typeof m.name === 'string' &&
              (m.who == null || int(m.who))
          );
        if ((c.ambition != null && typeof c.ambition !== 'string') || !c.ambition) c.ambition = 'Live well';
        c.x = clamp(c.x, 0, N - 1);
        c.y = clamp(c.y, 0, N - 1);
      }
      for (const o of s.objs) {
        if (
          !int(o.id) ||
          !int(o.x) ||
          !int(o.y) ||
          !o.card ||
          ![1, 2, 3].includes(o.card.size) ||
          !Array.isArray(o.card.parts) ||
          o.card.parts.length > 30 ||
          !o.card.parts.every(
            p => PARTS.hasOwnProperty(p.p) && [p.x, p.y, p.z, p.r].every(isN) && p.s?.length === 3 && p.s.every(isN)
          ) ||
          !Array.isArray(o.known) ||
          o.x < 0 ||
          o.y < 0 ||
          o.x + o.card.size > N ||
          o.y + o.card.size > N
        )
          bad();
        o.card.aff = (o.card.aff || []).filter(a => AFF[a]);
        o.card.props = (o.card.props || []).filter(p => PROPS[p]);
        if (o.names && !(Array.isArray(o.names) && o.names.every(n => typeof n === 'string'))) delete o.names;
      }
      for (const l of [...s.laws, ...s.log]) if (l.id != null && !int(l.id)) bad();
      for (const l of s.log) l.ids = (Array.isArray(l.ids) ? l.ids : []).filter(int);
      for (const r of s.rides || []) if (!int(r.id) || !RIDES.hasOwnProperty(r.kind) || !isN(r.x) || !isN(r.y)) bad();
      if (s.pets && (!Array.isArray(s.pets) || s.pets.length > 40)) bad();
      for (const p of s.pets || [])
        if (
          !int(p.id) ||
          !PETS.hasOwnProperty(p.kind) ||
          typeof p.name !== 'string' ||
          ![p.x, p.y, p.hx, p.hy, p.look].every(isN)
        )
          bad();
      for (const p of s.pets || []) {
        if (![p.b0, p.food, p.rest, p.hp].every(isN) || !['f', 'm'].includes(p.sex)) delete p.b0;
        if (!Array.isArray(p.tale) || !p.tale.every(q => q && typeof q.x === 'string' && isN(q.t))) p.tale = [];
        if (p.preg && !(isN(p.preg.due) && isN(p.preg.n))) p.preg = null;
        if (p.fans && typeof p.fans !== 'object') p.fans = {};
      }
      if (s.eggs && !(Array.isArray(s.eggs) && s.eggs.length < 60 && s.eggs.every(e => e && [e.x, e.y, e.t].every(isN))))
        delete s.eggs;
      for (const e of [...(s.events || []), ...(s.recur || [])]) if (!int(e.id) || !LOOKS.hasOwnProperty(e.card?.look)) bad();
      try {
        const k = new Sim(JSON.parse(JSON.stringify(s)));
        for (let i = 0; i < 60; i++) k.step();
        if (!Number.isFinite(k.avgMood()) || !k.s.cits.every(c => Number.isFinite(c.x + c.y))) bad();
      } catch {
        bad();
      }
      return s;
    });
    return { sims, cur: d.cur === 1 && sims.length > 1 ? 1 : 0, sel: int(d.sel) ? d.sel : null, tab: 'town' };
  }
  const SAVE = 1,
    writeSave = p =>
      JSON.stringify({ app: 'livetown', version: SAVE, saved: new Date().toISOString(), cur: p.cur, sel: p.sel, sims: p.sims });
  Object.assign(L, { openSave, writeSave });
})(typeof window !== 'undefined' ? window : globalThis);
