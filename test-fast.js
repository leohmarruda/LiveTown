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
    if (f.endsWith('.js') && f !== 'index.js') ok(list.includes(`'./${f}'`), f + ' is not loaded');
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
  // an item: goes straight onto somebody, and everything it did to its holder is taken back with it
  const m = town(6, 1),
    item = m.bringItem('crown');
  ok(item && !m.bringItem('crown'), 'the crown comes once');
  ok(item.holder != null && !m.s.objs.some(o => o.card.name === item.name), 'it goes on a head, with no stand');
  let worn = null;
  const told = () => (worn ? worn.mem.filter(x => x.item === item.id).length : 0);
  for (let i = 0; i < 20 * L.DAY && !told(); i++) {
    m.step();
    worn = item.holder == null ? null : m.c(item.holder);
  }
  ok(worn, 'somebody puts the crown on');
  ok(told() > 0, 'the wearer learns what people think ' + told());
  const d = L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
  ok(d.sims[0].items?.[0].holder === item.holder, 'items are saved with the town');
  const notes = Object.entries(item.learned).map(([id, n]) => [id, (worn.rel[id] || 0) - n.rel]);
  ok(m.removeItem(item.id) && !m.s.items.length, 'the item can be removed');
  ok(!told() && notes.every(([id, v]) => Math.abs((worn.rel[id] || 0) - Math.max(-100, Math.min(100, v))) < 1e-9), 'what it showed is forgotten');
  const bad = { items: [{ name: '<b>x</b>', power: 'explode', id: 1, thing: 2 }, null, 7] };
  L.checkItems(bad);
  ok(!bad.items.length, 'a damaged item is dropped');
  const k = town(6, 1);
  k.bringItem('crown');
  for (let i = 0; i < 30 * L.DAY; i++) k.step();
  ok(k.s.items.length === 1, 'the crown stays in town');
  const first = k.s.items[0].holder;
  k.takeOff(k.s.items[0]);
  ok(k.s.items[0].holder == null && k.s.items[0].at, 'taken off, it lies on the ground');
  for (let i = 0; i < 2 * L.DAY && k.s.items[0].holder == null; i++) k.step();
  ok(k.s.items[0].holder != null && k.s.items[0].holder !== first, 'somebody else picks it up');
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
{
  // damaged files that once opened and then broke the game
  const good = town(3, 2);
  const text = L.writeSave({ sims: [good.s], cur: 0, sel: null });
  const damage = {
    'no resources on the card': s => delete s.card.res,
    'stores replaced': s => (s.res = ['x']),
    'work places replaced': s => (s.spots = 'x'),
    'a thing without a name': s => delete s.objs[0].card.name,
    'use counts replaced': s => (s.objs[0].uses = 'x'),
    'a memory without words': s => s.cits[0].mem.push({ t: 1, text: null, w: 1 }),
    'an order that is text': s => (s.cits[0].order = ''),
    'grievances that are text': s => (s.cits[0].grief = 'x'),
    'a pet bound for nowhere': s => s.pets?.[0] && (s.pets[0].go = { a: 1 }),
    'a pet living far off the map': s => s.pets?.[0] && (s.pets[0].hy = -1e300),
    'a pet tally that is a number': s => (s.hadPets = -1),
    'stores far below nothing': s => (s.res.metal = -1e300),
    'a feeling that is not a number': s => (s.cits[0].feel = { sad: {} }),
    'a broken next number': s => (s.nid = 1.5)
  };
  for (const [what, hurt] of Object.entries(damage)) {
    const d = JSON.parse(text);
    hurt(d.sims[0]);
    let opened;
    try {
      opened = L.openSave(JSON.stringify(d));
    } catch {
      continue; // refusing the file is fine
    }
    try {
      const m = new Sim(opened.sims[0]);
      for (let i = 0; i < 2 * L.DAY; i++) m.step();
      L.openSave(L.writeSave({ sims: [m.s], cur: 0, sel: null }));
    } catch (e) {
      ok(false, what + ': ' + e.message);
    }
  }
}
{
  // the page asks an AI for ideas only while the town still allows it
  const s = town(3, 0),
    c = s.s.cits[0];
  s.allowAiIdeas(1);
  s.s.want = c.id;
  ok(s.takeIdeaRequest() === c && s.s.want === null && s.s.aiIdeas === 0, 'a wish for an idea uses one up');
  s.s.want = c.id;
  ok(s.takeIdeaRequest() === null && s.s.want === null, 'no idea beyond the allowance');
  s.allowAiIdeas(3);
  s.stopAiIdeas();
  ok(s.s.aiIdeas === 0, 'ideas can be stopped');
  s.s.recur = [{ id: 1 }, { id: 2 }];
  s.cancelRecurring(1);
  ok(s.s.recur.length === 1 && s.s.recur[0].id === 2, 'one recurring event is cancelled');
}
console.log(bad ? bad + ' failures' : 'all ok');
process.exitCode = bad ? 1 : 0;
