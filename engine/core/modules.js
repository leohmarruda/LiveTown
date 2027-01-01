/* LiveTown, the map of the model: themes describe themselves here, and the order in which they run is listed once.
   A theme has five parts:
     assets        what exists: kinds of things, people, goods
     properties    what is remembered about a person, a home or the town, and where it is kept
     variables     numbers that can differ from town to town: [usual, lowest, highest, step, name, meaning]
     dynamics      the rules that change things, and when they run
     integrations  what it takes from other themes, and what it gives them */
import { clamp } from './tables.js';

export const MODULES = {};
export const module = m => (MODULES[m.id] = m);
/* What every theme declares under one key, such as `powers`, in one object */
export const moduleParts = key => Object.assign({}, ...Object.values(MODULES).map(m => m[key] || {}));

/* The order inside one step of five minutes. Later lines see what earlier lines changed. */
export const STEP = [
  'stepSky',
  'stepIce',
  'stepLaw',
  'stepEvents',
  'stepRides',
  'stepFamily',
  'stepPets',
  'stepWild',
  'stepPower',
  'stepFire',
  'stepHealth',
  'stepFest',
  'stepNature',
  'stepSociety',
  'stepEconomy',
  'stepDrum',
  'stepCrown',
  'stepTruth',
  'stepSmitten',
  'stepItems',
  'stepRules'
];
/* Themes that add their own choices, and themes that settle their own actions. The first that says yes ends the search. */
export const CHOICES = [
  'mindOptions',
  'civicOptions',
  'powerOptions',
  'healthOptions',
  'artOptions',
  'natureOptions',
  'societyOptions',
  'economyOptions',
  'disposeOptions',
  'ownChoices'
];
export const RESULTS = [
  'mindFinish',
  'civicFinish',
  'powerFinish',
  'healthFinish',
  'artFinish',
  'societyFinish',
  'natureFinish',
  'economyFinish',
  'disposeFinish'
];

/* The numbers a town runs on: the usual ones, unless the town has its own (s.tune) */
export const settings = tune => {
  const P = {};
  for (const id in MODULES) {
    P[id] = {};
    for (const [k, v] of Object.entries(MODULES[id].variables)) {
      const own = tune?.[id]?.[k];
      P[id][k] = typeof own === 'number' && Number.isFinite(own) ? clamp(own, v[1], v[2]) : v[0];
    }
  }
  return P;
};
export const checkTune = s => {
  if (!s.tune || typeof s.tune !== 'object') return void delete s.tune;
  const T = {};
  for (const id in MODULES)
    for (const [k, v] of Object.entries(MODULES[id].variables)) {
      const own = s.tune[id]?.[k];
      if (typeof own === 'number' && Number.isFinite(own) && own !== v[0]) (T[id] = T[id] || {})[k] = clamp(own, v[1], v[2]);
    }
  if (Object.keys(T).length) s.tune = T;
  else delete s.tune;
};
