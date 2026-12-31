/* LiveTown, the vocabulary of the model: needs, uses, parts, trades, climates, goals and small helpers. */
(root => {
  'use strict';
  const L = (root.LG = {});

  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  let N = 26,
    M = 12,
    H = 12.5; // tiles per side; M and M + 1 are the two middle tiles, H is the middle
  const SIZES = { small: 20, medium: 26, large: 36 },
    sizers = [],
    setSize = n => {
      n = n || 26;
      N = n;
      M = n / 2 - 1;
      H = n / 2 - 0.5;
      if (root.LG) root.LG.N = n;
      for (const f of sizers) f(n);
    };
  const DAY = 288,
    YEAR = DAY * 2; /* two days are one year of life */ // tiles per side; ticks per day (1 tick = 5 minutes)
  const NEEDS = ['food', 'rest', 'safety', 'belonging', 'status', 'meaning'];
  const MATS = ['wood', 'stone', 'metal', 'cloth'];

  /* ---------- Ontology: fixed in this prototype ---------- */
  // Affordances: what a use does. need = parts that make it physically possible (any one).
  const AFF = {
    eat: { g: { food: 46 }, dur: 14, need: ['oven', 'table', 'counter', 'pot', 'barrel', 'crate', 'fish'], verb: 'eating at' },
    drink: { g: { food: 14, belonging: 8 }, dur: 10, need: ['barrel', 'pot', 'basin', 'counter', 'table'], verb: 'drinking at' },
    sleep: { g: { rest: 20 }, dur: 70, need: ['bed', 'cushion'], verb: 'sleeping in' },
    sit: { g: { rest: 16, belonging: 4 }, dur: 9, need: ['bench', 'chair', 'cushion'], verb: 'sitting at' },
    warm: { g: { safety: 22, rest: 6 }, dur: 8, need: ['oven', 'brazier', 'chimney'], verb: 'warming up at' },
    gather: {
      g: { belonging: 26 },
      dur: 18,
      need: ['bench', 'table', 'brazier', 'statue', 'tree', 'pillar', 'awning', 'drum'],
      verb: 'meeting people at'
    },
    play: {
      g: { belonging: 16, meaning: 8 },
      dur: 16,
      need: ['ball', 'wheel', 'rope', 'table', 'ladder', 'drum'],
      verb: 'playing at'
    },
    perform: {
      g: { status: 24, meaning: 8 },
      dur: 18,
      need: ['drum', 'bell', 'platform', 'pipe', 'flag'],
      verb: 'performing at'
    },
    worship: {
      g: { meaning: 34 },
      dur: 16,
      need: ['statue', 'bell', 'brazier', 'lantern', 'pillar', 'dome'],
      verb: 'praying at'
    },
    teach: { g: { status: 14, meaning: 18 }, dur: 20, need: ['shelf', 'bench', 'table', 'sign', 'book'], verb: 'learning at' },
    heal: { g: { rest: 24, safety: 24 }, dur: 13, need: ['bed', 'pot', 'basin', 'shelf', 'flowers'], verb: 'being treated at' },
    guard: {
      g: { safety: 30, status: 6 },
      dur: 10,
      need: ['ladder', 'fence', 'bell', 'platform', 'tower', 'wall'],
      verb: 'keeping watch at'
    },
    hide: { g: { safety: 20 }, dur: 9, need: ['wall', 'crate', 'barrel', 'box', 'curtain'], verb: 'hiding in' },
    store: { g: { safety: 14 }, dur: 5, need: ['crate', 'barrel', 'shelf', 'box'], verb: 'storing things at' },
    trade: {
      g: { status: 12, belonging: 5 },
      dur: 10,
      need: ['counter', 'crate', 'awning', 'table', 'sign'],
      verb: 'trading at'
    },
    work: {
      g: { status: 5 },
      dur: 26,
      need: ['gear', 'table', 'counter', 'oven', 'wheel', 'shelf', 'crate', 'fish'],
      verb: 'working at'
    },
    grow: { g: { meaning: 12 }, dur: 13, need: ['flowers', 'bush', 'tree', 'pot'], verb: 'tending' },
    craft: {
      g: { meaning: 14, status: 8 },
      dur: 22,
      need: ['table', 'gear', 'oven', 'wheel', 'counter'],
      verb: 'making things at'
    },
    admire: {
      g: { meaning: 14, status: 4 },
      dur: 6,
      need: ['statue', 'flowers', 'mirror', 'flag', 'tree', 'ball', 'dome', 'gear'],
      verb: 'admiring'
    },
    wash: { g: { rest: 14, status: 10 }, dur: 9, need: ['basin', 'barrel', 'pipe', 'pot'], verb: 'washing at' },
    signal: {
      g: { safety: 14, status: 10 },
      dur: 5,
      need: ['bell', 'flag', 'lantern', 'brazier', 'drum', 'mirror'],
      verb: 'signalling from'
    },
    mourn: {
      g: { meaning: 24, belonging: 8 },
      dur: 10,
      need: ['statue', 'flowers', 'lantern', 'pillar', 'bell'],
      verb: 'remembering the dead at'
    },
    celebrate: {
      g: { belonging: 24, meaning: 10 },
      dur: 18,
      need: ['flag', 'drum', 'table', 'brazier', 'lantern', 'awning'],
      verb: 'celebrating at'
    },
    vote: {
      g: { status: 20, safety: 6 },
      dur: 6,
      need: ['box', 'crate', 'platform', 'table', 'barrel'],
      verb: 'having a say at'
    },
    wager: { g: { belonging: 10 }, dur: 8, need: ['wheel', 'table', 'ball', 'drum', 'rope'], verb: 'betting at' }
  };
  const PROPS = {
    flammable: 'burns if fire reaches it',
    hot: 'can start a fire on flammable things',
    warm: 'keeps people safe in the cold',
    cold: 'keeps the food in the town store from spoiling',
    bright: 'makes nights feel safer',
    loud: 'costs neighbours their rest',
    quiet: 'adds a little meaning to every visit',
    fragrant: 'draws people in from further away',
    floats: 'can stand on water',
    mobile: 'moves to a new place each morning',
    heavy: 'stands up better to storms and quakes',
    fragile: 'wears out with every use',
    living: 'repairs itself slowly',
    wet: 'cannot burn',
    shelter: 'makes rest more effective',
    private: 'nobody witnesses what happens inside',
    sacred: 'gives more meaning; its loss hurts everyone',
    valuable: 'gives status to whoever uses it',
    edible: 'can be eaten when stores are empty',
    tall: 'the whole town knows about it'
  };
  // Properties an idea may claim. The rest follow from its parts.
  const SOFT = ['quiet', 'fragrant', 'sacred', 'valuable', 'edible', 'loud', 'cold', 'private'];
  const MATP = {
    wood: ['flammable'],
    cloth: ['flammable'],
    plant: ['flammable', 'living'],
    stone: ['heavy'],
    metal: ['heavy'],
    glass: ['fragile'],
    ice: ['cold', 'fragile'],
    clay: []
  };
  const MATC = {
    wood: 'wood',
    cloth: 'cloth',
    plant: null,
    stone: 'stone',
    metal: 'metal',
    glass: 'stone',
    ice: null,
    clay: 'stone'
  };
  // Parts kit: d = default size [w,h,d] in tiles, m = material, p = properties, hang = may attach to a side or hang
  const PARTS = {
    box: { d: [0.8, 0.6, 0.8], m: 'wood' },
    wall: { d: [1, 0.8, 0.1], m: 'wood' },
    door: { d: [0.32, 0.55, 0.06], m: 'wood', hang: 1 },
    window: { d: [0.28, 0.28, 0.06], m: 'glass', hang: 1 },
    gable: { d: [1.2, 0.55, 1.2], m: 'wood' },
    flat: { d: [1.1, 0.1, 1.1], m: 'wood' },
    cone: { d: [1.1, 0.8, 1.1], m: 'cloth' },
    dome: { d: [1.1, 0.6, 1.1], m: 'stone' },
    pillar: { d: [0.14, 0.9, 0.14], m: 'stone' },
    beam: { d: [1, 0.1, 0.1], m: 'wood', hang: 1 },
    platform: { d: [1, 0.16, 1], m: 'wood' },
    tower: { d: [0.7, 1.6, 0.7], m: 'stone', p: ['tall'] },
    wheel: { d: [0.5, 0.5, 0.1], m: 'wood', hang: 1 },
    barrel: { d: [0.3, 0.4, 0.3], m: 'wood' },
    crate: { d: [0.34, 0.34, 0.34], m: 'wood' },
    table: { d: [0.7, 0.34, 0.45], m: 'wood' },
    counter: { d: [0.9, 0.4, 0.35], m: 'wood' },
    bench: { d: [0.7, 0.22, 0.24], m: 'wood' },
    chair: { d: [0.24, 0.42, 0.24], m: 'wood' },
    bed: { d: [0.5, 0.24, 0.85], m: 'cloth' },
    cushion: { d: [0.32, 0.12, 0.32], m: 'cloth' },
    oven: { d: [0.55, 0.55, 0.5], m: 'clay', p: ['hot', 'warm', 'fragrant'] },
    chimney: { d: [0.18, 0.6, 0.18], m: 'stone', p: ['warm'] },
    brazier: { d: [0.34, 0.36, 0.34], m: 'metal', p: ['hot', 'warm', 'bright'] },
    lantern: { d: [0.16, 0.22, 0.16], m: 'glass', p: ['bright'], hang: 1 },
    flag: { d: [0.4, 0.8, 0.05], m: 'cloth', hang: 1 },
    sign: { d: [0.6, 0.4, 0.06], m: 'wood', hang: 1 },
    awning: { d: [1, 0.25, 0.5], m: 'cloth', hang: 1 },
    curtain: { d: [0.7, 0.7, 0.05], m: 'cloth', hang: 1, p: ['private'] },
    fence: { d: [1, 0.28, 0.08], m: 'wood' },
    tree: { d: [0.7, 1.1, 0.7], m: 'plant' },
    bush: { d: [0.4, 0.32, 0.4], m: 'plant' },
    flowers: { d: [0.4, 0.24, 0.4], m: 'plant', p: ['fragrant'] },
    pot: { d: [0.26, 0.28, 0.26], m: 'clay' },
    basin: { d: [0.7, 0.3, 0.7], m: 'stone', p: ['wet'] },
    pipe: { d: [0.12, 0.9, 0.12], m: 'metal', hang: 1 },
    gear: { d: [0.5, 0.5, 0.1], m: 'metal', hang: 1 },
    sail: { d: [0.9, 1.1, 0.06], m: 'cloth', hang: 1, p: ['tall'] },
    raft: { d: [1.8, 0.16, 1.8], m: 'wood', p: ['floats'] },
    ladder: { d: [0.28, 1, 0.08], m: 'wood', hang: 1 },
    bell: { d: [0.32, 0.34, 0.32], m: 'metal', p: ['loud'], hang: 1 },
    drum: { d: [0.4, 0.32, 0.4], m: 'cloth', p: ['loud'] },
    shelf: { d: [0.7, 0.7, 0.2], m: 'wood' },
    book: { d: [0.2, 0.06, 0.16], m: 'cloth', hang: 1 },
    statue: { d: [0.4, 0.95, 0.4], m: 'stone' },
    rope: { d: [1, 0.06, 0.06], m: 'cloth', hang: 1 },
    ball: { d: [0.34, 0.34, 0.34], m: 'cloth', hang: 1 },
    mirror: { d: [0.5, 0.6, 0.05], m: 'glass', p: ['bright', 'valuable'], hang: 1 },
    fish: { d: [0.36, 0.12, 0.12], m: 'plant', p: ['edible'], hang: 1 }
  };
  const COLORS = ['wall', 'roof', 'accent', 'trim', 'light', 'dark', 'plant', 'wood'];

  const TRAITS = {
    kind: {},
    proud: { status: 1.6 },
    greedy: { status: 1.2 },
    pious: { meaning: 1.8 },
    curious: { meaning: 1.2 },
    brave: { safety: 0.6 },
    timid: { safety: 1.7 },
    lazy: { rest: 1.4 },
    sociable: { belonging: 1.6 },
    jealous: { status: 1.4 },
    honest: {},
    'hot-tempered': {},
    loyal: { belonging: 1.2 },
    stubborn: {},
    sly: {}
  };
  const JOBS = {
    fisher: 'food',
    farmer: 'food',
    cook: 'food',
    woodcutter: 'wood',
    carpenter: 'wood',
    mason: 'stone',
    miner: 'stone',
    smith: 'metal',
    weaver: 'cloth',
    trader: null,
    healer: null,
    doctor: null,
    priest: null,
    guard: null,
    teacher: null,
    musician: null,
    inventor: null,
    wanderer: null
  };
  const DEEDS = [
    'lie',
    'steal',
    'argue',
    'court',
    'gift',
    'invent',
    'kiss',
    'undress',
    'kill',
    'fight',
    'arm',
    'swim',
    'drive',
    'marry',
    'runover'
  ];
  // Transport: road and off = speed compared with walking
  const RIDES = {
    horse: { road: 2.5, off: 1.9, says: 'fast everywhere' },
    wagon: { road: 2.1, off: 1.2, says: 'brings back more from work' },
    car: { road: 3.1, off: 1.6, says: 'fastest on the road, and noisy' },
    bike: { road: 2.3, off: 1.2, says: 'light and quiet' }
  };
  const ARMS = {
    fists: { p: 0.62, d: [10, 24] },
    knife: { p: 0.55, d: [16, 34], metal: 1, coins: 0, dies: 0.5 },
    gun: { p: 0.5, d: [30, 58], metal: 4, coins: 6, dies: 0.7 }
  }; // odds of a hit, health lost, what one costs
  const ORDERS = [
    ...Object.keys(AFF),
    'chat',
    'argue',
    'gift',
    'steal',
    'apologise',
    'court',
    'fight',
    'follow',
    'say',
    'burn',
    'douse',
    'repair',
    'go',
    'do',
    'kiss',
    'hug',
    'recline',
    'undress',
    'dress',
    'kill',
    'arm',
    'disarm',
    'swim',
    'skate',
    'ride',
    'marry',
    'breakup',
    'night',
    'adopt',
    'runover',
    'hijack',
    'pet',
    'milk',
    'eggs',
    'joke',
    'games',
    'feel'
  ];
  const PETS = {
    dog: { v: 0.24, does: 'follows its person and barks at thieves' },
    cat: { v: 0.16, does: 'goes where it likes, and comforts people' },
    chicken: { v: 0.14, does: 'hens lay an egg a day; people collect them' },
    cow: { v: 0.06, does: 'cows give milk; someone has to milk them' }
  };
  const BREED = {
    dog: { adult: 1, life: 13, gest: 1, young: [1, 3], cap: 6, baby: 'puppy' },
    cat: { adult: 1, life: 15, gest: 1, young: [1, 3], cap: 6, baby: 'kitten' },
    chicken: { adult: 0.5, life: 8, gest: 1, young: [1, 1], cap: 8, baby: 'chick' },
    cow: { adult: 1.5, life: 19, gest: 1.5, young: [1, 1], cap: 6, baby: 'calf' }
  }; // years, days, animals
  const WILD = {
    bird: { v: 0.55, shy: 2.6, is: 'A wild bird. It lives in the trees and comes down for seeds.' },
    squirrel: { v: 0.3, shy: 2.8, is: 'It lives in the trees and hides nuts for the winter.' },
    lizard: { v: 0.34, shy: 2.1, is: 'It likes warm rocks, and it is gone when the weather turns cold.' },
    fish: { v: 0.13, shy: 0, is: 'It lives in the water, also under the ice.' },
    fox: { v: 0.13, shy: 3, is: 'It comes out at dusk and at night, and it likes hens and eggs. Dogs keep it away.' },
    wolf: { v: 0.15, shy: 4, is: 'It comes on winter nights when food is short. It keeps away from people.' },
    bear: { v: 0.11, shy: 2, is: 'It sleeps all winter. In the other seasons the smell of food may bring it to town.' }
  };
  // rare visitors. nerve and crowd = how many people within how many tiles make them turn back
  const VISITORS = {
    fox: {
      v: 0.13,
      stays: 90,
      nerve: 3,
      crowd: 1,
      odds: 0.03,
      when: m => (m.hour > 20.5 || m.hour < 5) && !['volcanic', 'tropical'].includes(m.s.card.climate)
    },
    wolf: {
      v: 0.15,
      stays: 80,
      nerve: 3.4,
      crowd: 2,
      odds: 0.035,
      when: m => (m.hour > 21 || m.hour < 4.5) && ['temperate', 'frozen'].includes(m.s.card.climate) && m.season === 3
    },
    bear: {
      v: 0.11,
      stays: 110,
      nerve: 3,
      crowd: 4,
      odds: 0.007,
      when: m => m.season !== 3 && m.hour > 6 && m.hour < 20 && ['temperate', 'frozen'].includes(m.s.card.climate)
    }
  };
  const FEELS = ['angry', 'sad', 'joyful', 'fearful'];
  const LAWACTS = [...Object.keys(AFF), ...DEEDS, 'festival'];
  const CONDS = ['at any time', 'at night', 'by day', 'in the square', 'near water', 'every autumn'];
  const PENS = ['pay a fine', 'be shamed', 'stay home for a day', 'be banished'];

  /* ---------- Card normalising ---------- */
  const str = (v, n, d = '') =>
    (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, n) : '') || d;
  const num = (v, a, b, d) => {
    v = Number(v);
    return Number.isFinite(v) ? clamp(v, a, b) : d;
  };
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
  const pick = (v, list, d) => {
    v = String(v || '')
      .toLowerCase()
      .trim();
    return list.includes(v) ? v : d;
  };

  const CLIMATES = {
    frozen: {
      ground: '#dcebf0',
      ground2: '#c6dde6',
      road: '#a9bfcb',
      water: '#2f7f9e',
      sky: '#8fc3d6',
      wall: '#8c5a43',
      roof: '#37506b',
      accent: '#e2503f',
      trim: '#f4ead8',
      plant: '#4c7f70'
    },
    temperate: {
      ground: '#9cc46a',
      ground2: '#8ab65c',
      road: '#d8c49a',
      water: '#3f9fc4',
      sky: '#a9dcec',
      wall: '#f0e2c4',
      roof: '#c9573c',
      accent: '#f2b632',
      trim: '#7b4f35',
      plant: '#4e8a43'
    },
    desert: {
      ground: '#eec583',
      ground2: '#e4b46d',
      road: '#d39a5b',
      water: '#1f9e9a',
      sky: '#f7d9a6',
      wall: '#f6ead2',
      roof: '#c4553b',
      accent: '#1f7f8c',
      trim: '#8a4a30',
      plant: '#7a9a4a'
    },
    tropical: {
      ground: '#f2dca4',
      ground2: '#a9cf74',
      road: '#e3bd7f',
      water: '#18a7b5',
      sky: '#8fe0e2',
      wall: '#fff3da',
      roof: '#e8743b',
      accent: '#e6397a',
      trim: '#6d4a34',
      plant: '#2f9560'
    },
    volcanic: {
      ground: '#5b4a50',
      ground2: '#4e3f46',
      road: '#7d6a6a',
      water: '#f0642f',
      sky: '#d98a6c',
      wall: '#d8cbbd',
      roof: '#8e2f35',
      accent: '#ffb545',
      trim: '#33272d',
      plant: '#7d9a5a'
    },
    space: {
      ground: '#b9b6c9',
      ground2: '#a6a3ba',
      road: '#8784a0',
      water: '#5a7fd6',
      sky: '#2c2a4a',
      wall: '#eeecf6',
      roof: '#5b6fc0',
      accent: '#ff7a59',
      trim: '#4a4766',
      plant: '#58b08a'
    }
  };
  /* Weather and seasons. temp = usual °C by day in spring, summer, autumn, winter; odds = how often each kind of weather comes */
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'],
    SEASON = 4; // days
  const SKIES = ['sunny', 'cloudy', 'rain', 'storm', 'snow', 'heat', 'wind', 'fog'];
  const SKYNAME = {
    sunny: 'Sunny',
    cloudy: 'Cloudy',
    rain: 'Rain',
    storm: 'Storm',
    snow: 'Snow',
    heat: 'Heatwave',
    wind: 'Windy',
    fog: 'Fog'
  };
  const AIR = {
    frozen: {
      start: 3,
      temp: [-3, 6, -4, -13],
      odds: [
        { cloudy: 3, snow: 3, sunny: 3, wind: 2, fog: 1 },
        { sunny: 4, cloudy: 3, rain: 2, wind: 1, fog: 1 },
        { snow: 3, cloudy: 3, wind: 2, sunny: 2, fog: 1 },
        { snow: 5, cloudy: 2, sunny: 2, wind: 1.5, storm: 1 }
      ]
    },
    temperate: {
      start: 0,
      temp: [13, 25, 12, 0],
      odds: [
        { sunny: 4, cloudy: 3, rain: 3, storm: 1, wind: 2, fog: 1 },
        { sunny: 5, cloudy: 2, rain: 1, storm: 1.5, heat: 2.5, wind: 1 },
        { cloudy: 3, rain: 3, wind: 3, fog: 2, sunny: 2, storm: 1 },
        { snow: 4, cloudy: 3, sunny: 2, fog: 1, wind: 1.5, storm: 0.5 }
      ]
    },
    desert: {
      start: 1,
      temp: [26, 36, 27, 17],
      odds: [
        { sunny: 5, wind: 3, cloudy: 1, heat: 1, rain: 0.4 },
        { sunny: 4, heat: 4, wind: 2 },
        { sunny: 5, wind: 3, cloudy: 1, storm: 0.5 },
        { sunny: 4, cloudy: 2, wind: 3, rain: 0.8 }
      ]
    },
    tropical: {
      start: 1,
      temp: [27, 31, 28, 26],
      odds: [
        { sunny: 5, rain: 2, cloudy: 2, wind: 1 },
        { sunny: 3, rain: 3, storm: 2, heat: 3 },
        { rain: 4, storm: 2, cloudy: 2, sunny: 2, wind: 1 },
        { sunny: 5, cloudy: 2, rain: 1, wind: 2 }
      ]
    },
    volcanic: {
      start: 0,
      temp: [21, 29, 21, 14],
      odds: [
        { cloudy: 4, sunny: 3, wind: 2, rain: 2, fog: 1 },
        { cloudy: 3, sunny: 3, heat: 3, storm: 1 },
        { cloudy: 4, wind: 3, fog: 2, rain: 2, sunny: 1 },
        { cloudy: 4, fog: 2, rain: 2, sunny: 2, wind: 2 }
      ]
    },
    space: { start: 0, temp: [19, 21, 19, 17], odds: [{ sunny: 1 }, { sunny: 1 }, { sunny: 1 }, { sunny: 1 }] }
  };
  // small things people do because of the weather, once a day each
  const SKYDO = {
    snowman: {
      t: 'Build a snowman',
      what: 'builds a snowman',
      why: 'There is snow on the ground',
      kid: 9,
      on: m => m.s.sky.cover > 0.4 && m.sky !== 'storm'
    },
    snowball: {
      t: 'Throw snowballs',
      what: 'throws snowballs',
      why: 'There is snow on the ground',
      kid: 9,
      on: m => m.s.sky.cover > 0.4 && m.sky !== 'storm'
    },
    puddles: {
      t: 'Jump in the puddles',
      what: 'jumps in the puddles',
      why: 'It is raining',
      kid: 12,
      base: -8,
      on: m => m.sky === 'rain'
    },
    sun: {
      t: 'Enjoy the sun',
      what: 'sits in the sun',
      why: 'It is a lovely day',
      kid: 0,
      on: m => m.sky === 'sunny' && m.temp > 11 && m.temp < 30
    },
    shade: {
      t: 'Cool down in the shade',
      what: 'cools down in the shade',
      why: 'It is far too hot',
      kid: 0,
      base: 5,
      on: m => m.temp > 29
    },
    kite: {
      t: 'Fly a kite',
      what: 'flies a kite',
      why: 'There is a good wind',
      kid: 9,
      on: m => m.sky === 'wind' && m.temp > -5
    },
    flowers: {
      t: 'Pick spring flowers',
      what: 'picks flowers',
      why: 'Spring is here',
      kid: 4,
      on: m => m.season === 0 && m.sky === 'sunny' && m.temp > 7
    },
    leaves: {
      t: 'Kick through the leaves',
      what: 'kicks through the leaves',
      why: 'The leaves are falling',
      kid: 8,
      on: m => m.season === 2 && m.s.card.climate === 'temperate' && !['rain', 'storm'].includes(m.sky)
    },
    stamp: {
      t: 'Stamp their feet to keep warm',
      what: 'stamps to keep warm',
      why: 'It is freezing',
      kid: 0,
      base: 1,
      on: m => m.temp < -8
    }
  };
  const WALLS = ['wood', 'stone', 'clay', 'cloth', 'metal', 'ice'],
    ROOFS = ['gable', 'flat', 'cone', 'dome'];

  function normLaw(l, card) {
    if (!l || typeof l !== 'object') return null;
    const deed = l.deed ? L.ownDeed(l.deed) : null,
      act = deed
        ? L.ownAct(deed)
        : String(l.act || '')
            .toLowerCase()
            .trim();
    if (!deed && !LAWACTS.includes(act)) return null;
    const whoList = ['everyone', ...(card?.groups || []).map(g => g.toLowerCase()), ...Object.keys(JOBS), ...Object.keys(TRAITS)];
    const who = String(l.who || 'everyone')
      .toLowerCase()
      .trim();
    const w = whoList.find(x => x === who || x + 's' === who) || 'everyone';
    const law = {
      who: w,
      modal: pick(l.modal, ['must not', 'must', 'may'], 'must not'),
      act,
      cond: pick(l.cond, CONDS, 'at any time'),
      pen: pick(l.pen, PENS, 'pay a fine'),
      fine: Math.round(num(l.fine, 1, 30, 6)),
      ...(deed ? { deed } : {})
    };
    if (act === 'festival') {
      law.who = 'everyone';
      law.modal = 'must';
      law.cond = 'every autumn';
    } else if (law.cond === 'every autumn') law.cond = 'at any time';
    if (law.modal === 'must' && DEEDS.includes(act) && act !== 'gift') law.modal = 'must not';
    return law;
  }
  const GENDERS = ['woman', 'man', 'nonbinary'],
    FEM =
      ' sigrun tove dagny wren edda lumi ansa maren ada cleo esme greta ines kaya mara orla rosa tova vera yara sabine ilse tamsin zinnia odile isolde yusra beatriz nives dara fay hedy ida lea pia tess una zoe clara iara eli ',
    MAL =
      ' brannoch pell oskar halvard joren kit bram dov finn hale joss lio nils pim sten uri wim zeno marek caspian fenn tomas amaro rafe corin gil jun milo oli vik bento davi ari bo cai remy ';
  const genderOf = (name, look) => {
    const n = ' ' + String(name).toLowerCase().split(' ')[0] + ' ';
    return FEM.includes(n) ? 'woman' : MAL.includes(n) ? 'man' : look < 0.5 ? 'woman' : 'man';
  };
  const raised = (a, b) => (a.raised || b.raised) && a.b0 != null && b.b0 != null && Math.abs(a.b0 - b.b0) > YEAR * 4; // whoever knew you as a child while grown up is never a match
  const surnames = new Map(), // splitting names was 5% of all the engine's time
    surname = n => {
      let v = surnames.get(n);
      if (v === undefined) {
        if (surnames.size > 2000) surnames.clear();
        surnames.set(n, (v = n.split(' ').length > 1 ? n.split(' ').pop() : ''));
      }
      return v;
    };
  const kin = (a, b) => {
    if (
      a.ward?.includes(b.id) ||
      b.ward?.includes(a.id) ||
      (a.ward || a.parents || []).some(p => (b.ward || b.parents || []).includes(p))
    )
      return true;
    const A = a.parents || [],
      B = b.parents || [];
    return (
      (!!surname(a.name) && surname(a.name) === surname(b.name)) ||
      A.includes(b.id) ||
      B.includes(a.id) ||
      A.some(p => B.includes(p))
    );
  };
  const isChild = c => !!c.child || ((c.body || 'person') === 'person' && (c.size || 1) < 0.85);
  const romance = (a, b) => ![a, b].some(c => isChild(c) || ['beast', 'bird'].includes(c.body)) && !kin(a, b) && !raised(a, b) && a.spells?.smitten?.on !== b.id && b.spells?.smitten?.on !== a.id; // only between adults who are not family, and never under a love potion
  const spared = c => isChild(c) || !!c.expecting; // never part of a fight
  const OLD = 67; // retirement
  const BABYDAYS = 4,
    TERM = 2; // days in arms, days expecting
  const NOTHERE =
    /\b(sex\w*|naked|nude|orgasm\w*|genital\w*|erotic\w*|masturbat\w*|fuck\w*|rape\w*|strip\s*tease|transar|sexo|pelad[oa]s?|nu[as]?|estupr\w*)\b/i; // this world does not show these
  const cap = t => (t ? t[0].toUpperCase() + t.slice(1) : t);

  /* ---------- Maslow: lower levels come first, but softly (an unmet lower need dims higher ones, it never switches them off) ---------- */
  const LEVELS = [
    { key: 'body', name: 'Body', needs: ['food', 'rest'] },
    { key: 'safety', name: 'Safety', needs: ['safety'] },
    { key: 'belonging', name: 'Belonging', needs: ['belonging'] },
    { key: 'esteem', name: 'Esteem', needs: ['status'] },
    { key: 'purpose', name: 'Purpose', needs: ['meaning'] }
  ];
  const rise = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  /* What a memory does: weight, half-life in days, and how it reads */
  const MARKS = {
    robbed: [1, 6, 'robbed them'],
    attacked: [1.2, 9, 'attacked them'],
    deceived: [0.8, 6, 'lied to them'],
    rejected: [0.8, 4, 'turned them down'],
    cheated: [1.3, 16, 'cheated on them'],
    bereaved: [1.5, 20, 'killed someone they loved'],
    helped: [1, 5, 'helped them'],
    lost: [1.3, 12, ''],
    scared: [0.7, 3, '']
  };
  /* Life goals: steps with a visible count. acts = what counts; who = with whom; test = a state to reach */
  const GOALS = {
    rich: {
      say: 'Get rich',
      re: /own|rich|wealth|money|business|coin|profit|kitchen|shop|dinheiro|rico/i,
      steps: [
        { t: 'Earn some wages', acts: ['work'], n: 4 },
        { t: 'Save 35 coins', acts: ['work'], test: (m, c) => m.purse(c) >= 35, show: (m, c) => `${m.purse(c)} of 35` },
        { t: 'Open a business', build: 'shop' },
        { t: 'Win over customers', acts: ['chat', 'trade'], n: 5 }
      ]
    },
    craft: {
      say: 'Build something nobody has seen',
      re: /build|forge|invent|make |craft|net|bell|construir|criar/i,
      steps: [
        { t: 'Practise the craft', acts: ['craft', 'work'], n: 5 },
        { t: 'Look for ideas', acts: ['admire', 'chat', 'teach', 'worship'], n: 4 },
        { t: 'Build it', build: '' },
        { t: 'Show it to people', acts: ['chat', 'gather'], n: 3 }
      ]
    },
    fame: {
      say: 'Be remembered',
      re: /remember|loved by|crowd|famous|best|outfish|star|fama/i,
      steps: [
        {
          t: 'Perform in public',
          acts: ['perform'],
          n: 3,
          make: { what: 'performs in the square for whoever will listen', label: 'Perform in the square' }
        },
        { t: 'Get people talking', acts: ['chat', 'gather', 'celebrate'], n: 6 },
        {
          t: 'Give one great show',
          acts: ['perform'],
          n: 1,
          big: 1,
          make: { what: 'puts on the show of a lifetime in the square', label: 'Put on a great show' }
        }
      ]
    },
    peace: {
      say: 'Make peace',
      re: /peace|feud|both famil|reconcil|unite|paz/i,
      steps: [
        { t: 'Talk with the other side', acts: ['chat', 'gift', 'hug'], who: 'other', n: 5 },
        {
          t: 'Make 2 friends on the other side',
          acts: ['chat', 'gift', 'hug'],
          who: 'other',
          test: (m, c) => m.s.cits.filter(k => k.group !== c.group && (c.rel[k.id] || 0) > 25).length >= 2,
          show: (m, c) => `${Math.min(2, m.s.cits.filter(k => k.group !== c.group && (c.rel[k.id] || 0) > 25).length)} of 2`
        },
        {
          t: 'Bring everyone to one table',
          n: 1,
          acts: ['host'],
          make: { act: 'host', label: 'Invite both sides to a shared meal' }
        }
      ]
    },
    love: {
      say: 'Find love',
      re: /love|marry|wife|husband|partner|amor|casar/i,
      steps: [
        { t: 'Get to know people', acts: ['chat', 'gather'], who: 'match', n: 5 },
        { t: 'Win someone’s heart', acts: ['chat', 'gift', 'court'], who: 'match', test: (m, c) => !!c.partner },
        { t: 'Get married', acts: ['kiss', 'marry', 'gift', 'chat'], who: 'match', test: (m, c) => !!c.married }
      ]
    },
    justice: {
      say: 'See justice done',
      re: /admit|revenge|justice|what they did|pay for|vingan|justiça/i,
      steps: [
        { t: 'Confront them', acts: ['argue'], who: 'foe', n: 2 },
        { t: 'Win people over', acts: ['chat', 'gift'], n: 5 },
        { t: 'Take it to a vote', acts: ['petition'], n: 1, make: { act: 'petition', label: 'Ask the town for a new law' } }
      ]
    },
    protect: {
      say: 'Keep people safe',
      re: /protect|guard|safe|defend|proteger/i,
      steps: [
        { t: 'Patrol the town', acts: ['guard', 'patrol'], n: 4, make: { act: 'patrol', label: 'Patrol the town' } },
        { t: 'Earn people’s trust', acts: ['chat', 'hug', 'repair'], n: 5 },
        { t: 'Ask for a law', acts: ['petition'], n: 1, make: { act: 'petition', label: 'Ask the town for a new law' } }
      ]
    },
    explore: {
      say: 'See what is out there',
      re: /far side|explore|leave|see |travel|sea|horizon|viajar|descobrir/i,
      steps: [
        { t: 'Walk to the edges of town', acts: ['patrol'], n: 4, make: { act: 'patrol', label: 'Explore the edge of town' } },
        { t: 'Try something new', acts: ['swim', 'skate', 'ride', 'admire', 'pet'], n: 3 },
        { t: 'Tell others about it', acts: ['chat', 'teach'], n: 4 }
      ]
    },
    belong: {
      say: 'Belong somewhere',
      re: /belong|friend|place|home|accepted|lar|amig/i,
      steps: [
        { t: 'Meet people', acts: ['chat', 'gather', 'drink'], n: 6 },
        {
          t: 'Have 3 good friends',
          acts: ['chat', 'gift', 'hug'],
          test: (m, c) => m.s.cits.filter(k => k !== c && (c.rel[k.id] || 0) > 40).length >= 3,
          show: (m, c) => `${Math.min(3, m.s.cits.filter(k => k !== c && (c.rel[k.id] || 0) > 40).length)} of 3`
        },
        { t: 'Celebrate together', acts: ['celebrate', 'gather', 'eat'], n: 4 }
      ]
    },
    care: {
      say: 'Mend one thing that matters',
      re: /mend|heal|help|care|cure|teach|cuidar|ajudar|ensinar/i,
      steps: [
        { t: 'Be there for people', acts: ['hug', 'gift', 'repair', 'chat'], n: 6 },
        { t: 'Learn more', acts: ['teach', 'worship', 'heal', 'work'], n: 4 },
        { t: 'Build something for everyone', build: 'clinic school' }
      ]
    },
    thrill: {
      say: 'Get away with it, once',
      re: /get away|steal|cheat|thief|roubar/i,
      steps: [
        { t: 'Watch how people live', acts: ['chat', 'patrol'], n: 4 },
        { t: 'Steal without being seen', acts: ['steal'], n: 1, unseen: 1 },
        { t: 'Say nothing for a while', acts: ['work', 'chat', 'worship'], n: 4 }
      ]
    }
  };
  const goalOf = (text, traits, look) =>
    Object.keys(GOALS).find(k => GOALS[k].re.test(text || '')) ||
    (traits.includes('greedy')
      ? 'rich'
      : traits.includes('curious')
        ? 'craft'
        : traits.includes('kind')
          ? 'care'
          : traits.includes('brave')
            ? 'explore'
            : traits.includes('sociable')
              ? 'belong'
              : ['belong', 'craft', 'love', 'explore', 'rich'][Math.floor(look * 5) % 5]);

  /* ---------- Simulation ---------- */
  const card_size = w => w.size || 'medium';
  Object.assign(L, {
    clamp,
    SIZES,
    sizers,
    setSize,
    DAY,
    YEAR,
    NEEDS,
    MATS,
    AFF,
    PROPS,
    SOFT,
    MATP,
    MATC,
    PARTS,
    COLORS,
    TRAITS,
    JOBS,
    RIDES,
    ARMS,
    ORDERS,
    PETS,
    BREED,
    WILD,
    VISITORS,
    FEELS,
    LAWACTS,
    CONDS,
    PENS,
    str,
    num,
    hex,
    pick,
    CLIMATES,
    SEASONS,
    SEASON,
    SKIES,
    SKYNAME,
    AIR,
    SKYDO,
    WALLS,
    ROOFS,
    normLaw,
    GENDERS,
    genderOf,
    kin,
    isChild,
    romance,
    spared,
    OLD,
    BABYDAYS,
    TERM,
    NOTHERE,
    cap,
    LEVELS,
    rise,
    MARKS,
    GOALS,
    goalOf,
    card_size
  });
  L.N = N;
  L.mid = () => M;
})(typeof window !== 'undefined' ? window : globalThis);
