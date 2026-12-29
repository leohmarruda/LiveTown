/* LiveTown, theme: health. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'health',
    name: 'Health',
    about: 'Illness, fitness, doctors and recovery.',
    assets: { illnesses: 'cold, flu, stomach illness, infected wound and pneumonia' },
    properties: {
      'person: c.health': 'from 0 to 100',
      'person: c.sick': 'which illness, how bad, since when',
      'person: c.immune': 'what they have recovered from'
    },
    variables: {
      sickness: [1, 0, 4, 0.1, 'New illness', 'How often people fall ill by themselves'],
      contagion: [1, 0, 4, 0.1, 'Contagion', 'How easily illness passes between people'],
      deadliness: [1, 0, 3, 0.1, 'Deadliness', 'Risk of dying when very ill']
    },
    dynamics: [
      { run: 'stepHealth', when: 'every hour', says: 'illness starts, spreads, worsens or passes' },
      { run: 'healthOptions', when: 'when choosing', says: 'people rest, see a doctor and care for the sick' }
    ],
    integrations: [
      { with: 'life', how: 'age, food and rest decide the course' },
      { with: 'economy', how: 'hunger and cold homes weaken people' },
      { with: 'relations', how: 'family brings soup' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
