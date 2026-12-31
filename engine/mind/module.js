/* LiveTown, theme: mind. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'mind',
    shares: Object.fromEntries(
      ['joyful', 'sad', 'angry', 'fearful'].map(k => [
        k,
        { by: 50, get: (sim, a) => a.feel?.[k] || 0, change: (sim, a, d) => sim.feel(a, k, d) }
      ])
    ),
    name: 'Mind',
    about: 'Personality, memories, feelings, goals, stress and fear.',
    assets: {
      traits: '15 traits, and five personality scores',
      marks: 'nine kinds of memory that change choices',
      goals: '11 life goals with their steps',
      illnesses: 'five, for adults only'
    },
    properties: {
      'person: c.pers': 'five scores from 0 to 100',
      'person: c.marks, c.mem': 'what somebody remembers',
      'person: c.feel': 'anger, sadness, joy and fear',
      'person: c.stress, c.load, c.trauma, c.ill': 'strain and its traces',
      'person: c.goal': 'life goal and step'
    },
    variables: {
      stress: [1, 0, 2, 0.1, 'Stress', 'How strongly troubles weigh on people'],
      trauma: [30, 10, 90, 5, 'Slowness of recovery', 'Days until half of a trauma has faded, before resilience is counted'],
      fear: [1, 0, 2, 0.1, 'Fear', 'How strongly people take fright']
    },
    dynamics: [
      { run: 'mindHour', when: 'every hour', says: 'stress, trauma, illness and passing thoughts' },
      { run: 'feelings', when: 'every step', says: 'needs that change suddenly become feelings' },
      { run: 'stepFear', when: 'every six steps', says: 'fire, storms and violence frighten people' },
      { run: 'memBias', when: 'when choosing', says: 'memories steer choices' },
      { run: 'goalBias', when: 'when choosing', says: 'goals steer choices' }
    ],
    integrations: [
      { with: 'life', how: 'unmet needs are stressful' },
      { with: 'relations', how: 'trust and betrayal leave marks' },
      { with: 'health', how: 'stress makes illness likelier' },
      { with: 'conflict', how: 'anger leads to fights' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
