/* LiveTown, theme: conflict. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'conflict',
    name: 'Conflict',
    about: 'Theft, threats, fights and killings.',
    assets: { weapons: 'fists, knife and gun' },
    properties: { 'person: c.weapon, c.hurt': 'what somebody carries, and wounds', 'person: c.sorry': 'whom they have wronged' },
    variables: {
      fights: [1, 0, 3, 0.1, 'Fights', 'How easily hatred turns into a fight'],
      killings: [1, 0, 3, 0.1, 'Killings', 'How often deep hatred leads to an attack on a life'],
      theft: [1, 0, 3, 0.1, 'Theft', 'How tempting it is to steal coins']
    },
    dynamics: [
      { run: 'violenceChoices', when: 'when choosing', says: 'hatred turns to violence' },
      { run: 'theftChoices', when: 'when choosing', says: 'need or greed leads to theft' },
      { run: 'weaponChoices', when: 'when choosing', says: 'frightened people arm themselves' },
      { run: 'round', when: 'during a fight', says: 'blow by blow' },
      { run: 'settle', when: 'after a fight', says: 'wounds, fear and grudges' }
    ],
    integrations: [
      { with: 'law', how: 'most of it is against a law or an unwritten rule' },
      { with: 'mind', how: 'fear, trauma and guilt' },
      { with: 'economy', how: 'stolen coins; weapons cost metal' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
