/* LiveTown, theme: art and festivals. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'culture',
    does: { dance: { says: 'everybody within earshot drops what they are doing and dances', run: (sim, a, o) => sim.drumDance(a, o) } },
    name: 'Art and festivals',
    about: 'What people make and celebrate together.',
    assets: { arts: 'music, painting, dance and sculpture', festival: 'decorations, a party, and clearing up' },
    properties: { 'town: s.fest': 'the festival and its decorations', 'town: s.art': 'paintings and who made them' },
    variables: { art: [1, 0, 1.4, 0.1, 'Love of art', 'How often people think of making art'] },
    dynamics: [
      { run: 'stepDrum', when: 'every step', says: 'those who heard the cursed drum dance' },
      { run: 'stepFest', when: 'every step', says: 'a festival is prepared, held and cleared away' },
      { run: 'artOptions', when: 'when choosing', says: 'people make art or join a festival' },
      { run: 'artFinish', when: 'after an action', says: 'what art gives the maker and those nearby' }
    ],
    integrations: [
      { with: 'life', how: 'art fills meaning and belonging' },
      { with: 'law', how: 'a law can demand a festival or forbid performing' },
      { with: 'town', how: 'sculptures stand in town' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
