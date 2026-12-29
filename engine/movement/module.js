/* LiveTown, theme: getting around. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'movement',
    name: 'Getting around',
    about: 'Walking, vehicles, traffic and water.',
    assets: { vehicles: 'horse, wagon, car and bike', ways: 'roads, kerb places and open ground' },
    properties: {
      'person: c.x, c.y, c.path': 'where somebody is and goes',
      'town: s.rides': 'vehicles, their owners and riders'
    },
    variables: { pace: [1, 0.6, 1.6, 0.1, 'Walking speed', 'Compared with usual'] },
    dynamics: [
      { run: 'stepRides', when: 'every step', says: 'vehicles keep right, brake and park' },
      { run: 'spread', when: 'every step', says: 'people never stand inside each other' },
      { run: 'waterChoices', when: 'when choosing', says: 'swimming and skating' }
    ],
    integrations: [
      { with: 'environment', how: 'weather slows people; ice carries them' },
      { with: 'conflict', how: 'cars can be stolen, and can hit people' },
      { with: 'town', how: 'paths go around buildings' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
