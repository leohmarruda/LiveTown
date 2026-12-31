/* LiveTown, theme: rules made of building blocks. What it consists of; see core/modules.js for the five parts.
   A theme that wants rules to reach it declares, in its own module.js:
     shares    values others may read and ask to change: { name: { says, get(sim, a, b), by?, change?(sim, a, d, b), pair? } }
     triggers  moments a rule can wait for: { name: 'when it happens' }
   A rule reads and changes the town only through these. The theme that declares a value is the only one that writes it. */
(root => {
  root.LG.module({
    id: 'rules',
    name: 'Rules',
    about: 'New behaviour written as data: when something happens, if something holds, then ask for changes.',
    assets: { rules: 'up to 20 a town' },
    properties: { 'town: s.rules': 'the rules, and how often each acted today' },
    variables: {
      strength: [1, 0, 2, 0.1, 'Rule strength', 'How strongly rules act, compared with what they say']
    },
    dynamics: [{ run: 'stepRules', when: 'in the morning', says: 'rules that wait for the morning act' }],
    integrations: [
      { with: 'life', how: 'reads and asks to change needs' },
      { with: 'mind', how: 'reads and asks to change feelings and memories' },
      { with: 'relations', how: 'reads and asks to change trust and affection' },
      { with: 'economy', how: 'asks to move coins between a person and the town' },
      { with: 'town', how: 'acts when a thing is used' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
