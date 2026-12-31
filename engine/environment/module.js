/* LiveTown, theme: weather, fire and events. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'environment',
    shares: {
      night: { get: sim => +sim.night },
      'first day of a season': { get: sim => +(Math.floor((sim.s.t + sim.s.sky.off) / root.LG.DAY) % root.LG.SEASON === 0) }
    },
    triggers: { morning: 'at 8 in the morning, once for each person' },
    name: 'Weather, fire and events',
    about: 'What happens to the town without anybody deciding it.',
    assets: {
      climates: 'six kinds of place, each with its own temperatures and odds of weather',
      weather: 'eight kinds of sky',
      events: 'twelve looks, from tornado to eclipse',
      fire: 'in buildings and trees'
    },
    properties: {
      'town: s.sky': 'weather, temperature, snow, wetness, ice',
      'town: s.events, s.recur': 'what is happening, and what comes back',
      'building: o.fire, o.hp': 'how strongly it burns, and its condition',
      'person: c.wear': 'clothes'
    },
    variables: {
      warmer: [0, -15, 15, 1, 'Warmer or colder', 'Degrees added to every season'],
      spell: [1, 0.3, 3, 0.1, 'Length of weather', 'How long one kind of weather lasts, compared with usual'],
      fireSpread: [1, 0, 3, 0.1, 'Spread of fire', 'How easily fire jumps to the next building or tree']
    },
    dynamics: [
      { run: 'stepSky', when: 'every step', says: 'weather changes, snow settles and melts' },
      { run: 'stepIce', when: 'every step', says: 'water freezes and thaws' },
      { run: 'stepEvents', when: 'every step', says: 'events move, damage and affect people' },
      { run: 'stepFire', when: 'every step', says: 'fire grows, spreads and is fought' },
      { run: 'weatherChoices', when: 'when choosing', says: 'people take shelter, or enjoy the weather' },
      { run: 'eventChoices', when: 'when choosing', says: 'people run for cover' },
      { run: 'fireChoices', when: 'when choosing', says: 'people help to put out a fire' }
    ],
    integrations: [
      { with: 'economy', how: 'harvest depends on season, storms and drought; cold burns firewood' },
      { with: 'health', how: 'cold and wet make illness likelier' },
      { with: 'nature', how: 'plants grow with the season; trees burn' },
      { with: 'energy', how: 'sun and wind make electricity' },
      { with: 'mind', how: 'fire and storms frighten people' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
