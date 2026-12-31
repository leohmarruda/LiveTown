/* LiveTown, theme: buildings and inventions. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'town',
    triggers: { used: 'when somebody uses a thing' },
    name: 'Buildings and inventions',
    about: 'What stands in town, how it is built, used, repaired and thrown away.',
    assets: {
      parts: '49 building parts',
      uses: '25 things a building can be used for',
      traits: '20 properties, such as warm, loud or fragile',
      buildings: 'homes, kitchen, market, shrine, well and workshop'
    },
    properties: {
      'town: s.objs': 'everything that stands or is being built',
      'town: s.res': 'the common store',
      'building: o.known, o.uses, o.last': 'who knows it, who uses it, and when it was last used'
    },
    variables: {
      ideas: [0.75, 0, 1, 0.05, 'Inventiveness', 'Chance that somebody has an idea on a given day'],
      idle: [2, 1, 10, 1, 'Patience with useless things', 'Days without use before people take something apart']
    },
    dynamics: [
      { run: 'inspire', when: 'once a day', says: 'somebody has an idea and starts to build' },
      { run: 'tickObj', when: 'every step', says: 'building work, fire damage and wear' },
      { run: 'rebuild', when: 'at midnight', says: 'a missing kitchen, market or home is replaced' },
      { run: 'thingChoices', when: 'when choosing', says: 'people use what they know' },
      { run: 'repairChoices', when: 'when choosing', says: 'people repair what is damaged' },
      { run: 'disposeOptions', when: 'when choosing', says: 'people take apart what nobody needs' },
      { run: 'usedThing', when: 'after an action', says: 'what a use does to a person' }
    ],
    integrations: [
      { with: 'life', how: 'each use fills certain needs' },
      { with: 'economy', how: 'building takes materials; some uses cost coins' },
      { with: 'environment', how: 'storms and fire damage buildings' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
