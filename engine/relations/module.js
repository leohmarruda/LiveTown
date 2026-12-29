/* LiveTown, theme: relationships. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'relations',
    name: 'Relationships',
    about: 'Affection, trust and attraction between two people, and between groups.',
    assets: { ties: 'family, partner, lover and friend', groups: 'two or three groups per town' },
    properties: {
      'person: c.rel': 'affection for each other person, from −100 to 100',
      'person: c.bond': 'trust and attraction',
      'person: c.emo': 'jealousy, envy, compassion and joy for others',
      'person: c.bias': 'prejudice against the other groups'
    },
    variables: {
      warmth: [9, 2, 40, 1, 'How long affection lasts', 'Days until extra affection has halved without contact'],
      grudges: [24, 2, 90, 1, 'How long grudges last', 'Days until a dislike has halved'],
      prejudice: [1, 0, 2, 0.1, 'Prejudice at the start', 'How much hostility between groups becomes prejudice']
    },
    dynamics: [
      { run: 'drift', when: 'every hour', says: 'everything drifts back to its own baseline' },
      { run: 'talkChoices', when: 'when choosing', says: 'talking, arguing and giving' },
      { run: 'loveChoices', when: 'when choosing', says: 'courtship, couples, jealousy' },
      { run: 'chatted', when: 'after an action', says: 'what a talk changes' },
      { run: 'stepSociety', when: 'every step', says: 'falling in love, blame and the town’s mood' },
      { run: 'societyOptions', when: 'when choosing', says: 'exercise, blame and buying from a vendor' }
    ],
    integrations: [
      { with: 'law', how: 'people protect those they love from the law' },
      { with: 'mind', how: 'others’ deeds leave memories' },
      { with: 'conflict', how: 'hatred leads to violence' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
