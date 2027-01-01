/* LiveTown, items: a thing, a power, and how the power is got and ended (spec.md, §9).
   The first set is small: an item is got by wearing it, at its thing, and ends when it is taken off. */
import { str, NOTHERE, isChild, firstName as first, DAY } from '../core/tables.js';
import { mixin } from '../core/sim.js';
import { checkCard, simplify } from '../core/cards.js';
import { moduleParts } from '../core/modules.js';

const MOST = 20;
const powers = () => moduleParts('powers');

/* The ready-made ones */
export const ITEMS = {
  crown: {
    name: 'Crown of thoughts',
    power: 'minds',
    card: { name: 'Crown of thoughts', uses: ['sit'], parts: [{ p: 'chair' }, { p: 'lantern', x: 0.8 }, { p: 'pillar', x: -0.8 }] }
  }
};
/* A saved town may come from anybody: keep only items of the right shape */
export const checkItems = s => {
  if (s.items === undefined) return;
  const P = powers(),
    int = v => (Number.isInteger(v) ? v : null),
    num = v => (Number.isFinite(v) ? v : 0);
  s.items = (Array.isArray(s.items) ? s.items : [])
    .map(i => {
      const name = str(i?.name, 40).replace(/[<>]/g, '');
      if (!name || NOTHERE.test(name) || !Object.hasOwn(P, i.power) || int(i.id) === null || int(i.thing) === null) return null;
      const learned = {};
      for (const [k, v] of Object.entries(i.learned || {}).slice(0, 200))
        if (/^\d+$/.test(k)) learned[k] = { rel: num(v?.rel), trust: num(v?.trust) };
      return {
        id: i.id,
        name,
        thing: i.thing,
        power: i.power,
        holder: int(i.holder),
        since: num(i.since),
        next: num(i.next),
        bad: num(i.bad),
        learned,
        shy: i.shy && int(i.shy.id) !== null ? { id: i.shy.id, until: num(i.shy.until) } : null
      };
    })
    .filter(Boolean)
    .slice(0, MOST);
};

mixin(
  class {
    wearing(c) {
      return !!this.s.items?.some(i => i.holder === c.id);
    }
    /* Somebody who would put this item on now */
    wants(c, i) {
      return i.holder == null && this.partaker(c) && !isChild(c) && !this.wearing(c) && !(i.shy?.id === c.id && this.s.t < i.shy.until);
    }
    /* Brings a ready-made item into town, with the thing it belongs to */
    bringItem(key) {
      const s = this.s,
        kind = ITEMS[key],
        items = s.items || [];
      if (!kind || items.length >= MOST || items.some(i => i.name === kind.name)) return null;
      let thing = s.objs.find(o => o.card.name === kind.card.name);
      if (!thing) {
        let made = checkCard(kind.card, s);
        if (made.errors.length) made = simplify(kind.card, s);
        const spot = this.findSpot(made.card);
        if (!spot) return null;
        thing = this.place(made.card, spot, null, 'rules', true);
      }
      const item = { id: s.nid++, name: kind.name, thing: thing.id, power: kind.power, holder: null, since: 0, next: 0, bad: 0, learned: {}, shy: null };
      s.items = [...items, item];
      this.log('rule', `The ${item.name} appears in town.`, []);
      return item;
    }
    /* Called by the town when a thing is used */
    usedItem(c, o) {
      const i = this.s.items?.find(i => i.thing === o.id);
      if (!i || !this.wants(c, i)) return;
      i.holder = c.id;
      i.since = this.s.t;
      i.next = this.s.t + 6;
      i.bad = 0;
      i.learned = {};
      this.bubble(c, 'Oh. I can hear you all.');
      this.log('rule', `${first(c)} puts on the ${i.name}.`, [c.id]);
    }
    /* The holder lets go: whatever the power did to them is taken back */
    takeOff(i) {
      const c = this.c(i.holder);
      i.holder = null;
      if (c) {
        powers()[i.power].end(this, c, i);
        i.shy = { id: c.id, until: this.s.t + 4 * DAY };
      }
      i.learned = {};
      i.bad = 0;
    }
    removeItem(id) {
      const i = this.s.items?.find(i => i.id === id);
      if (!i) return false;
      this.takeOff(i);
      this.s.items = this.s.items.filter(q => q !== i);
      this.log('rule', `The ${i.name} is gone.`, []);
      return true;
    }
    stepItems() {
      for (const i of [...(this.s.items || [])]) {
        if (!this.o(i.thing)) this.removeItem(i.id);
        else if (i.holder != null) {
          const c = this.c(i.holder);
          if (c) powers()[i.power].step(this, c, i);
          else this.takeOff(i);
        }
      }
    }
  }
);
