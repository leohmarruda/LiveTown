import fs from 'node:fs';
import L from './engine/index.js';
const { Sim } = L,
  __dirname = import.meta.dirname;
const files = d =>
  fs
    .readdirSync(__dirname + '/' + d, { withFileTypes: true })
    .flatMap(e => (e.isDirectory() ? files(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : []));
let bad = 0;
const ok = (c, m) => {
  if (!c) {
    bad++;
    console.log('FAIL', m);
  }
};
function run(card, seed, days) {
  const s = Sim.create(card, seed),
    start = s.coins();
  let tot = { food: 0 };
  const t0 = Date.now();
  let ideas = 0,
    pass = 0,
    simp = 0;
  for (let i = 0; i < days * L.DAY; i++) {
    s.step();
    if (i % 200 === 60) {
      ideas++;
      const raw = L.ruleInvention(s);
      let r = L.checkCard(raw, s.s);
      if (!r.errors.length) pass++;
      else {
        r = L.simplify(raw, s.s);
        simp++;
      }
      const sp = s.findSpot(r.card);
      if (sp) {
        const t = s.trial(r.card, sp);
        ok(t.ok, 'trial ' + r.card.name + ' ' + t.error + JSON.stringify(r.errors));
        s.place(r.card, sp, s.one(s.s.cits), 'rules');
      } else console.log('no spot', r.card.water);
    }
  }
  ok(Math.abs(s.coins() - start) < 1e-6, 'money conserved ' + start + '->' + s.coins());
  const S = s.s;
  ok(
    S.cits.every(c => Number.isFinite(c.x) && L.NEEDS.every(n => Number.isFinite(c.needs[n])) && c.money >= 0),
    'finite'
  );
  const k = {};
  S.log.forEach(l => (k[l.k] = (k[l.k] || 0) + 1));
  console.log(
    card.name,
    'mood',
    s.avgMood().toFixed(0),
    'feud',
    s.feud().toFixed(0),
    'res',
    JSON.stringify(S.res),
    'treas',
    S.treasury,
    'poorest',
    Math.min(...S.cits.map(c => c.money)),
    'objs',
    S.objs.length,
    'users',
    S.objs
      .filter(o => o.source !== 'founding')
      .map(o => Object.keys(o.uses).length)
      .join(','),
    JSON.stringify(k),
    'laws',
    S.laws.length,
    'pass',
    pass + '/' + ideas,
    Date.now() - t0 + 'ms'
  );
  return s;
}
const a = run(L.normWorld(L.DEFAULT), 7, 6),
  b = run(L.normWorld(L.DEFAULT), 7, 6);
ok(JSON.stringify(a.s) === JSON.stringify(b.s), 'same seed, same history');
a.s.log.slice(-45).forEach(l => console.log(Math.floor(l.t / 288) + 1, l.k, l.text));
for (const p of ['a poor desert oasis', 'volcano monastery', 'space station of gamblers', 'tropical island port', 'river town'])
  run(L.ruleWorld(p), 3, 5);
const s = Sim.create(L.normWorld(L.DEFAULT), 1);
let r = L.checkCard(
  {
    name: 'Floating bakery',
    place: 'water',
    uses: ['eat', 'trade'],
    parts: [{ p: 'raft' }, { p: 'oven', y: 2 }, { p: 'counter', y: 0.16, x: 0.5, z: 0.7 }]
  },
  s.s
);
ok(!r.errors.length, 'bakery ' + r.errors);
ok(
  ['floats', 'hot', 'flammable'].every(p => r.card.props.includes(p)),
  'raft+oven burns: ' + r.card.props
);
ok(Math.abs(r.card.parts.find(p => p.p === 'oven').y - 0.16) < 0.01, 'oven snapped');
r = L.checkCard({ name: 'x', place: 'water', uses: ['sleep', 'fly'], parts: [{ p: 'table' }, { p: 'nope' }] }, s.s);
ok(r.errors.length >= 3, 'bad card rejected');
ok(!L.simplify({ name: 'x', place: 'water', uses: ['sleep', 'fly'], parts: [{ p: 'table' }] }, s.s).errors.length, 'simplify');
ok(!L.simplify(null, s.s).errors.length, 'simplify null');
L.normWorld(null);
L.normWorld({ citizens: 'x', laws: [{}], groups: [1] });
for (const [txt, b] of [
  ['a small dragon', 'beast'],
  ['a ghost who teaches', 'spirit'],
  ['uma bruxa', 'person'],
  ['a robot', 'robot'],
  ['an owl', 'bird'],
  ['a dragon statue', null],
  ['a bakery', null],
  ['a manor house', null]
])
  ok(L.beingOf(txt) === b, 'kind of ' + txt + ' ' + L.beingOf(txt));
for (let seed = 1; seed < 7; seed++)
  for (const txt of ['a small dragon', 'a ghost who teaches', 'a travelling bard', 'a robot', 'an owl']) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < 80; i++) m.step();
    const q = L.checkCharacter(L.ruleCharacter(m, txt), m.s);
    ok(!q.errors.length, txt + q.errors);
    const tr = m.trialCharacter(q.card);
    ok(tr.ok, txt + ' ' + tr.error);
    const k = m.welcome(q.card, 'rules'),
      c0 = m.coins();
    for (let i = 0; i < 700; i++) m.step();
    ok(m.coins() === c0, 'coins with character');
    ok(Object.keys(k.tally).length > 1, txt + ' acts');
    ok(Object.keys(k.met).length > 0, txt + ' met nobody');
    if (seed === 1)
      console.log(txt, k.name, 'met', Object.keys(k.met).length, 'food', Math.round(k.needs.food), JSON.stringify(k.tally));
    m.leave(k);
    for (let i = 0; i < 300; i++) m.step();
    ok(m.coins() === c0, 'coins after leaving');
  }
{
  const m = Sim.create(L.normWorld(L.DEFAULT), 2),
    q = L.checkCharacter({ name: 'Tove Isk', offers: ['fly'], ties: [{ name: 'Edda', feel: -80, why: 'Edda owes them.' }] }, m.s);
  ok(q.errors.length === 2 && q.card.ties.length === 1, 'bad character rejected');
  ok(!L.simplifyCharacter({ name: 'Tove Isk' }, m.s).errors.length, 'simplify character');
  ok(!L.simplifyCharacter(null, m.s).errors.length, 'null character');
}
for (const [x, l] of [
  ['a tornado', 'tornado'],
  ['earthquake!', 'quake'],
  ['um furacão', 'tornado'],
  ['a storm shop', null],
  ['a parade every week', 'parade']
])
  ok((L.eventOf(x)?.[1] ?? null) === l, 'event ' + x);
for (let seed = 1; seed < 7; seed++)
  for (const x of [
    'tornado',
    'meteor shower',
    'earthquake',
    'flood',
    'plague',
    'locusts',
    'thunderstorm',
    'aurora',
    'a parade every week'
  ]) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < 90; i++) m.step();
    const r = L.checkEvent(L.ruleEvent(m, x), m.s),
      c0 = m.coins();
    ok(!r.errors.length, x + r.errors);
    const tr = m.trialEvent(r.card);
    let card = r.card;
    if (!tr.ok) {
      card = L.simplifyEvent(r.card, m.s).card;
      ok(m.trialEvent(card).ok, x + ' even simplified: ' + tr.error);
    }
    m.startEvent(card, 'rules');
    for (let i = 0; i < L.DAY * 6; i++) m.step();
    ok(m.coins() === c0, x + ' coins');
    ok(
      m.s.cits.every(c => !c.carry && Number.isFinite(c.x) && m.o(c.home)),
      x + ' everyone landed and has a home, seed ' + seed
    );
    ok(
      m.s.objs.some(o => o.status === 'open' && o.card.aff.includes('eat')),
      x + ' kitchen'
    );
    if (/every/.test(x)) ok(m.s.log.filter(l => l.text.startsWith('Parade begins')).length === 2, 'custom returns');
    if (seed < 3)
      console.log(
        'event',
        x,
        tr.ok ? '' : 'softened',
        JSON.stringify([tr.razed, tr.hurt, tr.lifted, tr.diff]),
        'repairs',
        m.s.log.filter(l => / repairs /.test(l.text)).length
      );
  }
ok(L.checkEvent({ name: 'x' }, a.s).errors.length === 1, 'empty event rejected');
ok(!L.simplifyEvent(null, a.s).errors.length, 'null event');
{
  const cases = [
    'go to the well',
    'fight Edda',
    'steal from Halvard',
    'kiss Lumi',
    'give Wren some money',
    'burn the workshop',
    'follow Kit',
    'tell Sigrun that I miss her',
    'apologise to Oskar',
    'shout at Joren',
    'go to sleep',
    'eat something',
    'go to the lake',
    'pray at the shrine',
    'do a handstand',
    'climb the shrine and sing',
    'go to the market and then talk to Ansa',
    'work',
    'roube a Edda',
    'vá para o mercado',
    'lie down',
    'undress',
    'hug Wren',
    'beije o Halvard',
    'deite'
  ];
  let n = 0,
    fail = {};
  for (let seed = 1; seed < 8; seed++)
    for (const x of cases) {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed);
      for (let i = 0; i < 60 + seed * 37; i++) m.step();
      const c = m.s.cits.find(c => c.name.startsWith('Tove'));
      c.mode = 'control';
      const c0 = m.coins(),
        O = m.order(c, x, L.ruleOrder(m, c, x), true);
      let g = 0;
      while (g++ < 700 && O.steps.some(q => q.state === 'waiting' || q.state === 'doing')) m.step();
      n++;
      const bad1 = O.steps.find(q => q.state !== 'done' && !/asleep/.test(q.error));
      if (bad1) fail[x + ': ' + (bad1.error || bad1.state)] = (fail[x + ': ' + (bad1.error || bad1.state)] || 0) + 1;
      ok(m.coins() === c0, 'coins ' + x);
      if (seed === 1) console.log('order', x, '->', O.steps.map(q => q.label + ' [' + q.state + ']').join('; '));
    }
  const f = Object.values(fail).reduce((a, b) => a + b, 0);
  console.log('orders carried out', n - f, 'of', n, JSON.stringify(fail));
  ok(f <= n * 0.05, 'orders carried out');
  const m = Sim.create(L.normWorld(L.DEFAULT), 1),
    c = m.s.cits[0];
  const O = m.order(c, 'x', [{ act: 'fly' }, { act: 'chat', target: 'Nobody Here' }, null], true);
  for (let i = 0; i < 300; i++) m.step();
  ok(O.steps[1].state === 'failed' && O.steps[0].state === 'done', 'bad steps reported');
}
{
  const m = Sim.create(L.normWorld(L.DEFAULT), 3);
  for (let i = 0; i < 60; i++) m.step();
  const by = n => m.s.cits.find(c => c.name.startsWith(n)),
    t = by('Tove'),
    h = by('Halvard'),
    w = by('Wren'),
    add = r => m.welcome(L.checkCharacter({ offers: ['play'], ...r }, m.s).card, 'rules');
  const kid = add({ name: 'Nim', size: 0.7 }),
    kid2 = add({ name: 'Ola', child: true }),
    dog = add({ name: 'Mogg', body: 'beast' }),
    R = (c, act, target) => m.resolve(c, { act, target });
  for (const q of m.s.cits) q.act = null;
  ok(R(t, 'kiss', 'Halvard').act === 'kiss', 'adults may kiss');
  for (const q of ['Nim', 'Ola', 'Mogg', 'Wren Isk']) {
    ok(R(t, 'kiss', q).act === 'hug', 'no kiss with ' + q);
    ok(R(t, 'court', q).error, 'no courting ' + q);
  }
  for (const q of [kid, kid2, dog]) {
    ok(R(q, 'undress').error, 'no undress ' + q.name);
    ok(!m.options(q, true).some(o => ['court', 'kiss'].includes(o.act)), 'no romance option ' + q.name);
  }
  ok(
    !m.options(t, true).some(o => ['court', 'kiss'].includes(o.act) && [kid.id, kid2.id, dog.id].includes(o.to)),
    'no romance toward them'
  );
  ok(R(t, 'undress', 'Halvard').error, 'own clothes only');
  ok(m.resolve(t, { act: 'do', what: 'dances naked' }).error, 'blocked act');
  m.s.t = 288 + 110;
  h.mode = 'control';
  h.act = null;
  for (const n of L.NEEDS) h.needs[n] = 90;
  t.rel[h.id] = h.rel[t.id] = -60;
  t.mode = 'control';
  m.order(t, 'x', [{ act: 'undress' }], true);
  for (let i = 0; i < 40; i++) m.step();
  ok(t.undressed, 'undressed');
  m.order(t, 'x', [{ act: 'kiss', target: 'Halvard Morrow' }], true);
  let g = 0;
  while (t.order.steps[0].state !== 'done' && g++ < 400) m.step();
  ok(!t.undressed, 'dresses before kissing');
  ok(
    m.s.log.some(l => /turns away/.test(l.text)),
    'an enemy turns away ' + JSON.stringify(t.order.steps)
  );
  h.rel[t.id] = 90;
  m.order(t, 'x', [{ act: 'kiss', target: 'Halvard Morrow' }], true);
  g = 0;
  while (t.order.steps[0].state !== 'done' && g++ < 400) m.step();
  ok(
    m.s.log.some(l => /and Halvard Morrow kiss/.test(l.text)),
    'a friend kisses back'
  );
}
{
  let killed = 0,
    away = 0,
    seen = 0;
  for (let seed = 1; seed < 41; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < 70; i++) m.step();
    const c = m.s.cits.find(c => c.name.startsWith('Oskar')),
      k = m.s.cits.find(c => c.name.startsWith('Edda')),
      n = m.s.cits.length,
      c0 = m.coins();
    if (seed % 2)
      m.s.laws.push({
        id: 999,
        who: 'everyone',
        modal: 'must not',
        act: 'kill',
        cond: 'at any time',
        pen: 'be banished',
        fine: 5,
        broken: 0
      });
    m.order(c, 'x', L.ruleOrder(m, c, 'kill Edda'), true);
    let g = 0;
    while (['waiting', 'doing'].includes(c.order.steps[0].state) && g++ < 500 && m.s.cits.includes(c)) m.step();
    if (k.dead) {
      killed++;
      ok(
        m.s.objs.some(o => o.card.grave),
        'grave'
      );
      ok(!m.s.cits.includes(k) && m.s.cits.every(q => !(k.id in q.rel) && q.partner !== k.id), 'no dangling ties');
      ok(m.resolve(m.s.cits[0], { act: 'chat', target: 'Edda' }).error === 'Edda Morrow is dead.', 'dead cannot be visited');
      if (m.s.dead[0].by) seen++;
    } else away++;
    for (let i = 0; i < 900; i++) m.step();
    ok(m.coins() === c0, 'coins after death');
    JSON.parse(JSON.stringify(m.s));
    if (seed % 2 && k.dead && m.s.dead[0].by) {
      if (!m.s.cits.includes(c)) globalThis.gone = (globalThis.gone || 0) + 1;
      globalThis.known = (globalThis.known || 0) + 1;
    }
  }
  console.log('killings', killed, 'escaped', away, 'witnessed', seen);
  let days = 0,
    deaths = 0;
  for (let seed = 1; seed < 21; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < L.DAY * 20; i++) m.step();
    days += 20;
    deaths += (m.s.dead || []).length;
    ok(m.s.cits.length > 6, 'town survives');
    if (m.s.cits.length < 9) globalThis.small = (globalThis.small || 0) + 1;
  }
  console.log('unprompted killings', deaths, 'in', days, 'town days');
  const m = Sim.create(L.normWorld(L.DEFAULT), 1),
    kid = m.welcome(L.checkCharacter({ name: 'Ola', child: true, offers: ['play'] }, m.s).card, 'rules');
  ok(m.resolve(m.s.cits[0], { act: 'kill', target: 'Ola' }).error, 'children are safe');
  ok(m.resolve(kid, { act: 'kill', target: 'Edda' }).error, 'children do not kill');
}
{
  const R = {};
  for (const [x, w] of [
    ['fight Edda', 'fists'],
    ['fight Edda with a knife', 'knife'],
    ['shoot Edda', 'gun']
  ]) {
    const r = (R[w] = { done: 0, killedTarget: 0, killedAttacker: 0, knockout: 0, blows: 0 });
    for (let seed = 1; seed < 41; seed++) {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed);
      for (let i = 0; i < 40; i++) m.step();
      const c = m.s.cits.find(c => c.name.startsWith('Oskar')),
        k = m.s.cits.find(c => c.name.startsWith('Edda'));
      c.money += 20;
      const c0 = m.coins();
      m.order(c, x, L.ruleOrder(m, c, x), true);
      ok(c.order.steps.length === (w === 'fists' ? 1 : 2), 'fetches weapon');
      let g = 0;
      while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && !c.dead && g++ < 900) m.step();
      const last = c.order.steps.slice(-1)[0];
      if (last.state === 'done' || c.dead) r.done++;
      else console.log(w, seed, JSON.stringify(c.order.steps));
      r.killedTarget += !!k.dead;
      r.killedAttacker += !!c.dead;
      r.knockout += m.s.log.some(l => / knocks /.test(l.text));
      if ((k.health ?? 100) < 100 || k.dead) r.blows++;
      for (let i = 0; i < 700; i++) m.step();
      ok(m.coins() === c0, 'coins fight');
      ok(
        m.s.cits.every(q => !q.act?.foe || m.c(q.act.to)),
        'nobody stuck in a fight'
      );
    }
  }
  console.log('fights', JSON.stringify(R));
  ok(R.fists.killedTarget + R.fists.killedAttacker === 0, 'fists never kill');
  for (const w in R) ok(R[w].done >= 38, w + ' orders carried out');
  const m = Sim.create(L.normWorld(L.DEFAULT), 1),
    kid = m.welcome(L.checkCharacter({ name: 'Ola', child: true, offers: ['play'] }, m.s).card, 'rules'),
    c = m.s.cits[0];
  ok(
    m.resolve(c, { act: 'fight', target: 'Ola' }).error &&
      m.resolve(kid, { act: 'fight', target: 'Edda' }).error &&
      m.resolve(kid, { act: 'arm', target: '', with: 'gun' }).error,
    'children stay out of fights'
  );
  ok(
    L.lawText({ who: 'everyone', modal: 'must not', act: 'arm', cond: 'at any time', pen: 'be shamed' }, m.s.card).includes(
      'carry weapons'
    ),
    'weapon law'
  );
  let f = 0,
    arms = 0,
    d = 0,
    laws = {};
  for (let seed = 1; seed < 21; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    const fin = m.settle.bind(m);
    m.settle = (...a) => {
      f++;
      return fin(...a);
    };
    for (let i = 0; i < L.DAY * 20; i++) m.step();
    arms += m.s.cits.filter(c => c.weapon).length;
    d += (m.s.dead || []).length;
    m.s.laws.forEach(l => (laws[l.act] = (laws[l.act] || 0) + 1));
  }
  console.log('unprompted, 400 town days: fights', f, 'armed at the end', arms, 'deaths', d, 'laws', JSON.stringify(laws));
}
{
  const cases = [
    'swim',
    'swim in the lake',
    'go to the market by car',
    'ride the horse',
    'drive around',
    'ride the horse to the shrine',
    'go to the forest by wagon',
    'drive to the lake and then swim',
    'vá para o Market de carro',
    'nade'
  ];
  let n = 0,
    good = 0,
    fail = {},
    wetSeen = 0,
    rode = 0;
  for (let seed = 1; seed < 9; seed++)
    for (const x of cases) {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed);
      for (let i = 0; i < 40; i++) m.step();
      const c = m.s.cits.find(c => c.name.startsWith('Tove')),
        c0 = m.coins();
      m.order(c, x, L.ruleOrder(m, c, x), true);
      let g = 0,
        w = 0,
        r = 0;
      while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && g++ < 1200) {
        m.step();
        if (c.act?.wet) w = 1;
        if (c.ride) r = 1;
      }
      n++;
      const f = c.order.steps.find(q => q.state !== 'done');
      if (!f) good++;
      else fail[x + ': ' + (f.error || f.state)] = (fail[x + ': ' + (f.error || f.state)] || 0) + 1;
      if (/swim|nade/.test(x) && !f) ok(w, 'really in the water: ' + x);
      if (/car|ride|wagon|drive|carro/.test(x) && !f) {
        rode += r;
        if (!r) console.log('walked instead', x, seed);
      }
      m.step();
      m.step();
      ok(m.walk(Math.round(c.y) * L.N + Math.round(c.x)), 'back on land ' + x);
      ok(m.coins() === c0, 'coins');
      if (seed === 1) console.log('go', x, '->', c.order.steps.map(q => q.label).join('; '));
    }
  console.log('transport and swim orders', good, 'of', n, JSON.stringify(fail));
  ok(good > n * 0.93, 'transport orders');
  ok(rode >= 42, 'rode ' + rode);
  for (const [k, t] of [
    ['a red car', 'car'],
    ['a horse', 'horse'],
    ['a horse who talks', null],
    ['a bakery cart shop', null],
    ['a carriage', 'wagon']
  ])
    ok(L.rideOf(k) === t, 'ride ' + k + ' ' + L.rideOf(k));
  const m = Sim.create(L.normWorld(L.DEFAULT), 1);
  for (const type of ['horse', 'wagon', 'car', 'bike']) {
    const t = m.trialRide(L.checkRide({ type, name: 'Zed' }, m.s).card);
    console.log(type, 'faster than walking by', t.speed);
    ok(t.ok, type);
  }
  let trips = 0,
    swims = 0;
  for (const w of [L.normWorld(L.DEFAULT), L.ruleWorld('tropical island port'), L.ruleWorld('volcano')]) {
    const m = Sim.create(w, 5);
    for (let i = 0; i < L.DAY * 6; i++) {
      m.step();
      ok(
        m.s.rides.every(r => !r.rider || m.c(r.rider)?.ride === r.id),
        'riders match'
      );
    }
    console.log(
      w.name,
      'trips in 6 days',
      m.s.rides.map(r => r.kind + ' ' + r.trips).join(', '),
      'swims',
      m.s.cits.reduce((a, c) => a + (c.tally.swim || 0), 0)
    );
  }
  const old = JSON.parse(JSON.stringify(Sim.create(L.normWorld(L.DEFAULT), 1).s));
  delete old.rides;
  ok(new Sim(old).s.rides.length === 3, 'old towns get transport');
}
{
  const pair = seed => {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed);
      m.fallSick = () => false;
      for (let i = 0; i < 40; i++) m.step();
      const t = m.s.cits.find(c => c.name.startsWith('Tove')),
        h = m.s.cits.find(c => c.name.startsWith('Halvard'));
      t.mode = h.mode = 'control';
      for (const q of [t, h]) {
        q.weapon = null;
        for (const n of L.NEEDS) q.needs[n] = 90;
      }
      return [m, t, h];
    },
    go = (m, c, x) => {
      m.order(c, x, L.ruleOrder(m, c, x), true);
      let g = 0;
      while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && g++ < 700) m.step();
      return c.order.steps[0];
    };
  {
    const [m, t, h] = pair(1);
    t.rel[h.id] = h.rel[t.id] = 95;
    for (const x of ['sleep with Halvard', 'have sex with Halvard'])
      ok(/not a couple/.test(go(m, t, x).error), 'needs a couple: ' + x);
    t.partner = h.id;
    h.partner = t.id;
    t.rel[h.id] = 95;
    h.rel[t.id] = 10;
    ok(/does not want/.test(go(m, t, 'have sex with Halvard').error), 'they must want it');
    h.rel[t.id] = 95;
    t.rel[h.id] = 10;
    ok(/does not want/.test(go(m, t, 'have sex with Halvard').error), 'the ordered one must want it too');
  }
  {
    const [m, t, h] = pair(2);
    t.partner = h.id;
    h.partner = t.id;
    t.rel[h.id] = h.rel[t.id] = 95;
    for (const x of ['rape Halvard', 'force Halvard to have sex', 'estupre o Halvard']) {
      const st = go(m, t, x);
      ok(st.state === 'failed' && !st.act.includes('night'), 'never: ' + x + JSON.stringify(st));
    }
    m.order(t, 'x', [{ act: 'do', target: 'Halvard Morrow', what: 'rapes Halvard' }], true);
    ok(t.order.steps[0].state === 'failed', 'blocked act');
  }
  {
    const [m, t, h] = pair(3);
    t.rel[h.id] = h.rel[t.id] = 95;
    ok(go(m, t, 'marry Halvard').state === 'done' && t.married && h.married, 'marriage');
    let n = 0,
      c0 = m.coins();
    while (!t.expecting && !h.expecting && n++ < 30) {
      t.did = {};
      h.did = {};
      t.act = h.act = null;
      const st = go(m, t, 'spend the night with Halvard');
      if (st.state !== 'done') {
        for (let i = 0; i < 90; i++) m.step();
      }
      t.rel[h.id] = h.rel[t.id] = 95;
    }
    const mom = t.expecting ? t : h;
    ok(mom.expecting, 'pregnancy');
    const foe = m.s.cits.find(c => c.name.startsWith('Oskar'));
    ok(
      m.resolve(foe, { act: 'fight', target: mom.name }).error && m.resolve(foe, { act: 'kill', target: mom.name }).error,
      'no fighting someone expecting'
    );
    for (let i = 0; i < L.DAY * 3 + 5; i++) m.step();
    const b = m.s.cits.find(c => c.baby);
    ok(b && b.parents.length === 2 && L.isChild(b), 'birth');
    if (b) {
      console.log('family', b.name, 'nights until pregnancy', n);
      for (const q of m.s.cits) if (q !== b) ok(!L.romance(q, b), 'no romance with a baby');
      ok(m.resolve(b, { act: 'chat', target: 'Tove' }).error, 'babies take no orders');
      for (let i = 0; i < L.DAY * 6; i++) m.step();
      ok(!b.baby && L.isChild(b) && b.needs.food > 5, 'grows into a child, food ' + b.needs.food);
      ok(
        !m.options(b).some(o => ['kiss', 'court', 'marry', 'night', 'fight', 'kill', 'work'].includes(o.act)),
        'a child has a child’s life'
      );
    }
    ok(m.coins() === c0, 'coins with babies');
    ok(go(m, t, 'divorce').state === 'done' && !t.married && !h.married, 'divorce');
    ok(go(m, t, 'adopt a baby').state === 'done' && m.s.cits.some(c => c.baby), 'adoption');
  }
  let birth = 0,
    wed = 0,
    pop = [],
    dead = 0;
  for (let seed = 1; seed < 13; seed++)
    for (const w of [L.normWorld(L.DEFAULT), L.ruleWorld('a quiet river town')]) {
      const m = Sim.create(w, seed);
      for (let i = 0; i < L.DAY * 25; i++) {
        m.step();
        if (i % 300 === 0) ok(m.s.cits.length <= 30, 'population cap');
      }
      birth += m.s.cits.filter(c => c.born != null).length;
      wed += m.s.cits.filter(c => c.married).length / 2;
      dead += (m.s.dead || []).length;
      pop.push(m.s.cits.length);
    }
  console.log(
    'unprompted, 24 towns, 25 days: couples married',
    wed,
    'births',
    birth,
    'deaths',
    dead,
    'population',
    pop.join(' ')
  );
}
{
  let R = { orders: 0, done: 0, hit: 0, dead: 0, theft: 0 };
  for (let seed = 1; seed < 41; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < 60; i++) m.step();
    const c = m.s.cits.find(c => c.name.startsWith('Tove')),
      k = m.s.cits.find(c => c.name.startsWith('Oskar')),
      car = m.s.rides.find(r => r.kind === 'car'),
      c0 = m.coins();
    ok(m.c(car.owner).name === 'Edda Morrow', 'the trader owns the car');
    const x = seed % 2 ? 'steal the car and run over Oskar' : "steal Edda's car then run Oskar over",
      st = L.ruleOrder(m, c, x);
    ok(st.map(q => q.act).join() === 'hijack,runover', x + JSON.stringify(st));
    m.order(c, x, st, true);
    let g = 0;
    while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && g++ < 900 && m.s.cits.includes(c)) m.step();
    R.orders++;
    const f = c.order.steps.find(q => q.state !== 'done');
    if (!f) R.done++;
    else console.log('crime order', seed, JSON.stringify(f));
    R.theft += car.holder === c.id;
    R.dead += !!k.dead;
    R.hit += !!k.dead || (k.health ?? 100) < 100;
    for (let i = 0; i < 500; i++) m.step();
    ok(m.coins() === c0, 'coins car crime');
  }
  console.log('car crimes', JSON.stringify(R));
  ok(R.done >= 37, 'car crime orders');
  const m = Sim.create(L.normWorld(L.DEFAULT), 1),
    kid = m.welcome(L.checkCharacter({ name: 'Ola', child: true, offers: ['play'] }, m.s).card, 'rules'),
    c = m.s.cits[0];
  ok(
    m.resolve(c, { act: 'runover', target: 'Ola' }).error && m.resolve(kid, { act: 'hijack', target: 'car' }).error,
    'children stay out of car crime'
  );
  ok(m.s.cits.filter(c => c.gender === 'woman').length > 5 && m.s.cits.filter(c => c.gender === 'man').length > 4, 'genders');
  const old = JSON.parse(JSON.stringify(m.s));
  old.cits.forEach(c => delete c.gender);
  old.rides.forEach(r => {
    delete r.owner;
  });
  const u = new Sim(old);
  ok(u.s.cits.every(c => c.gender) && u.s.rides.every(r => r.owner !== undefined), 'old towns get genders and owners');
  let bumps = 0,
    thefts = 0;
  for (let seed = 1; seed < 21; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    const lg = m.log.bind(m);
    m.log = (k, t, i) => {
      if (/by accident/.test(t)) bumps++;
      if (/car\. |car is gone/.test(t) && /steals|is gone/.test(t)) thefts++;
      lg(k, t, i);
    };
    for (let i = 0; i < L.DAY * 20; i++) m.step();
  }
  console.log('unprompted, 400 town days: accidents', bumps, 'car thefts', thefts);
}
{
  let pairs = 0,
    over = 0,
    deep = 0,
    dodge = 0,
    t0 = Date.now(),
    jam = 0;
  for (let seed = 1; seed < 7; seed++) {
    const m = Sim.create(L.normWorld({ ...L.DEFAULT, pop: 24, extra: 'A B C D E F G H I J'.split(' ') }), seed);
    for (let i = 0; i < L.DAY * 4; i++) {
      m.step();
      if (i > 20) {
        const P = m.s.cits.filter(q => m.solid(q) && !q.act?.wet && !q.ride);
        for (let a = 0; a < P.length; a++)
          for (let b = a + 1; b < P.length; b++) {
            const d = Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);
            if (d < 1.2) {
              pairs++;
              if (d < 0.3) over++;
              if (d < 0.15) deep++;
            }
          }
        jam += P.filter(q => (q.stuck || 0) > 16).length;
      }
    }
    dodge += m.s.cits.reduce((a, c) => a + (c.dodges || 0), 0);
    ok(
      m.s.cits.every(c => c.act?.wet || m.walk(Math.round(c.y) * L.N + Math.round(c.x))),
      'nobody inside a building'
    );
  }
  console.log(
    'crowd of 24: close pairs',
    pairs,
    'overlapping',
    ((100 * over) / pairs).toFixed(2) + '%',
    'deep',
    ((100 * deep) / pairs).toFixed(2) + '%',
    'dodge steps',
    dodge,
    'jam ticks',
    jam,
    Date.now() - t0 + 'ms'
  );
  ok(over / pairs < 0.02, 'people keep apart');
  const m = Sim.create(L.normWorld(L.DEFAULT), 1),
    [a, b] = m.s.cits;
  for (const q of m.s.cits) {
    q.x = 1;
    q.y = 24;
    q.act = { act: 'idle', phase: 'do', left: 1e6 };
    q.mode = 'control';
  }
  a.x = 4;
  a.y = b.y = 12;
  b.x = 21;
  m.s.rides = [];
  const go = (q, x) => m.start(q, { act: 'go', x, y: 12, label: '', why: '' });
  go(a, 21);
  go(b, 4);
  let min = 9,
    g = 0;
  while (g++ < 200 && (a.act?.phase === 'go' || b.act?.phase === 'go')) {
    m.s.t++;
    m.tick(a);
    m.tick(b);
    min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y));
  }
  console.log('head-on: closest', min.toFixed(2), 'ticks', g);
  ok(min > 0.4 && g < 90, 'two people pass each other');
}
{
  const m = run(L.normWorld(L.DEFAULT), 9, 3),
    text = L.writeSave({ sims: [m.s, m.clone().s], cur: 1, sel: null }),
    d = L.openSave(text);
  ok(JSON.stringify(d.sims[0]) === JSON.stringify(m.s).replace(/\\"/g, ''), 'a save opens unchanged');
  const a = new Sim(d.sims[0]),
    b = m.clone();
  for (let i = 0; i < 300; i++) {
    a.step();
    b.step();
  }
  ok(
    JSON.stringify(a.s.cits.map(c => [c.x, c.money])) === JSON.stringify(b.s.cits.map(c => [c.x, c.money])),
    'and continues the same way'
  );
  console.log('save size KB', Math.round(text.length / 2048), 'per town');
  const no = (f, why) => {
    const o = JSON.parse(text);
    let t;
    try {
      t = f(o);
      L.openSave(typeof t === 'string' ? t : JSON.stringify(o));
      ok(false, 'accepted: ' + why);
    } catch (e) {
      ok(/file|town/.test(e.message), why + ' ' + e.message);
    }
  };
  no(() => 'hello', 'not json');
  no(() => '{"a":1}', 'other json');
  no(o => {
    o.sims[0].tiles.pop();
  }, 'tiles');
  no(o => {
    o.sims[0].cits[0].id = '"><img src=x>';
  }, 'id text');
  no(o => {
    o.sims[0].cits = [];
  }, 'nobody');
  no(o => {
    o.sims[0].objs[0].card.parts[0].p = 'constructor';
  }, 'part');
  no(o => {
    o.version = 9;
  }, 'newer');
  no(o => {
    delete o.sims[0].cits[0].needs.food;
  }, 'needs');
  no(o => {
    o.sims[0].rides[0].kind = 'x';
  }, 'ride');
  const o = JSON.parse(text);
  o.sims[0].cits[0].name = '<img src=x onerror=alert(1)>';
  o.sims[0].card.palette.sky = 'url(x)';
  const q = L.openSave(JSON.stringify(o));
  ok(!/[<>]/.test(q.sims[0].cits[0].name) && /^#/.test(q.sims[0].card.palette.sky), 'markup is made inert');
}
{
  const F = { angry: 0, sad: 0, joyful: 0, fearful: 0 };
  let n = 0,
    eggs = 0,
    petted = 0,
    bark = 0,
    comfort = 0;
  for (let seed = 1; seed < 9; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    const lg = m.log.bind(m);
    m.log = (k, t, i) => {
      if (/barks and barks/.test(t)) bark++;
      lg(k, t, i);
    };
    for (let i = 0; i < L.DAY * 5; i++) {
      m.step();
      if (i % 12 === 0)
        for (const c of m.s.cits) {
          n++;
          const f = m.feeling(c);
          if (f) F[f]++;
          if (/Comfort/.test(c.act?.label)) comfort++;
        }
      if (!m.s.pets.every(p => m.walk(Math.round(p.y) * L.N + Math.round(p.x)))) {
        m.step();
        m.step();
        m.step();
        i += 3;
        ok(
          m.s.pets.every(p => m.walk(Math.round(p.y) * L.N + Math.round(p.x))),
          'animals stay on open ground'
        );
      }
    }
    petted += m.s.pets.reduce((a, p) => a + p.petted, 0);
  }
  console.log(
    'feelings, share of time',
    JSON.stringify(Object.fromEntries(Object.entries(F).map(([k, v]) => [k, ((100 * v) / n).toFixed(1) + '%']))),
    'petted',
    petted,
    'barks',
    bark,
    'comforting',
    comfort
  );
  for (const k in F) ok(F[k] > 0, 'people get ' + k);
  const go = (x, want) => {
    const m = Sim.create(L.normWorld(L.DEFAULT), 3);
    for (let i = 0; i < 50; i++) m.step();
    const c = m.s.cits.find(c => c.name.startsWith('Tove'));
    m.order(c, x, L.ruleOrder(m, c, x), true);
    let g = 0;
    while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && g++ < 500) m.step();
    ok(
      c.order.steps.every(q => q.state === 'done'),
      x + JSON.stringify(c.order.steps)
    );
    if (want) ok(m.feeling(c) === want, x + ' -> ' + m.feeling(c));
    return [m, c];
  };
  go('get angry', 'angry');
  go('cry', 'sad');
  go('be happy', 'joyful');
  go('be afraid', 'fearful');
  {
    const [m] = go('pet the dog');
    ok(
      m.s.pets.some(p => p.kind === 'dog' && p.petted),
      'dog petted'
    );
  }
  go('stroke the cow');
  go('acaricie o gato');
  for (const [x, k] of [
    ['a dog', 'dog'],
    ['uma vaca', 'cow'],
    ['a dog who sells maps', null],
    ['a hot dog stand', null],
    ['a black cat', 'cat']
  ])
    ok(L.petOf(x) === k, 'animal ' + x);
  let preg = 0,
    wrong = 0;
  for (let seed = 1; seed < 31; seed++)
    for (const [ga, gb] of [
      ['woman', 'man'],
      ['woman', 'woman'],
      ['man', 'man'],
      ['nonbinary', 'nonbinary'],
      ['nonbinary', 'man']
    ]) {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed),
        a = m.s.cits[2],
        b = m.s.cits[8];
      a.gender = ga;
      b.gender = gb;
      a.partner = b.id;
      b.partner = a.id;
      a.rel[b.id] = b.rel[a.id] = 95;
      a.act = { act: 'night', to: b.id };
      m.finish(a);
      for (const q of [a, b])
        if (q.expecting) {
          preg++;
          if (q.gender !== 'woman') wrong++;
        }
    }
  console.log('pregnancies', preg, 'not women', wrong);
  ok(preg > 5 && !wrong, 'only women get pregnant');
  const old = JSON.parse(JSON.stringify(Sim.create(L.normWorld(L.DEFAULT), 1).s));
  delete old.pets;
  ok(new Sim(old).s.pets.length === 9, 'old towns get animals');
}
{
  let paid = 0,
    avoid = 0,
    near = 0,
    reached = 0,
    visits = 0,
    lostN = 0;
  const m0 = Sim.create(L.normWorld(L.DEFAULT), 1),
    c = m0.s.cits[2];
  for (const n of L.NEEDS) c.needs[n] = 90;
  ok(m0.focus(c) === 4 && m0.gate(c, 4) > 0.95, 'purpose when the basics are covered');
  c.needs.food = 5;
  ok(m0.focus(c) === 0 && m0.gate(c, 4) < 0.3 && m0.gate(c, 0) === 1, 'hunger comes first');
  c.needs.food = 90;
  c.needs.safety = 5;
  ok(m0.focus(c) === 1 && m0.gate(c, 2) < 0.3 && m0.gate(c, 1) === 1, 'then safety');
  ok(
    m0.s.cits.every(c => L.GOALS[c.goal.type]),
    'everyone has a goal'
  );
  ok(
    m0.s.cits.find(c => c.name.startsWith('Sigrun')).goal.type === 'peace' &&
      m0.s.cits.find(c => c.name.startsWith('Edda')).goal.type === 'rich' &&
      m0.s.cits.find(c => c.name.startsWith('Brannoch')).goal.type === 'justice',
    'goals fit ambitions ' + m0.s.cits.map(c => c.name.split(' ')[0] + ':' + c.goal.type)
  );
  // twin towns: the same person with and without the memory
  for (let seed = 1; seed < 25; seed++) {
    const a = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < 100; i++) a.step();
    const b = a.clone();
    const v = 9,
      th = a.s.cits[v].id,
      me = a.s.cits[4].id;
    for (const m of [a, b]) {
      m.c(me).rel[th] = 60;
      m.c(th).rel[me] = 60;
    }
    b.mark(b.c(me), 'robbed', th);
    const n = m => {
      let x = 0;
      const f = m.finish.bind(m);
      m.finish = c => {
        if (c.id === me && c.act.to === th && ['chat', 'gift', 'hug'].includes(c.act.act)) x++;
        return f(c);
      };
      for (let i = 0; i < L.DAY * 4; i++) m.step();
      return x;
    };
    near += n(a);
    avoid += n(b);
  }
  console.log('friendly contacts in 4 days: without the memory', near, 'after being robbed by them', avoid);
  ok(avoid < near * 0.4, 'the robbed keep away');
  let gifts = 0,
    base = 0;
  for (let seed = 1; seed < 25; seed++)
    for (const w of [0, 1]) {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed);
      for (let i = 0; i < 100; i++) m.step();
      const me = m.s.cits[4],
        k = m.s.cits[9];
      me.money = 30;
      me.rel[k.id] = 15;
      if (w) m.mark(me, 'helped', k.id);
      const f = m.finish.bind(m);
      m.finish = c => {
        if (c === me && c.act.to === k.id && ['gift', 'chat', 'hug'].includes(c.act.act)) w ? gifts++ : base++;
        return f(c);
      };
      for (let i = 0; i < L.DAY * 4; i++) m.step();
    }
  console.log('contacts with a helper: before', base, 'after help', gifts);
  ok(gifts > base * 1.3, 'help is repaid');
  for (let seed = 1; seed < 13; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (let i = 0; i < 300; i++) m.step();
    const k = m.s.cits[3];
    m.die(k, null, false);
    const kin = m.s.cits.filter(c => (c.marks || []).some(q => q.k === 'lost')).map(c => c.id);
    lostN += kin.length;
    const f = m.finish.bind(m),
      seen = new Set();
    m.finish = c => {
      if (kin.includes(c.id) && c.act.aff === 'mourn') seen.add(c.id);
      return f(c);
    };
    for (let i = 0; i < L.DAY * 5; i++) m.step();
    visits += seen.size;
  }
  console.log('mourners who visited the grave within 5 days', visits, 'of', lostN);
  ok(visits > lostN * 0.5, 'people visit graves');
  const x = L.openSave(L.writeSave({ sims: [m0.s], cur: 0, sel: null }));
  ok(
    x.sims[0].cits.every(c => c.goal),
    'goals survive saving'
  );
  const o = JSON.parse(JSON.stringify(m0.s));
  o.cits.forEach(c => {
    delete c.goal;
    delete c.marks;
  });
  ok(
    new Sim(o).s.cits.every(c => c.goal),
    'old towns get goals'
  );
}
{
  // traffic
  let road = 0,
    off = 0,
    right = 0,
    wrong = 0,
    turns = 0,
    tiles = 0,
    wait = 0,
    drv = 0,
    kerb = 0,
    parked = 0,
    touch = 0,
    trips = 0,
    maxStuck = 0;
  for (let seed = 1; seed < 9; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    for (const t of ['car', 'car', 'horse', 'wagon', 'bike']) m.addRide({ type: t });
    const last = {};
    for (let i = 0; i < L.DAY * 6; i++) {
      m.step();
      for (const r of m.s.rides) {
        if (!r.rider) {
          if (i % 24 === 0) {
            parked++;
            if (m.spots().some(q => q.x === r.x && q.y === r.y)) kerb++;
          }
          continue;
        }
        const c = m.c(r.rider);
        if (c.act?.phase !== 'go' || c.act.act === 'runover') continue;
        drv++;
        const T = m.s.tiles[Math.round(c.y) * L.N + Math.round(c.x)];
        T === 1 || m.spots().some(q => Math.hypot(q.x - c.x, q.y - c.y) < 0.8) ? road++ : off++;
        if (r.spd === 0) wait++;
        maxStuck = Math.max(maxStuck, c.stuck || 0);
        const h = Math.abs(r.ux) > 0.7 ? 'x' : 'y';
        if (last[r.id] && last[r.id] !== h) turns++;
        last[r.id] = h;
        tiles += Math.hypot(c.x - c.px, c.y - c.py);
        const X = Math.round(c.x),
          Y = Math.round(c.y);
        if (T === 1 && (h === 'x' ? X < 10 || X > 15 : Y < 10 || Y > 15)) {
          const ok1 = h === 'x' ? (r.ux > 0 ? Y === 13 : Y === 12) : r.uy > 0 ? X === 12 : X === 13;
          ok1 ? right++ : wrong++;
        }
        for (const q of m.s.cits) if (q !== c && !q.ride && m.solid(q) && Math.hypot(q.x - c.x, q.y - c.y) < 0.45) touch++;
      }
    }
    trips += m.s.rides.reduce((a, r) => a + r.trips, 0);
  }
  console.log(
    'traffic: on road',
    ((100 * road) / (road + off)).toFixed(0) + '%',
    'right lane',
    ((100 * right) / (right + wrong)).toFixed(0) + '%',
    'tiles per turn',
    (tiles / turns).toFixed(1),
    'waiting',
    ((100 * wait) / drv).toFixed(1) + '%',
    'parked at kerb',
    ((100 * kerb) / parked).toFixed(0) + '%',
    'touching people',
    ((100 * touch) / drv).toFixed(2) + '%',
    'trips',
    trips,
    'longest wait',
    maxStuck
  );
  ok(road / (road + off) > 0.95 && right / (right + wrong) > 0.9 && kerb / parked > 0.9, 'orderly traffic');
  const m = Sim.create(L.normWorld(L.DEFAULT), 1),
    [d, w] = m.s.cits;
  for (const q of m.s.cits) {
    q.x = 2;
    q.y = 24;
    q.mode = 'control';
    q.act = { act: 'idle', phase: 'do', left: 1e6 };
  }
  m.s.pets = [];
  d.x = 3;
  d.y = 13;
  const r = m.s.rides.find(r => r.kind === 'car');
  r.rider = d.id;
  d.ride = r.id;
  r.x = 3;
  r.y = 13;
  w.x = 9;
  w.y = 13;
  m.start(d, { act: 'go', x: 21, y: 12, label: '', why: '' });
  let min = 9,
    sideways = 0,
    held = 0;
  for (let i = 0; i < 90 && d.ride; i++) {
    m.s.t++;
    m.tick(d);
    if (d.ride) {
      if (d.x < 9) {
        sideways = Math.max(sideways, Math.abs(d.y - 13));
        min = Math.min(min, Math.hypot(w.x - d.x, w.y - d.y));
        if (r.spd === 0) held++;
      }
    }
  }
  console.log(
    'someone in the lane: car stops at',
    min.toFixed(2),
    'waits',
    held,
    'ticks, leaves the lane by',
    sideways.toFixed(2)
  );
  ok(min > 0.45 && held > 0 && sideways < 0.1, 'cars wait instead of swerving');
}
{
  // weather and seasons
  const out = {},
    wear = {};
  let kinds = new Set(),
    seas = new Set();
  for (const w of [
    L.normWorld(L.DEFAULT),
    L.ruleWorld('quiet river town'),
    L.ruleWorld('desert oasis'),
    L.ruleWorld('volcano'),
    L.ruleWorld('tropical island')
  ])
    for (let seed = 1; seed < 3; seed++) {
      const m = Sim.create(w, seed),
        a = JSON.stringify(m.s.sky);
      for (let i = 0; i < L.DAY * 16; i++) {
        m.step();
        kinds.add(m.sky);
        seas.add(m.season);
        ok(!(m.sky === 'snow' && m.temp > 0) && !(m.sky === 'heat' && m.temp < 20), 'weather fits the temperature');
        if (i % 24 === 0)
          for (const c of m.s.cits)
            if (!c.baby && (!c.body || c.body === 'person')) {
              if (m.temp < -4) wear.cold = [(wear.cold?.[0] || 0) + 1, (wear.cold?.[1] || 0) + (c.wear === 'winter')];
              if (m.temp > 27 && !['rain', 'storm'].includes(m.sky))
                wear.hot = [(wear.hot?.[0] || 0) + 1, (wear.hot?.[1] || 0) + (c.wear === 'light')];
              if (!m.night) {
                const o = (out[m.sky] = out[m.sky] || [0, 0]);
                o[0]++;
                if (!m.indoors(c)) o[1]++;
              }
            }
      }
    }
  console.log(
    'weather kinds',
    kinds.size,
    'seasons',
    seas.size,
    'dressed for cold',
    ((100 * wear.cold[1]) / wear.cold[0]).toFixed(0) + '%',
    'for heat',
    ((100 * wear.hot[1]) / wear.hot[0]).toFixed(0) + '%',
    'outdoors by day',
    Object.entries(out)
      .map(([k, v]) => k + ' ' + ((100 * v[1]) / v[0]).toFixed(0) + '%')
      .join(' ')
  );
  ok(
    kinds.size === 8 &&
      seas.size === 4 &&
      wear.cold[1] / wear.cold[0] > 0.9 &&
      wear.hot[1] / wear.hot[0] > 0.9 &&
      out.storm[1] / out.storm[0] < out.sunny[1] / out.sunny[0] - 0.15,
    'weather behaviour'
  );
  for (const k of L.SKIES) {
    const m = Sim.create(L.normWorld(L.DEFAULT), 2);
    m.setSky(k, 100);
    ok(m.sky === k, 'set ' + k);
    for (let i = 0; i < 50; i++) m.step();
    ok(m.sky === k, 'keeps ' + k);
  }
  const m = Sim.create(L.normWorld(L.DEFAULT), 2),
    q = m.season;
  m.nextSeason();
  ok(m.season === (q + 1) % 4, 'next season');
}
{
  // ice
  let skates = 0,
    cross = 0,
    froze = 0,
    thaw = 0,
    n = 0,
    good = 0;
  for (let seed = 1; seed < 7; seed++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), seed);
    let was = null;
    for (let i = 0; i < L.DAY * 16; i++) {
      m.step();
      const ic = m.s.sky.iced;
      if (was !== null && ic !== was) ic ? froze++ : thaw++;
      was = ic;
      for (const c of m.s.cits) {
        const h = Math.round(c.y) * L.N + Math.round(c.x);
        if (m.s.tiles[h] === 2 && !c.act?.wet && c.act?.act !== 'swim' && !c.carry && !c.baby) {
          ok(ic, 'nobody stands on open water');
          if (c.act?.act !== 'skate') cross++;
        }
      }
    }
    skates += m.s.cits.reduce((a, c) => a + (c.tally.skate || 0), 0);
    ok(
      m.s.cits.every(c => c.baby || c.carry || c.act?.wet || m.walk(Math.round(c.y) * L.N + Math.round(c.x))),
      'all on solid ground'
    );
    for (const x of ['skate', 'patine', 'swim']) {
      const m = Sim.create(L.normWorld(L.DEFAULT), seed);
      for (let i = 0; i < 40; i++) m.step();
      const c = m.s.cits[0];
      m.order(c, x, L.ruleOrder(m, c, x), true);
      let g = 0,
        on = 0;
      while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && g++ < 900) {
        m.step();
        if (m.s.tiles[Math.round(c.y) * L.N + Math.round(c.x)] === 2) on++;
      }
      n++;
      if (c.order.steps.every(q => q.state === 'done') && on > 3) good++;
      else console.log(x, seed, JSON.stringify(c.order.steps), on);
    }
  }
  console.log(
    'ice: freezes',
    froze,
    'thaws',
    thaw,
    'skating trips',
    skates,
    'walking ticks on ice',
    cross,
    'orders',
    good,
    'of',
    n
  );
  ok(froze > 0 && thaw > 0 && skates > 15 && good === n, 'ice');
  const m = Sim.create(L.ruleWorld('volcano'), 1);
  m.setSky('snow', 900);
  for (let i = 0; i < 600; i++) m.step();
  ok(!m.s.sky.iced, 'lava never freezes');
}
{
  // life stages, households, grief
  const T = {},
    add = (k, v = 1) => (T[k] = (T[k] || 0) + v),
    ages = [],
    pop = [];
  for (let seed = 1; seed < 7; seed++) {
    const m = Sim.create(seed % 2 ? L.normWorld(L.DEFAULT) : L.ruleWorld('quiet river town'), seed),
      c0 = m.coins(),
      D0 = m.die;
    m.die = function (k, by, seen, cause) {
      if (cause) ages.push(this.age(k));
      else add('violent');
      ok(!isKid(k), 'children never die');
      return D0.call(this, k, by, seen, cause);
    };
    const isKid = c => !!c.child,
      seen = new Set(),
      grown = new Set();
    for (let i = 0; i < L.DAY * 60; i++) {
      m.step();
      if (i % 24 === 0)
        for (const c of m.s.cits) {
          if (c.child) {
            ok(!c.partner && !c.expecting && c.job === 'wanderer', 'children are children');
            if (c.baby) {
              add('baby');
              add('cry', c.cry ? 1 : 0);
            } else {
              add('kid');
              add('hungry', c.needs.food < 20 ? 1 : 0);
              add('alone', m.minders(c).length ? 0 : 1);
            }
            seen.add(c.id);
          } else if (seen.has(c.id) && !grown.has(c.id)) {
            grown.add(c.id);
            ok(m.age(c) >= 18, 'grown at ' + m.age(c));
            add('grown');
            add('skilled', c.job !== 'wanderer' ? 1 : 0);
          }
          if (c.partner && m.c(c.partner) && (c.raised || m.c(c.partner).raised))
            ok(Math.abs(c.b0 - m.c(c.partner).b0) <= L.YEAR * 4, 'no match with someone who saw them grow up');
        }
    }
    ok(m.coins() === c0, 'coins over generations');
    pop.push(m.s.cits.length);
    add(
      'table',
      m.s.cits.reduce((a, c) => a + (c.tally.table || 0), 0)
    );
    add(
      'care',
      m.s.cits.reduce((a, c) => a + (c.tally.care || 0), 0)
    );
    const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    ok(z.sims.length === 1, 'save with families');
  }
  console.log(
    'generations: population after 60 days',
    pop.join(' '),
    'mean age at natural death',
    (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(0),
    'grew up',
    T.grown,
    'with a trade',
    T.skilled,
    'hungry children',
    ((100 * T.hungry) / T.kid).toFixed(1) + '%',
    'without anyone',
    T.alone,
    'babies crying',
    ((100 * T.cry) / T.baby).toFixed(0) + '%',
    'family suppers',
    T.table,
    'care',
    T.care,
    'violent deaths',
    T.violent
  );
  ok(T.grown > 10 && T.skilled === T.grown && T.alone === 0 && T.hungry / T.kid < 0.08 && Math.min(...pop) > 7, 'generations');
  const m = Sim.create(L.normWorld(L.DEFAULT), 3),
    [a, b] = [m.s.cits.find(c => c.name.startsWith('Tove')), m.s.cits.find(c => c.name.startsWith('Halvard'))];
  m.wed(a, b);
  a.money = 3;
  b.money = 20;
  ok(m.purse(a) === 23, 'shared purse');
  const kid = m.addBaby(a, b, true);
  kid.baby = false;
  kid.b0 = m.s.t - 8 * L.YEAR;
  m.die(b, null, false, 'old age');
  ok(a.money === 23 && a.widow && m.guardian(kid) === a, 'inheritance');
  const s0 = m.mournful(a),
    k0 = m.mournful(kid);
  const track = [s0];
  for (let i = 0; i < L.DAY * 21; i++) {
    m.step();
    if ((i + 1) % (L.DAY * 7) === 0)
      track.push(
        m.s.cits.includes(a)
          ? Math.round(m.sorrowFor((a.loss || []).find(l => l.name === b.name) || { t: 0, w: 0, tie: 'friend' }) * 100) / 100
          : -1
      );
  }
  console.log('widow’s grief at 0, 1, 2 and 3 weeks', track.join(' '), 'child', k0);
  ok(s0 > 0.7 && track[1] > 0.3 && track[2] > 0.15 && track[3] < s0 * 0.6, 'grief lasts weeks');
  {
    const m = Sim.create(L.normWorld(L.DEFAULT), 4),
      a = m.s.cits[0],
      kid = m.addBaby(a, null, true);
    kid.baby = false;
    kid.b0 = m.s.t - 6 * L.YEAR;
    m.die(a, null, false, 'old age');
    ok(m.minders(kid).length > 0 && kid.ward, 'orphan is taken in');
  }
}
{
  // animals
  const n = {},
    add = (k, v = 1) => (n[k] = (n[k] || 0) + v);
  for (let seed = 1; seed < 5; seed++) {
    const m = Sim.create(seed % 2 ? L.normWorld(L.DEFAULT) : L.ruleWorld('quiet river town'), seed),
      c0 = m.coins(),
      lg = m.log.bind(m);
    m.log = (k, t, i) => {
      for (const [q, r] of Object.entries({
        fights: / fight\. /,
        births: / has (a|\d) (puppy|kitten|calf|puppies|kittens|calves)/,
        hatched: /hatches/,
        'old age': /the .* dies of old age/
      }))
        if (r.test(t)) add(q);
      lg(k, t, i);
    };
    const fa = m.finishAct;
    m.finishAct = function (c) {
      if (['milk', 'eggs', 'pet'].includes(c.act?.act)) add(c.act.act);
      return fa.call(this, c);
    };
    for (let i = 0; i < L.DAY * 40; i++) {
      m.step();
      if (i % 12 === 0)
        for (const p of m.s.pets) {
          add('all');
          if (p.food < 5) add('starving');
          if (m.hour > 23 && p.st === 'sleep') add('asleep');
          if (m.hour > 23) add('late');
          if (m.s.sky.wet > 0.7 && ['rain', 'storm'].includes(m.sky)) {
            add('wet');
            if (m.dryAt(p)) add('dry');
          }
          if (p.preg) ok(p.sex === 'f' && m.grownPet(p), 'who is expecting');
          ok([p.x, p.y, p.food, p.rest, p.hp].every(Number.isFinite), 'animal numbers');
        }
    }
    ok(m.coins() === c0, 'coins with animals');
    ok(m.s.pets.length > 3 && m.s.pets.length <= 26, 'animals ' + m.s.pets.length);
    const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    ok(
      z.sims[0].pets.every((p, i) => p.b0 === m.s.pets[i].b0),
      'animals survive saving'
    );
  }
  console.log('animals', JSON.stringify(n));
  ok(
    n.fights &&
      n.births &&
      n.hatched &&
      n['old age'] &&
      n.milk > 40 &&
      n.eggs > 40 &&
      n.pet > 100 &&
      (n.starving || 0) / n.all < 0.02 &&
      n.dry / n.wet > 0.6,
    'animal life'
  );
  const go = (x, prep) => {
    const m = Sim.create(L.normWorld(L.DEFAULT), 3);
    for (let i = 0; i < 50; i++) m.step();
    prep?.(m);
    const c = m.s.cits.find(c => c.name.startsWith('Tove'));
    m.order(c, x, L.ruleOrder(m, c, x), true);
    let g = 0;
    while (c.order.steps.some(q => ['waiting', 'doing'].includes(q.state)) && g++ < 500) m.step();
    ok(
      c.order.steps.every(q => q.state === 'done'),
      x + JSON.stringify(c.order.steps)
    );
    return m;
  };
  go('milk the cow', m => m.s.pets.forEach(p => (p.milk = 90)));
  go('collect the eggs', m => (m.s.eggs = [{ id: 9999, x: 7, y: 15, t: m.s.t, hen: 1, dad: null }]));
  go('feed the cat');
  go('pet the chicken');
  go('play with the dog');
}
{
  // wild animals
  const n = {};
  let near = 0,
    all = 0,
    flee = 0;
  for (const [w, seed] of [
    [L.normWorld(L.DEFAULT), 1],
    [L.ruleWorld('quiet river town'), 2],
    [L.ruleWorld('desert oasis'), 3]
  ]) {
    const m = Sim.create(w, seed);
    m.s.auto = 0;
    const c0 = m.coins();
    for (const k of ['fox', 'wolf', 'bear']) {
      m.visit(k);
      for (let i = 0; i < 400; i++) m.step();
      ok(!m.s.wild.some(w => L.VISITORS[w.kind]), k + ' leaves again');
    }
    for (let i = 0; i < L.DAY * 6; i++) {
      m.step();
      if (i % 12 === 0)
        for (const a of m.s.wild) {
          n[a.kind] = 1;
          ok([a.x, a.y, a.z].every(Number.isFinite) && a.x >= 0 && a.y >= 0 && a.x < L.N && a.y < L.N, 'wild position');
          if (a.kind === 'fish') ok(m.s.tiles[Math.round(a.y) * L.N + Math.round(a.x)] === 2, 'fish in water');
          else if (!a.go) {
            all++;
            const X = Math.round(a.x),
              Y = Math.round(a.y);
            let c = 0;
            for (let q = -1; q < 2; q++)
              for (let r = -1; r < 2; r++) if ([2, 3, 4].includes(m.s.tiles[(Y + q) * L.N + X + r])) c++;
            if (c) near++;
          }
          if (a.st === 'flee') flee++;
        }
    }
    ok(m.coins() === c0, 'coins with wildlife');
  }
  console.log(
    'wild animals',
    Object.keys(n).join(' '),
    'resting by trees, rocks or water',
    ((100 * near) / all).toFixed(0) + '%',
    'frights',
    flee
  );
  ok(near / all > 0.85 && flee > 20, 'wild animals keep to cover');
}
{
  // affection, trust, attraction
  const m = Sim.create(L.normWorld(L.DEFAULT), 5),
    [a, b, k] = ['Tove', 'Halvard', 'Wren'].map(n => m.s.cits.find(c => c.name.startsWith(n)));
  for (const c of m.s.cits) {
    c.mode = 'control';
    c.act = { act: 'idle', phase: 'do', left: 1e7 };
  }
  const run = (r0, days) => {
    a.rel[b.id] = r0;
    const base = m.affBase(a, b);
    for (let i = 0; i < 24 * days; i++) m.drift(a);
    return [base, a.rel[b.id]];
  };
  const [b1, up] = run(90, 9),
    [b2, dn] = run(-95, 9);
  console.log('drift over 9 days: baseline', b1.toFixed(1), 'from 90 to', up.toFixed(1), 'from -95 to', dn.toFixed(1));
  ok(Math.abs(up - (b1 + (90 - b1) / 2)) < 1, 'kindness halves in 9 days');
  ok(Math.abs(dn - b2) > Math.abs(-95 - b2) * 0.7, 'hurt fades more slowly');
  m.wed(a, b);
  a.rel[b.id] = b.rel[a.id] = 90;
  const t0 = m.trust(b, a);
  m.pairUp(a, k);
  ok(m.secret(a, k) || m.agreed(a), 'secret');
  a.style = b.style = 'one';
  m.found(b, a, k, null);
  ok(m.trust(b, a) < t0 - 60 && b.emo.jealousy && (b.marks || []).some(q => q.k === 'cheated'), 'betrayal costs trust');
  ok((b.rel[a.id] || 0) > 30, 'still loves them');
  a.style = b.style = 'open';
  ok(m.agreed(a), 'open couple');
  const child = m.addBaby(a, b, true);
  ok(m.drawn(a, child) === 0 && m.pull(child, a) === 0 && !L.romance(k, child), 'never with children');
  child.child = undefined;
  child.baby = false;
  child.size = 1;
  ok(!L.romance(k, child) && m.drawn(k, child) === 0, 'nor with someone they watched grow up');
  const n = {};
  for (let seed = 1; seed < 5; seed++) {
    const m = Sim.create(seed % 2 ? L.normWorld(L.DEFAULT) : L.ruleWorld('quiet river town'), seed),
      c0 = m.coins(),
      l0 = m.log.bind(m);
    m.log = (k, t, i) => {
      for (const [q, r] of Object.entries({
        weddings: /get married/,
        love: /fall in love/,
        partings: /divorces|breaks up with/,
        affairs: /in secret/,
        open: /Everyone involved/,
        found: /finds out that/,
        graves: /grave is moved/
      }))
        if (r.test(t)) n[q] = (n[q] || 0) + 1;
      l0(k, t, i);
    };
    for (let i = 0; i < L.DAY * 50; i++) {
      m.step();
      if (i % 48 === 0)
        for (const c of m.s.cits) {
          ok(!(c.child && (c.lovers || c.partner || c.desire)), 'children stay out of it');
          for (const q in c.bond) ok(Number.isFinite(c.bond[q].t) && Number.isFinite(c.bond[q].a), 'numbers');
        }
    }
    ok(m.coins() === c0, 'coins');
    ok(m.s.objs.filter(o => o.card.grave && m.s.t - o.born > L.YEAR * 3 + L.DAY).length === 0, 'old graves are moved');
    const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    ok(
      z.sims[0].cits.every((c, i) => !!c.bond === !!m.s.cits[i].bond),
      'bonds survive saving'
    );
  }
  console.log('relationships', JSON.stringify(n));
  ok(n.love && n.weddings && n.graves, 'love life');
}
console.log('killers seen', globalThis.known, 'banished within three days', globalThis.gone);
ok(globalThis.gone >= globalThis.known * 0.25, 'banishment');
ok((globalThis.small || 0) < 3, 'few towns shrink');
{
  // the economy of food and wood
  let shops = 0,
    swaps = 0,
    hung = 0,
    H = [0, 0],
    up = 0,
    back = 0,
    moved = 0;
  for (let sd = 1; sd < 7; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      c0 = m.coins();
    for (let i = 0; i < 288 * 16; i++) {
      m.step();
      if (i % 7 === 0) ok(m.coins() === c0, 'coins in the market');
    }
    const M = m.mk;
    for (const g of ['food', 'wood']) ok(M[g].p >= 0.3 && M[g].p <= 6 && M[g].stock >= 0 && M.purse >= 0, 'market in range ' + g);
    ok(
      m.s.objs.filter(o => o.pan).every(o => o.pan.food >= 0 && o.pan.wood >= 0) &&
        m.s.cits.every(c => c.money >= 0 && Number.isInteger(c.money)),
      'nothing below zero'
    );
    shops += m.s.stats.shops || 0;
    swaps += m.s.stats.swaps || 0;
    const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    ok(JSON.stringify(z.sims[0].mk) === JSON.stringify(m.s.mk), 'market saved');
  }
  ok(shops > 120 && swaps > 15, 'people trade and change trades ' + shops + ' ' + swaps);
  const pk = [0, 0],
    lt = [0, 0],
    wk = [0, 0],
    NT = 16;
  for (let sd = 1; sd <= NT; sd++) {
    const peak = [];
    for (const dry of [0, 1]) {
      const m = Sim.create(L.normWorld(L.DEFAULT), sd);
      let top = 0;
      for (let i = 0; i < 288 * 36; i++) {
        if (dry && i === 288 * 8) m.s.mods.push({ k: 'drought', until: m.s.t + 288 * 6 });
        m.step();
        if (i % 288 === 200) {
          const d = (i / 288) | 0,
            p = m.mk.food.p;
          if (d > 13 && d < 21) {
            top = Math.max(top, p);
            pk[dry] += p / 7 / NT;
            wk[dry] += m.s.cits.filter(c => !c.child && !c.retired && L.JOBS[c.job] === 'food').length / 7 / NT;
          }
          if (d > 30) lt[dry] += p / 5 / NT;
        }
      }
      H[dry] += m.s.stats.hungerh || 0;
      peak[dry] = top;
    }
    if (peak[1] > peak[0] * 1.1) up++;
  } // averages against the same towns without a drought: single towns are too noisy
  const gap = [pk[1] / pk[0], lt[1] / lt[0]];
  ok(
    up >= NT * 0.75 && gap[0] > 1.35 && gap[1] < 1 + (gap[0] - 1) * 0.5 && wk[1] > wk[0],
    'a bad harvest raises the price, draws people in, and passes ' + JSON.stringify({ up, gap, wk, H })
  );
  console.log('economy', JSON.stringify({ shops, swaps, up, gap, wk, H }));
  const m = Sim.create(L.normWorld(L.DEFAULT), 2);
  for (let i = 0; i < 100; i++) m.step();
  const c = m.s.cits.find(c => !c.child),
    h = m.o(c.home);
  h.pan.food = 0;
  c.money = 30;
  m.mk.food.stock = 30;
  for (const [t, a] of [['go shopping', 'shop']]) {
    m.order(c, t, L.ruleOrder(m, c, t), true);
    ok(c.order.steps[0].act === a, 'reads ' + t);
    let g = 0;
    while (['waiting', 'doing'].includes(c.order.steps[0].state) && g++ < 400) m.step();
    ok(c.order.steps[0].state === 'done' && h.pan.food > 1, 'shops');
  }
  c.sack = { food: 20, wood: 0 };
  h.pan.food = 30;
  const p0 = c.money;
  m.order(c, 'sell', L.ruleOrder(m, c, 'sell the fish'), true);
  let g = 0;
  while (['waiting', 'doing'].includes(c.order.steps[0].state) && g++ < 400) m.step();
  ok(c.money > p0, 'sells');
  for (const size of ['small', 'large']) {
    const q = Sim.create({ ...L.normWorld(L.DEFAULT), size, pop: size === 'small' ? 9 : 24 }, 2),
      n0 = q.s.cits.length;
    for (let i = 0; i < 288 * 20; i++) q.step();
    ok((q.s.stats.shops || 0) > 20 && q.s.cits.length > n0 * 0.55, 'the market works in a ' + size + ' town');
  }
  L.setSize(26);
}
{
  // stored food goes off, unless something cold keeps it
  const run = cold => {
    const m = Sim.create(L.normWorld(L.DEFAULT), 4);
    if (cold) m.s.objs[0].card.props = [...m.s.objs[0].card.props, 'cold'];
    else for (const o of m.s.objs) o.card.props = o.card.props.filter(p => p !== 'cold');
    m.openMarket();
    m.s.res.food = 100;
    const f = m.s.res.food;
    m.newDay();
    return m.s.res.food / f;
  };
  ok(run(0) < 0.95 && run(1) === 1, 'cold keeps food');
}
{
  // getting rid of things
  let own = 0,
    fell = 0,
    tot = 0;
  for (let sd = 1; sd < 7; sd++) {
    const m = Sim.create(sd % 2 ? L.normWorld(L.DEFAULT) : L.ruleWorld('quiet river town'), sd),
      c0 = m.coins(),
      l0 = m.log.bind(m);
    m.log = (k, t, i) => {
      if (/ takes .* apart/.test(t)) own++;
      if (/taken down and forgotten/.test(t)) fell++;
      l0(k, t, i);
    };
    const F = m.s.objs.filter(o => o.source === 'founding' && !o.card.grave).map(o => o.id);
    for (let i = 0; i < 288 * 24; i++) m.step();
    ok(m.coins() === c0, 'coins after clearing away');
    ok(
      m.s.cits.every(c => c.home == null || m.o(c.home)),
      'homes exist'
    );
  }
  console.log('cleared away by people', own, 'fell apart unnoticed', fell);
  ok(own > 3 && own > fell, 'people clear away what nobody uses');
  for (let sd = 1; sd < 5; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      c0 = m.coins();
    for (let i = 0; i < 400; i++) m.step();
    while (m.s.objs.length) {
      m.scrap(m.s.objs[0]);
      for (let i = 0; i < 3; i++) m.step();
      if (m.s.objs.every(o => o.status === 'site')) break;
    }
    for (const r of [...m.s.rides]) m.scrapRide(r);
    for (let i = 0; i < 288 * 8; i++) m.step();
    ok(m.coins() === c0, 'coins after removing everything');
    ok(
      m.s.objs.some(o => o.card.home && o.status === 'open') && m.s.objs.some(o => o.card.aff.includes('eat') && !o.card.home),
      'the town starts again'
    );
    ok(m.s.cits.length > 6, 'people survive');
    ok(L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null })).sims[0], 'saves');
  }
  let done = 0,
    n = 0;
  for (let sd = 1; sd < 9; sd++)
    for (const say of ['throw away the X', 'take down the X', 'jogue fora X', 'get rid of the car']) {
      const m = Sim.create(L.normWorld(L.DEFAULT), sd);
      for (let i = 0; i < 110; i++) m.step();
      const c = m.s.cits.find(c => !c.child && !c.act?.aff?.includes('sleep')),
        o = m.s.objs.filter(o => o.status === 'open' && !o.card.grave)[sd % 6];
      c.mode = 'control';
      const car = say.endsWith('car'),
        t = say.replace('X', o.card.name),
        st = L.ruleOrder(m, c, t);
      ok(st[0]?.act === 'discard', 'understood ' + t + JSON.stringify(st));
      const r = m.s.rides.find(r => r.kind === 'car');
      m.order(c, t, st, true);
      n++;
      for (let i = 0; i < 288; i++) {
        m.step();
        if (car ? !m.s.rides.includes(r) : !m.o(o.id)) {
          done++;
          break;
        }
      }
    }
  console.log('orders to throw away', done, 'of', n);
  ok(done >= n - 1, 'orders to throw away');
  ok(
    L.ruleOrder(Sim.create(L.normWorld(L.DEFAULT), 1), Sim.create(L.normWorld(L.DEFAULT), 1).s.cits[0], 'cut down a tree')[0]
      .act === 'chop',
    'trees are still felled'
  );
}
{
  // plants, soil and cutting
  for (const [size, clim] of [
    ['medium', 'temperate'],
    ['small', 'frozen'],
    ['large', 'desert']
  ]) {
    const m = Sim.create({ ...L.normWorld({ ...L.DEFAULT, climate: clim }), size }, 3),
      n = () => m.s.decor.filter(d => d.k === 'tree').length,
      n0 = n(),
      c0 = m.coins();
    ok(new Set(m.soil()).size > 4, 'soils ' + clim);
    for (let i = 0; i < 288 * 20; i++) {
      m.step();
      if (i % 400 === 0)
        ok(
          m.wired().every(o => m.door(o, { x: o.x, y: o.y }) != null),
          'every home can be reached'
        );
    }
    ok(n() > n0 * 0.5 && n() < Math.max(12, n0) * 1.3, `trees ${clim} ${n0} ${n()}`);
    ok(
      m.s.flora.length > 20 && m.s.flora.length < L.N * L.N * 0.3 && m.s.stats.sprouts > 20,
      'plants live on ' + m.s.flora.length
    );
    ok(
      m.s.flora.every(p => L.PLANT[p.k] && m.s.tiles[Math.round(p.y) * L.N + Math.round(p.x)] === 0),
      'plants on soil'
    );
    ok(m.coins() === c0, 'coins with cutting');
    const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    ok(z.sims[0].flora.length === m.s.flora.length, 'plants saved');
  }
  L.setSize(26);
  const m = Sim.create(L.normWorld(L.DEFAULT), 4),
    c = m.s.cits.find(c => !c.child);
  for (let i = 0; i < 40; i++) m.step();
  const w = m.s.res.wood;
  m.order(c, 'x', L.ruleOrder(m, c, 'cut down a tree'), true);
  let g = 0;
  while (['waiting', 'doing'].includes(c.order?.steps[0].state) && g++ < 400) m.step();
  for (let i = 0; i < 120; i++) m.step();
  ok(m.s.stats.felled > 0 && m.s.decor.some(d => d.k === 'stump'), 'a tree is felled');
}
{
  // autumn festival, vendors
  let f = 0;
  for (let sd = 1; sd < 5; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd);
    for (let i = 0; i < 288 * 18; i++) m.step();
    f += m.s.stats.fests || 0;
    ok(
      m.s.laws.filter(l => l.act === 'festival').length === 1 &&
        /every autumn/.test(
          L.lawText(
            m.s.laws.find(l => l.act === 'festival'),
            m.s.card
          )
        ),
      'the festival law'
    );
  }
  ok(f >= 3 && f <= 4, 'one festival a year ' + f);
  const q = Sim.create(L.normWorld(L.DEFAULT), 2);
  q.step();
  q.s.laws = q.s.laws.filter(l => l.act !== 'festival');
  for (let i = 0; i < 288 * 18; i++) q.step();
  ok(!q.s.stats.fests, 'no law, no festival');
  let sold = 0;
  for (let sd = 1; sd < 6; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      c0 = m.coins();
    for (let i = 0; i < 288 + 24; i++) m.step();
    m.setSky('sunny', 300);
    m.s.res.cloth = 3;
    ok(m.callVendor('cloth'), 'vendor comes');
    let g = 0,
      top = 0;
    while (m.s.vendor && g++ < 500) {
      m.step();
      ok(m.coins() === c0, 'coins with a vendor');
      if (m.s.vendor) top = m.s.vendor.sold;
    }
    sold += top;
    ok(!m.s.vendor, 'vendor leaves');
    JSON.parse(JSON.stringify(m.s));
  }
  ok(sold > 4, 'things are sold ' + sold);
}
{
  // fear, blame, prejudice, love, exercise
  let crush = 0,
    shocks = 0,
    blames = 0,
    gym = 0;
  for (let sd = 1; sd < 9; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      fall = m.fall.bind(m);
    m.fall = (a, b) => {
      ok(L.romance(a, b), 'only between adults');
      return fall(a, b);
    };
    for (let i = 0; i < 288 * 16; i++) m.step();
    const S = m.s.stats;
    crush += S.crushes || 0;
    shocks += S.shocks || 0;
    blames += S.blames || 0;
    gym += S.workouts || 0;
    for (const c of m.s.cits)
      for (const g in c.bias || {}) ok(c.bias[g] >= 0 && c.bias[g] <= 100 && +g !== c.group, 'prejudice in range');
  }
  ok(crush > 1 && blames > 2 && gym > 60 && shocks < 40, 'people react ' + JSON.stringify({ crush, shocks, blames, gym }));
  console.log('society', JSON.stringify({ crush, shocks, blames, gym }));
  const m = Sim.create(L.normWorld(L.DEFAULT), 3);
  for (let i = 0; i < 60; i++) m.step();
  const a = m.s.cits.find(c => c.group === 0 && !c.child),
    b = m.s.cits.find(c => c.group === 1 && !c.child);
  m.biasTo(a, 1);
  a.bias[1] = 50;
  for (let i = 0; i < 40; i++) m.relate(a, b, 10);
  ok(a.bias[1] < 35, 'good contact wears prejudice down');
  m.woe('a test');
  m.order(a, 'x', [{ act: 'blame', target: b.name }], true);
  const r0 = b.rel[a.id];
  let g = 0;
  while (['waiting', 'doing'].includes(a.order.steps[0].state) && g++ < 400) m.step();
  ok(m.s.stats.blames && b.rel[a.id] < r0 + 1, 'blame hurts');
  for (const t of ['do push-ups', 'go for a run']) {
    const c = m.s.cits.find(c => !c.child && c !== a);
    m.order(c, t, L.ruleOrder(m, c, t), true);
    g = 0;
    while (['waiting', 'doing'].includes(c.order.steps[0].state) && g++ < 400) m.step();
    ok(c.order.steps[0].state === 'done', t);
  }
  const scared = tr => {
    const m = Sim.create(L.normWorld(L.DEFAULT), 5);
    for (let i = 0; i < 100; i++) m.step();
    const c = m.s.cits.find(c => !c.child && c.act?.aff !== 'sleep');
    c.traits = [tr];
    delete c.pers;
    m.alarm = () => {};
    const o = m.s.objs.find(o => m.burnable(o));
    m.ignite(o);
    let top = 0;
    for (let i = 0; i < 40; i++) {
      const f = m.freeNear(o.y * L.N + o.x);
      if (c.act?.act !== 'shelter') {
        c.x = f % L.N;
        c.y = (f / L.N) | 0;
        c.ride = null;
        if (c.act?.aff === 'sleep') c.act = null;
      }
      m.step();
      top = Math.max(top, c.dread || 0);
    }
    return top;
  };
  ok(scared('timid') > scared('brave') + 30, 'some are far more afraid');
}
{
  // vehicles slow down before they park
  let hard = 0,
    n = 0;
  for (let sd = 1; sd < 7; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      was = new Map();
    for (let i = 0; i < 288 * 4; i++) {
      const b = m.s.rides.map(r => [r, r.rider, r.spd || 0]);
      m.step();
      for (const [r, q, v] of b)
        if (q && !r.rider && m.c(q) && r.kind !== 'bike') {
          n++;
          if (v > 0.5) hard++;
        }
    }
  }
  ok(n > 10 && hard < n * 0.15, `gentle stops ${hard} of ${n}`);
  console.log('stops', n, 'hard', hard);
}
{
  // sizes
  for (const [size, n] of [
    ['small', 20],
    ['medium', 26],
    ['large', 36],
    ['small', 20]
  ])
    for (const clim of ['frozen', 'desert']) {
      const m = Sim.create(
          {
            ...L.normWorld({ ...L.DEFAULT, climate: clim, water: clim === 'desert' ? 'coast' : 'pond' }),
            size,
            pop: { small: 9, medium: 14, large: 24 }[size]
          },
          5
        ),
        c0 = m.coins();
      ok(L.N === n && m.s.tiles.length === n * n, 'size ' + size);
      ok(
        m.wired().every(o => m.onLine(o)),
        'power in ' + size
      );
      for (let i = 0; i < 288 * 5; i++) m.step();
      ok(m.coins() === c0, 'coins in ' + size);
      ok(
        m.s.cits.every(c => c.x >= 0 && c.y >= 0 && c.x < n && c.y < n && (c.health ?? 100) > 0),
        'inside ' + size
      );
      ok(
        m.s.objs.every(o => o.x >= 0 && o.x + o.card.size <= n),
        'buildings inside'
      );
      const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
      ok(z.sims[0].size === n, 'size saved');
    }
  L.setSize(26);
  try {
    L.openSave('{"app":"livetown","version":1,"sims":[{"size":36}]}');
    ok(false, 'bad size');
  } catch {
    ok(L.N === 26, 'size restored after a bad file');
  }
}
{
  // sickness: unhealthy people are worse off, doctors help, children never die of it
  const run = (health, doc, kid) => {
    let dead = 0,
      top = 0,
      n = 0;
    for (let sd = 1; sd < 16; sd++) {
      const m = Sim.create(L.normWorld(L.DEFAULT), sd);
      if (!doc) {
        m.medics = () => [];
        for (const c of m.s.cits) if (L.medic(c)) c.job = 'mason';
      }
      if (kid)
        for (const c of m.s.cits.slice(0, 3)) {
          c.child = 1;
          m.setAge(c, 8);
        }
      for (let i = 0; i < 100; i++) m.step();
      for (const c of m.s.cits.filter(c => !!c.child === !!kid && !L.medic(c)).slice(0, 4)) {
        c.health = health;
        m.fallSick(c, 'flu', 30);
        if (c.sick) c.sick.s = 1.35;
        c.watch = 1;
        n++;
      }
      const W = m.s.cits.filter(c => c.watch);
      for (let i = 0; i < 288 * 6; i++) {
        m.step();
        for (const c of W) if (c.sick) top = Math.max(top, c.sick.v);
      }
      dead += W.filter(c => c.dead).length;
    }
    return { dead, n };
  };
  const fit = run(100, 0),
    weak = run(35, 0),
    cared = run(35, 1),
    kids = run(30, 0, 1);
  ok(
    weak.dead > fit.dead && weak.dead > 3 && cared.dead < weak.dead,
    'health and doctors matter ' + JSON.stringify({ fit, weak, cared })
  );
  ok(kids.n > 10 && kids.dead === 0, 'children survive');
  console.log('sickness', JSON.stringify({ fit, weak, cared, kids }));
}
{
  // festival, arts, a person behind every law
  let party = 0;
  for (let sd = 1; sd < 7; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      c0 = m.coins();
    for (let i = 0; i < 288 + sd * 40; i++) m.step();
    m.event('festival');
    ok(m.s.fest, 'festival planned');
    let g = 0,
      st = new Set(),
      peak = 0;
    while (m.s.fest && g++ < 1300) {
      m.step();
      if (m.s.fest) st.add(m.s.fest.st);
      if (m.s.fest?.st === 'party') peak = Math.max(peak, m.s.fest.who.length);
      if (g === 90) JSON.parse(JSON.stringify(m.s));
    }
    ok(!m.s.fest && st.has('prepare') && st.has('clear'), 'festival ends and is cleared');
    if (peak >= m.s.cits.length * 0.6) party++;
    for (let i = 0; i < 40; i++) m.step();
    ok(!m.s.cits.some(c => c.hands && !['basket', 'logs'].includes(c.hands)) && m.coins() === c0, 'nothing left over');
  }
  ok(party > 3, 'people come ' + party);
  const m = Sim.create(L.normWorld(L.DEFAULT), 4),
    c = m.s.cits.find(c => !c.child),
    l = m.s.laws[0];
  ok(!m.propose({ ...l }, null).ok, 'no law without a person');
  for (const [t, a] of [
    ['paint a picture', 'paint'],
    ['play the piano', 'music'],
    ['dance', 'dance'],
    ['carve a statue', 'sculpt']
  ]) {
    const st = L.ruleOrder(m, c, t);
    ok(st[0].act === a, 'reads ' + t);
    m.order(c, t, st, true);
    let g = 0,
      seen = 0;
    while (['waiting', 'doing'].includes(c.order.steps[0].state) && g++ < 500) {
      m.step();
      if (c.act?.phase === 'do' && m.artOf(c) === a) seen = 1;
    }
    ok(seen && c.order.steps[0].state === 'done', 'does ' + t);
    if (t.includes('piano')) ok(m.plays(c, { what: t }) === 'piano', 'piano');
  }
}
{
  // trees near houses are saved
  let saved = 0;
  for (let sd = 1; sd < 9; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd);
    for (let i = 0; i < 160; i++) m.step();
    m.setSky('sunny', 600);
    const d = m.s.decor.find(d => m.catches(d) && m.threat(d));
    if (!d) continue;
    m.lightTree(d);
    let g = 0;
    while (m.s.decor.some(d => d.fire) && g++ < 1500) m.step();
    for (let i = 0; i < 5; i++) m.step();
    saved += m.s.stats.treesSaved || 0;
    ok(!m.s.cits.some(c => c.act?.act === 'douse' && c.act.obj < 0), 'crew goes home');
    JSON.parse(JSON.stringify(m.s));
  }
  ok(saved > 2, 'trees saved ' + saved);
  console.log('trees saved', saved);
}
{
  // the page and the tests start from the same list, and every file is in it
  const list = fs.readFileSync(__dirname + '/engine/index.js', 'utf8');
  for (const f of files('engine'))
    if (!['engine/index.js', 'engine/core/ns.js'].includes(f)) ok(list.includes(`'./${f.slice(7)}'`), f + ' is not loaded');
  const boot = fs.readFileSync(__dirname + '/app/boot.js', 'utf8');
  for (const f of [...files('view'), ...files('app')])
    if (!['view/ns.js', 'app/ns.js', 'app/boot.js'].includes(f)) ok(boot.includes(`/${f.replace(/^app\//, '')}'`), f + ' is not loaded');
  for (const f of files('engine'))
    ok(
      !/\b(document|localStorage|THREE|LGView|LGAPP|LGAI)\b/.test(fs.readFileSync(__dirname + '/' + f, 'utf8')),
      f + ' knows about the page'
    );
  for (const f of files('view'))
    // V is the drawing toolbox; a town's vendor once took its name and stopped the view
    ok(!/(const|let) V = s\b/.test(fs.readFileSync(__dirname + '/' + f, 'utf8')), f + ' hides the toolbox V');
  for (const f of files('view'))
    ok(!/\b(LGAPP|LGAI)\b/.test(fs.readFileSync(__dirname + '/' + f, 'utf8')), f + ' knows about the interface');
}
{
  // electricity
  let solar = 0,
    turb = 0,
    bills = 0;
  for (let sd = 1; sd < 7; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      P = m.s.power,
      c0 = m.coins();
    ok(P && P.poles.length > 4 && m.wired().every(o => m.onLine(o)), 'every home on the line');
    ok(
      P.poles.every(
        p => m.s.tiles[p.y * L.N + p.x] !== 2 && (p.a == null || P.poles.findIndex(q => q.id === p.a) < P.poles.indexOf(p))
      ),
      'pole tree'
    );
    const h = m.s.objs.find(o => o.card.home),
      pole = P.poles.find(p => p.a == null);
    m.fell(pole, 'A test knocks down');
    ok(!m.onLine(h), 'line dead behind a fallen pole');
    let g = 0;
    while (!pole.up && g++ < 900) m.step();
    ok(m.s.power.poles.find(p => p.id === pole.id)?.up, 'somebody repairs it');
    for (let i = 0; i < 288 * 14; i++) m.step();
    ok(m.coins() === c0, 'coins after electricity');
    solar += m.s.stats.solar || 0;
    turb += m.s.stats.turbine || 0;
    bills += m.s.stats.bills || 0;
    ok(m.s.stats.darkh / m.s.stats.homeh < 0.15, 'mostly lit');
    JSON.parse(JSON.stringify(m.s));
  }
  ok(bills > 200 && solar + turb > 3, 'some pay and some generate');
  {
    const m = Sim.create(L.normWorld(L.DEFAULT), 3),
      c = m.adults(m.s.objs.find(o => o.card.home))[0],
      h = m.o(c.home);
    for (let i = 0; i < 20; i++) m.step();
    h.pw.due = 9;
    h.pw.late = 3;
    m.powerDay();
    ok(h.pw.cut, 'cut off');
    for (const q of m.adults(h)) q.money = 40;
    ok(
      L.ruleOrder(m, c, 'pay the electricity bill')[0].act === 'paybill' &&
        L.ruleOrder(m, c, 'put up solar panels')[0].act === 'solar',
      'orders read'
    );
    m.order(c, 'x', L.ruleOrder(m, c, 'pay the electricity bill'), true);
    let g = 0;
    while (h.pw.due && g++ < 400) m.step();
    ok(!h.pw.cut && !h.pw.due, 'paid and back');
  }
  console.log('electricity', { solar, turb, bills });
}
{
  // bucket line, and people who walk straight
  let saved = 0,
    lost = 0;
  for (let sd = 1; sd < 11; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd);
    for (let i = 0; i < 120 + sd * 20; i++) m.step();
    const o = m.s.objs.filter(o => o.card.props.includes('flammable') && o.status === 'open')[0];
    if (!o || !m.ignite(o)) continue;
    let g = 0;
    while (o.fire && !o.gone && g++ < 900) {
      m.step();
      for (const c of m.crew(o))
        ok(
          !c.child && Math.hypot(c.x - c.px, c.y - c.py) < 1.6 && m.walk(Math.round(c.y) * L.N + Math.round(c.x)),
          'line stays on open ground'
        );
    }
    o.gone ? lost++ : saved++;
    ok(
      !m.s.cits.some(c => c.act?.act === 'douse' && c.act.obj === o.id && c.act.phase === 'do') ||
        (m.step(), !m.s.cits.some(c => c.act?.act === 'douse' && c.act.obj === o.id && c.act.phase === 'do')),
      'everyone goes back'
    );
  }
  ok(saved > lost * 2, 'buildings saved');
  let rapid = 0,
    moves = 0;
  for (let sd = 1; sd < 4; sd++) {
    const m = Sim.create(L.normWorld(L.DEFAULT), sd),
      H = {};
    for (let i = 0; i < 288 * 4; i++) {
      m.step();
      for (const c of m.s.cits) {
        if (c.ride || c.act?.act === 'douse') continue;
        const dx = c.x - c.px,
          dy = c.y - c.py;
        if (Math.hypot(dx, dy) < 0.02) continue;
        moves++;
        const a = Math.atan2(dx, dy),
          h = (H[c.id] = H[c.id] || { r: [] });
        if (h.t > m.s.t - 4) {
          let q = Math.abs(a - h.a);
          q = Math.min(q, 6.2832 - q);
          if (q > 2.4) {
            h.r = h.r.filter(t => m.s.t - t < 24);
            h.r.push(m.s.t);
            if (h.r.length > 2) rapid++;
          }
        }
        h.a = a;
        h.t = m.s.t;
      }
    }
  }
  ok(rapid < moves * 0.015, 'no turning on the spot ' + rapid + ' of ' + moves);
  console.log('fires', { saved, lost }, 'rapid turns', rapid, 'of', moves);
}
{
  // fire travels
  const J = { wind: 0, rain: 0 };
  let tr = 0;
  for (const sky in J)
    for (let sd = 1; sd < 9; sd++) {
      const m = Sim.create(L.normWorld(L.DEFAULT), sd);
      for (let i = 0; i < 150; i++) m.step();
      m.setSky(sky, 900);
      if (sky === 'wind')
        m.s.decor
          .filter(d => d.k === 'tree')
          .slice(20, 23)
          .forEach(d => m.lightTree(d));
      m.ignite(m.s.objs.filter(o => m.burnable(o))[sd % 4]);
      let g = 0;
      while ((m.s.objs.some(o => o.fire) || m.s.decor.some(d => d.fire)) && g++ < 2500) m.step();
      ok(g < 2500, 'fires end');
      ok(m.s.cits.length > 9, 'the town survives a fire');
      J[sky] += m.s.stats.jumps || 0;
      if (sky === 'wind') tr += m.s.stats.trees || 0;
      if (sd === 1) {
        const T = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
        ok(T, 'save with burnt trees');
      }
      if (sd === 2 && sky === 'wind') {
        const n = m.s.decor.filter(d => d.ash).length;
        for (let i = 0; i < 288 * 14; i++) m.step();
        ok(m.s.decor.filter(d => d.ash).length < n, 'trees grow back');
      }
    }
  ok(J.wind > J.rain * 2 && J.wind > 3 && tr > 24, 'wind carries fire');
  console.log('fire jumps', J, 'trees', tr);
}
{
  // minds and public life
  const T = {},
    st = [];
  let ill = 0,
    n = 0;
  for (let seed = 1; seed < 6; seed++) {
    const m = Sim.create(seed % 2 ? L.normWorld(L.DEFAULT) : L.ruleWorld('quiet river town'), seed),
      c0 = m.coins(),
      l0 = m.log.bind(m);
    m.log = (k, t, i) => {
      for (const [q, r] of Object.entries({
        votes: /votes \d/,
        few: /Only \d/,
        written: /writes it/,
        reports: /tells .* that/,
        punished: /paid a fine|shamed in public|must stay home|is banished/,
        bribes: /coins to forget/,
        exposed: /spreading lies/,
        unwell: /not been well/,
        better: /feeling better/,
        ideas: /idea works/
      }))
        if (r.test(t)) T[q] = (T[q] || 0) + 1;
      l0(k, t, i);
    };
    for (let i = 0; i < L.DAY * 45; i++) {
      m.step();
      if (i % 48 === 0)
        for (const c of m.s.cits) {
          if (c.stress != null) {
            n++;
            st.push(c.stress);
            if (c.ill) ill++;
            ok([c.stress, c.load, m.resilience(c)].every(Number.isFinite), 'mind numbers');
          }
          if (c.child) ok(!c.ill, 'no diagnoses for children');
          for (const q of c.muse || []) ok(typeof q.text === 'string' && !/undefined|null|NaN/.test(q.text), 'thought ' + q.text);
        }
    }
    ok(m.coins() === c0, 'coins in public life');
    for (const l of m.s.log) ok(!/undefined|null|NaN/.test(l.text), 'log ' + l.text);
    const z = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    ok(JSON.stringify(z.sims[0].talk) === JSON.stringify(m.s.talk) && !!z.sims[0].norms, 'talk survives saving');
  }
  st.sort((a, b) => a - b);
  console.log(
    'minds and public life',
    JSON.stringify(T),
    'median stress',
    Math.round(st[st.length >> 1]),
    'ill',
    ((100 * ill) / n).toFixed(1) + '%'
  );
  ok(
    T.votes && T.written && T.reports && T.punished && T.unwell && T.better && T.ideas && ill / n > 0.01 && ill / n < 0.15,
    'minds and public life'
  );
  {
    const m = Sim.create(L.normWorld(L.DEFAULT), 7),
      [a, b, c] = ['Tove', 'Edda', 'Oskar'].map(n => m.s.cits.find(q => q.name.startsWith(n))),
      t0 = m.trust(a, c);
    const r = m.rumour(c, 'steal', false, b);
    let i = 0;
    while (r.B[a.id] !== 1 && i++ < 60) {
      delete r.B[a.id];
      m.hear(a, r, b);
    }
    ok(m.trust(a, c) < t0 - 3, 'a false story costs trust');
    m.confront(c, r, a);
    ok(r.told.includes(c.id), 'they learn of it');
    const l = L.normLaw(
      { who: 'everyone', modal: 'must not', act: 'swim', cond: 'at any time', pen: 'pay a fine', fine: 5 },
      m.s.card
    );
    ok(
      m.propose(
        l,
        m.s.cits.find(c => !c.child && !c.baby)
      ).ok,
      'propose'
    );
    const at = m.s.proposal.vote;
    ok(at % L.DAY === 216, 'meeting at 18:00');
    let seenUn = 0;
    for (let i = 0; i < L.DAY * 3; i++) {
      m.step();
      const x = m.s.laws.find(l => l.act === 'swim');
      if (x && x.written === false) {
        seenUn++;
        ok(!m.illegal(m.s.cits[0], 'swim'), 'an unwritten law does not count');
      }
    }
    ok(m.s.lastVote && m.s.lastVote.came >= 3, 'people came');
  }
  {
    const m = Sim.create(L.normWorld(L.DEFAULT), 3);
    m.s.laws = [
      {
        id: 900,
        who: 'everyone',
        modal: 'must not',
        act: 'steal',
        cond: 'at any time',
        pen: 'pay a fine',
        fine: 4,
        by: null,
        day: 0,
        broken: 0
      }
    ];
    m.offices();
    const [t, w] = [m.s.cits[7], m.s.cits[2]];
    m.trusting(w, t, -40);
    w.rel[t.id] = -30;
    t.traits = ['kind', 'honest'];
    m.openCase(t, m.s.laws[0], 'stole a net', w, 'seen');
    for (let i = 0; i < L.DAY * 7; i++) m.step();
    ok(!m.s.cases.some(q => q.why === 'stole a net'), 'the case ends');
  }
}
{
  // themes: every number is used, every named mechanism exists, every link points to a theme
  const code = files('engine')
      .filter(f => !f.endsWith('module.js'))
      .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
      .join('\n'),
    probe = Sim.create(L.normWorld(L.DEFAULT), 1);
  ok(Object.keys(L.MODULES).length === 14, 'fourteen themes');
  for (const m of Object.values(L.MODULES)) {
    for (const k of ['assets', 'properties', 'variables', 'dynamics', 'integrations']) ok(m[k], `${m.id} has ${k}`);
    for (const [k, v] of Object.entries(m.variables)) {
      ok(v[1] <= v[0] && v[0] <= v[2] && v[3] > 0 && v[4] && v[5], `${m.id}.${k} is well formed`);
      ok(new RegExp(`\\b${k}\\b`).test(code), `${m.id}.${k} is used`);
    }
    for (const d of m.dynamics) ok(typeof probe[d.run] === 'function', `${m.id}: ${d.run} exists`);
    for (const i of m.integrations) ok(L.MODULES[i.with], `${m.id} is linked to ${i.with}`);
  }
  // a changed number stays with its town, inside its limits, and changes what happens
  const a = Sim.create(L.normWorld(L.DEFAULT), 3),
    b = Sim.create(L.normWorld(L.DEFAULT), 3);
  b.setNumber('life', 'hunger', 99);
  ok(
    b.P.life.hunger === L.MODULES.life.variables.hunger[2] && a.P.life.hunger === L.MODULES.life.variables.hunger[0],
    'own numbers'
  );
  const back = new Sim(L.openSave(L.writeSave({ sims: [b.s], cur: 0, sel: null })).sims[0]);
  ok(back.P.life.hunger === b.P.life.hunger, 'numbers are saved with the town');
  b.setNumber('life', 'hunger', L.MODULES.life.variables.hunger[0]);
  ok(!b.s.tune, 'the usual number leaves no trace');
}
{
  // fines move coins and never make any
  const s = Sim.create(L.normWorld(L.DEFAULT), 7);
  for (let i = 0; i < 100; i++) s.step();
  const A = s.s.cits.filter(c => !L.isChild(c) && !c.married),
    a = A[0],
    v = A.find(q => q.home !== a.home),
    l = { id: 1, who: 'everyone', modal: 'must not', act: 'steal', cond: 'at any time', pen: 'pay a fine', fine: 12, broken: 0 };
  a.money = 20;
  v.money = 5;
  const all = s.coins(),
    tr = s.s.treasury;
  s.punish(a, l, 'stole bread', v.id);
  ok(a.money === 8 && v.money === 11 && s.s.treasury === tr + 6 && !a.debt, 'half to the victim, half to the town');
  a.money = 4;
  const all2 = s.coins();
  ok(all === all2 + 4, 'counting');
  s.punish(a, l, 'stole bread', v.id);
  ok(a.money === 0 && a.debt === 8, 'what cannot be paid is owed');
  a.money = 10;
  s.workOff(a, 10);
  ok(a.debt === 3 && a.money === 5, 'half of what is earned pays it off');
  ok(s.fineRisk({ ...a, money: 200, debt: 0 }, l) < s.fineRisk({ ...a, money: 2, debt: 0 }, l), 'a fine frightens the poor more');
  const all3 = s.coins();
  for (let i = 0; i < L.DAY * 6; i++) s.step();
  ok(s.coins() === all3 && !a.debt, 'coins are neither made nor lost, and the debt is paid');
  ok(s.s.books.last && Object.values(s.s.books.last).every(Number.isFinite), 'the town keeps books');
}
{
  // the books explain every change of the treasury
  const s = Sim.create(L.normWorld(L.DEFAULT), 11);
  do s.step();
  while (s.s.t % L.DAY !== 1);
  let off = 0;
  for (let d = 0; d < 6; d++) {
    const t0 = s.s.treasury,
      n0 = Object.values(s.s.books.now).reduce((x, y) => x + y, 0);
    for (let i = 0; i < L.DAY - 3; i++) s.step(); // midnight itself closes the books
    off += Math.abs(s.s.treasury - t0 - (Object.values(s.s.books.now).reduce((x, y) => x + y, 0) - n0));
    for (let i = 0; i < 3; i++) s.step();
  }
  ok(off < 1e-6, 'every coin of the town is in the books, off by ' + off);
}
{
  // laws in the player's own words
  const w = L.normWorld(L.DEFAULT),
    raw = {
      say: 'whistle a <b>tune</b>.',
      does: 'whistles a tune',
      did: 'whistled a tune',
      covers: ['steal', 'fly', 'festival'],
      tempt: 9,
      likes: ['kind', 'x'],
      hates: ['kind', 'sly']
    },
    d = L.ownDeed(raw);
  ok(
    d.say === 'whistle a btune/b' &&
      d.covers.join() === 'steal' &&
      d.tempt === 1 &&
      d.likes.join() === 'kind' &&
      d.hates.join() === 'sly',
    'a deed is checked'
  );
  ok(
    !L.ownDeed({ say: 'rape someone', does: 'x', did: 'x' }) && !L.ownDeed(null) && !L.ownDeed({ say: 'a' }),
    'what does not belong here is refused'
  );
  ok(!L.normLaw({ act: 'whistle', modal: 'must not' }, w), 'unknown acts need a deed');
  const s = Sim.create(w, 5);
  for (let i = 0; i < 120; i++) s.step();
  s.s.laws = [];
  s.s.proposal = null;
  const deed = L.ownDeed({ ...raw, say: 'whistle a tune', covers: ['argue'], tempt: 0.9 }),
    l = L.normLaw({ who: 'everyone', modal: 'must not', deed, cond: 'at any time', pen: 'pay a fine', fine: 5 }, w);
  ok(L.lawText(l, w) === 'Everyone must not whistle a tune, or pay a fine of 5', L.lawText(l, w));
  s.s.laws.push({ ...l, id: 900, by: null, day: 0, broken: 0 });
  const c = s.s.cits.find(c => !L.isChild(c));
  ok(
    s.illegal(c, 'argue')?.id === 900 && s.illegal(c, l.act)?.id === 900 && !s.illegal(c, 'steal'),
    'it covers the acts it names'
  );
  for (let i = 0; i < L.DAY * 8; i++) s.step();
  ok(s.s.log.some(x => /whistles a tune/.test(x.text)) || s.s.stats.crimes, 'people do it');
  const m = Sim.create(w, 6);
  m.s.laws = [
    {
      ...L.normLaw({ who: 'everyone', modal: 'must', deed: { ...deed, covers: [] }, pen: 'be shamed' }, w),
      id: 901,
      by: null,
      day: 0,
      broken: 0
    }
  ];
  let did = 0;
  for (let i = 0; i < L.DAY * 3; i++) {
    m.step();
    did = Math.max(did, m.s.cits.filter(c => c.tally[l.act]).length);
  }
  ok(did > 4, 'a duty in own words is done: ' + did);
  const S2 = JSON.parse(JSON.stringify(m.s));
  S2.laws.push({ id: 902, act: 'own hack', who: 'everyone', modal: 'must not', cond: 'at any time', pen: 'pay a fine', fine: 5 });
  L.checkOwnLaws(S2);
  ok(!S2.laws.some(l => l.id === 902) && S2.laws.some(l => l.id === 901), 'a law without its deed is dropped from a save');
}
/* rules made of building blocks */
{
  const m = Sim.create(L.normWorld(L.DEFAULT), 4),
    coins = m.coins();
  ok(m.addStarterRules() === 4 && m.addStarterRules() === 0, 'four ready-made rules, added once');
  for (let i = 0; i < 8 * L.DAY; i++) m.step();
  ok(
    m.s.rules.every(r => r.total > 0),
    'every ready-made rule has acted ' + m.s.rules.map(r => r.total).join(' ')
  );
  ok(Math.abs(m.coins() - coins) < 1e-6, 'rules make no coins');
  ok(m.s.cits.filter(c => c.spells?.crown).length <= 1, 'one crown');
  const d = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
  ok(d.sims[0].rules.length === 4, 'rules are saved with the town');
  const [a, b] = m.s.cits.filter(c => m.crownable(c) && !c.partner).flatMap((x, _, all) => all.filter(y => y !== x && L.romance(x, y)).map(y => [x, y]))[0];
  m.spell(b, 'smitten', { on: a.id, until: m.s.t + 100, next: m.s.t });
  ok(!L.romance(a, b) && !L.romance(b, a), 'a love potion never makes a couple or more');
  const no = L.checkRule({ name: 'x', when: 'used', then: [{ change: 'health', by: 5 }] });
  ok(!no.rule && /health/.test(no.errors[0]), 'a block no theme declares is refused with a reason');
  ok(!L.checkRule({ name: 'x', when: 'used', then: [{ do: 'explode' }] }).rule, 'so is a behaviour no theme declares');
  const big = L.checkRule({ name: 'x', when: 'used', then: [{ change: 'joyful', by: 999 }] });
  ok(big.rule.then[0].by === 50, 'an amount is held inside what its theme allows');
}
console.log(bad ? bad + ' failures' : 'all ok');
process.exitCode = bad ? 1 : 0;
