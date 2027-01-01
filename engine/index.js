/* LiveTown, the engine. This file puts it together: it loads every theme, lays the themes' changes to shared
   methods in a fixed order, and offers everything to the page and the tests as one read-only object, L. */
import * as coreTables from './core/tables.js';
import * as coreModules from './core/modules.js';
import * as environmentModule from './environment/module.js';
import * as natureModule from './nature/module.js';
import * as townModule from './town/module.js';
import * as movementModule from './movement/module.js';
import * as energyModule from './energy/module.js';
import * as lifeModule from './life/module.js';
import * as mindModule from './mind/module.js';
import * as relationsModule from './relations/module.js';
import * as healthModule from './health/module.js';
import * as economyModule from './economy/module.js';
import * as lawModule from './law/module.js';
import * as conflictModule from './conflict/module.js';
import * as cultureModule from './culture/module.js';
import * as coreCards from './core/cards.js';
import * as coreIdeas from './core/ideas.js';
import * as coreSim from './core/sim.js';
import * as environmentWeather from './environment/weather.js';
import * as townTown from './town/town.js';
import * as townInvent from './town/invent.js';
import * as lifePeople from './life/people.js';
import * as lifeNeeds from './life/needs.js';
import * as lifeFamily from './life/family.js';
import * as relationsRelations from './relations/relations.js';
import * as mindMemory from './mind/memory.js';
import * as mindFeelings from './mind/feelings.js';
import * as natureAnimals from './nature/animals.js';
import * as movementMovement from './movement/movement.js';
import * as conflictConflict from './conflict/conflict.js';
import * as environmentEvents from './environment/events.js';
import * as lawLaws from './law/laws.js';
import * as coreChoices from './core/choices.js';
import * as coreOrders from './core/orders.js';
import * as coreActions from './core/actions.js';
import * as rulesModule from './rules/module.js';
import * as rulesRules from './rules/rules.js';
import * as itemsModule from './items/module.js';
import * as itemsItems from './items/items.js';
import * as coreSaves from './core/saves.js';
import * as mindPersonality from './mind/personality.js';
import * as lawEnforcement from './law/enforcement.js';
import * as lawLawcard from './law/lawcard.js';
import * as lawOwnlaws from './law/ownlaws.js';
import * as lawCrown from './law/crown.js';
import * as energyElectricity from './energy/electricity.js';
import * as environmentFire from './environment/fire.js';
import * as healthHealth from './health/health.js';
import * as cultureArts from './culture/arts.js';
import * as cultureSpells from './culture/spells.js';
import * as naturePlants from './nature/plants.js';
import * as relationsPrejudice from './relations/prejudice.js';
import * as relationsLove from './relations/love.js';
import * as relationsDaily from './relations/daily.js';
import * as relationsSpells from './relations/spells.js';
import * as economyVendors from './economy/vendors.js';
import * as economyEconomy from './economy/economy.js';
import * as economyTrades from './economy/trades.js';
import * as economyAccounts from './economy/accounts.js';
import * as townDispose from './town/dispose.js';

const { Sim } = coreSim;

/* What a theme changes in a method others share. Each entry wraps those before it, so the last one is asked first. */
const WRAPS = {
  event: [cultureArts.eventArts],
  resolve: [cultureArts.resolveArts, economyEconomy.resolveEconomy, energyElectricity.resolveElectricity, naturePlants.resolvePlants, relationsDaily.resolveDaily, townDispose.resolveDispose],
  coins: [economyEconomy.coinsEconomy, relationsDaily.coinsDaily],
  wage: [economyEconomy.wageEconomy],
  relate: [relationsDaily.relateDaily],
  die: [relationsDaily.dieDaily]
};
for (const [method, layers] of Object.entries(WRAPS)) for (const layer of layers) Sim.prototype[method] = layer(Sim.prototype[method]);
/* Who reads which orders, in the same way */
for (const read of [cultureArts.readOrderArts, economyEconomy.readOrderEconomy, energyElectricity.readOrderElectricity, naturePlants.readOrderPlants, relationsDaily.readOrderDaily, townDispose.readOrderDispose])
  coreIdeas.orderRule(read);

const L = {};
const parts = [
  coreTables,
  coreModules,
  environmentModule,
  natureModule,
  townModule,
  movementModule,
  energyModule,
  lifeModule,
  mindModule,
  relationsModule,
  healthModule,
  economyModule,
  lawModule,
  conflictModule,
  cultureModule,
  coreCards,
  coreIdeas,
  coreSim,
  environmentWeather,
  townTown,
  townInvent,
  lifePeople,
  lifeNeeds,
  lifeFamily,
  relationsRelations,
  mindMemory,
  mindFeelings,
  natureAnimals,
  movementMovement,
  conflictConflict,
  environmentEvents,
  lawLaws,
  coreChoices,
  coreOrders,
  coreActions,
  rulesModule,
  rulesRules,
  itemsModule,
  itemsItems,
  coreSaves,
  mindPersonality,
  lawEnforcement,
  lawLawcard,
  lawOwnlaws,
  lawCrown,
  energyElectricity,
  environmentFire,
  healthHealth,
  cultureArts,
  cultureSpells,
  naturePlants,
  relationsPrejudice,
  relationsLove,
  relationsDaily,
  relationsSpells,
  economyVendors,
  economyEconomy,
  economyTrades,
  economyAccounts,
  townDispose
];
/* getters, because the size of the map changes */
for (const part of parts)
  for (const name of Object.keys(part))
    if (!Object.values(WRAPS).flat().includes(part[name]) && !name.startsWith('readOrder')) {
      if (name in L) throw new Error(`two engine files offer ${name}`);
      Object.defineProperty(L, name, { enumerable: true, get: () => part[name] });
    }

export { L };
export default L;
