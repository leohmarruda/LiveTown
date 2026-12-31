/* The quick checks, for use while working. Run: node test-fast.js. They do not replace test.js, which covers far more. */
import fs from 'node:fs';
import L from './engine/index.js';
const { Sim } = L,
  __dirname = import.meta.dirname;
let bad = 0;
const ok = (c, m) => {
  if (!c) {
    bad++;
    console.log('FAIL', m);
  }
};
const town = (seed, days) => {
  const s = Sim.create(L.normWorld(L.DEFAULT), seed);
  for (let i = 0; i < days * L.DAY; i++) s.step();
  return s;
};

{
  const list = fs.readFileSync(__dirname + '/engine/index.js', 'utf8'),
    engine = fs.readdirSync(__dirname + '/engine', { recursive: true }).map(f => f.replaceAll('\\', '/'));
  for (const f of engine)
    if (f.endsWith('.js') && !['index.js', 'core/ns.js'].includes(f)) ok(list.includes(`'./${f}'`), f + ' is not loaded');
  let threw = false;
  try {
    L.mixin(
      class {
        step() {}
      }
    );
  } catch {
    threw = true;
  }
  ok(threw, 'a method defined twice is refused');
}
{
  const coins = Sim.create(L.normWorld(L.DEFAULT), 5).coins(),
    a = town(5, 3),
    b = town(5, 3);
  ok(JSON.stringify(a.s) === JSON.stringify(b.s), 'same seed, same history');
  ok(Math.abs(a.coins() - coins) < 1e-6, 'coins are moved, never made');
  const d = L.openSave(L.writeSave({ sims: [a.s], cur: 0, sel: null }));
  ok(d.sims[0].cits.length === a.s.cits.length, 'a saved town opens');
}
{
  const m = Sim.create(L.normWorld(L.DEFAULT), 4);
  ok(m.addStarterRules() === 4, 'four ready-made rules');
  for (let i = 0; i < 4 * L.DAY; i++) m.step();
  ok(m.s.rules.some(r => r.total > 0), 'rules act');
  ok(!L.checkRule({ name: 'x', when: 'used', then: [{ do: 'explode' }] }).rule, 'an unknown behaviour is refused');
}
{
  // a town saved when festival decorations were called items
  const s = town(2, 1).s;
  s.fest = { st: 'wait', t: s.t + 99, n: 0, items: [['post', 1, 1]].map(([k, x, y]) => ({ k, x, y })) };
  L.checkArts(s);
  ok(s.fest?.deco?.length === 1 && !s.fest.items, 'old decorations are kept');
}
{
  // the aim is towns of 100 people: one must be able to start, run and be opened again
  const s = Sim.create({ ...L.normWorld(L.DEFAULT), size: 'large', pop: 100 }, 1);
  for (let i = 0; i < L.DAY; i++) s.step();
  const d = L.openSave(L.writeSave({ sims: [s.s], cur: 0, sel: null }));
  ok(d.sims[0].cits.length === s.s.cits.length && s.s.cits.length > 90, 'a large town opens again');
  ok(L.normWorld({ ...L.DEFAULT, pop: 100 }).pop === 100, 'a town card may ask for 100 people');
  ok(s.s.objs.filter(o => o.card.home).length === Math.ceil(100 / 3), 'every home of a large town is built');
}
console.log(bad ? bad + ' failures' : 'all ok');
process.exitCode = bad ? 1 : 0;
