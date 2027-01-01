/* LiveTown, theme: items. What it consists of; see core/modules.js for the five parts.
   An item is a thing in town that gives whoever has it a power. A theme offers a power by declaring, in its own
   module.js:
     powers  { name: { says, step(sim, holder, item), end(sim, holder, item) } }
   `end` takes back what the power did to its holder, so removing an item is also undoing it. */
import { module } from '../core/modules.js';

module({
  id: 'items',
  name: 'Items',
  about: 'Things that give whoever has them a power, and take it back when they let go.',
  assets: { items: 'up to 20 a town' },
  properties: { 'town: s.items': 'each item: its thing, who has it, and what its power has done' },
  variables: {},
  dynamics: [{ run: 'stepItems', when: 'every step', says: 'whoever has an item uses its power' }],
  integrations: [
    { with: 'town', how: 'an item is put on by using its thing' },
    { with: 'relations', how: 'offers the power to read thoughts' }
  ]
});
