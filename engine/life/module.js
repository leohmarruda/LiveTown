/* LiveTown, theme: needs and life course. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'life',
    shares: Object.fromEntries(
      ['food', 'rest', 'safety', 'belonging', 'status', 'meaning'].map(k => [
        k,
        { by: 40, get: (sim, a) => a.needs[k], change: (sim, a, d) => (a.needs[k] = root.LG.clamp(a.needs[k] + d)) }
      ])
    ),
    triggers: {},
    name: 'Needs and life course',
    about: 'Who lives here, what they need, and how a life runs from birth to death.',
    assets: { needs: 'food, rest, safety, belonging, status and meaning', stages: 'baby, child, apprentice, adult and retired' },
    properties: {
      'person: c.needs': 'six needs from 0 to 100',
      'person: c.b0': 'time of birth',
      'person: c.parents, c.home, c.partner': 'household',
      'person: c.loss, c.sorrow': 'grief'
    },
    variables: {
      hunger: [1, 0.3, 2, 0.1, 'Hunger', 'How fast food runs down'],
      tiredness: [1, 0.3, 2, 0.1, 'Tiredness', 'How fast rest runs down'],
      loneliness: [1, 0.3, 2, 0.1, 'Loneliness', 'How fast belonging runs down'],
      restlessness: [1, 0.3, 2, 0.1, 'Restlessness', 'How fast meaning runs down'],
      adultYear: [4, 2, 8, 1, 'Days per adult year', 'How many days in town make one year of a grown-up life'],
      births: [1, 0, 3, 0.1, 'Births', 'Chance of a pregnancy, compared with usual'],
      newcomers: [0.72, 0, 1, 0.02, 'Newcomers', 'People move in when working adults fall below this share of the founders']
    },
    dynamics: [
      { run: 'tick', when: 'every step', says: 'needs fall, and health recovers' },
      { run: 'birthdays', when: 'at midnight', says: 'people grow up, retire and die of old age; newcomers arrive' },
      { run: 'stepFamily', when: 'every step', says: 'babies, pregnancies and care' },
      { run: 'childChoices', when: 'when choosing', says: 'looking after children, and learning a trade' },
      { run: 'funeralChoices', when: 'when choosing', says: 'people go to funerals' }
    ],
    integrations: [
      { with: 'economy', how: 'apprentices learn a trade; the retired get a pension' },
      { with: 'relations', how: 'couples, families and grief' },
      { with: 'health', how: 'age makes illness more dangerous' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
