/* LiveTown, items: a power, and how it is got and ended (spec.md, §9).
   The first set is small: an item goes onto somebody's head by itself, and its power ends when they take it off. */
import { str, NOTHERE, isChild, firstName as first, DAY, N } from '../core/tables.js';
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
        at: i.at && int(i.at.x) !== null && int(i.at.y) !== null && i.at.x >= 0 && i.at.x < 64 && i.at.y >= 0 && i.at.y < 64 ? { x: i.at.x, y: i.at.y } : null,
        told: (Array.isArray(i.told) ? i.told : []).slice(-20).map(k => str(k, 12)),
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
      const item = { id: s.nid++, name: kind.name, power: kind.power, holder: null, since: 0, next: 0, bad: 0, learned: {}, shy: null, at: null, told: [] };
      s.items = [...items, item];
      this.log('rule', `The ${item.name} appears in town.`, []);
      this.passOn(item);
      return item;
    }
    /* An item nobody has goes to somebody who would take it */
    passOn(i, to) {
      const willing = to ? [to] : this.s.cits.filter(c => this.wants(c, i));
      if (!willing.length) return;
      const c = this.one(willing);
      i.at = null;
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
    /* Lying on the ground: whoever passes picks it up, and now and then somebody goes to look */
    seekItem(i) {
      const s = this.s,
        willing = s.cits.filter(c => this.wants(c, i) && c.act?.aff !== 'sleep'),
        far = c => Math.hypot(c.x - i.at.x, c.y - i.at.y),
        near = willing.filter(c => far(c) <= 1.5);
      if (near.length) this.passOn(i, this.one(near));
      else if (s.t - i.next > DAY) this.passOn(i); // nobody can get to it
      else if ((s.t - i.next) % 24 === 0) {
        const c = willing.filter(c => !c.order && !c.carry).sort((p, q) => far(p) - far(q))[0];
        if (c) this.start(c, { act: 'go', x: i.at.x, y: i.at.y, label: 'Going to see what is shining there', why: 'Something was left on the ground' }, true);
      }
    }
    /* The holder lets go: whatever the power did to them is taken back */
    takeOff(i) {
      const c = this.c(i.holder);
      i.holder = null;
      if (c && i.at) {
        const f = this.freeNear(i.at.y * N + i.at.x); // not inside a building, where nobody would see it
        i.at = { x: f % N, y: (f / N) | 0 };
      }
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
          if (c) {
            i.at = { x: Math.round(c.x), y: Math.round(c.y) }; // where it would fall
            powers()[i.power].step(this, c, i);
          } else this.takeOff(i);
        } else if (this.s.t >= i.next) {
          if (i.at) this.seekItem(i);
          else this.passOn(i);
        }
      }
    }
  }
);
