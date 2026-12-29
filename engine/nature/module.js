/* LiveTown, theme: plants and animals. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'nature',
    name: 'Plants and animals',
    about: 'Everything alive that is not a person.',
    assets: {
      soils: 'seven kinds of ground',
      plants: 'nine small plants and the trees of each climate',
      animals: 'dogs, cats, chickens and cattle',
      wild: 'birds, fish, squirrels, lizards, and visits by fox, wolf or bear'
    },
    properties: {
      'town: s.flora': 'small plants with their age',
      'town: s.decor': 'trees, rocks and stumps',
      'town: s.pets, s.wild, s.eggs': 'every animal, its needs, age and family'
    },
    variables: {
      growth: [1, 0, 3, 0.1, 'Spread of plants', 'How readily small plants seed'],
      trees: [1, 0, 4, 0.1, 'New trees', 'How often trees seed a sapling']
    },
    dynamics: [
      { run: 'stepNature', when: 'every two hours', says: 'plants age, seed and die; saplings grow' },
      { run: 'stepPets', when: 'every step', says: 'animals eat, sleep, play and quarrel' },
      { run: 'stepWild', when: 'every step', says: 'wild animals come, hide and leave' },
      { run: 'petDay', when: 'at midnight', says: 'eggs, births and deaths of animals' },
      { run: 'animalChoices', when: 'when choosing', says: 'people feed, milk and stroke animals' },
      { run: 'natureOptions', when: 'when choosing', says: 'people cut trees when wood is short' }
    ],
    integrations: [
      { with: 'economy', how: 'wood from trees; milk and eggs count as food' },
      { with: 'environment', how: 'burnt trees, frozen water' },
      { with: 'relations', how: 'pets are company, and are mourned' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
