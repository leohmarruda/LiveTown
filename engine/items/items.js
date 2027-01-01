/* LiveTown, items: a power, and how it is got and ended (spec.md, §9).
   The first set is small: an item goes onto somebody's head by itself, and its power ends when they take it off. */
import { str, NOTHERE, isChild, firstName as first, DAY } from '../core/tables.js';
import { mixin } from '../core/sim.js';
import { moduleParts } from '../core/modules.js';

const MOST = 20;
const powers = () => moduleParts('powers');

/* The ready-made ones */
export const ITEMS = {
  crown: {
    name: 'Crown of thoughts',
    power: 'minds'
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
      if (!name || NOTHERE.test(name) || !Object.hasOwn(P, i.power) || int(i.id) === null) return null;
      // towns saved while an item had a stand: the stand goes
      const stand = s.objs?.find(o => o.id === i.thing && o.card?.name === name);
      if (stand) stand.gone = 1;
      const learned = {};
      for (const [k, v] of Object.entries(i.learned || {}).slice(0, 200))
        if (/^\d+$/.test(k)) learned[k] = { rel: num(v?.rel), trust: num(v?.trust) };
      return {
        id: i.id,
        name,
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
    /* Brings a ready-made item into town, straight onto somebody's head */
    bringItem(key) {
      const s = this.s,
        kind = ITEMS[key],
        items = s.items || [];
      if (!kind || items.length >= MOST || items.some(i => i.name === kind.name)) return null;
      const item = { id: s.nid++, name: kind.name, power: kind.power, holder: null, since: 0, next: 0, bad: 0, learned: {}, shy: null };
      s.items = [...items, item];
      this.log('rule', `The ${item.name} appears in town.`, []);
      this.passOn(item);
      return item;
    }
    /* An item nobody has goes to somebody who would take it */
    passOn(i) {
      const willing = this.s.cits.filter(c => this.wants(c, i));
      if (!willing.length) return;
      const c = this.one(willing);
      i.holder = c.id;
      i.since = this.s.t;
      i.next = this.s.t + 6;
      i.bad = 0;
      i.learned = {};
      this.bubble(c, 'Oh! What is that? I can hear you all!', 50);
      this.muse(c, 'thought', 'Everybody’s thoughts, all at once. Should I even be listening?');
      c.muse[c.muse.length - 1].item = i.id;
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
      i.next = this.s.t + 36; // a moment before it finds another head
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
      for (const i of this.s.items || []) {
        if (i.holder != null) {
          const c = this.c(i.holder);
          if (c) powers()[i.power].step(this, c, i);
          else this.takeOff(i);
        } else if (this.s.t >= i.next) this.passOn(i);
      }
    }
  }
);
