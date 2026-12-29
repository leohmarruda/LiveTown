/* LiveTown, theme: electricity. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'energy',
    name: 'Electricity',
    about: 'Power from outside town or from the roof, and its bills.',
    assets: { sources: 'the outside line, solar panels, wind turbines and batteries', poles: 'the line through town' },
    properties: { 'town: s.power': 'price, poles and load', 'home: o.pw': 'panels, battery, use and unpaid bills' },
    variables: {
      sellBack: [0.5, 0, 1, 0.05, 'Price for surplus', 'What a home gets for a unit it sells, as a share of the price'],
      patience: [3, 1, 10, 1, 'Days before cutting off', 'How long a bill may stay unpaid']
    },
    dynamics: [
      { run: 'stepPower', when: 'every step', says: 'homes use, make and store electricity' },
      { run: 'powerDay', when: 'at midnight', says: 'bills are read, and unpaid homes cut off' },
      { run: 'powerOptions', when: 'when choosing', says: 'people pay, repair poles and buy panels' }
    ],
    integrations: [
      { with: 'economy', how: 'bills go to the town; panels cost coins and metal' },
      { with: 'environment', how: 'output follows sun and wind' },
      { with: 'mind', how: 'a cut-off home is stressful' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
